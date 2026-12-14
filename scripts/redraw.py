"""Draw the original Atlas references from their semantics, without reading any SVG."""
from pathlib import Path
from html import escape
import heapq
import json
import math
import sys
import unicodedata
from render_abstraction_svgs import ICONS

ROOT=Path(__file__).resolve().parents[1]

def load(name):
    return json.loads((ROOT/name).read_text(encoding='utf8'))

def text(x,y,label,size=15,kind='copy',limit=190,align='middle'):
    label=str(label)
    width=sum(1 if unicodedata.east_asian_width(c) in 'FW' else .61 for c in label)*size
    fit=f' textLength="{limit}" lengthAdjust="spacingAndGlyphs"' if width>limit else ''
    return f'<text x="{x}" y="{y}" font-size="{size}" text-anchor="{align}" class="{kind}"{fit}>{escape(label)}</text>'

def rect(x,y,w,h,cls,r=9):
    return f'<rect class="{cls}" x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"/>'

def icon(key,x,y):
    return f'<path class="pictogram" transform="translate({x} {y})" d="{ICONS[key]}"/>'

def group(key,i,title,cls=''):
    return f'<g data-{key}="{i}" class="{cls}" role="button" tabindex="0" aria-label="{escape(title)}"><title>{escape(title)}</title>'

def frame(v,w,h,art):
    k=v['id']
    return (f'<svg xmlns="http://www.w3.org/2000/svg" data-edition="atlas-4" data-view="{k}" '
            f'data-context-layout="true" aria-label="{escape(v["title"])}" class="plate plate-{v["typ"]}" '
            f'width="{w}" height="{h}" viewBox="0 0 {w} {h}">'+''.join(art)+'</svg>')

def line(points):
    x,y=points[-1]; a,b=points[-2]
    angle=round(math.degrees(math.atan2(y-b,x-a)))
    d='M'+' L'.join(f'{x} {y}' for x,y in points)
    return (f'<path d="{d}" class="thread" fill="none"/><path d="{d}" class="hit" fill="none"/>'
            f'<polygon transform="translate({x} {y}) rotate({angle})" points="0,0 -10,-5 -10,5"/>')

def route(start,end,w,h,taken):
    """Shortest orthogonal path through clear aisles. Odd pairs reserve the full node footprint."""
    jobs=[(0,start,-1,[start])]
    seen=set()
    while jobs:
        cost,p,heading,pts=heapq.heappop(jobs)
        if p==end:
            for a,b in zip(pts,pts[1:]):
                taken.add(tuple(sorted((a,b))))
            return pts
        if (p,heading) in seen:continue
        seen.add((p,heading))
        for j,(u,v) in enumerate(((0,-1),(0,1),(-1,0),(1,0))):
            q=x,y=p[0]+u,p[1]+v
            if not (0<=x<=2*w and 0<=y<=2*h) or (q!=end and x%2 and y%2):continue
            fee=10+14*(heading not in (-1,j))+34*(tuple(sorted((p,q))) in taken)
            heapq.heappush(jobs,(cost+fee,q,j,pts+[q]))
    raise ValueError((start,end))

def diagram(v,els,rels,conf):
    k=v['id']
    rows=[r.split() for r in conf['rows'][k]]
    cols=max(map(len,rows))
    coords={}
    for j,row in enumerate(rows):
        for i,name in enumerate(row):
            if name=='.':continue
            key=k+'_'+name if k+'_'+name in v['nodes'] else name
            if key in coords:raise ValueError((k,key))
            coords[key]=(2*i+1,2*j+1)
    if set(coords)!=set(v['nodes']):raise ValueError((k,set(coords)^set(v['nodes'])))
    def xy(p):return (p[0]*148+12,p[1]*94+14)
    art=[];w=cols*296+24;h=len(rows)*188+28
    members=set()
    if k.startswith('C3'):
        owner,inner=next(iter(v['groups'].items()))
        members.update(inner)
        top=min(xy(coords[n])[1] for n in members)-82
        bottom=max(xy(coords[n])[1] for n in members)+71
        art+=[rect(35,top,w-70,bottom-top,'boundary',18),text(58,top+20,owner.split(' (')[0]+'   /   내부 구성',14,'section',w-106,'start')]
    occupied=set();captions=[];badges=[]
    paths={}
    used=set()
    assert len(rels)==len(v['edges'])
    for i,(a,b,_) in enumerate(v['edges']):
        pts=route(coords[a],coords[b],cols,len(rows),occupied)
        path=list(map(xy,pts))
        # Separate coincident runs, keeping endpoints on the correct faces.
        segments={tuple(sorted(pair)) for pair in zip(path,path[1:])}
        offset=next(d for d in (0,10,-10,20,-20,28,-28) if all((edge,d) not in used for edge in segments))
        used.update((edge,offset) for edge in segments)
        path=[(x+offset,y+offset) for x,y in path]
        for idx,adj in ((0,1),(-1,-2)):
            x,y=path[idx];dx,dy=path[adj][0]-x,path[adj][1]-y
            path[idx]=(x+(111 if dx>0 else -111 if dx else 0),y+(51 if dy>0 else -51 if dy else 0))
        for idx,adj in ((0,1),(-1,-2)):
            x,y=path[idx];u,t=path[adj]
            path[idx]=(x-offset if x!=u else x,y-offset if y!=t else y)
        paths[i]=path
    assigned={}
    # Give short arrows first choice of badge location.
    for i,path in sorted(paths.items(),key=lambda item:len(item[1])):
        slots=path[1:-1].copy()
        for (u,t),(x,y) in zip(path,path[1:]):
            slots.extend((round(u+(x-u)*f),round(t+(y-t)*f)) for f in (.5,.38,.62))
        def score(point):
            x,y=point
            if not (14<=x<=w-14 and 14<=y<h-20):return -1
            if any(abs(x-u)<125 and abs(y-t)<65 for u,t in map(xy,coords.values())):return -1
            return min(65,min((math.hypot(x-u,y-t) for u,t in badges),default=100))
        def clear(point):
            x,y=point
            return not any(min(a,c)-16<=x<=max(a,c)+16 and min(b,d)-16<=y<=max(b,d)+16
                           for j,other in paths.items() if j!=i
                           for (a,b),(c,d) in zip(other,other[1:]))
        best=max(slots,key=lambda p:(score(p)>=26 and clear(p),score(p)))
        assert score(best)>=26,(k,i,best,score(best))
        assigned[i]=best
        badges.append(best)
    for i,((a,b,verb),r) in enumerate(zip(v['edges'],rels)):
        path=paths[i]
        code=r['kindCode']
        label=r['labelKo']
        mode='logic' if code in ('O','L','P') else 'data' if code in ('D','N','R') else 'control'
        title=els[a]['name']+' → '+els[b]['name']+' · '+label
        art.append(group('edge',i,title,mode)+line(path))
        # Always retain direction and index. Place the verb only when the lane is clear.
        x,y=assigned[i]
        art.append(f'<circle class="serial" cx="{x}" cy="{y}" r="12"/>'+text(x,y+5,i+1,13,'number',22))
        if len(path)==3 and path[0][0]==path[-1][0] and sum(abs(x-u)<140 and abs(y-t)<28 for u,t in badges)==1 and len(label)<14 and not k.startswith('C3'):
            art.append(text(x+18,y+5,label,14,'caption',112,'start'))
        art.append('</g>')
        captions.append((i,label))
    symbols={'Person':'user','Data store':'db','API object':'doc','Component':'grid','Field':'doc','Host':'server','Pod':'box','Container':'server','System':'web','Phase':'loop','Identity':'lock','Decision':'check'}
    for name in v['nodes']:
        e=els[name];x,y=xy(coords[name]);kind=e['kind']
        label=conf['short'].get(name) or e['desc'] or e['ko']
        category=conf['types'].get(kind,kind)
        estore=kind=='Data store' or name in ('etcd','pg','store')
        mark='db' if estore else symbols.get(kind,'grid' if name in members else 'box')
        role='inside' if name in members else 'object' if kind in ('API object','Field','Phase','Pod') else 'volume' if estore else 'peer'
        art+= [group('node',name,e['name']+' · '+label,role),rect(x-109,y-49,218,98,'surface',15),
               icon(mark,x-96,y-38),text(x-61,y-21,category,14,'category',150,'start'),
               text(x,y+6,e['name'],18,'name',200),text(x,y+32,label,14,'detail',198),'</g>']
    # A separate key keeps crossing labels out of the diagram.
    ncols=min(4,cols)
    art.append(rect(12,h-8,w-24,math.ceil(len(captions)/ncols)*31+12,'register',8))
    for i,label in captions:
        cell=(w-32)//ncols;x=24+(i%ncols)*cell;y=h+17+(i//ncols)*31
        art.append(f'<g data-index="{i}" role="button" tabindex="0" aria-label="{escape(label)}"><rect x="{x-5}" y="{y-20}" width="{cell-8}" height="29" class="index-hit"/>'+text(x+10,y,str(i+1).zfill(2),13,'section',24)+text(x+32,y,label,15,'key-label',cell-44,'start')+'</g>')
    return frame(v,w,h+math.ceil(len(captions)/ncols)*31+15,art)

def sequence(v,rels):
    names=v['participants'];w=184*len(names)+84;h=98+len(rels)*67
    art=[]
    x=lambda n: 132+int(n)*184
    for i,name in enumerate(names):
        p=x(i)
        art+=[f'<path class="life" d="M{p} 61V{h-12}"/>',group('actor',i,name),
              rect(p-83,9,166,54,'surface'),text(p,31,str(i+1).zfill(2),12,'section'),
              text(p,51,name,16,'name',152),'</g>']
    for i,((a,b,_),r) in enumerate(zip(v['steps'],rels)):
        y=111+i*67;u=x(a);t=x(b);label=r['labelKo']
        selfcall=u==t;direction=1 if t>=u else -1
        side=1 if u<w/2 else -1
        path=[(u,y),(u+side*55,y),(u+side*55,y+19),(u,y+19)] if selfcall else [(u+direction*3,y),(t-direction*5,y)]
        center=(u+t)//2 if not selfcall else u+side*72
        art+=[group('step',i,f'{i+1}. {names[int(a)]} → {names[int(b)]} · {label}','exchange'),
              rect(10,y-36,w-20,61,'row',6),line(path),rect(16,y-24,34,29,'surface',12),text(33,y-4,i+1,15,'number',30),
              text(center,y-11,label,16,'caption',min(244,2*min(center-56,w-center-8))),'</g>']
    return frame(v,w,h,art)

def deployment(v,els,conf):
    ha=v['id']=='DEP-09'
    groups={}
    for i,(_,_,role) in enumerate(v['layout']):
        groups.setdefault(role,[]).append(i)
    width=max(680,316*max(map(len,groups.values()))+32)
    y=80 if ha else 18
    art=[]
    def cable(i,x,y,length,label):
        return group('route',i,label,'data')+line([(x,y),(x+length,y)])+text(x+length//2,y-10,label,15,'caption',length-8)+'</g>'
    if ha:
        art+=[cable(0,60,52,440,'관리 접점 → API 서버 · 6443'),cable(1,580,52,440,'etcd 멤버 간 복제 · 2380'),cable(2,1100,52,445,'외부 연결 → WK-04 · 30443')]
    for role,indices in groups.items():
        rh=max(len(v['layout'][i][1]) for i in indices)*39+110
        label={'cp':'제어 평면','worker':'실행 환경','storage':'저장소'}.get(role,role)
        if any('mixed' in v['layout'][i][0] for i in indices):label='제어와 실행을 겸하는 서버'
        art+=[rect(12,y,width-24,rh,'rack '+role,15),text(34,y+29,label+'    /    '+str(len(indices))+'대',18,'section',width-80,'start')]
        cell=(width-40)//len(indices)
        for col,i in enumerate(indices):
            x=26+cell*col;w=cell-12
            name,items,_=v['layout'][i]
            art += [rect(x,y+42,w,rh-56,'surface',10),group('deploy',f'{i}:-1',name),icon('server',x+10,y+52),
                    text(x+46,y+71,name,18,'name',w-55,'start'),'</g>']
            for j,label in enumerate(items):
                code=f'{i}:{j}'
                keys=[p for p in conf['deployKeys'] if p==code or p.startswith(code+':')] if ha else [code]
                assert keys,(v['id'],code)
                span=(w-16)//len(keys)
                for n,key in enumerate(keys):
                    raw=key.split(':')
                    title=els[raw[-1]]['name'] if len(raw)==3 else label
                    if ha and raw[-1]=='AUX-02_sys':title='kube-system · static Pods'
                    xx=x+10+n*span;yy=y+85+j*39
                    art+=[group('deploy',key,title),rect(xx,yy,span-5,32,'module',5),text(xx+(span-5)//2,yy+21,title,15,'detail',span-17),'</g>']
        y+=rh+16
        if ha and role=='cp':
            art.append(cable(3,80,y+25,width-160,'노드 에이전트 → 관리 API · 상태 보고'))
            y+=50
    if ha:
        for j,label in enumerate(['워커 간 앱 통신','API → DB · SQL 5432','DB → 외부 볼륨']):
            art.append(cable(4+j,50+j*523,y+34,448,label))
        y+=54
    return frame(v,width,y,art)

def render(data):
    rels=load('content/relationships.json')['records']
    conf=load('content/diagram-layouts.json')
    for v in data['views']:
        key=v['id']
        if v['typ']=='sequence':
            svg=sequence(v,rels[key])
        elif v['typ']=='graph':
            svg=diagram(v,data['elements'],rels[key],conf)
        else:
            svg=deployment(v,data['elements'],conf)
        yield v,svg

if __name__=='__main__':
    data=load('data.json')
    changed=[]
    for v,svg in render(data):
        if v['svg']!=svg:changed.append(v['id'])
        v['svg']=svg
    if '--write' in sys.argv:
        (ROOT/'data.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
        print('Regenerated',len(changed),'drawings')
    elif changed:raise SystemExit('Stale SVG: '+', '.join(changed))

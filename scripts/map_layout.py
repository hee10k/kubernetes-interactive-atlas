"""Deterministic offline placement. Coordinates use a 720 x 500 viewBox."""
from itertools import permutations
from collections import Counter
from hashlib import sha1
import re

def key(*values):
    return sha1('|'.join(values).encode()).hexdigest()[:12]

def positions(g,level,c):
    names,edges=g['nodes'],g['edges']
    degree=Counter(i for a,_,b in edges for i in (a,b))
    if level==2:
        parts=[names.index(p) for p in c['parts']]
        extra=[i for i in range(len(names)) if i not in parts]
        pos={i:(360,91+round(j*316/(len(parts)-1))) for j,i in enumerate(parts)}
        for j,i in enumerate(extra):
            ys=[pos[n][1] for a,_,b in edges if i in (a,b) for n in (a,b) if n in parts]
            pos[i]=([98,622,622][j],round(sum(ys)/len(ys)) if ys else 250)
        if len(extra)==3:
            pos[extra[1]],pos[extra[2]]=(622,218),(622,407)
        return pos
    hub=g['focus'] if not level else degree.most_common(1)[0][0]
    rest=[i for i in range(len(names)) if i!=hub]
    # Keep actors upstream and directly connected peers together.
    def score(seq):
        order={i:j for j,i in enumerate(seq)}
        cost=0
        for i,j in order.items():
            if re.search('사용자|운영자|관리자|개발자|kubectl|배포 도구|클라이언트',names[i]) and j%2:cost+=18
            if names[i] in ('etcd','배포된 앱','이미지 저장소') and not j%2:cost+=8
            if i==g['focus'] and j%2==0:cost+=5
        for a,_,b in edges:
            if a==hub or b==hub:continue
            u,v=order[a],order[b]
            cost+=35*(u%2!=v%2)+12*abs(u//2-v//2)+4*(u>v)
        return cost
    seq=min(permutations(rest),key=score)
    pos={hub:(360,250)}
    for side,x in enumerate([98,622]):
        ids=seq[side::2]
        for j,i in enumerate(ids):
            pos[i]=(x,{1:[250],2:[136,364],3:[91,250,409]}[len(ids)][j])
    return pos

def layout(g,k,l,c):
    pos=positions(g,l,c)
    names=g['nodes']
    edges=g['edges']
    # Three distinct operations between the same two programs need parallel lanes.
    for (a,b),count in Counter(tuple(sorted((a,b))) for a,_,b in edges).items():
        if count<3:continue
        for node in (a,b):
            x,y=pos[node]
            if y!=250:
                pos[node]=(x,250)
                for j,(u,v) in pos.items():
                    if u==x and j!=node:pos[j]=(x,409 if v>250 else 91)
    g['xy']=[pos[i] for i in range(len(names))]
    g['ids']=[key(k,str(l),n) for n in names]
    g['links']=[key(k,str(l),names[a],v,names[b]) for a,v,b in edges]
    if len(set(g['links']))!=len(edges):raise ValueError(k)
    routes=[]
    labels=[]
    totals=Counter(tuple(sorted((a,b))) for a,v,b in edges)
    used=Counter()
    for i,(a,v,b) in enumerate(edges):
        x,y=pos[a]
        u,t=pos[b]
        pair=tuple(sorted((a,b)))
        offset=used[pair]-(totals[pair]-1)/2
        used[pair]+=1
        delta=round(offset*32)
        if x==u:
            d=1 if y<t else -1
            if abs(y-t)>230 and any(px==x and min(y,t)<py<max(y,t) for px,py in pos.values()):
                side=1 if x<=360 else -1
                bend=x+side*115
                path=[(x+side*85,y+delta),(bend,y+delta),(bend,t+delta),(x+side*85,t+delta)]
            else:
                path=[(x+delta*2,y+d*33),(u+delta*2,t-d*33)]
        elif abs(x-u)>300:
            track=48 if (y+t)/2<=250 else 460
            track+=delta
            d=1 if u>x else -1
            path=[(x+85*d,y),(x+110*d,y),(x+110*d,track),(u-110*d,track),(u-110*d,t),(u-85*d,t)]
        else:
            d=1 if x<u else -1
            port=lambda a,b:round(offset*29) if totals[pair]>=3 else round(max(-24,min(24,(b-a)*.11+delta)))
            start=(x+85*d,y+port(y,t))
            end=(u-85*d,t+port(t,y))
            path=[start,end] if abs(t-y)<50 else [start,(start[0]+12*d,start[1]),(end[0]-12*d,end[1]),end]
        routes.append(path)
    for i,path in enumerate(routes):
        a,v,b=edges[i]
        x,y=pos[a]
        u,t=pos[b]
        width=min(132,max(45,round(sum(13 if ord(z)>255 else 7 for z in v))+14))
        if abs(x-u)>300:
            labels.append((360,path[2][1],width))
            continue
        candidates=[]
        for (sx,sy),(ex,ey) in zip(path,path[1:]):
            if abs(ex-sx)+abs(ey-sy)<20:continue
            for f in (.5,.38,.62,.26,.74,.14,.86):
                cx,cy=round(sx+(ex-sx)*f),round(sy+(ey-sy)*f)
                candidates.append((cx,cy))
        def valid(dx,dy,w):
            return (w/2+3<dx<717-w/2 and 39<dy<483 and
                    all(abs(dx-px)>=w/2+88 or abs(dy-py)>=48 for px,py in pos.values()) and
                    all(abs(dx-px)>=(w+pw)/2+4 or abs(dy-py)>=28 for px,py,pw in labels))
        def place():
            for w in dict.fromkeys((min(width,80) if abs(t-y)<90 else width,min(width,80),min(width,68))):
                for off in (0,-8,8,-16,16,-32,32):
                    for cx,cy in candidates:
                        if valid(cx,cy+off,w):return (cx,cy+off,w)
            raise ValueError((k,l,i,pos,labels,path))
        labels.append(place())
    # Resolve collisions jointly. A label may slide along its own segment only.
    def hits(box,j):
        x,y,w=box
        for (ax,ay),(bx,by) in zip(routes[j],routes[j][1:]):
            lo,hi=0,1
            for u,v,c,d in ((ax,bx,x,w/2+1),(ay,by,y,13)):
                if u==v:
                    if abs(u-c)>d:hi=-1
                else:
                    a,b=sorted(((c-d-u)/(v-u),(c+d-u)/(v-u)))
                    lo=max(lo,a)
                    hi=min(hi,b)
            if hi>=lo:return True
        return False
    for i,(x,y,w) in enumerate(labels):
        if hits(labels[i],i) and not any(hits(labels[i],j) for j in range(len(routes)) if i!=j):continue
        labels[i]=(-500,-500,0)
        options=[]
        for width in dict.fromkeys([w,min(w,84),min(w,72),min(w,62)]):
            for ix in (0,-12,12,-24,24,-36,36):
                for iy in (0,-8,8,-16,16,-24,24,-32,32,-48,48,-64,64):
                    box=(x+ix,y+iy,width)
                    if valid(*box) and hits(box,i):
                        score=sum(hits(box,j) for j in range(len(routes)) if j!=i)*400+abs(ix)+abs(iy)+(w-width)*.8
                        options.append((score,box))
        labels[i]=min(options)[1] if options else (x,y,w)
    g.update(routes=routes,labels=labels)

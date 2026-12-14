"""Spatial concept maps. Coordinates are stable across scenario changes."""
from html import escape

ICONS = {
 'box':'M2 6L12 1L22 6V18L12 23L2 18Z M2 6L12 11L22 6 M12 11V23',
 'user':'M7 7a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M3 22v-2q0-5 9-5t9 5v2',
 'web':'M2 3H22V20H2Z M2 9H22 M5 6h1m3 0h1 M7 15h10',
 'doc':'M4 2H15L20 7V22H4Z M14 2V8H20 M8 12h8m-8 5h6',
 'db':'M3 6a9 4 0 1 0 18 0a9 4 0 1 0 -18 0 M3 6v12c0 5 18 5 18 0V6 M3 12c0 5 18 5 18 0',
 'loop':'M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6 M21 14a9 9 0 0 1-16 4l-2-3m0 6v-6h6',
 'check':'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M7 12l4 4 6-8',
 'server':'M2 3h20v7H2Z M2 14h20v7H2Z M6 6h2m-2 11h2',
 'grid':'M2 2h8v8H2Z M14 2h8v8h-8Z M2 14h8v8H2Z M14 14h8v8h-8Z',
 'lock':'M4 10h16v12H4Z M7 10V6a5 5 0 0 1 10 0v4 M12 14v4',
 'find':'M2 10a8 8 0 1 0 16 0a8 8 0 1 0 -16 0 M16 16l6 6'
}
# Node positions in a three-column grid. Leave a channel between each row.
POSITIONS = [
 [(0,0),(1,0),(2,1),(1,1),(0,2),(1,2),(2,2)],
 [(0,0),(1,0),(2,0),(0,2),(1,2),(2,2)],
 [(1,0),(1,1),(2,1),(0,1),(1,2),(0,0),(2,0),(0,2)],
 [(0,0),(1,0),(1,1),(0,2),(1,2),(2,2)],
 [(0,0),(1,0),(2,0),(1,1),(2,1),(1,2)],
 [(0,0),(1,0),(2,1),(0,1),(0,2),(2,2)],
 [(0,0),(1,0),(2,0),(0,2),(1,2),(2,2)],
 [(0,0),(1,0),(2,0),(0,2),(1,2),(2,2)],
 [(1,0),(0,0),(2,0),(0,2),(1,2),(2,2)],
 [(1,1),(0,0),(1,0),(2,0),(0,2),(2,2)]
]
HEADINGS = [
 ('클라이언트와 웹 앱','클러스터 안의 워커'),('목표 상태 · 제어 평면','실행 상태 · 노드'),
 ('제어와 운영','진단과 데이터'),('버전 관리','실행 중인 복제본'),
 ('선언과 배치 조건','실행 결과'),('이름 조회','요청을 받을 대상'),
 ('앱과 저장 공간 요청','연결된 저장소'),('API 요청 검사','저장과 실행'),
 ('제어 평면','워크로드 운영'),('관측 지점','원인을 좁히는 단서')
]


# Two columns give narrow devices a readable diagram without zooming.
PORTRAIT = [
    [0,1,2,3,4,5,6], [0,1,3,4,5,2], [0,3,5,2,4,1,6,7],
    [0,1,3,2,5,4], [0,1,3,2,5,4], [0,1,3,2,4,5],
    [0,1,3,4,2,5], [0,1,3,4,5,2], [0,1,3,2,4,5], [2,0,1,3,4,5]
]


def route(start, end, offset=0):
    """Clip connectors to the node bounds and route long links in the gutters."""
    x,y=start
    u,v=end
    dx=1 if u>x else -1
    dy=1 if v>y else -1
    if x==u:
        if abs(y-v) in (232,348):
            side=1 if x<200 else -1
            return f'M{x+96*side} {y} h{12*side} V{v} H{u+99*side}'
        return f'M{x+offset} {y+44*dy} V{v-49*dy}'
    if y==v:
        if abs(x-u)>260:
            return f'M{x} {y+44} v11 H{u} V{v+48}'
        return f'M{x+96*dx} {y+offset} H{u-100*dx}'
    mid=y+dy*56
    if abs(y-v)>175:
        lane=(x+u)//2
        if abs(x-u)>260:
            lane=x+dx*112
        return f'M{x} {y+44*dy} V{mid} H{lane} V{v-dy*55} H{u} V{v-49*dy}'
    return f'M{x} {y+44*dy} V{mid} H{u} V{v-49*dy}'


def render(vid, lesson, narrow=False):
    idx=int(vid[-1])
    if narrow:
        pts=[(108+224*(n%2),76+116*(n//2)) for n in PORTRAIT[idx]]
        w,h=440,((len(pts)+1)//2)*116+32
    else:
        pts=[(124+232*x,91+169*y) for x,y in POSITIONS[idx]]
        w,h=712,504
    buf=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" class="concept-map" data-edition="atlas-4" data-view="{vid}" data-context-layout="concept">']
    buf.append('<defs><marker id="atlas-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#55857c"/></marker></defs>')
    def label(x,y,s,cls):
        buf.append(f'<text x="{x}" y="{y}" class="{cls}" text-anchor="middle">{escape(s)}</text>')
    if narrow:
        buf.append(f'<rect class="zone" x="2" y="2" width="{w-4}" height="{h-4}" rx="16"/>')
        label(w//2,23,HEADINGS[idx][0],'zone-label')
        if idx==0:
            label(332,422,'워커 3대','zone-label')
            label(332,446,'API 복제본','worker-label')
    else:
        for j,title in enumerate(HEADINGS[idx]):
            top=j*338
            buf.append(f'<rect class="zone zone{j}" x="4" y="{top+2}" width="704" height="161" rx="20"/>')
            label(356 if not j else 466,top+28,title,'zone-label')
        if idx==0:
            label(588,81,'상태 조정','zone-label')
            label(588,109,'목표 수 ≠ 준비 수 ?','worker-label')
            for j in range(3):
                label(124+232*j,489,f'WORKER  0{j+1}','worker-label')
            label(124,245,'LAB  /  01','worker-label')
            label(124,271,'웹 앱 클러스터','zone-label')
    for i,(a,b,verb) in enumerate(lesson['edges']):
        shift=12 if idx==1 and (a,b)==(1,2) else -12 if idx==1 and (a,b)==(2,1) else 0
        d=route(pts[a],pts[b],shift)
        traffic=verb in ('접속','호출','연결','전달','조회','저장') and idx in (0,2,5)
        buf.append(f'<g data-edge="{i}" class="wire {"transfer" if traffic else "relation-line"}"><path d="{d}" fill="none"/><title>{escape(verb)}</title></g>')
    for i,n in enumerate(lesson['nodes']):
        x,y=pts[i]
        k=f'{vid}_{i}'
        buf.append(f'<g data-node="{k}" class="station" transform="translate({x} {y})"><rect x="-95" y="-43" width="190" height="86" rx="10"/><rect class="symbol-rail" x="-89" y="-37" width="36" height="74" rx="6"/>')
        buf.append(f'<path d="{ICONS[n["icon"]]}" transform="translate(-83 -24)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/>')
        label(-71,24,str(i+1).zfill(2),'node-no')
        label(20,-7,n['name'],'node-title')
        label(20,23,n['sub'],'node-value')
        buf.append('</g>')
    return ''.join(buf)+'</svg>'


def merge(m, elements, relations, spec):
    m['atlas']=spec
    m['order']=list(spec['meta'])
    parts={v['part'][0]:v['part'] for v in m['views'] if v['id'] in m['order']}
    for vid, lesson in spec['maps'].items():
        meta=spec['meta'][vid]
        keys=[]
        for i,n in enumerate(lesson['nodes']):
            k=f'{vid}_{i}'
            keys.append(k)
            m['elements'][k]=dict(name=n['name'],desc=n['why'],ko=n['sub'],kind='개념',drill=n['to'])
            m['nav'][k]=n['to']
            elements[k]=dict(explanation=n['why'],related=[n['to']])
        edges=[]
        relations[vid]=[]
        for j,(a,b,verb) in enumerate(lesson['edges']):
            src,dst=keys[a],keys[b]
            edges.append([src,dst,verb])
            start,end=lesson['nodes'][a],lesson['nodes'][b]
            relations[vid].append(dict(id=f'{vid}:{j}',source=src,target=dst,label=verb,
                labelKo=f'{start["name"]} → {end["name"]} · {verb}',kind='기능 관계',kindCode='L',
                explanation=start['why']+' '+end['why']))
        m['views'].append(dict(id=vid,scope='개념 지도',title=lesson['title'],summary=lesson['summary'],
            refs=lesson['refs'],nodes=keys,edges=edges,typ='graph',part=parts[str(meta['domain']+1)],
            contextLayout=True,groups=[],chapter=lesson['summary'],check=lesson['quiz']['q'],extra='',
            related=lesson['portals']+[n['to'] for n in lesson['nodes']],svg=render(vid,lesson),compactSvg=render(vid,lesson,True)))

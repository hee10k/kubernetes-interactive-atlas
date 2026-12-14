"""Build per-topic relationship maps shared by the atlas and the book."""
from itertools import permutations
from functools import lru_cache
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

@lru_cache(None)
def positions(n,pairs):
    # Two banks keep every connection in a clear central channel or an outer lane.
    def score(order):
        total=0
        runs=[]
        for i,j in pairs:
            a,b=order[i],order[j]
            gap=abs(a//2-b//2)
            if a%2==b%2:
                total+=5+9*gap
            else:
                total+=gap*3
                l,r=(a,b) if a%2==0 else (b,a)
                total+=sum(9 for x,y in runs if (x-l)*(y-r)<0)
                runs.append((l,r))
        return total
    return min(permutations(range(n)),key=score)

def graph(edges,focus,parts=()):
    names=list(dict.fromkeys(x for a,_,b in edges for x in (a,b)))
    if not (focus in names and set(parts)<=set(names) and 3<=len(names)<=7 and len(edges)>=4):
        raise ValueError((focus,names,edges))
    links=[(names.index(a),v,names.index(b)) for a,v,b in edges]
    if any(a==b or not v for a,v,b in links):raise ValueError(edges)
    order=positions(len(names),tuple((a,b) for a,v,b in links))
    return dict(nodes=names,edges=links,order=order,focus=names.index(focus))

def internal(k,c,s):
    p=c['parts']
    a,verb=c['caller']
    b,out=c['peer']
    edges=[(p[0],verb,a) if c['inputDirection']=='out' else (a,verb,p[0])]
    for j,v in enumerate(s['edges']):
        if k=='AUX-03' and j==0:
            edges.extend([(p[0],v+' 기록',a),(a,'ReplicaSet 변경 통지',p[1])])
        else:
            edges.append((p[0 if k=='AUX-17' else j],v,p[j+1]))
    if k in ('C1-01','C2-02'):
        edges.extend([(p[1],out,b),(p[2],'변경 알림','컨트롤러')])
    elif k=='DYN-08':
        edges.extend([(p[1],out,b),(p[2],'DNS 응답',a)])
    elif k in ('DYN-16','AUX-11','DEP-09'):
        edges.extend([(p[1],'복제 요청',b),(b,'로그 수신 확인',p[1]),(p[2],'합의 결과',a)])
    elif k=='AUX-17':
        edges.extend([(p[1],'시작 시 값 전달',b),(p[2],'파일 제공',b)])
    elif k=='AUX-27':
        edges=[(a,verb,p[0]),(p[0],'객체 요청',b),(p[1],'종료 증거 조회',b),(p[2],'실패 시각 대조',b)]
    elif k=='AUX-29':
        edges.extend([(p[-1],out,b),(p[1],'상태 기록',a)])
    elif k=='AUX-26':
        edges.extend([(p[0],out,b),(p[-1],'계획 출력',a)])
    elif k in ('DYN-09','DEP-13'):
        edges.extend([('클라이언트','접속',p[0]),(p[-1],out,b)])
    else:
        edges.append((p[-1],out,b))
    return graph(edges,p[0],p)

def compile_maps(model):
    result={}
    for line in (ROOT/'content/interactions.txt').read_text(encoding='utf8').splitlines():
        if not line or line.startswith('#'):continue
        k,ctx,run=line.split('|')
        if k in result:raise ValueError(k)
        c=model['chapters'][k]
        s=model['storyboards'][k]
        names={'K':'Kubernetes','A':s['actor'],'B':s['other'],'F':c['unit'],'API':'API 서버',
               'CM':'kube-controller-manager','스케줄러':'kube-scheduler'}
        def parse(raw):
            return [(names.get(a,a),v,names.get(b,b)) for a,v,b in (x.split('>') for x in raw.split(';'))]
        result[k]=[graph(parse(ctx),'Kubernetes'),graph(parse(run),c['unit']),internal(k,c,s)]
    if result.keys()!=model['course'].keys():raise ValueError('Missing interaction maps')
    return result

"""Build per-topic relationship maps shared by the atlas and the book."""
from map_layout import layout
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parents[1]

def graph(edges,focus,parts=()):
    names=list(dict.fromkeys(x for a,_,b in edges for x in (a,b)))
    if not (focus in names and set(parts)<=set(names) and 3<=len(names)<=7 and len(edges)>=4):
        raise ValueError((focus,names,edges))
    links=[(names.index(a),v,names.index(b)) for a,v,b in edges]
    if any(a==b or not v for a,v,b in links):raise ValueError(edges)
    return dict(nodes=names,edges=links,focus=names.index(focus))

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
    traces=json.loads((ROOT/'content/map-traces.json').read_text(encoding='utf8'))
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
        for l,g in enumerate(result[k]):
            layout(g,k,l,c)
            g['trace']=[]
            labels=[' → '.join((g['nodes'][a],verb,g['nodes'][b])) for a,verb,b in g['edges']]
            for i,state in enumerate(c['states']):
                if l<2:
                    g['trace'].append(labels.index(traces[k][state[0]][l]))
                else:
                    part=g['nodes'].index(c['parts'][c['signals'][i]])
                    g['trace'].append(next(j for j,(a,_,b) in enumerate(g['edges']) if a==part or b==part))
            g['trial']=dict(fields=c['fields'],states=c['states'],
                            compare=c['visual']=='comparison' or k in ('DYN-05','AUX-04','C2-03')) if l==0 else None
    if result.keys()!=model['course'].keys():raise ValueError('Missing interaction maps')
    return result

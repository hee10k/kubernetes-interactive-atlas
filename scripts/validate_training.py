"""Validate the independent course and training indexes before bundling."""
from collections import Counter

def check(m,labs):
    chapters,skills,tasks=m['course'],m['skills'],m['tasks']
    def require(ok,context):
        if not ok:
            raise ValueError('Invalid training data: '+str(context))
    for k,v in chapters.items():
        require(v['observe'] and v['proof'] and v['links'],k)
        c=m['chapters'][k]
        require(c['goal'] and len(c['responsibilities'])==len(c['parts']) and all(c['responsibilities']),k)
        require(len(c['signals'])==len(c['states']) and all(0<=i<len(c['parts']) for i in c['signals']),k)
        require(c['primary']=={'C1':'context','C2':'runtime','C3':'inside','DYN':'sequence','AUX':'concept','DEP':'deployment'}[k.split('-')[0]],k)
        require(0<=c['context']<len(m['contexts']),k)
        if 'trace' in c:
            require(len(c['trace'])==len(c['parts']) and all(0<=i<len(c['states']) for i in c['trace']),k)
    require(len(labs)==len({l['view'] for l in labs})==28,'legacy IDs')
    require({l['view'] for l in labs}<=chapters.keys(),'lab owners')
    require(set(skills)=={k+str(n+1) for k,c in zip('AWNST',[8,5,6,3,5]) for n in range(c)},'competencies')
    require(set(tasks)=={f'{k}{n+1:02}' for k,c in [('P',12),('D',30)] for n in range(c)},'exercise IDs')
    for k,t in tasks.items():
        require(t['view'] in chapters and t['skill'] in skills and all(t.values()),k)
    for k,(_,ids,_) in skills.items():
        require(set(ids)<=chapters.keys() and (any(l['view'] in ids for l in labs) or any(t['skill']==k or k in t.get('also',[]) for t in tasks.values())),k)
    require(sum(map(len,m['basics'].values()))==16 and m['basics'].keys()<=chapters.keys(),'foundations')
    require(m['structures'].keys()<=chapters.keys(),'structure owners')
    require({r[0] for group in m['structures'].values() for r in group}=={f'C3-{i+1:02}' for i in range(15)},'component coverage')
    require(len(m['exams'])==3,'exam count')
    for exam in m['exams']:
        scores=Counter()
        for k,p,q,points in exam:
            require(k in skills and p and q and points>0,k)
            scores[k[0]]+=points
        require(scores==dict(zip('AWNST',[25,15,20,10,30])),scores)

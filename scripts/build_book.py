"""Build the offline, independent book from the reviewed chapter sources."""
import json
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parents[1]
def read(p):
    return (root/p).read_text(encoding='utf-8')
def load(key):
    return json.loads(read('content/'+key+'.json'))
def build():
    data={k:load(k) for k in ('chapters','course','storyboards','tasks','skills','cka','exams')}
    units=[]
    for line in read('book/chapters.txt').splitlines():
        if line.startswith('#') or not line.strip():continue
        title,ids,skills,method,intro,body,quiz,options,why,see=line.strip().split('|')
        units.append(dict(title=title,ids=ids.split(),skills=skills.split(),method=method,intro=intro,body=body,
                          quiz=quiz,options=options.split('/'),why=why,see=list(map(int,see.split()))))
    if len(units)!=24:raise ValueError('expected 24 chapters')
    if Counter(k for u in units for k in u['ids'])!=Counter(data['course'].keys()):raise ValueError('topic coverage')
    if set(k for u in units for k in u['skills'])!=set(data['skills']):raise ValueError('skill coverage')
    for i,u in enumerate(units):
        (u['correct'],)=[j for j,x in enumerate(u['options']) if x.startswith('*')]
        u['options']=[x.lstrip('*') for x in u['options']]
        if len(u['options'])!=2 or not all(1<=n<=24 and n!=i+1 for n in u['see']):raise ValueError(u)
        for k in u['ids']:
            c=data['chapters'][k]
            if not (len(c['parts'])==len(c['responsibilities'])==len(data['storyboards'][k]['edges'])+1
                    and len(c['states'])>1 and all(len(a)==1+len(c['fields']) for a in c['states'])
                    and data['course'][k]['links']):raise ValueError(k)
    data['units']=units
    return read('book/page.html').replace('/*CSS*/',read('book/style.css')).replace('/*MODEL*/',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')).replace('/*JS*/',read('book/app.js'))
if __name__=='__main__':
    (root/'book.html').write_text(build(),encoding='utf-8')

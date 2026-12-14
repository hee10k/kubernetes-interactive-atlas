"""Build the offline, independent book from the reviewed chapter sources."""
import json
from interactions import compile_maps
from branding import brand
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
    notes={}
    for row in read('book/fieldnotes.txt').splitlines():
        if not row or row.startswith('#'):continue
        key,spec,mechanism,cmd,output,interpret,check=row.replace('\\n','\n').split('|')
        if key in notes or not all((spec,mechanism,cmd,output,interpret,check)):raise ValueError(key)
        notes[key]=dict(spec=spec,mechanism=mechanism,cmd=cmd,output=output,interpret=interpret,check=check)
    if set(notes)!={u['ids'][0] for u in units}:raise ValueError('Missing field notes')
    for i,u in enumerate(units):
        u['field']=notes[u['ids'][0]]
        (u['correct'],)=[j for j,x in enumerate(u['options']) if x.startswith('*')]
        u['options']=[x.lstrip('*') for x in u['options']]
        if len(u['options'])!=2 or not all(1<=n<=24 and n!=i+1 for n in u['see']):raise ValueError(u)
        for k in u['ids']:
            c=data['chapters'][k]
            if not (len(c['parts'])==len(c['responsibilities'])==len(data['storyboards'][k]['edges'])+1
                    and len(c['states'])>1 and all(len(a)==1+len(c['fields']) for a in c['states'])
                    and data['course'][k]['links']):raise ValueError(k)
    data['units']=units
    data['maps']=compile_maps(data)
    return brand(read('book/page.html')).replace('/*CSS*/',read('book/style.css')+'\n'+read('interactions.css')).replace('/*MODEL*/',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')).replace('/*JS*/',read('interactions.js')+'\n'+read('book/app.js'))
if __name__=='__main__':
    (root/'book.html').write_text(build(),encoding='utf-8')

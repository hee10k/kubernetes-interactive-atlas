"""Check every regenerated drawing, including references outside the chapter order."""
from collections import Counter
from math import dist
from pathlib import Path
import sys, os
from xml.etree import ElementTree as ET
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from redraw import load,render

data=load('data.json')
counts=Counter()
for v,svg in render(data):
    key=v['id']
    counts[v['typ']]+=1
    assert svg==v['svg'],key
    s=ET.fromstring(svg)
    assert s.get('data-view')==key
    if v['typ']=='graph':
        assert [n.get('data-node') for n in s.findall('.//*[@data-node]')]==v['nodes'],key
        points=[]
        for dot in s.findall('.//*[@class="serial"]'):
            p=int(dot.get('cx')),int(dot.get('cy'))
            assert all(dist(p,q)>=26 for q in points),key
            points.append(p)
        assert len(points)==len(v['edges'])==len(s.findall('.//*[@data-index]')),key
    if v['typ']=='deployment':
        ids=[n.get('data-deploy') for n in s.findall('.//*[@data-deploy]')]
        assert len(ids)==len(set(ids)),key
        for i,(_,labels,_) in enumerate(v['layout']):
            for j in range(-1,len(labels)):
                assert any(k.split(':')[:2]==[str(i),str(j)] for k in ids),(key,i,j)
    if v['typ']=='sequence':
        assert len(s.findall('.//*[@data-actor]'))==len(v['participants']),key
    for attr,field in [('edge','edges'),('step','steps')]:
        groups=s.findall(f'.//*[@data-{attr}]')
        assert len(groups)==len(v.get(field,[])),key
        for i,g in enumerate(groups):
            assert int(g.get('data-'+attr))==i and g.find('./*[@class="thread"]') is not None,key
assert counts=={'graph':62,'sequence':20,'deployment':11}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page=browser.new_page(viewport={'width':1440,'height':900},offline=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto((root/'index.html').as_uri())
    issues=page.evaluate("""()=>{
      const issues=[];
      for(const v of M.views){
        go(v.id);
        const svg=world.querySelector('svg[data-edition="atlas-4"]');
        if(!svg||svg.dataset.view!==v.id){issues.push(v.id+' renderer');continue}
        for(const g of svg.querySelectorAll('.plate [data-node],.plate [data-actor],.plate [data-deploy]')){
          const r=g.querySelector('rect')?.getBBox();
          if(!r)continue;
          for(const t of g.querySelectorAll('text:not([class=""])')){
            if(!t.hasAttribute('class'))continue;
            const b=t.getBBox();
            if(b.x<r.x-1||b.x+b.width>r.x+r.width+1||b.y<r.y-1||b.y+b.height>r.y+r.height+1)
                issues.push(v.id+' '+t.textContent);
          }
        }
      }
      return issues;
    }""")
    assert not issues,issues
    assert page.evaluate('M.views.length')==103
    page.evaluate("go('C2-02');mechanisms.reference();fit()")
    page.locator('#world [data-index="2"]').press('Enter')
    assert page.evaluate("selected.type==='edge' && selected.key==='2'")
    assert not errors,errors
    browser.close()
print('103 mounted drawings, geometry, relationship keys and deployment coverage passed')

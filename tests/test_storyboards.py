"""Audit every layer offline, including reverse navigation and per-lesson evidence."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

root=Path(__file__).resolve().parents[1]
url=(root/'index.html').as_uri()
dest=os.getenv('ATLAS_CAPTURE')
if dest: Path(dest).mkdir(parents=True,exist_ok=True)
sizes=[(1440,900),(1024,768),(390,844),(320,640)]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in sizes:
        if os.getenv('ATLAS_WIDTH') and os.getenv('ATLAS_WIDTH')!=str(w):continue
        page=browser.new_page(viewport={'width':w,'height':h},offline=True,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(url)
        ids=page.evaluate('chapters')
        assert len(ids)==57
        for line,owner in enumerate(ids):
            if line%8==0:
                page.goto('about:blank')
                page.goto(url+'#'+owner)
            else:page.evaluate('id=>go(id)',owner)
            page.evaluate("""id=>{
              if(!$('zoom-ladder').querySelector('[aria-current=step]'))throw Error('missing entry '+id);
              chapterScenes.move('context');
            }""",owner)
            for i,name in enumerate(['context','runtime','inside','experiment']):
                page.evaluate("""([id,key])=>{
                  const nav=$('zoom-ladder'),c=M.chapters[id],s=M.storyboards[id];
                  nav.querySelector('[data-open-scene='+key+']').click();
                  const cur=nav.querySelector('[aria-current=step]');
                  if(cur?.dataset.openScene!==key||view.id!==id)throw Error(id+' '+key);
                  const sc=$('chapter-scene');
                  if(!sc.hidden&&sc.scrollWidth>sc.clientWidth+1)throw Error('scene overflow '+id+' '+key);
                  if(document.documentElement.scrollWidth>innerWidth+1)throw Error('width '+id+' '+key);
                  if(key==='inside'&&!sc.hidden){
                    if(sc.querySelectorAll('[data-part]').length!==c.parts.length||s.edges.some(v=>!sc.textContent.includes(v)))throw Error('components '+id);
                  }
                  if(key==='context'&&!document.querySelector('[data-story="'+id+'"]'))throw Error('context '+id);
                  if(key==='experiment'){
                    if(c.primary==='sequence')chapterScenes.experimentView();
                    if(!sc.textContent.includes(c.experiment)||!sc.querySelector('.story-reveal')||!sc.querySelector('.story-sources a'))throw Error('observation '+id);
                    if(!sc.querySelector('.obs,.replicas,.cpu-scale'))throw Error('visual '+id);
                  }
                }""",[owner,name])
                if dest:page.screenshot(path=str(Path(dest)/f'{w}-{line+1:02}-{owner}-L{i+1}.jpg'),quality=76)
            page.evaluate("""id=>{
              const nav=$('zoom-ladder');
              for(const level of ['inside','runtime','context']){
                nav.querySelector('[data-walk="-1"]').click();
                if(nav.querySelector('[aria-current=step]')?.dataset.openScene!==level||view.id!==id)throw Error('reverse '+id+' '+level);
              }
              if(chapters.indexOf(id)>0){
                nav.querySelector('[data-walk="-1"]').click();
                if(view.id!==chapters[chapters.indexOf(id)-1]||!nav.querySelector('[aria-current][data-open-scene=experiment]'))throw Error('previous '+id);
              }
            }""",owner)
        assert not errors,errors[:5]
        page.close()
        print(w,'57 lessons, 228 scenes and reverse links passed',flush=True)
    browser.close()

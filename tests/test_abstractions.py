"""Validate source/merged separation, typed navigation and accessible comparisons."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from build_learning import build,load

spec=load('content/abstractions.json')
base=load('data.json')
labs=load('content/cka.json')
probe=next(l for l in labs if l['view']=='DYN-07')
assert 'kind: Service' in probe['files']['probe-demo.yaml'] and 'conditions.ready' in probe['commands']
assert 'ready=false' in probe['success']
assert build()==(root/'index.html').read_text()==build()
assert sum(1 for l in labs if 'contrast' in l)>=13
assert set(spec['meta'])==set(base['order'])|set(spec['maps'])
assert 'ABS-00' not in base['order']
url=(root/'index.html').as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.getenv('CHROMIUM'))
    errors=[]
    for w,h in [(1440,900),(1024,768),(390,844),(320,640)]:
        page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<720,
                              is_mobile=w<720,reduced_motion='reduce')
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(url)
        page.wait_for_function('window.learning')
        assert page.locator('#motion').get_attribute('aria-pressed')=='false'
        page.locator('#course-next').click()
        assert page.evaluate("view.id")=='DEP-01'
        page.locator('#server-view .unit').last.click()
        page.locator('#container').click()
        assert page.inner_text('#quick').endswith('db:5432')
        assert page.evaluate("study.anchor")=='DEP-01'
        page.locator('#course-next').click()
        assert page.evaluate("view.id")=='DEP-03'
        page.locator('#course-prev').click()
        assert page.evaluate("view.id")=='DEP-01'
        page.goto(url+'#DEP-02')
        page.reload()
        assert page.locator('#container').get_attribute('aria-pressed')=='true'
        page.evaluate("localStorage.setItem('atlas-read',JSON.stringify(['DEP-02']))")
        page.goto('about:blank')
        page.goto(url)
        assert page.inner_text('#progress')=='1/57'
        result=page.evaluate("""() => {
          const issues=[];
          if(view.id!=='C1-01'||chapters.length!==57||$('nav').querySelectorAll('details').length!==8)issues.push('start');
          for(const t of M.topics){
            go('learn-'+t.key+'-1');
            const anchor=study.anchor;
            for(const n of [1,4,2,3]){
              $('zoom-ladder').querySelector('[data-level="'+n+'"]').click();
              const target=['SYS',...M.paths[t.key]][n-1];
              if(view.id!==target||study.anchor!==anchor||location.hash.split('/')[0]!=='#'+target)issues.push(t.key+' wrong stage '+n);
              if(!world.querySelector('svg')||!$('detail-content').innerText.trim()&&!$('detail-content').textContent.trim())issues.push(view.id+' content');
              if(document.documentElement.scrollWidth>innerWidth+1)issues.push(view.id+' overflow');
            }
          }
          for(const id of M.order){
            go(id);
            const m=M.atlas.meta[id];
            const depth=study.state().path.indexOf(id);
            if(M.chapters[chapterId(id)]){
              if(!$('zoom-ladder').querySelector('[data-open-scene="context"]')||!$('layers').hidden)issues.push(id+' chapter');
            }else if(!$('lesson-tools').querySelector('[data-go]'))issues.push(id+' level');
            if(document.documentElement.scrollWidth>innerWidth+1||(serverView(id)?$('server-view'):canvas).clientHeight<90)issues.push(id+' overflow');
            for(const [child,info] of Object.entries(M.atlas.meta)){
              if(info.parent===id&&!$('detail-content').querySelector('[data-go="'+child+'"]'))issues.push(id+' missing child '+child);
            }
            const buttons=$('scenario-bar').querySelectorAll('[data-scene]');
            for(const b of buttons){
              b.click();
              if(!$('scene-text').textContent||b.getAttribute('aria-pressed')!=='true')issues.push(id+' scenario');
              if(world.querySelector('.signal,.pulse'))issues.push(id+' reduced motion');
              for(const g of world.querySelectorAll('.station')){
                const a=g.querySelector('rect').getBoundingClientRect();
                for(const t of g.querySelectorAll('.node-title,.node-value')){
                  const r=t.getBoundingClientRect();
                  if(r.left<a.left-1||r.right>a.right+1||r.top<a.top-1||r.bottom>a.bottom+1) issues.push(id+' clipped '+t.textContent);
                }
              }
            }
            if(m.parent){
              parent();
              if(M.chapters[chapterId(id)]){
                const prior={runtime:'context',inside:'runtime',sequence:'inside',deployment:'context',concept:'context',context:'context'}[M.chapters[chapterId(id)].primary];
                if(view.id!==id||$('zoom-ladder').querySelector('[aria-current]')?.dataset.openScene!==prior)issues.push(id+' wrong zoom');
              }else if(view.id!==(depth===1?'C1-01':depth>0?study.state().path[depth-1]:m.parent))issues.push(id+' wrong parent');
            }
          }
          return issues;
        }""")
        assert not result,(w,result[:15])
        page.close()
        print(w,h,'16 topics × 4 levels and 68 references checked')
    page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(url)
    page.evaluate("go('DEP-02')")
    page.locator('#star').click()
    page.locator('#readmark').click()
    assert page.inner_text('#progress')=='1/57'
    page.locator('#direct').click()
    assert page.locator('#readmark').get_attribute('aria-pressed')=='true'
    page.locator('#bookmarks').click()
    page.locator('#modal-body [data-go=DEP-02]').click()
    assert page.evaluate('view.id')=='DEP-02'
    page.evaluate("go('AUX-17')")
    page.locator('.cka-lab > summary').click()
    page.locator('.cka-sim select[data-sim-field="0"]').select_option('stringData (적용 시 자동 base64 변환)')
    page.locator('[data-cka-sim="AUX-17"]').click()
    output=page.inner_text('.cka-sim-out')
    page.locator('#zoom-ladder [data-open-scene=context]').click()
    page.locator('#zoom-ladder [data-open-scene=inside]').click()
    page.locator('.ch-heading button').click()
    assert page.locator('.cka-lab[open]').count()==1
    assert page.inner_text('.cka-sim-out')==output and output.strip()
    page.locator('#by-level').click()
    page.locator('#nav [data-go=DYN-08]').click()
    page.locator('[data-lab-view]').click()
    page.reload()
    assert page.evaluate('view.id')=='DYN-08'
    assert page.locator('.ch-matrix').is_visible() and 'NXDOMAIN' in page.inner_text('.ch-matrix')
    page.locator('#zoom-ladder [data-open-scene=context]').click()
    page.go_back()
    page.wait_for_function("view.id==='DYN-08'")
    page.evaluate("go('ABS-00')")
    page.locator('#by-level').click()
    assert page.locator('#nav .topic-item').count()==16
    page.locator('#by-part').click()
    assert page.locator('#nav .navitem').count()==57
    page.locator('#scenario-bar [data-scene="1"]').click()
    assert '준비 2' in page.locator('#world').text_content()
    page.locator('#replace-pod').click()
    assert 'Pod D' in page.locator('#world').text_content()
    page.locator('#replace-pod').click()
    assert '준비 3' in page.locator('#world').text_content()
    page.evaluate("go('DYN-09');setStep(3);zoom(1.3)")
    page.locator('#zoom-ladder [data-open-scene=context]').click()
    page.locator('#zoom-ladder [data-open-scene=runtime]').click()
    assert page.evaluate('study.anchor')=='DYN-09'
    page.locator('.ch-heading button').click()
    assert page.evaluate('view.id')=='DYN-09'
    assert page.evaluate('step')==3
    page.go_back()
    page.go_back()
    page.wait_for_function("location.hash==='#DYN-09/scene/context/0'")
    assert page.evaluate('[view.id,step]')==['DYN-09',3]
    page.keyboard.press('Alt+ArrowUp')
    assert page.evaluate("view.id")=="DYN-09"
    assert page.locator('#zoom-ladder [data-open-scene=context]').get_attribute('aria-current')=='step'
    page.evaluate("go('C1-01')")
    page.locator('#detail-content [data-go="DEP-13"]').first.click()
    page.locator('#detail-content [data-go="C3-13"]').first.click()
    assert page.evaluate('view.id')=='C3-13'
    page.evaluate("go('ABS-05')")
    page.locator('#motion').click()
    assert page.locator('#world .signal').count()==1
    page.locator('#motion').click()
    assert page.locator('#world .signal').count()==0
    page.locator('#scenario-bar [data-scene="3"]').click()
    page.locator('#detail-content [data-go=ABS-07]').first.click()
    page.go_back()
    page.wait_for_function("view.id==='ABS-05'")
    assert 'ready=false' in page.locator('#scene-text').inner_text()
    assert not errors,errors[:3]
    browser.close()
    print('Navigation, keyboard, reduced motion, observations and restoration passed.')

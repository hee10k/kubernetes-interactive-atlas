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
        result=page.evaluate("""() => {
          const issues=[];
          if(view.id!=='learn-platform-1'||document.querySelectorAll('.topic-item').length!==16)issues.push('start');
          for(const t of M.topics){
            go(t.refs[0]);
            for(const n of [1,4,2,3]){
              $('zoom-ladder').querySelector('[data-level="'+n+'"]').click();
              if(view.topic!==t||view.level!==n||location.hash!=='#learn-'+t.key+'-'+n)issues.push(t.key+' wrong stage');
              if($('subtitle').innerText!==t.levels[n-1].summary||!$('detail-content').textContent.includes(t.levels[n-1].detail))issues.push(view.id+' lesson');
              if($('subtitle').scrollHeight>$('subtitle').clientHeight+1||document.documentElement.scrollWidth>innerWidth+1)issues.push(view.id+' overflow');
              if(n===2){
                $('scenario-bar').lastElementChild.click();
                if($('subtitle').innerText!==t.contrast.summary||!world.textContent.includes(t.contrast.nodes[2][1]))issues.push(t.key+' contrast');
                $('scenario-bar').firstElementChild.click();
              }
              if(world.querySelectorAll('[data-node]').length!==3)issues.push(view.id+' diagram');
              for(const text of world.querySelectorAll('text')){
                const cap=text.classList.contains('observation')?(size.w===440?163:390):
                  text.classList.contains('action')?164:(n===4&&size.w===440?184:216);
                if(text.getComputedTextLength()>cap)issues.push(view.id+' '+text.textContent);
              }
            }
          }
          for(const id of M.order){
            go(id);
            const m=M.atlas.meta[id];
            if($('parent').disabled!==!m.parent)issues.push(id+' parent');
            if($('zoom-ladder').querySelector('[aria-current]')||$('zoom-ladder').querySelectorAll('[data-level]').length!==4)issues.push(id+' level');
            if(document.documentElement.scrollWidth>innerWidth+1||canvas.clientHeight<90)issues.push(id+' overflow');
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
              if(view.id!==m.parent)issues.push(id+' wrong parent');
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
    page.locator('[data-go=learn-dns-1]').click()
    page.locator('[data-level="4"]').click()
    page.reload()
    assert page.evaluate('view.id')=='learn-dns-4'
    page.locator('[data-level="1"]').click()
    page.go_back()
    page.wait_for_function("view.id==='learn-dns-4'")
    page.evaluate("go('ABS-00')")
    page.locator('#by-level').click()
    assert page.locator('#nav details').count()==16
    assert page.locator('#nav .navitem').count()==68
    page.locator('#scenario-bar [data-scene="1"]').click()
    assert '준비 2' in page.locator('#world').text_content()
    page.locator('#replace-pod').click()
    assert 'Pod D' in page.locator('#world').text_content()
    page.locator('#replace-pod').click()
    assert '준비 3' in page.locator('#world').text_content()
    page.evaluate("go('DYN-09');setStep(3);zoom(1.3)")
    page.locator('[data-level="2"]').click()
    assert page.evaluate('view.id')=='learn-service-2'
    page.locator('[data-level="4"]').click()
    assert page.evaluate('view.id')=='learn-service-4'
    page.go_back()
    page.go_back()
    page.wait_for_function("view.id==='DYN-09'")
    assert page.evaluate('[view.id,step]')==['DYN-09',3]
    page.keyboard.press('Alt+ArrowUp')
    assert page.evaluate('view.id')=='C2-04'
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

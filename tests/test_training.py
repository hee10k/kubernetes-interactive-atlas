"""Offline keyboard, practice routes, fault variants, and timed self-assessment."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (root/'index.html').as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    errors=[]
    for width,height in [(1440,900),(1024,768),(390,844),(320,640)]:
        page=browser.new_page(offline=True,viewport=dict(width=width,height=height))
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(5500)
        page.goto(url+'#SYS')
        assert page.evaluate('view.id')=='C1-01'
        assert '최종 사용자' in page.inner_text('#platform-map')
        page.locator('#zoom-ladder [data-open-scene=experiment]').click()
        page.locator('[data-case="1"]').first.click()
        assert '준비 중' in page.inner_text('.replicas')
        page.locator('#training-open').click()
        assert page.locator('.train-list button').count()==70
        assert page.evaluate("$('training').scrollWidth<=$('training').clientWidth+1")
        page.select_option('#training-filter','W5')
        page.locator('[data-key=D29]').click()
        assert 'bleu' not in page.inner_text('#training')
        page.locator('#training summary').nth(1).click()
        assert 'bleu' in page.inner_text('#training')
        page.select_option('#training-status','review')
        page.locator('[data-op=retry]').click()
        assert 'D30' in page.inner_text('#training')
        page.locator('[data-op=mechanism]').click()
        assert page.evaluate('view.id')=='AUX-20'
        page.locator('#lesson-tools [data-training]').click()
        page.select_option('#training-filter','review')
        assert page.locator('.train-list button').count()==1
        page.locator('[data-op=tests]').click()
        page.locator('[data-op=start]').first.click()
        page.locator('[data-item="0"]').check()
        page.reload()
        assert page.locator('#training').is_visible()
        assert page.locator('[data-item="0"]').is_checked()
        assert not page.locator('[data-op=tests]').count()
        page.evaluate("const active=readStore('active-exam',null);active.end=Date.now()-1;save('active-exam',active)")
        page.reload()
        assert page.locator('#training').is_visible()
        assert '15 / 100' in page.inner_text('#training')
        page.keyboard.press('Escape')
        assert not page.locator('#training').is_visible()
        page.evaluate("go('DEP-09');chapterScenes.move('compare')")
        page.locator('[data-model=layout][data-value="4"]').click()
        page.locator('[data-model=down][data-value="2"]').click()
        assert '3 / 3 응답' in page.inner_text('#chapter-scene')
        page.locator('[data-model=etcd][data-value="2"]').click()
        assert '1 / 3 응답' in page.inner_text('#chapter-scene')
        page.evaluate("go('DYN-11');chapterScenes.experimentView()")
        page.locator('[data-model=route][data-value="2"]').click()
        page.locator('[data-model=hop][data-value="3"]').click()
        assert '4789' in page.inner_text('#chapter-scene')
        page.evaluate("go('AUX-12');chapterScenes.move('experiment')")
        page.locator('#cpu-demand').fill('900')
        assert page.inner_text('#cpu-out').count('탈락')==2
        page.evaluate("go('AUX-22');chapterScenes.move('experiment')")
        page.locator('[data-case="1"]').first.click()
        page.locator('[data-model=port][data-value="1"]').click()
        assert '수신 규칙 불일치' in page.inner_text('#chapter-scene')
        page.evaluate("go('DYN-05');chapterScenes.move('inside')")
        page.locator('#chapter-scene summary').filter(has_text='전체 내부 구조').click()
        assert page.locator('.structure-scroll svg').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        page.locator('[data-part="1"]').click()
        assert '900m' in page.inner_text('#chapter-scene')
        assert page.locator('[data-case="2"]').get_attribute('aria-pressed')=='true'
        if width==1440:
            page.locator('#training-open').click()
            result=page.evaluate('''()=>{
              const box=$('training');
              const taskKeys=[...box.querySelectorAll('.train-list button')].map(b=>b.dataset.key);
              for(const key of taskKeys){
                box.querySelector('[data-key="'+key+'"]').click();
                if(!box.querySelector('#training-status')||!box.querySelector('[data-op=mechanism]'))throw Error(key);
                box.querySelector('[data-op=list]').click()
              }
              box.querySelector('[data-op=skills]').click();
              return [taskKeys.length,box.querySelectorAll('[data-op=filter]').length];
            }''')
            assert result==[70,27]
        print(width,'training passed',flush=True)
        page.close()
    assert not errors,errors[:3]
    browser.close()

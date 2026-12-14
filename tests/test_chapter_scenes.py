"""Exercise every chapter locally without a network connection."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = (Path(__file__).resolve().parents[1] / "index.html").as_uri()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    errors = []
    for width, height in [(1440,900),(1024,768),(390,844),(320,640)]:
        page = browser.new_page(viewport=dict(width=width,height=height),reduced_motion='reduce',offline=True)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(4000)
        page.goto(url+'#DEP-03')
        page.wait_for_function('window.chapterScenes')
        if width in (320,1024):
            page.evaluate("document.body.classList.add('dark')")
        page.evaluate("zoom(1.25)")
        start=page.evaluate('[study.anchor,pos.z,$("progress").innerText]')
        page.locator('#lesson-tools [data-open-scene=compare]').click()
        page.locator('[data-case="1"]').click()
        assert 'api:8080' in page.inner_text('#chapter-scene')
        page.locator('.ch-heading button').click()
        page.wait_for_timeout(100)
        assert page.evaluate('[study.anchor,pos.z,$("progress").innerText]')==start
        page.locator('#course-next').click()
        assert page.evaluate('view.id')=='C2-01'
        result=page.evaluate("""()=>{
          let seen=0, cases=0;
          for(const id of chapters){
            go(id);
            const p=$('chapter-scene'), c=M.chapters[id], next=$('course-next').title;
            const check=(stage)=>{
              const native=(stage==='context'&&c.primary==='context') || (stage==='experiment'&&c.primary==='sequence');
              if(study.anchor!==id||view.id!==id||p.hidden!==native||(!native&&p.clientHeight<100)||
                 $('course-next').title!==next||p.scrollWidth>p.clientWidth+1||
                 document.documentElement.scrollWidth>innerWidth+1)throw Error(id+' '+stage);
            };
            $('zoom-ladder').querySelector('[data-open-scene=context]').click();
            check('context');
            if(!(p.hidden?$('platform-map'):p).innerText.includes('Kubernetes'))throw Error(id+' system');
            for(const stage of ['runtime','inside','experiment']){
              document.querySelector('#zoom-ladder [data-open-scene='+stage+']').click();
              check(stage);
              if(stage==='inside'&&!p.hidden&&c.parts.some(x=>!p.textContent.includes(x)))throw Error(id+' parts');
            }
            if(c.primary==='sequence')$('lesson-tools').querySelector('[data-lab-view]').click();
            if(p.querySelector('[data-cycle=play]'))throw Error(id+' reduced motion');
            c.states.forEach((row,i)=>{
              p.querySelector('[data-case="'+i+'"]').click();
              const values=[...p.querySelectorAll('.causal>div:last-child b')].map(s=>s.textContent);
              if(JSON.stringify(values)!==JSON.stringify(row.slice(1)))throw Error(id+' case '+i);
              if(id==='C2-01'&&!p.querySelector('.replicas').innerText.includes(['Pod C','손실','Pod D','준비됨'][i]))throw Error('replica transition '+i);
              check(i);cases++;
            });
            p.querySelector('.ch-heading button').click();
            if(!p.hidden||location.hash.includes('/scene/'))throw Error(id+' return');
            seen++;
          }
          return {seen,cases}
        }""")
        print(width,result,flush=True)
        assert result['seen']==57
        page.goto(url+'#AUX-22/scene/experiment/1')
        page.reload()
        assert page.locator('[data-case="1"]').get_attribute('aria-pressed')=='true'
        assert '차단' in page.inner_text('.causal>div:last-child')
        page.locator('.ch-heading button').click()
        assert page.evaluate('study.anchor')=='AUX-22'
        page.close()
    assert not errors,errors[:5]
    browser.close()

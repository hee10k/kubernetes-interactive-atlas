"""Exercise map observations, nested focus, both Service cases and return."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    errors=[]
    for width in (1440,320):
        page=browser.new_page(viewport=dict(width=width,height=900),offline=True,reduced_motion='reduce')
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(5000)
        url=(root/'atlas.html').as_uri()
        page.goto(url+'#AUX-04')
        page.locator('#zoom-ladder [data-open-scene=context]').click()
        scene=page.locator('#chapter-scene')
        scene.locator('[data-repair]').click()
        scene.locator('[data-at="1"]').click()
        for level in range(3):
            assert scene.locator('.rm-view').get_attribute('data-depth')==str(level)
            assert '0개' in scene.locator('.rm-values').inner_text()
            assert scene.locator('.rm-failure').count()==2
            assert scene.locator('.rm-canvas').evaluate('f=>f.scrollWidth<=f.clientWidth+1')
            scene.locator('.rm-heading [data-expand]').click()
        assert '대상 복구' in scene.locator('.rm-repair').inner_text()
        scene.locator('[data-at="2"]').click()
        assert '미검증' in scene.locator('.rm-values').inner_text()
        scene.locator('[data-at="3"]').click()
        assert '200' in scene.locator('.rm-values').inner_text()
        page.go_back()
        page.wait_for_selector('#chapter-scene .rm-view[data-depth="2"]')
        assert '0개' in scene.locator('.rm-values').inner_text()
        scene.locator('[data-repair]').click()
        assert scene.locator('[data-at]').count()==3
        assert '10.96.0.100' in scene.locator('.rm-values').inner_text()
        page.goto((root/'book.html').as_uri()+'#read=84')
        page.locator('[data-observe="2"]').click()
        assert '미검증' in page.locator('.rm-delta').inner_text()
        assert not errors,errors
        print(width,'paired Service cases and history passed',flush=True)
        page.close()
    page=browser.new_page(offline=True,reduced_motion='reduce')
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    n=page.evaluate("""()=>{
      let total=0
      for(const k of chapters){
        go(k)
        for(const [l,name] of ['context','runtime','inside'].entries()){
          chapterScenes.move(name)
          const host=(k==='C1-01'&&!l?$('platform-map'):$('chapter-scene')).querySelector('.rm-view')
          const g=M.maps[k][l]
          const buttons=host.querySelectorAll('[data-at]')
          if(buttons.length!==g.trace.length)throw Error(k)
          buttons.forEach((button,i)=>{
            button.click()
            const fields=Array.from(host.querySelectorAll('.rm-delta b'),v=>v.textContent)
            const expected=M.chapters[k].states[i].slice(1)
            if(fields.length!==expected.length||fields.some((v,j)=>!v.endsWith(expected[j])))throw Error(k+' '+l+' '+i)
            if(!host.querySelector('svg [data-rel="'+g.trace[i]+'"].rm-lit'))throw Error('trace '+k+' '+i)
            total++
          })
        }
      }
      return total
    }""")
    assert n==555 and not errors,(n,errors[:3])
    print(n,'structural map observations passed')
    browser.close()

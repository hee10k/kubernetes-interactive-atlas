"""Check both named pages, legacy entry and header links without browser history."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
assert (root/'index.html').read_bytes()==(root/'atlas.html').read_bytes()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    for width,height in [(320,640),(390,844),(720,800),(768,1024),(1024,768),(1440,900)]:
        page=browser.new_page(viewport=dict(width=width,height=height),offline=True)
        page.set_default_timeout(5000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto((root/'book.html').as_uri()+'#read=29')
        for name in ['atlas.html','book.html','atlas.html']:
            assert page.evaluate("""async () => {
              await document.fonts.ready
              const icon = new Image()
              icon.src = document.querySelector('link[rel="icon"]').href
              await icon.decode()
              return icon.src.startsWith('data:image/svg+xml') &&
                [...document.fonts].some(f => f.family==='Pretendard' && f.status==='loaded') &&
                [...document.querySelectorAll('body,button,input,svg text,pre')].every(
                  el => getComputedStyle(el).fontFamily.startsWith('Pretendard'))
            }"""), (width, page.url)
            header=page.locator('header').first
            assert header.evaluate('h=>h.scrollWidth<=h.clientWidth'),(width,page.url)
            link=header.locator('a[href="'+name+'"]')
            assert link.is_visible()
            link.click()
            page.wait_for_url('**/'+name+'*')
        page.goto((root/'atlas.html').as_uri()+'#DEP-03')
        assert page.evaluate('view.id')=='DEP-03'
        assert not errors,errors
        print(width,'passed',flush=True)
        page.close()
    browser.close()

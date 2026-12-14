"""Standalone design preview, no network or cluster required."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/'docs/atlas-book-map-preview.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    for w,h in ((1440,900),(1024,768),(390,844),(320,640)):
        page=browser.new_page(viewport={'width':w,'height':h},offline=True)
        page.set_default_timeout(2500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        for i in range(12):
            if i:page.click('#next')
            assert page.evaluate('order.indexOf(reading)*4+read')==i, (i,errors)
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth && book===reading && map===read')
            if i%4==3:
                for _ in range(page.evaluate('stages.length-1')):
                    page.locator('#events button').filter(has_text='다음').click()
                if i==11:
                    assert '<none>' in page.locator('svg').text_content()
                    page.get_by_text('라벨 불일치',exact=True).click()
                    assert 'selector' in page.locator('#feedback').inner_text()
        for i in range(11):
            page.click('#prev')
        page.click('#toc')
        page.locator('#list button').nth(5).click()
        page.click('#plus')
        page.click('g[data-i="0"]')
        page.click('aside .solid')
        page.click('aside .solid')
        page.click('[data-related="22"]')
        page.click('[data-related="1"]')
        assert page.evaluate('reading===8 && read===1 && book===1')
        page.click('#return')
        assert page.evaluate('book===8 && map===1 && box[2]===544')
        page.click('#next')
        assert page.evaluate('map===2 && read===2 && book===8')
        assert not errors,errors
        print(w,'passed')
        page.close()
    browser.close()

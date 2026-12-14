"""Exercise every relationship in both offline readers."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    errors = []
    totals = []
    for reader in ('atlas', 'book'):
        page = browser.new_page(offline=True, reduced_motion='reduce')
        page.on('pageerror', lambda err: errors.append(str(err)))
        count = [0, 0, 0]
        for start in range(0, 57, 10):
            page.goto('about:blank')
            page.goto((root / (reader + '.html')).as_uri())
            batch = page.evaluate("""([book,start])=>{
              const maps=book?D.maps:M.maps, keys=Object.keys(maps), n=[0,0,0]
              if(keys.length!==57)throw Error('chapter coverage')
              for(const k of keys.slice(start,start+10)){
                if(!book)go(k)
                for(const [l,name] of ['context','runtime','inside'].entries()){
                  if(book)explore(k,l)
                  else chapterScenes.move(name)
                  const host=book?document.querySelector('main'):
                    document.querySelector((!l&&k==='C1-01'?'#platform-map':'#chapter-scene')+' .rm-view')
                  const list=(book?side:host).querySelectorAll('button[data-rel]')
                  const g=maps[k][l], key=k+' '+name
                  if(!host.getClientRects().length||list.length!==g.edges.length||list.length<2)throw Error(key)
                  const points=[]
                  for(const dot of host.querySelectorAll('circle')){
                    const x=dot.cx.baseVal.value,y=dot.cy.baseVal.value
                    if(x<11||x>709||points.some(([a,b])=>Math.hypot(a-x,b-y)<22))throw Error('badge '+key)
                    points.push([x,y])
                  }
                  list.forEach((button,i)=>{
                    button.click()
                    const [a,v,b]=g.edges[i]
                    const active=Array.from(host.querySelectorAll('[data-rnode].rm-lit'),e=>+e.dataset.rnode)
                    const note=book?document.querySelector('#edge-note'):host.querySelector('.rm-read')
                    if(active.length!==2||!active.includes(a)||!active.includes(b)||!note.textContent.includes(v)
                        ||host.querySelector('.rm-token'))throw Error(key+' '+v)
                    n[l]++
                  })
                  if(book)restore(true)
                }
              }
              return n
            }""", [reader == 'book', start])
            count = [x+y for x,y in zip(count,batch)]
        print(reader, count)
        totals.append(count)
        page.close()
    assert totals[0] == totals[1] and not errors, errors[:3]
    browser.close()

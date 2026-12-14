"""Test every chapter, reference, diagram and state in the self-contained book."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from build_book import build
assert (root/'book.html').read_text()==build()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    for width,height in [(1440,900),(1024,768),(390,844),(320,640)]:
        if os.getenv("BOOK_WIDTH") and int(os.environ["BOOK_WIDTH"])!=width: continue
        page=browser.new_page(viewport={'width':width,'height':height},offline=True,reduced_motion='reduce')
        page.set_default_timeout(3500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto((root/'book.html').as_uri())
        result=page.evaluate("""()=>{
          const check=(ok,why)=>{if(!ok)throw Error(state.k+' L'+state.l+' '+why)}
          let frames=0,diagrams=0,controls=0
          const issues=[]
          function inspect(){
            check(svg.childElementCount&&side.querySelector('h1')&&side.querySelector('a'),'content')
            check(document.documentElement.scrollWidth<=innerWidth,'overflow')
            for(const el of [document.querySelector('header'),document.querySelector('footer'),document.querySelector('nav'),document.querySelector('#clock'),side]){
              if(el.scrollWidth>el.clientWidth+1)issues.push([state.k,state.l,el.tagName,el.scrollWidth,el.clientWidth])
            }
            for(const t of svg.querySelectorAll('text')){
              const b=t.getBBox()
              if(b.x<0||b.x+b.width>720||b.y<0||b.y+b.height>500)issues.push([state.k,t.textContent])
            }
          }
          for(let i=0;i<96;i++){
            check(state.r===i&&state.l===i%4&&state.k===mainKey(i),'reading order')
            inspect()
            if(i%4===3){
              check(side.querySelectorAll('[data-answer]').length===2,'quiz')
              if(state.k==='AUX-04')tick(3)
              side.querySelectorAll('[data-answer]')[units[chapter()].correct].click()
              check(progress.solved.includes(chapter()),'exercise')
            }
            if(i<95)$('#next').click()
          }
          for(let i=94;i>=0;i--){$('#prev').click();check(state.r===i,'reverse order')}
          for(const k of Object.keys(D.chapters)){
            for(let l=0;l<4;l++){
              explore(k,l)
              inspect();diagrams++
              if(l===3){
                D.chapters[k].states.forEach((row,i)=>{tick(i);inspect();frames++})
              }else{
                check(cards.length>=3,'not enough actors')
                for(let j=0;j<cards.length;j++){
                  pick(j);check(side.querySelector('h1').textContent===cards[j].name,'selection');restore(false);controls++
                }
              }
              restore(true);check(state.r===0&&state.k==='C1-01','return')
            }
          }
          return {frames,diagrams,controls,issues:issues.slice(0,6)}
        }""")
        print(width,result,flush=True)
        assert result['diagrams']==228 and not result['issues']
        page.click('#toc')
        page.fill('#find','복제본')
        page.locator('#list [data-read="28"]').click()
        page.click('#next')
        page.click('#plus')
        page.locator('svg [data-rnode][aria-label^="kube-controller-manager"]').click()
        page.locator('aside .primary').first.click()
        page.click('aside [data-map="6"]')
        page.click('#back')
        assert page.evaluate("state.r===29&&state.k==='AUX-03'&&state.box[2]===576")
        page.click('#next')
        assert page.evaluate('state.r===30&&state.l===2')
        page.go_back()
        assert page.evaluate('state.r===29')
        page.reload()
        assert page.evaluate('state.r===29')
        page.evaluate("go(31);tick(3)")
        page.click('aside [data-answer="1"]')
        page.reload()
        assert page.evaluate('progress.solved.includes(7)&&state.answer===1&&state.i===3')
        assert not errors,errors[:3]
        page.close()
    browser.close()

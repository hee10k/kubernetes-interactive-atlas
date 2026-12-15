"""Exercise the persistent route with visible UI controls in both directions."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

url=(Path(__file__).resolve().parents[1]/'index.html').as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    errors=[]
    for w,h in [(1440,900),(320,640)]:
        page=browser.new_page(viewport=dict(width=w,height=h),offline=True)
        page.set_default_timeout(5000)
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(url)
        # Each segment starts with a real deep link so the browser's history
        # write-rate limit doesn't interfere with the accelerated walkthrough.
        order=page.evaluate("chapters")
        for first in range(0,57,10):
            page.goto('about:blank')
            page.goto(url+'#'+order[first])
            page.evaluate("""first=>{
              const stages=['context','runtime','inside','experiment'];
              const nav=$('zoom-ladder');nav.querySelector('[data-open-scene=context]').click();
              for(const id of chapters.slice(first,first+10)){
                for(const name of stages){
                  const current=nav.querySelector('[aria-current]');
                  if(view.id!==id||study.anchor!==id||!current||current.dataset.openScene!==name)throw Error(id+' '+name+' '+location.hash);
                  if($('nav').querySelector('[aria-current=page]')?.dataset.go!==id)throw Error('sidebar '+id);
                  if(nav.querySelectorAll('[data-open-scene]').length!==4)throw Error('missing stage '+id);
                  for(const b of nav.querySelectorAll('button')){
                    const r=b.getBoundingClientRect();
                    if(!r.width||r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight)throw Error('hidden '+id+' '+name+' '+b.innerText);
                  }
                  const c=M.chapters[id];
                  if(name==='context'){
                    const context=id==='C1-01'?$('platform-map'):$('chapter-scene');
                    const story=M.storyboards[id];
                    const roles=['C1-01','C2-01'].includes(id)?['개발자','운영자','최종 사용자','이미지 저장소','Kubernetes','CI/CD']:[story.actor,story.action,story.service,story.other,story.interaction,'Kubernetes'];
                    for(const label of roles)if(!context.innerText.includes(label))throw Error(id+' '+label);
                    if(/kubelet|kube-controller|etcd|Pod |replicas:/.test(context.innerText))throw Error(id+' L1 exposes internals');
                  }
                  if(((name==='context'&&c.primary==='context')||(name==='experiment'&&c.primary==='sequence'))&&!$('chapter-scene').hidden)throw Error('duplicate primary '+id);
                  if(name==='runtime'||name==='inside'){
                    const layers=$('chapter-scene').querySelectorAll('.rm-view[data-story="'+id+'"]')
                    if(layers.length!==1||layers[0].dataset.depth!==(name==='runtime'?'1':'2'))throw Error('missing relationships '+id)
                  }
                  const next=nav.querySelector('[data-walk="1"]');
                  const last=id===chapters.at(-1)&&name==='experiment';
                  if(next.disabled!==last)throw Error('end '+id);
                  next.click();
                }
              }
            }""",first)
        page.goto('about:blank')
        page.goto(url+'#DYN-05')
        page.locator('[data-open-scene="inside"]').first.click()
        page.locator('[data-part="1"]').click()
        assert '900m' in page.inner_text('.causal')
        page.locator('#zoom-ladder [data-walk="1"]').click()
        assert page.evaluate('view.id')=='C2-03'
        page.locator('#zoom-ladder [data-walk="-1"]').click()
        assert page.evaluate('view.id')=='DYN-05'
        assert page.locator('#player').is_visible()
        page.locator('[data-lab-view]').click()
        assert '900m' in page.inner_text('.causal')
        # Independent CPU request values cannot be played as successive events.
        assert not page.locator('[data-cycle=play]').count()
        page.evaluate("go('C2-01');chapterScenes.experimentView()")
        page.locator('[data-cycle=play]').click()
        page.locator('#motion').click()
        assert not page.locator('[data-cycle=play]').count()
        assert page.evaluate("$('chapter-scene').getAnimations({subtree:true}).length")==0
        page.locator('#motion').click()
        assert page.locator('[data-cycle=play]').is_visible()
        page.locator('#zoom-ladder [data-open-scene="runtime"]').click()
        page.locator('#chapter-scene button[data-rel="1"]').click()
        assert page.locator('#chapter-scene .rm-token').count()==1
        assert page.locator('#chapter-scene [data-rnode].rm-lit').count()==2
        page.go_back()
        assert page.locator('.causal').is_visible()
        page.close()
        print(w,'228 C4 stages, cross-chapter return and motion toggle passed',flush=True)
    assert not errors,errors[:4]
    browser.close()

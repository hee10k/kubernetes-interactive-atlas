from pathlib import Path
import json
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width":1440,"height":960})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((root/"index.html").as_uri())
    page.wait_for_function("window.atlasV2 && window.atlasV2.version === 2")
    assert page.evaluate("window.atlasV2.coverage") == 431
    assert page.evaluate("window.atlasV2.lessonCount") == 10
    if page.locator("#modal").evaluate("(e)=>e.open"):
        page.locator("#modal-close").click()
    page.locator("#l2-course").click()
    page.locator('[data-l2-lesson="0"]').click()
    assert page.locator("#modal-body").inner_text()
    page.locator("[data-l2-answer]").first.click()
    assert page.locator(".l2-feedback").count()==1
    page.locator("#modal-close").click()
    result=page.evaluate("""() => {
        const r=JSON.parse(document.getElementById('relationship-data').textContent).records;
        let counts={views:0,edges:0,steps:0,nodes:0};
        for(const v of M.views){
            go(v.id); counts.views++;
            if(!document.querySelector('#world svg'))throw Error(v.id+' missing svg');
            if(v.typ==='graph'){
                if(document.querySelectorAll('#world [data-node]').length!==v.nodes.length)throw Error(v.id+' node count');
                if(document.querySelectorAll('#world [data-edge]').length!==v.edges.length)throw Error(v.id+' edge count');
                for(const k of v.nodes){select({type:'node',key:k},false);counts.nodes++}
                for(let i=0;i<v.edges.length;i++){
                    select({type:'edge',key:String(i)},false);
                    if(!document.querySelector('#detail-content').textContent.includes(r[v.id][i].explanation))throw Error(v.id+' edge '+i);
                    counts.edges++;
                }
            }else if(v.typ==='sequence'){
                for(let i=0;i<v.steps.length;i++){
                    setStep(i);
                    if(!document.querySelector('#detail-content').textContent.includes(r[v.id][i].explanation))throw Error(v.id+' step '+i);
                    counts.steps++;
                }
            }else{
                for(const n of document.querySelectorAll('#world [data-deploy]'))select({type:'deploy',key:n.dataset.deploy},false);
            }
        }
        return counts;
    }""")
    assert result["views"]==71 and result["edges"]==275 and result["steps"]==156, result
    page.evaluate("go('C1-01')")
    page.locator('[data-l2-display="reader"]').click()
    assert page.locator("#l2-reader").is_visible()
    page.locator('[data-l2-node="k8s"]').click()
    assert "Kubernetes" in page.locator("#detail-content h2").inner_text()
    page.locator('[data-l2-display="original"]').click()
    assert page.locator("#canvas").is_visible()
    page.evaluate("go('DYN-05');setStep(2);go('C1-01');back(-1)")
    assert page.evaluate("step") == 2
    page.evaluate("go('C1-01');select({type:'edge',key:'0'})")
    assert page.evaluate("location.hash")=="#C1-01/edge/0"
    page.reload()
    page.wait_for_function("window.atlasV2")
    assert page.evaluate("selected.type==='edge' && selected.key==='0'")
    for lab in ("deploy","network","fault"):
        page.locator('#sidebar [data-l2-lab="'+lab+'"]').click()
        assert page.locator("#modal").evaluate("(e)=>e.open")
        if lab!="fault":
            page.locator('[data-l2-lab-step="1"]').first.click()
            assert "2 /" in page.locator("#modal-body h2").inner_text()
        else:
            page.locator('[data-l2-fault="api"]').click()
            assert "제한 기능" in page.locator("#modal-body").inner_text()
        page.locator("#modal-close").click()
    mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    mobile.on("pageerror",lambda e:errors.append(str(e)))
    mobile.goto((root/"index.html").as_uri())
    mobile.wait_for_function("window.atlasV2")
    if mobile.locator("#modal").evaluate("(e)=>e.open"):
        mobile.locator("#modal-close").click()
    assert mobile.locator("#l2-reader").is_visible()
    mobile.evaluate("go('DEP-09')")
    assert mobile.locator("#l2-reader .l2-entry").count()>0
    assert not errors, errors
    print(json.dumps(result,ensure_ascii=False))
    browser.close()

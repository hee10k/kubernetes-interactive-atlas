from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
m=json.loads((root/"data.json").read_text())
e=json.loads((root/"content/elements-v3.json").read_text())["records"]
r=json.loads((root/"content/relationships.json").read_text())["records"]
assert len(m["views"])==93 and len(e)==293 and set(e)==set(m["elements"])
assert len(m["order"])==68 and len(m["archivedViews"])==25 and {"SL-01","AUX-13","C1-02","DEP-14","AUX-30"} <= set(m["archivedViews"])
assert set(m["order"]) | set(m["archivedViews"]) == {v["id"] for v in m["views"]}
assert all("#### 동작과 관계" in v["chapter"] and "#### 핵심 구분" in v["chapter"] for v in m["views"])
assert all(len(x["explanation"])>=45 for x in e.values())
assert all(v.get("drill") not in m["archivedViews"] for v in m["elements"].values())
assert all(v not in m["archivedViews"] for v in m["nav"].values())
views={v["id"]:v for v in m["views"]}
for v in m["views"]:
    assert set(v.get("related", [])) <= set(views)
    assert set(v["refs"].split()) <= set(m["references"])
    a=v.get("edges") if v["typ"]=="graph" else v.get("steps") if v["typ"]=="sequence" else None
    if a is not None:
        assert len(a)==len(r[v["id"]])
        for i,(src,dst,label) in enumerate(a):
            x=r[v["id"]][i]
            assert (x["source"],x["target"],x["label"])==(src,dst,label)
            assert x["labelKo"] and x["kind"] and x["explanation"]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page(viewport={"width":1440,"height":960})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto((root/"index.html").as_uri())
    page.wait_for_function("window.atlasV3 && window.atlasV3.version===3")
    assert page.evaluate("window.atlasV3.coverage")==571
    assert page.evaluate("window.atlasV3.elements")==293
    assert not page.locator("#modal").evaluate("(e)=>e.open")
    assert page.locator(".atlas-gnb, #exp-atlas").count()==0
    assert page.evaluate("typeof window.atlasExperimental === 'undefined'")
    assert page.locator(".shell").is_visible()
    for selector in ["#by-type","#by-part"]:
        page.locator(selector).click()
        assert page.locator("#nav .navitem").count()==68
        assert page.locator("#nav [data-go=SL-01], #nav [data-go=AUX-13], #nav [data-go=C1-02], #nav [data-go=DEP-14], #nav [data-go=AUX-30]").count()==0
    page.evaluate("go('C2-06')")
    page.locator("#detail-content [data-go=AUX-17]").click()
    assert page.evaluate("view.id")=="AUX-17"
    assert "ConfigMap" in page.locator("#detail-content h2").inner_text()
    assert page.locator("#detail-content a[href*=configmap]").count()==1
    page.evaluate("go('C3-02')")
    assert page.locator("#world [data-node=C3-02_snap], #world [data-node=C3-02_backup]").count()==2
    page.evaluate("go('C1-01')")
    assert page.locator("#detail-content").inner_text().count("동작과 관계")==1
    assert page.locator("#detail-content").inner_text().count("핵심 구분")==1
    assert page.locator("#world [data-node=ci], #world [data-node=backup]").count()==2
    page.evaluate("go('DYN-13');setStep(7)")
    assert "구/신 2/1" in page.locator("#v3-state").inner_text()
    page.evaluate("go('C1-01')")
    assert page.locator("#l2-course, #l2-start, #l2-reader, [data-l2-lab], [data-l2-display]").count()==0
    result=page.evaluate("""() => {
      const e=JSON.parse(document.getElementById('element-data').textContent).records;
      const r=JSON.parse(document.getElementById('relationship-data').textContent).records;
      let counts={views:0,nodes:0,edges:0,steps:0,instances:0};
      for(const v of M.views){
        go(v.id);counts.views++;
        if(!world.querySelector('svg'))throw Error(v.id+' missing SVG');
        if(v.typ==='graph'){
          if(world.querySelectorAll('[data-node]').length!==v.nodes.length)throw Error(v.id+' node count');
          if(world.querySelectorAll('[data-edge]').length!==v.edges.length)throw Error(v.id+' edge count');
          for(const k of v.nodes){select({type:'node',key:k},false);if(!$('detail-content').textContent.includes(e[k].explanation))throw Error(v.id+' element '+k);counts.nodes++}
          for(let i=0;i<v.edges.length;i++){select({type:'edge',key:String(i)},false);if(!$('detail-content').textContent.includes(r[v.id][i].explanation))throw Error(v.id+' edge '+i);counts.edges++}
        }else if(v.typ==='sequence'){
          for(let i=0;i<v.steps.length;i++){setStep(i);if(!$('detail-content').textContent.includes(r[v.id][i].explanation)||$('v3-state').hidden)throw Error(v.id+' step '+i);counts.steps++}
        }else {
          for(const n of world.querySelectorAll('[data-deploy]')){select({type:'deploy',key:n.dataset.deploy},false);if(n.dataset.deploy.split(':').length===3)counts.instances++}
        }
      }
      return counts;
    }""")
    assert result["views"]==93 and result["edges"]==409 and result["steps"]==162 and result["instances"]>30,result
    for id in ["C1-01","C1-02","SL-01","C2-06"]:
        page.evaluate("id=>go(id)",id)
        assert page.locator("#world svg[data-context-layout]").count()==1
    for id in ["DEP-12","DEP-13","DEP-14","DEP-15","DEP-16","DEP-17"]:
        page.evaluate("id=>go(id)",id)
        assert page.locator("#world svg[data-context-layout]").count()==1
    page.evaluate("go('C1-02')")
    assert page.locator("#world [data-node='nodeport']").count()==1
    page.evaluate("select({type:'node',key:'nodeport'})")
    assert "30443" in page.locator("#detail-content").inner_text()
    page.evaluate("go('DYN-10');setStep(4)")
    assert "30443" in page.locator("#v3-state").inner_text()
    page.evaluate("go('DEP-14')")
    assert page.locator("#world [data-node='mlbspeaker']").count()==1
    page.evaluate("go('DEP-17')")
    assert page.locator("#world [data-node='gwd']").count()==0
    page.evaluate("go('C1-02')")
    assert page.locator("#world [data-node='pg']").count()==1
    assert page.locator("#world [data-node='edgefw']").count()==1
    assert page.locator("#world [data-node='extdb']").count()==0
    page.evaluate("select({type:'node',key:'pg'})")
    assert "WK-05" in page.locator("#detail-content").inner_text()
    page.evaluate("go('C1-01');select({type:'node',key:'k8s'})")
    page.locator("#detail-content [data-drill]").first.click()
    assert page.evaluate("view.id")=="C2-01"
    page.locator("#parent").click()
    assert page.evaluate("view.id")=="C1-01" and page.evaluate("selected.key")=="k8s"
    page.evaluate("go('DYN-05');setStep(2);go('C1-01');back(-1)")
    assert page.evaluate("step")==2
    page.evaluate("go('C1-01');select({type:'edge',key:'0'})")
    assert page.evaluate("location.hash")=="#C1-01/edge/0"
    page.reload()
    page.wait_for_function("window.atlasV3")
    assert page.evaluate("selected.type==='edge' && selected.key==='0'")
    page.keyboard.press("Escape")
    assert page.evaluate("location.hash")=="#C1-01"
    page.evaluate("go('DEP-09');select({type:'deploy',key:'0:1:api'})")
    assert "api" in page.locator("#detail-content h2").inner_text().lower()
    page.reload();page.wait_for_function("window.atlasV3")
    assert page.evaluate("selected.key")=="0:1:api"
    page.evaluate("go('DYN-04');setStep(4)")
    assert "Pod 객체 3" in page.locator("#v3-state").inner_text()
    mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    mobile.on("pageerror",lambda error:errors.append(str(error)))
    mobile.goto((root/"index.html").as_uri())
    mobile.wait_for_function("window.atlasV3")
    assert not mobile.locator("#modal").evaluate("(e)=>e.open")
    assert mobile.locator("#canvas").is_visible()
    mobile.evaluate("select({type:'node',key:'k8s'})")
    assert mobile.locator("#details").is_visible()
    assert mobile.locator("#details").bounding_box()["height"]<500
    page.locator("#cka-start").click()
    assert page.evaluate("view.id")=="DYN-03"
    assert page.locator(".cka-lab[open]").is_visible()
    assert page.locator(".cka-lab [data-cka=AUX-04]").count()==1
    page.locator(".cka-lab summary").filter(has_text="shop.yaml").click()
    assert "kind: Deployment" in page.locator(".cka-lab pre:visible").first.inner_text()
    page.locator(".cka-lab .cka-copy:visible").first.click()
    assert "복사됨" in page.locator(".cka-lab .cka-copy:visible").first.inner_text()
    page.locator("[data-cka-complete]").check()
    assert page.locator("#nav [data-go=DYN-03] .cka-done").count()==1
    page.reload()
    page.locator("#cka-start").click()
    assert page.evaluate("view.id")=="AUX-04"
    assert "가상 접점" in page.locator("#world [data-node=AUX-04_svc]").text_content()
    assert page.locator("#nav [data-go=AUX-04] .cka-env").inner_text()=="1노드"
    assert page.locator("#nav [data-go=DYN-03] .cka-env").text_content()=="1노드"
    assert page.locator("#nav [data-go=DYN-20] .cka-env").text_content()=="VM·SSH"
    assert "targetPort" in page.locator("#detail-content").inner_text()
    assert page.locator("#detail-content .v3-terms").count()>=1
    assert page.locator("#detail-content [data-go=DYN-07], #detail-content [data-go=C3-08]").count()==2
    page.locator("[data-cka-quiz='AUX-04:1']").click()
    assert "정답입니다" in page.locator(".cka-quiz-why").inner_text()
    page.locator("[data-cka-sim='AUX-04']").click()
    assert "Connection refused" in page.locator(".cka-sim-out").inner_text()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("shop-api")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("80")
    page.locator("[data-cka-sim='AUX-04']").click()
    assert "200 OK" in page.locator(".cka-sim-out").inner_text()
    page.locator(".cka-lab [data-prep-guide]").click()
    assert "kind create cluster" in page.locator("#modal-body").inner_text()
    page.locator("#modal-close").click()
    page.locator(".diag-inline-btn").click()
    assert page.locator("#modal[open]").is_visible()
    assert page.locator("#modal .diag-table").count()>=3
    page.locator("#modal-close").click()
    page.locator("#diag-open").click()
    assert page.locator("#modal[open]").is_visible()
    assert "kubectl describe" in page.locator("#modal-body").inner_text()
    page.locator("[data-mixed-quiz='0:1']").click()
    assert "정답입니다" in page.locator("#modal [data-mixed-idx='0'] .cka-quiz-why").inner_text()
    page.locator("#modal-close").click()
    page.locator("[data-nav-filter='cka']").click()
    assert page.locator("#nav .navitem").count()==26
    page.locator("[data-nav-filter='local']").click()
    assert page.locator("#nav .navitem").count()==21
    page.locator("[data-nav-filter='all']").click()
    assert page.locator("#nav .navitem").count()==68
    page.evaluate("go('AUX-05')")
    assert "대기" in page.locator("#world [data-node=AUX-05_pend]").text_content()
    page.locator("#search-open").click()
    page.locator("#query").fill("Kustomize")
    page.locator("#results [data-cka=C2-07]").click()
    assert page.locator(".cka-lab[open]").is_visible()
    assert page.evaluate("view.id")=="C2-07"
    page.locator("#search-open").click()
    page.locator("#query").fill("CIDR")
    page.locator("#results [data-term-modal='CIDR']").click()
    assert "슬래시 표기" in page.locator("#modal-body").inner_text()
    page.locator("#modal-close").click()
    page.locator("#search-open").click()
    page.locator("#query").fill("jsonpath")
    assert page.locator("#results [data-cka=AUX-28]").count()==1
    page.locator("#query").fill("Headless")
    assert page.locator("#results [data-cka=AUX-19]").count()==1
    page.locator("#query").fill("StatefulSet")
    assert page.locator("#results [data-cka=AUX-15]").count()==1
    page.locator("#query").fill("PV")
    page.locator("#results [data-term-modal='PV']").click()
    assert page.locator("#modal [data-go=C3-08]").count()==0
    page.locator("#modal-close").click()
    page.locator("#cka-reset").click()
    assert page.locator("#nav .cka-done").count()==0
    page.evaluate("go('C1-01')")
    assert page.locator("#detail-content .v3-faq dt").count()==1
    assert "DNAT" in page.locator("#detail-content .v3-terms").text_content()
    page.locator("#detail-content .v3-faq summary").click()
    page.locator("#detail-content .v3-faq [data-find='C1-01|edgefw']").click()
    assert page.evaluate("selected.key")=="edgefw"
    assert page.locator("#detail-content > .v3-contrast").count()==1
    page.evaluate("go('C2-01')")
    assert page.locator("#detail-content .v3-faq dt").count()==8
    for term in ["CNI","Calico","Felix","kube-proxy","Gateway"]:
        assert term in page.locator("#detail-content .v3-terms").text_content()
    for node_key in ["felix","proxy","csic","csin","store","gwc","gwd"]:
        page.evaluate("k=>select({type:'node',key:k})",node_key)
        assert page.locator("#detail-content > .v3-contrast").count()==1
    page.evaluate("select({type:'node',key:'csic'})")
    page.locator("#detail-content [data-drill]").first.click()
    assert page.evaluate("view.id")=="C2-05"
    page.locator("#search-open").click()
    page.locator("#query").fill("칼리코")
    assert page.locator("#results [data-term-modal='Calico']").count()==1
    page.locator("#modal-close").click()
    assert not errors,errors
    print(json.dumps(result,ensure_ascii=False))
    browser.close()

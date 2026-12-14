from pathlib import Path
import os
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
m=json.loads((root/"data.json").read_text())
e=json.loads((root/"content/elements-v3.json").read_text())["records"]
r=json.loads((root/"content/relationships.json").read_text())["records"]
cka=json.loads((root/"content/cka.json").read_text())
assert len(m["views"])==93 and len(e)==293 and set(e)==set(m["elements"])
assert len(cka)==28 and all(l.get("quiz") and l.get("sim") for l in cka)
cka_map={l["view"]:l for l in cka}
assert "history cka-metrics" in cka_map["C2-07"]["commands"] and "history metrics-server" not in cka_map["C2-07"]["commands"]
assert "requests:" in cka_map["DYN-03"]["files"]["lab.yaml"] and "cpu:" in cka_map["DYN-03"]["files"]["lab.yaml"]
assert "seccompProfile" in cka_map["AUX-16"]["files"]["security-pod.yaml"] and "--target=app -- cat /work/msg.txt" not in cka_map["AUX-16"]["commands"]
assert "kubernetes.list" in cka_map["AUX-26"]["commands"] and "kubeadm certs renew all" in cka_map["AUX-26"]["commands"]
assert "autoscaling/v2" in cka_map["AUX-28"]["files"]["hpa-v2.yaml"] and "stabilizationWindowSeconds" in cka_map["AUX-28"]["files"]["hpa-v2.yaml"]
assert "kubernetes.io/docs" in cka_map["AUX-29"]["docs"] and "crd-demo.yaml" in cka_map["AUX-29"]["files"]
assert "ds.yaml" in cka_map["AUX-15"]["files"] and "nodeAffinity" in cka_map["AUX-20"]["files"]["sched-pod.yaml"]
assert "gateway-tls-canary.yaml" in cka_map["C3-13"]["files"] and "policy-advanced.yaml" in cka_map["AUX-22"]["files"]
assert "Client → DNS → Web entry point" not in next(v for v in m["views"] if v["id"]=="DEP-01")["svg"]
assert [m["order"].index(l["view"]) for l in cka] == sorted(m["order"].index(l["view"]) for l in cka)
assert all(len(x["explanation"])>=45 for vid in m["order"] for x in r.get(vid, []))
assert len(m["order"])==58 and len(m["archivedViews"])==35 and {"SL-01","AUX-13","C1-02","DEP-14","AUX-30","C3-02","C3-08","AUX-10","AUX-25","DEP-10"} <= set(m["archivedViews"])
assert set(m["order"]) | set(m["archivedViews"]) == {v["id"] for v in m["views"]}
assert all("#### 동작과 관계" in v["chapter"] and "#### 핵심 구분" in v["chapter"] for v in m["views"])
assert all("$" not in v["chapter"] and "\r" not in v["chapter"] and "\t" not in v["chapter"] for v in m["views"])
assert "Prometheus" not in next(v for v in m["views"] if v["id"]=="AUX-27")["chapter"]
assert all(len(x["explanation"])>=45 for x in e.values())
assert all(e[k].get("detail") for vid in m["order"] for k in next(v for v in m["views"] if v["id"]==vid).get("nodes", []))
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
    browser=p.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM"))
    page=browser.new_page(viewport={"width":1440,"height":960})
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto((root/"index.html").as_uri()+"#ABS-00")
    page.wait_for_function("window.atlasV3 && window.atlasV3.version===3")
    assert page.evaluate("window.atlasV3.coverage")==629
    assert page.evaluate("window.atlasV3.elements")==356
    assert not page.locator("#modal").evaluate("(e)=>e.open")
    assert page.locator(".atlas-gnb, #exp-atlas").count()==0
    assert page.evaluate("typeof window.atlasExperimental === 'undefined'")
    assert page.locator(".shell").is_visible()
    assert page.evaluate("view.id")=="ABS-00"
    page.locator("#detail-content [data-seq-go=C1-01]").click()
    page.locator("#course-next").click()
    assert "2 / 57" in page.locator("#detail-content .v3-pager-pos").inner_text()
    page.locator("#container").click()
    assert page.evaluate("view.id")=="DEP-02"
    page.locator("#direct").click()
    assert page.evaluate("view.id")=="DEP-01"
    for selector,count in [("#by-type",28),("#by-part",57),("#by-level",16)]:
        page.locator(selector).click()
        assert page.locator("#nav .navitem, #nav .topic-item").count()==count
        assert page.locator("#nav [data-go=SL-01], #nav [data-go=AUX-13], #nav [data-go=C1-02], #nav [data-go=DEP-14], #nav [data-go=AUX-30], #nav [data-go=C3-02], #nav [data-go=C3-08], #nav [data-go=DEP-10]").count()==0
    page.evaluate("go('C2-06')")
    page.locator("#detail-content [data-go=AUX-17]").click()
    assert page.evaluate("view.id")=="AUX-17"
    assert "ConfigMap" in page.locator("#detail-content h2").inner_text()
    assert page.locator("#detail-content a[href*=configmap]").count()==1
    page.evaluate("go('C3-02')")
    assert page.locator("#world [data-node=C3-02_snap], #world [data-node=C3-02_backup]").count()==2
    page.evaluate("go('C1-01')")
    page.locator("#detail-content details").first.locator("summary").first.click()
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
    assert result["views"]==103 and result["edges"]==467 and result["steps"]==162 and result["instances"]>30,result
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
    assert page.evaluate("view.id")=="C2-01"
    assert page.locator('#zoom-ladder [aria-current]').get_attribute('data-open-scene')=='context'
    page.locator('#zoom-ladder [data-open-scene=runtime]').click()
    assert page.locator('#chapter-scene .rm-view[data-depth="1"]').is_visible()
    assert page.evaluate("view.id")=="C2-01"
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
    assert mobile.locator("#platform-map").is_visible()
    mobile.evaluate("go('C1-01');select({type:'node',key:'k8s'})")
    assert mobile.locator("#details").is_visible()
    assert mobile.locator("#details").bounding_box()["height"]<500
    page.locator("#cka-start").click()
    assert page.evaluate("view.id")=="DEP-01"
    assert page.locator(".cka-lab[open]").is_visible()
    assert page.locator(".cka-lab [data-cka=DYN-03]").count()==1
    page.locator("[data-cka-complete]").check()
    assert page.locator("#nav [data-go=DEP-01] .cka-done").count()==1
    page.reload()
    page.locator("#cka-start").click()
    assert page.evaluate("view.id")=="DYN-03"
    assert page.evaluate("selected===null")
    assert page.locator(".cka-lab[open]").is_visible()
    page.locator(".cka-lab summary").filter(has_text="lab.yaml").click()
    assert "kind: Deployment" in page.locator(".cka-lab pre:visible").first.inner_text()
    page.locator(".cka-lab .cka-copy:visible").first.click()
    assert "복사됨" in page.locator(".cka-lab .cka-copy:visible").first.inner_text()
    page.locator("[data-cka-complete]").check()
    assert page.locator("#nav [data-go=DYN-03] .cka-done").count()==1
    page.evaluate("go('AUX-04')")
    page.locator(".cka-lab > summary").click()
    assert page.evaluate("view.id")=="AUX-04"
    assert "가상 접점" in page.locator("#world [data-node=AUX-04_svc]").text_content()
    assert page.locator("#nav [data-go=AUX-04] .cka-env").inner_text()=="1노드"
    assert page.locator("#nav [data-go=DYN-03] .cka-env").text_content()=="1노드"
    assert page.locator("#nav [data-go=DYN-20] .cka-env").text_content()=="VM·SSH"
    assert "targetPort" in page.locator("#detail-content").inner_text()
    assert page.locator("#detail-content .v3-terms").count()>=1
    assert page.locator("#detail-content [data-go=DYN-07], #detail-content [data-go=C2-04]").count()==2
    page.locator("[data-cka-quiz='AUX-04:1']").click()
    assert "정답입니다" in page.locator(".cka-quiz-why").inner_text()
    page.locator("[data-cka-sim='AUX-04']").click()
    assert "Connection refused" in page.locator(".cka-sim-out").inner_text()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("web")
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
    page.locator("#by-type").click()
    assert page.locator("#nav .navitem").count()==28
    page.locator("[data-nav-filter='local']").click()
    assert page.locator("#nav .navitem").count()==22
    page.locator("[data-nav-filter='all']").click()
    assert page.locator("#nav .navitem").count()==28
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
    page.locator("[data-network-map]").click()
    page.locator("#detail-content details").first.locator("summary").first.click()
    assert page.locator("#detail-content .v3-faq dt").count()==2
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
    assert page.evaluate("view.id")=="C3-11"
    page.locator("#search-open").click()
    page.locator("#query").fill("칼리코")
    assert page.locator("#results [data-term-modal='Calico']").count()==1
    page.locator("#query").fill("SecurityContext")
    assert page.locator("#results [data-term-modal='SecurityContext']").count()==1
    assert page.locator("#results [data-cka=AUX-16]").count()==1
    page.locator("#query").fill("PriorityClass")
    assert page.locator("#results [data-cka=AUX-20]").count()==1
    page.locator("#query").fill("ResourceQuota")
    assert page.locator("#results [data-cka=AUX-18]").count()==1
    page.locator("#modal-close").click()
    for vid, expected_faq in [("C2-02",3),("C2-03",3),("C2-04",4),("C2-05",3)]:
        page.evaluate("id=>go(id)",vid)
        assert page.locator("#detail-content .v3-faq dt").count()==expected_faq
    for vid, keys in [("C2-02",["api","etcd","cm","sched"]),("C2-03",["kl","ct","shim","runc","kernel"]),("C2-04",["dns","rules"])]:
        page.evaluate("id=>go(id)",vid)
        for k in keys:
            page.evaluate("k=>select({type:'node',key:k})",k)
            assert page.locator("#detail-content > .v3-contrast").count()==1
    page.evaluate("go('C1-01')")
    page.locator("#detail-content details").first.locator("summary").first.click()
    page.locator("#detail-content [data-prep-guide]").click()
    assert "kubectl config use-context" in page.locator("#modal-body").inner_text()
    assert "--dry-run=client -o yaml" in page.locator("#modal-body").inner_text()
    page.locator("#modal-close").click()
    page.evaluate("go('AUX-27')")
    assert "get / describe" in page.locator("#world [data-node=AUX-27_n1]").text_content()
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("2379 (etcd 클라이언트 포트)")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("/etc/kubernetes/pki/etcd/ca.crt")
    page.locator("[data-cka-sim='AUX-27']").click()
    assert "Ready" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('DYN-07')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("startupProbe 추가 (failureThreshold: 10, periodSeconds: 5)")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("readinessProbe의 httpGet 경로를 /ready(포트 8080)로 유지")
    page.locator("[data-cka-sim='DYN-07']").click()
    assert "재시작 0회" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('DYN-15')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("6443으로 수정")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("systemctl daemon-reload && systemctl enable --now kubelet")
    page.locator("[data-cka-sim='DYN-15']").click()
    assert "active (running)" in page.locator(".cka-sim-out").inner_text()
    page.locator("#diag-open").click()
    assert page.locator("#modal [data-mixed-idx]").count()==15
    page.locator("[data-mixed-quiz='5:1']").click()
    assert "1 / 15" in page.locator("#mixed-score").inner_text() and "정답 1개" in page.locator("#mixed-score").inner_text()
    page.locator("#modal-close").click()
    page.evaluate("go('AUX-15')")
    assert "무상태 복제" in page.locator("#world [data-node=AUX-15_n1]").text_content()
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("DaemonSet")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("*/5 * * * *")
    page.locator("[data-cka-sim='AUX-15']").click()
    assert "DaemonSet" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('AUX-16')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("1000 (비루트 사용자)")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("false")
    page.locator("[data-cka-sim='AUX-16']").click()
    assert "uid=1000" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('AUX-26')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("kubeadm upgrade plan && kubeadm upgrade apply v1.37.0")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("systemctl daemon-reload && systemctl restart kubelet (후 CP에서 uncordon)")
    page.locator("[data-cka-sim='AUX-26']").click()
    assert "v1.37.0" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('DYN-18')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("kubectl drain wk-01 --ignore-daemonsets --delete-emptydir-data")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("kubectl uncordon wk-01")
    page.locator("[data-cka-sim='DYN-18']").click()
    assert "uncordoned" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('AUX-08')")
    assert page.locator("#detail-content .v3-docs-kw").count()==1
    page.locator("[data-concept-check='AUX-08:1']").click()
    assert "정답입니다" in page.locator("#detail-content .v3-check .cka-quiz-why").inner_text()
    # Verify ALL 68 active pages: initial overview visible (incl. all 19 DYN-*), 100% docsKeywords, 100% lab-or-check, 0 deploy fallbacks
    all68 = page.evaluate("""() => {
      let issues = [];
      for (const vid of M.order) {
        go(vid);
        const dc = document.getElementById('detail-content');
        if (selected !== null) issues.push(vid + ':selected-not-null');
        if (!dc.querySelector('.v3-docs-kw')) issues.push(vid + ':missing-docs-kw');
        if (!dc.querySelector('.cka-lab') && !dc.querySelector('.v3-check')) issues.push(vid + ':missing-lab-or-check');
        if (!dc.querySelector('h3') || !dc.textContent.includes('이어서 볼 구조')) issues.push(vid + ':missing-related');
        if (V[vid].typ === 'deployment') {
          for (const g of world.querySelectorAll('[data-deploy]')) {
            select({type:'deploy', key: g.dataset.deploy}, false);
            if (dc.textContent.includes('에 속하는 예시 구성입니다')) issues.push(vid + ':fallback:' + g.dataset.deploy);
          }
        }
      }
      return issues;
    }""")
    assert not all68, all68
    # Verify sequence step button + keyboard '[' / ']' sequential pager
    page.evaluate("go('DYN-15')")
    assert page.locator("#detail-content .v3-faq").is_visible()
    page.locator("#detail-content [data-start-steps]").click()
    assert page.evaluate("selected && selected.type==='step' && selected.key==='0'")
    page.evaluate("go('DEP-01')")
    page.keyboard.press("]")
    assert page.evaluate("view.id")=="DEP-03"
    page.keyboard.press("[")
    assert page.evaluate("view.id")=="DEP-01"
    # Verify new simulators on AUX-17, AUX-19, DYN-01
    page.evaluate("go('AUX-17')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("stringData (적용 시 자동 base64 변환)")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("Deployment/Pod를 재시작(rollout restart)해 새 환경 변수 로드")
    page.locator("[data-cka-sim='AUX-17']").click()
    assert "rollout restart" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('AUX-19')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("clusterIP: None")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("NodePort (nodePort: 30080)")
    page.locator("[data-cka-sim='AUX-19']").click()
    assert "개별 Pod IP" in page.locator(".cka-sim-out").inner_text()
    page.evaluate("go('DYN-01')")
    page.locator(".cka-lab > summary").click()
    page.locator(".cka-sim select[data-sim-field='0']").select_option("swapoff -a 및 /etc/fstab 주석 처리 + ip_forward=1 활성화")
    page.locator(".cka-sim select[data-sim-field='1']").select_option("Calico·Flannel 등 CNI 네트워크 플러그인 설치")
    page.locator("[data-cka-sim='DYN-01']").click()
    assert "Ready" in page.locator(".cka-sim-out").inner_text()
    # Verify all 8 newly added simulators (28/28 labs complete)
    for vid, opt0, opt1, expected_txt in [
        ("DYN-03", "kubectl replace --force -f web-pod.yaml", "kubectl rollout status deploy/web", "rolled out"),
        ("DYN-13", "kubectl rollout undo deploy/web --to-revision=1", "kubernetes.io/change-cause 어노테이션 기록", "rolled back"),
        ("DYN-12", "PVC를 마운트할 Pod가 노드에 배정될 때까지 의도적으로 대기하는 정상 상태", "노드 OS 마운트·권한·CSI Node Plugin 단계 (describe pod 이벤트·CSI node 로그 점검)", "자동 Bound"),
        ("DYN-02", "sudo kubeadm token create --print-join-command", "TCP 6443 (kube-apiserver)", "kubeadm join 성공"),
        ("C2-07", "helm -n kube-system rollback cka-metrics 1", "kubectl apply -k overlay", "Rollback was a success"),
        ("AUX-28", "spec.template.spec.containers[].resources.requests.cpu", "spec.behavior.scaleDown.stabilizationWindowSeconds: 60", "24%/50%"),
        ("AUX-29", "담당 Operator 컨트롤러 Deployment·Pod 상태와 로그 (kubectl -n cnpg-system logs)", "kubectl api-resources --api-group=lab.example.io", "Operator Pod 복구"),
        ("AUX-24", "해당 PVC를 마운트 중인 Pod를 먼저 찾아 삭제해 정상 해제 유도", 'kubectl patch cm stuck-cm --type=merge -p \'{"metadata":{"finalizers":null}}\'', "정상 해제 완료"),
    ]:
        page.evaluate("id=>go(id)", vid)
        page.locator(".cka-lab > summary").click()
        page.locator(".cka-sim select[data-sim-field='0']").select_option(opt0)
        page.locator(".cka-sim select[data-sim-field='1']").select_option(opt1)
        page.locator(f"[data-cka-sim='{vid}']").click()
        assert expected_txt in page.locator(".cka-sim-out").inner_text(), f"{vid} sim failed"
    # Verify CKA 5-domain progress dashboard modal
    page.locator("#cka-domains").click()
    assert page.locator("#modal[open]").is_visible()
    assert page.locator("#modal .cka-domain-card").count()==5
    assert "시험 비중 30%" in page.locator("#modal-body").inner_text()
    page.locator("#modal-close").click()
    # Verify browser session history (Back / Forward / dynamic title / clean initial load)
    hist_page=browser.new_page(viewport={"width":1440,"height":960})
    hist_page.on("pageerror",lambda error:errors.append(str(error)))
    hist_page.goto((root/"index.html").as_uri()+"#ABS-00")
    hist_page.wait_for_function("window.atlasV3 && window.atlasV3.version===3")
    assert hist_page.locator("#back").is_disabled() and hist_page.locator("#forward").is_disabled()
    assert "ABS-00" in hist_page.title()
    hist_page.locator("#detail-content [data-seq-go=C1-01]").click()
    hist_page.locator("#course-next").click()
    hist_page.locator("#container").click()
    assert hist_page.evaluate("view.id")=="DEP-02" and "DEP-02" in hist_page.title()
    hist_page.evaluate("go('C1-01')")
    hist_page.evaluate("select({type:'node',key:'k8s'})")
    assert hist_page.evaluate("location.hash")=="#C1-01/node/k8s" and "Kubernetes" in hist_page.title()
    hist_page.evaluate("go('DYN-05');setStep(2)")
    hist_page.evaluate("go('C2-01')")
    hist_page.go_back()
    hist_page.wait_for_function("view.id==='DYN-05' && step===2")
    hist_page.go_back()
    hist_page.wait_for_function("view.id==='C1-01' && selected && selected.key==='k8s'")
    hist_page.go_back()
    hist_page.wait_for_function("view.id==='C1-01' && selected===null")
    hist_page.go_back()
    hist_page.wait_for_function("view.id==='DEP-02'")
    hist_page.go_forward()
    hist_page.wait_for_function("view.id==='C1-01'")
    hist_page.locator("#back").click()
    hist_page.wait_for_function("view.id==='DEP-02'")
    hist_page.locator("#forward").click()
    hist_page.wait_for_function("view.id==='C1-01'")
    hist_page.close()
    hash_page=browser.new_page(viewport={"width":1440,"height":960})
    hash_page.on("pageerror",lambda error:errors.append(str(error)))
    hash_page.goto((root/"index.html").as_uri()+"#C2-01/node/api")
    hash_page.wait_for_function("window.atlasV3 && view.id==='C2-01' && selected && selected.key==='api'")
    assert hash_page.locator("#back").is_disabled()
    hash_page.close()
    # Verify web accessibility (landmarks, ARIA labels/states, dialog closedby/focus return, tables, Space/Enter)
    assert page.locator("a.skip-link[href='#title']").count()==1
    assert page.locator("#title[tabindex='-1']").count()==1
    assert page.locator("#modal[closedby='any'][aria-labelledby='modal-title']").count()==1
    assert page.locator("aside#sidebar[aria-label]").count()==1 and page.locator("aside#details[aria-label]").count()==1
    unlabeled_buttons=page.evaluate("""() => [...document.querySelectorAll('button')].filter(b => {
      const style = getComputedStyle(b);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
      const text = [...b.childNodes].filter(n => n.nodeType === 3 || (n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true')).map(n => n.textContent).join('').trim();
      return !text && !b.getAttribute('aria-label');
    }).map(b => b.id || b.outerHTML.slice(0, 60))""")
    assert not unlabeled_buttons, unlabeled_buttons
    page.locator("#diag-open").focus()
    page.locator("#diag-open").click()
    assert page.locator("#modal[open]").is_visible()
    assert page.locator("#modal .table-wrapper[role='region'][tabindex='0']").count()>=4
    assert page.locator("#modal .diag-table th[scope='col']").count()>=12
    page.locator("#modal-close").click()
    assert page.evaluate("document.activeElement && document.activeElement.id")=="diag-open"
    page.evaluate("go('C1-01')")
    page.locator("[data-network-map]").click()
    page.locator("#world [data-node='k8s']").focus()
    page.keyboard.press("Space")
    assert page.evaluate("selected && selected.key==='k8s'")
    assert page.locator("#menu").get_attribute("aria-expanded")=="true"
    page.locator("#menu").click()
    assert page.locator("#menu").get_attribute("aria-expanded")=="false"
    page.locator("#menu").click()
    assert page.locator("#menu").get_attribute("aria-expanded")=="true"
    # Verify responsive layouts across Desktop, Tablet, Mobile, and 320px Compact Mobile
    for w, h, is_mob in [(1440, 960, False), (820, 1024, False), (390, 844, True), (320, 640, True)]:
        vp=browser.new_page(viewport={"width":w,"height":h},is_mobile=is_mob,has_touch=is_mob)
        vp.on("pageerror",lambda error:errors.append(str(error)))
        vp.goto((root/"index.html").as_uri())
        vp.wait_for_function("window.atlasV3 && window.atlasV3.version===3")
        metrics=vp.evaluate("""() => {
          const hdr = document.querySelector('header');
          const smallBtns = [...document.querySelectorAll('header button, .detail-head button, #zoom-controls button')].filter(b => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24);
          }).map(b => ({id: b.id, w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height)}));
          return {
            docOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
            hdrOverflow: hdr.scrollWidth > hdr.clientWidth + 1,
            hideSide: document.querySelector('.shell').classList.contains('hide-side'),
            hideDetail: document.querySelector('.shell').classList.contains('hide-detail'),
            smallBtns
          };
        }""")
        assert not metrics["docOverflow"], f"{w}x{h} docOverflow: {metrics}"
        assert not metrics["hdrOverflow"], f"{w}x{h} hdrOverflow: {metrics}"
        assert not metrics["smallBtns"], f"{w}x{h} smallBtns: {metrics}"
        if w == 820:
            assert metrics["hideSide"] and not metrics["hideDetail"]
        if is_mob:
            assert metrics["hideSide"] and metrics["hideDetail"]
            assert vp.locator("#search-open").inner_text().strip()!=""
            assert vp.locator("#mobile-read-cta").is_visible()
            vp.locator("#mobile-read-cta").click()
            assert vp.locator("#details").is_visible()
            vp.locator("#close-detail").click()
            assert vp.locator("#mobile-read-cta").is_visible()
            vp.locator("#menu").click()
            assert vp.locator("#mobile-scrim").is_visible()
            vp.keyboard.press("Escape")
            assert vp.locator("#mobile-scrim").is_hidden()
        vp.close()
    # Exercise the bundled renderer via its public controls, including a
    # change of context while the saved legacy SVG is still available.
    page.evaluate("go('C3-05')")
    assert page.locator("#world .c4 .boundary").count()==1
    page.locator("#c4-links").select_option("2")
    assert page.locator('#world [data-edge="2"].lit').count()==1
    assert page.locator("#world [data-node].lit").count()==2
    page.evaluate("go('DYN-05');setStep(2)")
    assert page.locator('#world [data-step="2"].lit').count()==1
    if page.locator('#motion').get_attribute('aria-pressed')=='true':
        page.locator('#motion').click()
    assert page.locator("#world .c4-token").count()==0
    page.locator('#motion').click()
    assert page.locator("#world .c4-token").count()==1
    phone=browser.new_page(viewport={"width":320,"height":640},reduced_motion="reduce")
    phone.on("pageerror",lambda error:errors.append(str(error)))
    phone.goto((root/"index.html").as_uri()+"#C2-01")
    phone.wait_for_selector("#world .c4")
    assert phone.locator("#world [data-node]").count()==2
    assert phone.locator("#world .c4-token").count()==0
    phone.locator("#c4-links").select_option("map")
    assert phone.locator("#world [data-node]").count()==17
    phone.locator("#c4-links").select_option("1")
    assert phone.locator('#world [data-node="etcd"]').count()==1
    assert phone.locator("#world [data-node]").count()==2
    phone.evaluate("go('DYN-05');setStep(3)")
    assert phone.locator('#world [data-step="3"]').count()==1
    phone.evaluate("go('AUX-04')")
    assert phone.locator("#world .c4").count()==0
    assert phone.locator("#c4-links").is_hidden()
    phone.close()
    assert not errors,errors
    print(json.dumps(result,ensure_ascii=False))
    browser.close()

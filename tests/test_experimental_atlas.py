from pathlib import Path
import os
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path=os.environ.get("CHROMIUM"))
    page=browser.new_page(viewport={"width":1440,"height":960})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto((root/"index.html").as_uri())
    page.wait_for_function("window.atlasExperimental && window.atlasV3")
    assert page.evaluate("atlasExperimental.mode")=="classic"
    assert page.locator(".shell").is_visible() and not page.locator("#exp-atlas").is_visible()
    assert not page.locator("#modal").evaluate("(e)=>e.open")
    page.evaluate("go('C3-05');select({type:'node',key:'C3-05_filter'})")
    old_hash=page.evaluate("location.hash")
    page.locator('.atlas-gnb [data-atlas-mode="experimental"]').click()
    page.wait_for_function("atlasExperimental.camera.z>0 && document.getElementById('exp-canvas').clientWidth>0")
    assert page.locator("#exp-atlas").is_visible() and not page.locator(".shell").is_visible()
    assert page.evaluate("atlasExperimental.scenarioCount")==20 and page.evaluate("atlasExperimental.stepCount")==162
    assert page.evaluate("atlasExperimental.physicalCount")>=59
    page.evaluate("atlasExperimental.focus('api')")
    page.wait_for_function("atlasExperimental.camera.z>.39")
    assert page.locator('#exp-svg [data-exp-inner="C3-01|C3-01_auth"]').is_visible()
    page.locator('#exp-svg [data-exp-inner="C3-01|C3-01_auth"]').click()
    assert "Authentication" in page.locator("#exp-detail h2").inner_text()
    page.evaluate("atlasExperimental.focus('logical')")
    z=page.evaluate("atlasExperimental.camera.z")
    page.evaluate("atlasExperimental.zoom(300,200,1.4)")
    assert page.evaluate("atlasExperimental.camera.z")>z
    assert page.evaluate("location.hash")==old_hash
    assert page.locator('#exp-svg [data-exp-region="logical"]').count()==1
    page.evaluate("atlasExperimental.focus('WK-03')")
    assert page.locator('#exp-svg [data-exp-node="WK-03/app"]').is_visible()
    page.locator('#exp-svg [data-exp-node="WK-03/app"]').click()
    assert "WK-03" in page.locator("#exp-detail").inner_text()
    page.locator('.atlas-gnb [data-atlas-mode="classic"]').click()
    assert page.evaluate("view.id==='C3-05' && selected.key==='C3-05_filter'")
    assert page.evaluate("location.hash")==old_hash
    page.locator('.atlas-gnb [data-atlas-mode="experimental"]').click()
    page.locator("#exp-follow").uncheck()
    result=page.evaluate("""() => {
      let m=JSON.parse(document.getElementById('atlas-data').textContent),r=JSON.parse(document.getElementById('relationship-data').textContent).records, count=0;
      for(let v of m.views.filter(v=>v.typ==='sequence')){
        atlasExperimental.setScenario(v.id);
        for(let i=0;i<v.steps.length;i++){
          atlasExperimental.renderStep(i);
          if(!document.getElementById('exp-detail').textContent.includes(r[v.id][i].explanation))throw Error(v.id+' '+i);
          count++;
        }
      }
      return {scenarios:20,steps:count,instances:atlasExperimental.physicalCount};
    }""")
    assert result["steps"]==162
    page.select_option("#exp-scenario-select","DYN-04")
    page.evaluate("atlasExperimental.renderStep(4)")
    assert "Pod 객체" in page.locator(".exp-counts").inner_text()
    page.select_option("#exp-scenario-select","DYN-10")
    page.evaluate("atlasExperimental.renderStep(7)")
    assert "개념적 데이터 이동" in page.locator("#exp-state").inner_text()
    page.select_option("#exp-scenario-select","")
    page.evaluate("atlasExperimental.focus('system')")
    page.screenshot(path=str(root/"experimental-overview.png"))
    page.evaluate("atlasExperimental.focus('api')")
    page.screenshot(path=str(root/"experimental-detail.png"))
    page.evaluate("atlasExperimental.focus('physical')")
    page.screenshot(path=str(root/"experimental-deployment.png"))
    page.reload()
    page.wait_for_function("window.atlasExperimental")
    assert page.evaluate("atlasExperimental.mode")=="experimental"
    mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    mobile.on("pageerror",lambda e:errors.append(str(e)))
    mobile.goto((root/"index.html").as_uri())
    mobile.wait_for_function("window.atlasExperimental")
    mobile.locator('.atlas-gnb [data-atlas-mode="experimental"]').click()
    mobile.wait_for_function("document.getElementById('exp-canvas').clientWidth>0")
    assert mobile.locator("#exp-canvas").is_visible()
    mobile.evaluate("atlasExperimental.focus('api')")
    assert mobile.locator('#exp-svg [data-exp-inner="C3-01|C3-01_auth"]').is_visible()
    mobile.screenshot(path=str(root/"experimental-mobile.png"))
    assert not errors,errors
    print(json.dumps(result,ensure_ascii=False))
    browser.close()

"""Export a standalone reference viewer and individual vector files."""
import sys
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from build_learning import load,read,merge,safe

def export(folder):
    folder.mkdir(parents=True,exist_ok=True)
    model=load('data.json')
    merge(model,{}, {},load('content/abstractions.json'))
    order=list(load('content/course.json'))
    order.insert(order.index('DEP-01')+1,'DEP-02')
    views={v['id']:v for v in model['views']}
    order.extend(k for k in views if k not in order)
    concept=read('atlas-learning.css')
    css=read('style.css').split('*{box-sizing')[0]+concept[concept.index('.concept-map{'):concept.index('#world .quiet')]+read('plates.css')+"""
    .wire path{marker-end:url(#atlas-arrow)}
    .hit{stroke:transparent;stroke-width:15;pointer-events:stroke}
    svg{background:var(--canvas);font-family:Arial,sans-serif}
    """
    items=[]
    with ZipFile(folder/'atlas-svg.zip','w',ZIP_DEFLATED) as out:
        for key in order:
            v=views[key]
            svg=v['svg']
            drawing=svg.replace('>','><style>'+css+'</style>',1)
            out.writestr(key+'.svg',drawing)
            items.append([key,v['title'],svg])
    html="""<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kubernetes Atlas · 도식 모음</title><style>"""+css+"""
body{margin:0;background:var(--canvas);font:16px/1.5 system-ui;color:var(--ink)}
header,footer{padding:12px 3%;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:white;border-block:1px solid var(--line)}
strong{color:#086356} select,button{max-width:100%;font:inherit;background:white;color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:7px 12px}
select{flex:1;min-width:min(300px,90%)}button{cursor:pointer}button:disabled{opacity:.4}
main{overflow:auto;height:calc(100dvh - 150px)}main svg{display:block;width:100%;height:100%}
footer{font-size:14px}#info{flex:1}.lit{color:var(--accent)}.muted{opacity:.35}
@media(max-width:650px){main{height:calc(100dvh - 214px)}}
</style><header><strong>Kubernetes Atlas</strong><select aria-label="도식 선택"></select><button id="back">← 이전</button><span id="count"></span><button id="next">다음 →</button></header>
<main></main><footer><button id="scale">원본 크기</button><div id="info" aria-live="polite"></div></footer>
<script>const data="""+safe(items)+""";
const el=s=>document.querySelector(s), list=el('select'),main=el('main');
data.forEach(([id,title])=>list.add(new Option(id+'　'+title,id)));
function show(){
 const i=Math.max(0,data.findIndex(row=>row[0]===location.hash.slice(1)));
 list.selectedIndex=i;
 el('#count').textContent=(i+1)+' / '+data.length;
 el('#back').disabled=!i;el('#next').disabled=i===data.length-1;
 main.innerHTML=data[i][2];main.scrollTo(0,0);
 el('#scale').textContent='원본 크기';
 el('#info').textContent='도식의 요소나 관계 번호를 선택해 의미를 확인하세요.';
}
list.onchange=()=>location.hash=list.value;
el('#back').onclick=()=>location.hash=data[list.selectedIndex-1][0];
el('#next').onclick=()=>location.hash=data[list.selectedIndex+1][0];
el('#scale').onclick=e=>{
 const s=el('main svg'),v=s.viewBox.baseVal,full=!s.style.width;
 s.style.width=full?v.width+'px':'';s.style.height=full?v.height+'px':'';
 e.target.textContent=full?'화면 맞춤':'원본 크기';
};
function pick(e){
 const g=e.target.closest('g[data-index],g[data-node],g[data-step],g[data-edge],g[data-deploy],g[data-route],g[data-actor]');
 if(!g)return;
 main.querySelectorAll('.lit').forEach(n=>n.classList.remove('lit'));
 const key=g.dataset.index??g.dataset.edge;
 if(key!=null)main.querySelectorAll('[data-index="'+key+'"],[data-edge="'+key+'"]').forEach(n=>n.classList.add('lit'));
 g.classList.add('lit');
 const target=key!=null?main.querySelector('[data-edge="'+key+'"]'):g;
 el('#info').textContent=target.getAttribute('aria-label')||target.textContent;
}
main.onclick=pick;main.onkeydown=e=>{if(e.key==='Enter')pick(e)};
onhashchange=show;show();
</script></html>"""
    (folder/'atlas-diagrams.html').write_text(html,encoding='utf8')
if __name__=='__main__':
    export(Path(sys.argv[1]))

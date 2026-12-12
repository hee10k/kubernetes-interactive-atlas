/* One navigation state for the classic map, ladder and scenario controls. */
(() => {
'use strict';
const {meta,domains,maps,extra}=M.atlas;
const rel=JSON.parse($('relationship-data').textContent).records;
const memory=new Map(), scenes=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let motion=!reduced.matches && readStore('motion',true);
let domain=meta[view.id]?.domain??0;
let timer,phase=0;
const labels=study.labels;
const tones=['#1d4ed8','#4f46e5','#b45309','#0f766e','#047857','#be123c','#6d28d9','#b91c1c'];
const getScenes=id=>maps[id]?.scenes||extra[id]?.map(([name,keys,caption])=>({name,keys:keys.split(' '),caption}))||[];
const goButton=(id,title)=>'<button type="button" data-go="'+id+'">'+esc(title||V[id].title)+' ↗</button>';
const focusStrip=document.createElement('div');
focusStrip.id='focus-strip';
focusStrip.hidden=true;
canvas.before(focusStrip);
const review=()=>Object.keys(meta).find(id=>id!==view.id && readStore('review-'+id,false));

function before(id,opts){
  clearTimeout(timer);
  phase=0;
  const here=meta[view.id];
  if(here) memory.set(view.id,{id:view.id,step,pos:{...pos},selected,tab});
  domain=opts.mapDomain??meta[id]?.domain??domain;
  if(opts.parentRestore){
    const prev=memory.get(id);
    if(prev?.id===id)Object.assign(opts,prev);
  }
  if(opts.scene!=null)scenes.set(id,opts.scene);
  if(innerWidth<=720)$('main').scrollTop=0;
  if(innerWidth<=720&&!opts.selected) shell.classList.add('hide-detail');
}
function mount(){
  const id=view.id, info=meta[id], items=getScenes(id);
  const ladder=$('zoom-ladder');
  const topic=study.current();
  ladder.hidden=!topic;
  document.body.classList.toggle('studying',!!view.topic);
  if(view.topic)fit();
  document.body.classList.toggle('concept',!!maps[id]);
  document.documentElement.style.setProperty('--region',tones[domain]);
  ladder.innerHTML=topic?labels.map((s,i)=>{
    const target=study.idFor(topic,i+1);
    return '<button type="button" data-level="'+(i+1)+'" aria-label="L'+(i+1)+' '+s+'" title="'+esc(V[target].title)+'" '+(view.level===i+1?'aria-current="step"':'')+'>L'+(i+1)+'<span> '+s+'</span></button>';
  }).join(''):'';
  if(topic&&!view.topic)ladder.insertAdjacentHTML('beforeend','<small>참고 · '+esc(topic.name)+'</small>');
  if(parentMap[id])$('parent').title='상위 · '+V[parentMap[id]].title;
  $('scenario').hidden=!items.length;
  $('scenario-bar').innerHTML=items.map((item,i)=>'<button type="button" data-scene="'+i+'">'+esc(item.name)+'</button>').join('');
  if(id==='ABS-00')$('scenario-bar').insertAdjacentHTML('beforeend','<button id="replace-pod" type="button">교체 과정 ▶</button>');
  $('scene-text').textContent='';
  if(view.topic)study.mount();
  $('crumb').scrollLeft=$('crumb').scrollWidth;
  if(maps[id]){
    $('legend').textContent='요소 선택 · 해설　/　두 번 선택 · 내부 지도';
    fit();
  }
  paint();
}
function lesson(v){
  const map=maps[v.id], missed=review();
  let html='';
  if(v.id==='DYN-04'||v.id==='DYN-06')html+='<p class="callout">Pod 객체가 만들어진 뒤 스케줄러가 노드를 정하면 kubelet이 실행을 시작합니다. '+goButton('DYN-05','노드 선택 먼저 보기')+'</p>';
  if(v.id==='DYN-03')html+='<p class="callout">실습용 shop-api:80은 nginx로 응답만 확인합니다. 개념도의 api:8080과 달리 실제 주문과 DB 쓰기는 포함하지 않습니다.</p>';
  if(map){
    html+='<h3>그림에서 확인하기</h3><div class="map-index">'+map.nodes.map((n,i)=>
      '<button data-inspect="'+i+'"><b>'+esc(n.name)+'</b> <span>'+esc(n.sub)+'</span></button>').join('')+'</div>';
  }
  const exercise={
    'AUX-04':['풀이 예시','서비스 이름이 조회되지만 대상 주소가 없습니다. selector는 app=shop-typo, Pod label은 app=shop-api입니다.','둘의 값을 일치시킨 뒤 대상 주소를 확인하고, 같은 Pod에서 같은 이름과 포트로 다시 요청합니다.','DYN-07'],
    'DYN-07':['단서로 풀기','주소가 보이고 Pod는 Running이지만 READY 0/1입니다. 어떤 검사와 조건을 먼저 볼까요?','준비 검사 이벤트와 EndpointSlice의 ready를 대조합니다. 일반적인 설정에서는 주소가 남아도 새 연결을 받지 못할 수 있습니다.','AUX-27'],
    'AUX-27':['혼자 풀기','같은 호출자에서 준비된 Pod의 80번은 응답합니다. Service로만 실패하면 다음에 비교할 두 값은 무엇일까요?','Service의 targetPort와 실제 앱의 수신 포트를 비교합니다. 일치하면 전달 규칙과 정책을 조사하고 같은 요청으로 복구를 확인합니다.','DYN-13'],
    'DYN-13':['다른 상황에 적용','주문 요청이 성공하면 새 버전 배포도 끝난 것일까요?','기존 버전이 응답할 수 있습니다. 새 ReplicaSet의 준비 수, 현재 리비전, 롤아웃 상태를 확인합니다.','AUX-04']
  }[v.id];
  if(exercise){
    const [kind,q,answer,next]=exercise;
    const solution=kind==='풀이 예시'?'<p>'+answer+'</p>':'<details><summary>판단 근거 보기</summary><p>'+answer+'</p></details>';
    html+='<section class="practice-case"><h3>'+kind+' · 주문 API</h3><p>'+q+'</p>'+solution+goButton(next,'다음 사례')+'</section>';
  }
  if(!map&&v.typ==='graph'){
    html+='<details class="l2-guide"><summary>구성 요소별 해설 · '+v.nodes.length+'개</summary><div class="map-index">'+v.nodes.map((k,i)=>'<button data-inspect="'+i+'">'+esc(E[k].name)+'</button>').join('')+'</div></details>';
  }
  if(missed&&v.id==='ABS-00')html+='<h3>다시 풀어 보기</h3>'+goButton(missed);
  return html;
}
function transport(el){
  if(!el)return;
  const p=el.querySelector('path:not(.hit),line:not(.hit)');
  if(!p||!p.getTotalLength?.()){el.classList.add('pulse');return;}
  const transfer=el.classList.contains('transfer')||
    ['업무 데이터 통신','네트워크 데이터 전달','응답','관리 API 요청·변경'].includes(rel[view.id]?.[+(el.dataset.edge??el.dataset.step)]?.kind);
  if(!transfer){el.classList.add('pulse');return;}
  const svgNS='http://www.w3.org/2000/svg';
  const dot=document.createElementNS(svgNS,'circle');
  dot.setAttribute('class','signal');dot.setAttribute('r','4');
  const anim=document.createElementNS(svgNS,'animateMotion');
  const line='M'+p.getAttribute('x1')+' '+p.getAttribute('y1')+' L'+p.getAttribute('x2')+' '+p.getAttribute('y2');
  anim.setAttribute('path',p.getAttribute('d')||line);
  anim.setAttribute('dur','2.6s');anim.setAttribute('repeatCount','indefinite');
  dot.append(anim);p.parentNode.append(dot);
}
function paint(){
  const id=view.id, map=maps[id], index=scenes.get(id)||0;
  const scene=getScenes(id)[index];
  const live=motion&&!document.hidden;
  focusStrip.hidden=view.typ!=='sequence';
  if(view.typ==='sequence'){
    const [from,to]=view.steps[step];
    focusStrip.innerHTML='<span>'+esc(view.participants[from])+'</span><b>→</b><span>'+esc(view.participants[to])+'</span>';
  }
  $('motion').textContent=motion?'Ⅱ 모션':'▶ 모션';
  $('motion').setAttribute('aria-pressed',String(motion));
  $('motion').setAttribute('aria-label',motion?'모션 일시정지':'모션 켜기');
  world.querySelectorAll('.signal').forEach(el=>el.remove());
  world.querySelectorAll('.pulse,.quiet,.blocked,.marked').forEach(el=>el.classList.remove('pulse','quiet','blocked','marked'));
  document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.scene===index)));
  const focus=new Set(scene?.keys||[]);
  if(scene){
    let caption=scene.caption;
    const changes={...scene.changes};
    if(id==='ABS-00'&&index===1&&phase){
      changes[5]=phase===1?'새 Pod · 준비 중':'새 Pod · 준비 완료';
      if(phase===2)changes[3]='목표 3 · 준비 3';
      caption=phase===1?'새 UID의 Pod D가 생성됐습니다. 준비 검사가 끝날 때까지 A와 C가 요청을 받습니다.':'Pod D가 준비됐습니다. 교체된 뒤에도 Web은 같은 Service 이름을 사용합니다.';
    }
    if(id==='ABS-00'){
      const hint=[...world.querySelectorAll('.worker-label')].find(t=>t.getAttribute('x')==='588'&&t.getAttribute('y')==='109');
      if(hint)hint.textContent=changes[3]||'목표 3 · 준비 3';
    }
    const play=$('replace-pod');
    if(play)play.textContent=index===1&&phase<2?'다음 단계 →':'교체 과정 ▶';
    $('scene-text').textContent=caption;
    if(map)map.nodes.forEach((n,i)=>{
      const el=world.querySelector('[data-node="'+view.nodes[i]+'"]');
      if(!el)return;
      const external=id==='ABS-05'&&index===1?map.external[i]:null;
      const value=external?.[1]||changes[i]||n.sub;
      el.querySelector('.node-value').textContent=value;
      let name=n.name;
      if(id==='ABS-00'&&i===5&&phase)name='Pod D';
      const key=view.nodes[i], element=E[key];
      if(external)name=external[0];
      element.name=name;
      M.nav[key]=element.drill=external?.[2]||n.to;
      const description=external?.[3]||(name==='Pod D'?'새로 생성된 Pod입니다. 기존 B와 UID가 다릅니다. 준비 검사 결과를 확인하세요.':n.why);
      element.ko=value;
      element.desc=description;
      if(window.atlasLessonRecords)window.atlasLessonRecords[key].explanation=description;
      el.querySelector('.node-title').textContent=name;
      const inspect=$('detail-content').querySelector('[data-inspect="'+i+'"]');
      if(inspect){
        inspect.querySelector('b').textContent=name;
        inspect.querySelector('span').textContent=value;
      }
      for(const label of el.querySelectorAll('.node-title,.node-value')){
        label.removeAttribute('textLength');
        const width=label.classList.contains('node-title')?127:174;
        if(label.getComputedTextLength()>width){
          label.setAttribute('lengthAdjust','spacingAndGlyphs');
          label.setAttribute('textLength',width);
        }
      }
      el.setAttribute('aria-label',name+' · '+value);
      if(scene.focus.includes(String(i))||changes[i])focus.add(view.nodes[i]);
      if(changes[i])el.classList.add(/거부|없음|종료|실패|OOM/.test(value)?'blocked':'marked');
    });
  }
  if(view.topic)return;
  let candidate=null;
  if(view.typ==='graph'){
    world.querySelectorAll('[data-node]').forEach(el=>{
      if(scene&&!selected&&!focus.has(el.dataset.node))el.classList.add('quiet');
    });
    world.querySelectorAll('[data-edge]').forEach(el=>{
      const i=+el.dataset.edge,[a,b]=view.edges[i];
      const active=selected?selected.type==='edge'?+selected.key===i:[a,b].includes(selected.key):!scene||focus.has(a)&&focus.has(b);
      if(!active){el.classList.add('quiet');return;}
      if(id==='ABS-05'&&((index===2&&i===3)||(index===3&&i>=3))){el.classList.add('blocked');return;}
      if(!candidate&&(!map||el.classList.contains('transfer')||selected))candidate=el;
    });
    if(live&&!candidate)world.querySelector('.marked,.station:not(.quiet),[data-node]:not(.dim)')?.classList.add('pulse');
  }else if(view.typ==='sequence'){
    candidate=world.querySelector('[data-step="'+step+'"]');
  }else{
    world.querySelectorAll('[data-deploy]').forEach(el=>{
      if(scene&&index&&!selected)el.classList.add(focus.has(el.dataset.deploy.split(':')[0])?'blocked':'quiet');
    });
    if(live)world.querySelector('.selected,.blocked,[data-deploy]')?.classList.add('pulse');
  }
  if(live)transport(candidate);
}
function toggle(on){
  motion=on;
  if(!on){stop();clearTimeout(timer)}
  paint();
}
function changeScene(i){
  clearTimeout(timer);phase=0;
  scenes.set(view.id,i);
  if(selected)select(null,false);
  try{history.replaceState({...history.state,scene:i},'',location.hash)}catch{}
  paint();
  if(i===1&&view.id==='ABS-00'&&motion)timer=setTimeout(advance,3800);
}
function advance(){
  if(view.id!=='ABS-00')return;
  if(scenes.get(view.id)!==1||phase===2)return changeScene(1);
  clearTimeout(timer);phase++;paint();
  if(motion&&phase<2)timer=setTimeout(advance,3800);
}
$('motion').onclick=()=>{toggle(!motion);save('motion',motion)};
reduced.addEventListener('change',e=>{if(e.matches)toggle(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();clearTimeout(timer)}paint()});
document.addEventListener('keydown',e=>{
  if($('modal').open)return;
  if(e.altKey&&e.key==='ArrowUp'){e.preventDefault();parent();return;}
  if(e.target!==canvas)return;
  const dir={ArrowUp:[0,48],ArrowDown:[0,-48],ArrowLeft:[48,0],ArrowRight:[-48,0]}[e.key];
  if(dir){e.preventDefault();pos.x+=dir[0];pos.y+=dir[1];transform()}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.inspect!=null){
    const key=view.nodes[+b.dataset.inspect];
    select({type:'node',key});
    const el=world.querySelector('[data-node="'+CSS.escape(key)+'"]');
    if(el&&!maps[view.id]){
      const bounds=el.getBoundingClientRect(), box=canvas.getBoundingClientRect();
      const factor=Math.max(1,Math.min(2.5/pos.z,box.width*.65/bounds.width));
      zoom(factor,bounds.x+bounds.width/2-box.x,bounds.y+bounds.height/2-box.y);
      pos.x+=box.x+box.width/2-bounds.x-bounds.width/2;
      pos.y+=box.y+box.height*(innerWidth<=720?.25:.5)-bounds.y-bounds.height/2;
      transform();
    }
  }
  if(b.id==='replace-pod')advance();
  if(b.dataset.scene!=null)changeScene(+b.dataset.scene);
  if(b.dataset.level){
    const level=+b.dataset.level;
    if(level===view.level)return;
    go(study.idFor(study.current(),level));
    $('zoom-ladder').querySelector('[aria-current]')?.focus();
  }
});

$('modal-body').addEventListener('scroll',()=>{if($('query'))window.atlasScroll=$('modal-body').scrollTop});
for(const type of ['part','level','type']){
  $('by-'+type).onclick=()=>{
    mode=type;
    document.querySelectorAll('.switch button').forEach(b=>{
      const on=b.id==='by-'+type;
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
    });
    $('sidebar').querySelector('[data-nav-filter="all"]').click();
  };
}
window.learning={before,mount,paint,lesson,get domain(){return domain},get scene(){return scenes.get(view.id)||0}};
const initialTopic=initialAtlasHash.slice(1).split('/')[0];
if(!V[initialTopic]||V[initialTopic].topic){
  hist=[];cursor=-1;
  const key=initialAtlasHash.split('/')[2];
  const id=V[initialTopic]?.topic?initialTopic:study.start;
  go(id,{replace:true,selected:V[id].nodes.includes(key)?{type:'node',key}:null});
}else{mount();renderNav();renderDetail();}
})();

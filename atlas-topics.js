/* Curriculum position and architecture depth are independent. */
window.study=(()=>{
 const labels=['시스템','컨테이너','컴포넌트','동작 상세'];
 const topics=M.topics;
 const entry={platform:'DEP-01',control:'AUX-01',rollout:'AUX-03',runtime:'C2-03',schedule:'AUX-12',config:'AUX-17',dns:'DYN-08',service:'AUX-04',gateway:'AUX-19',network:'AUX-09',storage:'AUX-07',access:'C3-01',ha:'DEP-09',scale:'AUX-28',maintenance:'AUX-26',diagnosis:'AUX-27'};
 const pinned={
  'C3-01':'access','C3-02':'ha','C3-03':'control','C3-04':'rollout','C3-05':'schedule',
  'C3-06':'runtime','C3-07':'runtime','C3-08':'service','C3-09':'network','C3-10':'dns',
  'C3-11':'storage','C3-12':'storage','C3-13':'gateway','C3-14':'scale','C3-15':'scale',
  'DYN-03':'access','DYN-10':'gateway','DYN-07':'service','DYN-04':'control','DYN-14':'control',
  'C2-02':'control','C2-03':'runtime','C2-04':'service','C2-05':'storage','C2-07':'scale'
 };
 const topicFor=id=>topics.find(t=>t.key===pinned[id])||
  topics.find(t=>t.refs.includes(M.archivedViews[id]||id))||topics[0];
 const alias=id=>/^learn-([a-z]+)-([1-4])$/.exec(id);
 const opening=id=>chapters.find(k=>V[k].part===V[id]?.part);
 const edges=[['ops','k8s','배포와 운영을 요청한다'],['k8s','shop','앱을 배치하고 실행을 관리한다'],['k8s','reg','이미지를 가져온다']];
 const entities=[
  ['ops','운영자','사람','실행할 앱과 목표 수를 정한다'],
  ['k8s','Kubernetes 플랫폼','소프트웨어 시스템','배치와 실행 상태를 관리한다'],
  ['shop','쇼핑몰','업무 시스템','주문을 접수하고 저장한다'],
  ['reg','이미지 저장소','외부 시스템','버전별 실행 이미지를 제공한다']
 ];
 function overview(narrow){
  const points=narrow?[[220,67],[220,263],[220,466],[220,663]]:[[418,68],[418,267],[202,495],[634,495]];
  const paths=narrow?['M220 125V202','M220 321V406','M67 263H26V663H64']:['M418 126V206','M370 325V375H202V434','M466 325V375H634V434'];
  const text=narrow?[[220,169],[220,368],[24,458]]:[[418,171],[221,361],[631,361]];
  return '<svg class="context-system" viewBox="0 0 '+(narrow?'440 733':'836 566')+'" xmlns="http://www.w3.org/2000/svg">'+
   edges.map((e,i)=>{
    const [x,y]=text[i];
    const arrows=narrow?['213,195 220,206 227,195','213,399 220,410 227,399','58,656 69,663 58,670']:
      ['411,199 418,210 425,199','195,427 202,438 209,427','627,427 634,438 641,427'];
    return '<g data-edge="'+i+'"><path d="'+paths[i]+'" stroke="currentColor" stroke-width="2" fill="none"/><polygon points="'+arrows[i]+
      '" fill="currentColor"/><text transform="translate('+x+' '+y+') rotate('+(narrow&&i===2?-90:0)+')" class="rel-label">'+esc(e[2])+'</text></g>';
   }).join('')+entities.map(([key,name,type,description],i)=>{
    const [x,y]=points[i];
    return '<g transform="translate('+x+' '+y+')" class="ctx-'+i+'" data-node="'+key+'"><rect x="-151" y="-57" width="302" height="114" rx="'+(i===0?47:8)+'"/><text y="-29">'+type+'</text><text class="ctx-title" y="4">'+name+'</text><text y="35">'+description+'</text></g>';
   }).join('')+'</svg>';
 }
 V.SYS={id:'SYS',title:'Kubernetes와 쇼핑몰의 역할',part:V['DEP-01'].part,typ:'graph',
  contextLayout:true,nodes:entities.map(x=>x[0]),edges,svg:overview(false),compactSvg:overview(true),
  scope:'시스템 컨텍스트',refs:'R01 R02 R14',summary:'운영자는 실행할 앱을 지정하고, Kubernetes는 앱을 배치합니다. 고객의 주문은 쇼핑몰이 처리합니다.'};
 const routes={api:'01',etcd:'02',cm:'03',sched:'05',kl:'06',ct:'07',proxy:'08',cni:'09',dns:'10',csic:'11',csin:'12',metrics:'14'};
 for(const [k,n] of Object.entries(routes))if(E[k])M.nav[k]=E[k].drill='C3-'+n;
 let state={anchor:'DEP-01',topic:'platform',path:['SYS',...M.paths.platform]};
 const saved=new Map();
 // Preserve the real form (including hidden output and hint panels) across depth changes.
 const drafts=new Map();
 function rememberLab(){
  const panel=$('detail-content').querySelector('.cka-lab[open]');
  if(panel)drafts.set(chapterId(view.id),{panel,offset:$('detail-content').scrollTop});
 }
 function restoreLab(){
  const draft=drafts.get(chapterId(view.id));
  const panel=$('detail-content').querySelector('.cka-lab');
  if(!draft||!panel)return;
  const checkbox=draft.panel.querySelector('[data-cka-complete]');
  if(checkbox)checkbox.checked=panel.querySelector('[data-cka-complete]').checked;
  panel.replaceWith(draft.panel);
  $('detail-content').scrollTop=draft.offset;
  drafts.delete(chapterId(view.id));
 }
 function resolve(id,opts){
  if(opts.depth||opts.course||opts.drill||(serverView(view.id)&&serverView(id)))rememberLab();
  if(view&&state.path.includes(view.id)&&!opts.replace)saved.set(state.topic+'/'+view.id,{step,selected,pos:{...pos}});
  if(opts.course&&Array.isArray(opts.course.path)&&opts.course.path.every(k=>V[k])&&chapters.includes(opts.course.anchor)&&M.paths[opts.course.topic]){state=opts.course;return id}
  if(opts.drill&&id.startsWith('C3-')&&view.id.startsWith('C2-')){
   const target=topicFor(id);
   state={...state,topic:target.key,path:['SYS',view.id,id,M.paths[target.key][2]]};
   return id;
  }
  if(opts.depth){
   const last=saved.get(state.topic+'/'+id);
   if(last)Object.assign(opts,last);
   return id;
  }
  const a=alias(id);
  const t=a?topics.find(t=>t.key===a[1]):topicFor(id);
  if(!t)return 'SYS';
  const path=['SYS',...M.paths[t.key]];
  if(a)id=path[+a[2]-1];
  if(!V[id])return id;
  if(id.startsWith('C2-'))path[1]=id;
  if(id.startsWith('C3-'))path[2]=id;
  if(id.startsWith('DYN-'))path[3]=id;
  let anchor=chapterId(id);
  if(!chapters.includes(anchor))anchor=opening(id)||t.refs.find(k=>chapters.includes(k))||'DEP-01';
  if(a||id.startsWith('C3-')&&!chapters.includes(id))anchor=entry[t.key]||anchor;
  state={anchor,topic:t.key,path,origin:id==='DEP-02'?id:anchor};
  return id;
 }
 function depth(n){
  const focus=selected?.type==='node'?M.nav[selected.key]:null;
  if(n===3&&view.id.startsWith('C2-')&&focus?.startsWith('C3-')){
   go(focus,{drill:true});
   return;
  }
  const id=state.path[n-1];
  if(id!==view.id)go(id,{depth:true});
 }
 function header(){
  const idx=chapters.indexOf(state.anchor),level=state.path.indexOf(view.id)+1;
  const host=serverView(view.id);
  if(host)$('title').textContent=chapterTitle(view.id);

  const kind=level?'L'+level+' '+labels[level-1]:host||view.typ==='deployment'?'배포도':view.id.startsWith('ABS')?'단원 도입':'보조 도식';
  $('scope').textContent=V[state.anchor].part+'  /  '+kind;
  $('crumb').textContent=view.id==='SYS'?'Kubernetes 플랫폼':chapterTitle(state.anchor);
  $('stats').textContent=(idx+1)+' / '+chapters.length;
  $('parent').disabled=level===1||(!level&&!parentMap[view.id]);
  $('parent').title=level>1?V[state.path[level-2]].title:'상위 구조';
  $('layers').hidden=host||!view.id.startsWith('DEP');
  const start=(view.id==='SYS'&&state.anchor==='DEP-01')||view.id.startsWith('ABS');
  for(const [key,i] of [['prev',idx-1],['next',idx+(start?0:1)]]){
   const b=$('course-'+key); b.disabled=!chapters[i];
   b.title=chapters[i]?chapterTitle(chapters[i]):'';
   b.onclick=()=>go(start&&key==='next'&&state.origin?state.origin:chapters[i]);
  }
  $('course-next').textContent=start?'본문 시작':'다음 장';
  $('readmark').hidden=chapterId(view.id)!==state.anchor;
 }
 function mount(){
  serverLesson.mount();restoreLab();
  const ladder=$('zoom-ladder'),id=view.id;
  document.body.classList.toggle('system-map',id==='SYS');
  ladder.hidden=false;
  ladder.innerHTML=state.path.map((target,i)=>'<button data-level="'+(i+1)+'" title="'+esc(V[target].title)+'" '+(target===id?'aria-current="step"':'')+'>L'+(i+1)+'<span> '+labels[i]+'</span></button>').join('');
  if(chapterId(id)!==state.anchor&&!(id==='SYS'&&state.anchor==='DEP-01')&&!id.startsWith('ABS'))ladder.insertAdjacentHTML('beforeend','<button class="return-chapter" data-go="'+(state.origin||state.anchor)+'">본문 복귀</button>');
  if(state.path.includes(id))ladder.insertAdjacentHTML('beforeend','<small>'+esc(topics.find(t=>t.key===state.topic).name)+'</small>');
  document.body.classList.toggle('sequence-view',view.typ==='sequence');
  if(id==='SYS')fit();
  header();
 }
 function contextDetail(){
  const item=selected?.type==='node'?entities.find(e=>e[0]===selected.key):null;
  const rel=selected?.type==='edge'?edges[+selected.key]:null;
  const notes={ops:'목표 수와 버전을 선언합니다. 실제로 실행할 노드의 선택은 스케줄러가 맡습니다.',k8s:'제어 평면에서 원하는 상태를 기록하고 워커 노드에서 앱을 실행합니다.',shop:'웹, 주문 API와 데이터베이스가 함께 주문을 처리합니다. 이 예에서는 모두 클러스터 안에 배치합니다.',reg:'노드의 런타임이 앱을 시작할 때 필요한 이미지를 가져옵니다. 고객의 주문은 이미지 저장소로 전달되지 않습니다.'};
  $('detail-content').innerHTML='<h2>'+esc(item?.[1]||rel?.[2]||'시스템의 역할')+'</h2><p class="v3-explanation">'+esc(item?notes[item[0]]:rel?notes[rel[1]]:view.summary)+'</p>'+
   '<div class="related"><button data-level="2">플랫폼 내부 보기</button><button data-go="'+(state.origin||state.anchor)+'">'+esc(chapterTitle(state.anchor))+' →</button></div>'+
   '<h3>관찰할 질문</h3><p>주문 앱 세 개 중 하나가 사라지면 어떤 프로그램이 새 복제본을 만들까요?</p><div class="related"><button data-go="ABS-00">교체 상황 비교</button><button data-go="C1-01">고객의 주문 경로</button></div>'+references(view);
 }
 function nav(){
  $('nav').innerHTML=topics.map((t,i)=>'<button class="topic-item '+(state.topic===t.key?'active':'')+'" data-go="'+entry[t.key]+'"><small>'+String(i+1).padStart(2,'0')+'</small>'+esc(t.name)+'</button>').join('');
 }
 function extra(id){
  const t=topics.find(item=>entry[item.key]===id);
  if(!t)return '';
  return '<details class="l2-guide"><summary>조건 비교 · '+esc(t.name)+'</summary><h3>기본 상황</h3><p>'+esc(t.levels[1].summary)+'</p><h3>'+esc(t.contrast.label)+'</h3><p>'+esc(t.contrast.summary)+'</p><details><summary>'+esc(t.quiz)+'</summary><p>'+esc(t.answer)+'</p></details></details>';
 }
 return {extra,labels,resolve,alias,nav,header,mount,contextDetail,depth,entry,start:'SYS',state:()=>state,
  up(){const n=state.path.indexOf(view.id);if(n>0)depth(n);return n>=0},
  get anchor(){return state.anchor}};
})();

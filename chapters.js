/* In-place chapter scenes. The underlying lesson, form and selection stay mounted. */
window.chapterScenes=(()=>{
 const panel=$('chapter-scene'), nav=$('zoom-ladder');
 const notesById=JSON.parse($('element-data').textContent).records;
 const scenes=['context','runtime','inside','experiment'];
 const labels=['시스템 맥락 · System Context','실행 구조 · Container','내부 구성 · Component','동작 원리 · 시퀀스와 조건 비교'];
 const cases=new Map();
 let chosen='',active='',index=0,home=null,chapter=null,owner='',timer=0;
 const data=()=>M.chapters[chapterId(view.id)];
 const valid=(id,name)=>scenes.includes(name)||(['DEP-01','DEP-02','DEP-03','DEP-09'].includes(id)&&name==='compare');
 const button=(name,title,on=false)=>'<button type="button" data-open-scene="'+name+'"'+(on?' aria-current="step"':'')+'>'+esc(title)+'</button>';
 const unit=(role,name,note,major=false)=>'<div class="ch-unit '+(major?'ch-major':'')+'"><small>'+esc(role)+'</small><strong>'+esc(name)+'</strong><span>'+esc(note)+'</span></div>';
 const wire=(title,back=false)=>'<div class="ch-wire '+(back?'backward':'')+'"><span>'+esc(title)+'</span><i></i></div>';
 function cancel(){clearInterval(timer);timer=0}
 function close(){
  document.body.classList.remove('platform-home');$('platform-map').hidden=true;
  cancel();active='';index=0;home=null;chapter=null;owner='';
  $('layer-notes').hidden=true;panel.hidden=true;panel.replaceChildren();document.body.classList.remove('chapter-open','chapter-home');
 }
 const stageLabels=['시스템 맥락','실행 구조','내부 구성','동작 원리'];
 const reference={runtime:'전체 실행 도식',inside:'상세 구성도',deployment:'배치도',concept:'개념도',sequence:'시퀀스'};
 const keyOf=c=>c.primary==='sequence'?'experiment':c.primary==='context'?'context':null;
 const current=()=>chapterId(view.id)===study.anchor?(active||chapter?.entry):'';
 const titleOf=(c,i)=>['Kubernetes · '+M.contexts[c.context].label,M.course[study.anchor].title,c.unit+' 내부',c.experiment][i];
 function explain(c,n){
  const note=$('layer-notes');
  note.hidden=!active||n<0;
  if(note.hidden)return;
  const b=M.storyboards[study.anchor],lesson=M.course[study.anchor];
  const text=[
   [lesson.focus,b.actor+' · '+b.action,'Kubernetes의 역할',b.service,'함께 볼 관계',b.other+' · '+b.interaction],
   [c.unit,c.goal,'확대 대상',c.unit+' · '+c.system[1],'읽는 법','선은 실행 프로그램 사이의 요청 또는 전달 관계입니다. 배치 위치나 실행 순서는 별도 그림에서 확인합니다.'],
   [c.unit+' 내부',c.goal,'이 프로그램의 책임',c.responsibilities.join(' '),'읽는 법','기능별 책임을 묶어 표현한 설명용 모델입니다. 내부 기능을 선택하면 관련 조건을 비교할 수 있습니다.'],
   [c.experiment,c.question,'관찰할 차이',lesson.change,'실제 환경에서 확인',M.course[study.anchor].proof]
  ][n];
  note.innerHTML='<small>L'+(n+1)+' · '+labels[n]+'</small><h2>'+esc(text[0])+'</h2><p>'+esc(text[1])+'</p><b>'+esc(text[2])+'</b><p>'+esc(text[3])+'</p><b>'+esc(text[4])+'</b><p>'+esc(text[5])+'</p>'+architecture.sources(study.anchor);
  note.scrollTop=0;
 }
 function toolbar(){
  const id=study.anchor,c=M.chapters[id],pos=chapters.indexOf(id);
  const here=chapterId(view.id)===id,stage=scenes.indexOf(active==='compare'?c.entry:current());
  const ref=reference[c.primary];
  explain(c,stage);
  nav.hidden=false;
  nav.setAttribute('aria-label','장별 C4 탐색');
  nav.innerHTML='<div class="stage-track">'+scenes.map((key,i)=>{
   const label='L'+(i+1)+' '+stageLabels[i],title=label+' · '+titleOf(c,i);
   return '<button data-open-scene="'+key+'" title="'+esc(title)+'" aria-label="'+esc(title)+'" '+(i===stage?'aria-current="step"':'')+'><b>L'+(i+1)+'</b> '+stageLabels[i]+'</button>';
  }).join('')+'</div>';
  const neighbor=dir=>{
   const i=stage<0?(dir<0?-1:0):stage+dir;
   const other=i<0||i>=4;
   const k=other?chapters[pos+dir]:id;
   const label=other?(dir===1?'다음 장 L1':'이전 장 L4'):'L'+(i+1)+' '+stageLabels[i];
   const target=other?M.course[k]?.title:titleOf(c,i);
   return '<button data-walk="'+dir+'" '+(!k?'disabled':'')+' title="'+esc(target||(dir<0?'첫 장':'마지막 장'))+'">'+(dir<0?'← ':'')+(!k?(dir<0?'시작':'마지막 장'):label)+(dir>0&&k?' →':'')+'</button>';
  };
  nav.insertAdjacentHTML('beforeend','<div class="walk">'+neighbor(-1)+'<span>'+(stage<0?'자료':'L'+(stage+1))+'</span>'+neighbor(1)+'</div>');
  const refButton=ref?'<button data-reference>'+ref+'</button>':'';
  const sequence=c.primary==='sequence'?'<button data-lab-view aria-pressed="'+(active==='experiment')+'">조건 실험</button>':'';
  $('lesson-tools').innerHTML=here?refButton+sequence+(view.id==='DEP-03'?button('compare','배치 비교',active==='compare'):'')+mechanisms.actions(id):'<button data-go="'+id+'">장으로 복귀</button>';
  if(here){
   $('scope').textContent=M.course[id].part+'　·　'+(pos+1)+' / '+chapters.length;
   $('crumb').textContent=stage<0?(active==='compare'?'배치 비교':ref)+' · '+chapterTitle(id):'L'+(stage+1)+' '+stageLabels[stage]+' · '+titleOf(c,stage);
   $('subtitle').hidden=false;$('subtitle').textContent=stage===0?M.course[id].focus:stage===1?c.goal:stage===2?c.unit+' · '+c.system[1]:c.question;
   $('parent').disabled=stage===0;
   $('parent').title=stage>0?'L'+stage+' '+stageLabels[stage-1]:'시스템 맥락';
  }
 }
 function walk(dir){
  const n=scenes.indexOf(active==='compare'?chapter.entry:current());
  const i=n<0?(dir<0?-1:0):n+dir;
  if(i<0||i>=4){
   const target=chapters[chapters.indexOf(study.anchor)+dir];
   if(target){go(target);move(dir<0?'experiment':'context',true)}
  }else move(scenes[i]);
  nav.querySelector('[data-walk="'+dir+'"]:not(:disabled)')?.focus({preventScroll:true});
 }
 function mount(path=''){
  if(owner!==view.id){close();mechanisms.reset(view.id);chosen=''}
  chapter=data();owner=view.id;
  const here=!!chapter&&study.anchor===chapterId(view.id);
  document.body.classList.toggle('chapter-home',here);
  $('layers').hidden=true;
  toolbar();
  if(!here)return false;
  if(path)restore(path);
  return true;
 }
 function detailNotes(c){
  if(c.insideNote)return '<p class="ch-answer">'+esc(c.insideNote)+'</p>';
  return (c.details||[]).map(k=>'<details class="ch-explain"><summary>'+esc(E[k].name)+' · '+esc(notesById[k].summary)+'</summary><p>'+esc(notesById[k].explanation)+'</p></details>').join('');
 }
 function diagram(n){
  const c=chapter,id=chapterId(owner);
  if(n===0)return architecture.context(c,id);
  if(n===1)return architecture.runtime(c,id);
  return architecture.inside(c,id)+detailNotes(c)+mechanisms.inside(id);
 }
 const comparisons=[
  ['직접 실행','systemd','127.0.0.1:8080','서비스 재시작 설정','서버 안의 프로세스를 관리합니다.'],
  ['컨테이너 실행','Docker','api:8080','컨테이너 재시작 정책','사용자 정의 브리지에서 컨테이너 이름으로 연결합니다.'],
  ['1노드 구성','kubelet','web:80','Pod 정책과 컨트롤러','같은 네임스페이스의 Service를 사용합니다. 노드 장애 시 다른 서버는 없습니다.']
 ];
 function compare(){
  const [mode,manager,address,policy,desc]=comparisons[index];
  return '<h2>한 서버에서 무엇이 달라질까?</h2>'+choices(comparisons)+
   '<div class="ch-frame"><b>Linux 서버 01　·　'+mode+'</b><div class="ch-network">'+unit('웹','Nginx','요청 수신')+wire(address)+unit('앱','백엔드 API','요청 처리',true)+wire('SQL')+unit('저장소','PostgreSQL','요청 기록')+'</div></div>'+
   '<p class="ch-answer"><strong>'+manager+' · '+policy+'</strong><br>'+desc+'</p>';
 }
 function choices(rows){
  return '<div class="ch-choices" role="group" aria-label="조건 선택">'+rows.map(([label],i)=>'<button type="button" data-case="'+i+'" aria-pressed="'+(index===i)+'">'+esc(label)+'</button>').join('')+'</div>';
 }
 function special(){
  if(owner==='C1-01'){
   const r=chapter.states[index];
   return '<div class="replicas">'+['A','B','C'].map((id,i)=>'<div class="'+(i>=+r[2]?'absent':i>=+r[3]?'waiting':'')+'"><b>Pod '+id+'</b><br>'+(i>=+r[2]?'없음':i>=+r[3]?'준비 중':'준비됨')+'</div>').join('')+'</div>';
  }
  if(owner==='C2-01'){
   const row=chapter.states[index], deficit=+row[3];
   const action=deficit?'ReplicaSet 컨트롤러가 API 서버에 Pod 1개 생성을 요청합니다.':
    index===0?'활성 수가 목표와 같아 추가 생성을 요청하지 않습니다.':'새 Pod D가 집계됐습니다. 활성 수와 준비 수를 비교하세요.';
   return '<div class="replicas"><div>Pod A<br>활성</div><div>Pod B<br>활성</div>'+
    (deficit?'<div class="absent">Pod C<br>손실</div>':index===0?'<div>Pod C<br>활성</div>':'<div class="replacement">Pod D<br>'+(index===2?'준비 중':'준비됨')+'</div>')+
    '</div><p class="ch-answer"><b>목표 '+row[1]+' − 활성 '+row[2]+' = 부족 '+deficit+'</b><br>'+action+'</p>';
  }
  if(owner==='DYN-13'||owner==='DYN-17'||owner==='DYN-04'){
   const row=chapter.states[index];
   const tracks=chapter.fields.map((label,i)=>{
    const value=Number(row[i+1]);
    if(!Number.isFinite(value))return '';
    return '<div class="ch-track"><b>'+esc(label)+'</b>'+Array.from({length:value},()=>'<i></i>').join('')+' '+value+'</div>';
   });
   return '<div class="ch-tracks" aria-hidden="true">'+tracks.join('')+'</div>';
  }
  if(owner==='AUX-17'){
   const src=index?'v2':'v1';
   return '<div class="ch-pods">ConfigMap　<strong>'+src+'</strong>　→　'+chapter.states[index].slice(1).map((v,i)=>'<span class="'+(v===src?'':'ch-down')+'">'+esc(chapter.fields[i])+' '+(v===src?'일치':'이전 값')+'</span>').join('')+'</div>';
  }
  if(owner==='AUX-03'){
   const pods=[['A','B','C'],['A','C'],['A','C','D 준비 중'],['A','C','D'],['A','C']][index];
   return '<div class="ch-pods">Deployment　→　ReplicaSet　→　'+pods.map(k=>'<span>'+k+'</span>').join('')+'</div>';
  }
  if(owner==='AUX-22')return '<div class="ch-pods">테스트 Pod　→　'+(index===2?'송신 차단　×':index===1?'수신 라벨 검사　→':'격리 없음　→')+'　web · TCP 80</div>';
  if(owner==='AUX-11'||owner==='DEP-09'){
   const row=chapter.states[index],total=owner==='AUX-11'?Number(row[1]):3,alive=Number(row[owner==='AUX-11'?2:1]);
   return '<div class="ch-pods">etcd 멤버　'+Array.from({length:total},(_,i)=>'<span class="'+(i<alive?'':'ch-down')+'">'+(i+1)+' '+(i<alive?'응답':'중단')+'</span>').join('')+'</div>';
  }
  if(owner==='AUX-24')return '<div class="ch-pods">stuck-cm　·　'+(index===3?'정리 완료 시 삭제 가능':'example.io/keep-until-cleaned')+'</div>';
  return '';
 }
 function comparison(c){
  const header=['조건',...c.fields];
  return '<table class="ch-matrix"><thead><tr>'+header.map(k=>'<th scope="col">'+esc(k)+'</th>').join('')+
    '</tr></thead><tbody>'+c.states.map((r,i)=>'<tr class="'+(i===index?'ch-selected':'')+'"><th scope="row"><button data-case="'+i+'" aria-pressed="'+(index===i)+'">'+esc(r[0])+'</button></th>'+
    r.slice(1).map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 }
 function allowed(){
  return $('motion').getAttribute('aria-pressed')==='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 function playControl(){
  return allowed()&&!M.maps[chapterId(owner)][0].trial.compare?'<button data-cycle="play">'+(timer?'일시정지':'▶ 과정 재생')+'</button>':'';
 }
 function reasoning(c,row){
  const p=c.signals[index];
  const result=row.slice(1).map((v,i)=>'<span>'+esc(c.fields[i])+' <b>'+esc(v)+'</b></span>').join('');
  return '<div class="causal" aria-live="polite"><div><small>조건</small><b>'+esc(row[0])+'</b></div>'+wire('판단')+
   '<div><small>'+esc(c.unit)+'</small><b>'+esc(c.parts[p])+'</b><span>'+esc(c.responsibilities[p])+'</span></div>'+wire('관찰')+
   '<div><small>결과</small>'+result+'</div></div>';
 }
 function animate(previous){
  if(!allowed())return;
  panel.querySelectorAll('.ch-wire em').forEach(dot=>dot.remove());
  const pulse=panel.querySelectorAll('.ch-wire i');
  pulse.forEach((line,i)=>{
   const dot=document.createElement('em');line.append(dot);
   const vertical=line.clientHeight>line.clientWidth;
   const end=vertical?'translateY('+line.clientHeight+'px)':'translateX('+line.clientWidth+'px)';
   dot.animate([{opacity:0,transform:'none'},{opacity:1,offset:.15},{opacity:1,offset:.82},{opacity:0,transform:end}],
    {duration:830,delay:150+i*950,easing:'ease-in-out'});
  });
  if(active==='inside'&&M.storyboards[chapterId(owner)].layout!=='branches'){
   panel.querySelectorAll('[data-part]').forEach((part,i)=>part.animate(
    [{borderColor:'var(--line)'},{borderColor:'var(--accent)',background:'var(--tint)'},{borderColor:'var(--line)'}],
    {duration:850,delay:i*620}));
  }
  if(active!=='experiment')return;
  const row=chapter.states[index];
  panel.querySelectorAll('.obs-bar i').forEach(el=>el.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:560,easing:'ease-out'}));
  panel.querySelectorAll('.obs-tile.lit,.obs-tile.off').forEach(el=>el.animate([{transform:'translateY(4px)',opacity:.45},{transform:'none',opacity:1}],{duration:450}));
  panel.querySelectorAll('.demand').forEach(bar=>{
   const old=previous?parseInt(previous[0])/900:0;
   bar.animate([{transform:'scaleX('+old+')'},{transform:'scaleX('+parseInt(row[0])/900+')'}],{duration:840,easing:'ease-out'});
  });
  panel.querySelectorAll('.ch-pods span,.replicas>div').forEach((item,i)=>{
   if(owner==='C2-01'){
    if(i===2&&previous)item.animate(item.classList.contains('absent')?
     [{opacity:1},{opacity:.25,transform:'scale(.94)'},{opacity:1}]:
     [{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],
     {delay:index===2?1700:0,duration:600,fill:'backwards',easing:'ease-out'});
    return;
   }
   if(item.classList.contains('ch-down'))item.animate([{opacity:1},{opacity:.25},{opacity:1}],{duration:800});
   else if(!previous||previous[i+1]!==row[i+1])item.animate([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:480,delay:i*120});
  });
  panel.querySelectorAll('.causal>div:not(.ch-wire)').forEach((box,i)=>box.animate(
   [{boxShadow:'none'},{boxShadow:'inset 0 -3px var(--accent)'},{boxShadow:'none'}],{duration:930,delay:i*910}));
  panel.querySelectorAll('.ch-track').forEach((el,i)=>{
   if(previous?.[i+1]===row[i+1])return;
   el.animate([{backgroundColor:'var(--tint)'},{backgroundColor:'transparent'}],{duration:980,delay:1750});
   el.querySelectorAll('i').forEach((dot,j)=>{
    if(j>=Number(previous?.[i+1]||0))dot.animate([{transform:'scale(.15)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:420,delay:1750+j*80,fill:'backwards'});
   });
  });
 }
 function motionChanged(){
  if(!allowed())document.querySelectorAll('.rm-token').forEach(t=>t.remove());
  if(!allowed())$('platform-map').getAnimations({subtree:true}).forEach(a=>a.cancel());
  if(!active)return;
  cancel();panel.getAnimations({subtree:true}).forEach(a=>a.cancel());
  const control=panel.querySelector('.cycle-play');
  if(control)control.innerHTML=playControl();
  if(allowed())animate();
 }
 function experiment(){
  const alternate=architecture.repairPanel(chapterId(owner))
  if(alternate)return alternate;
  const c=chapter,row=c.states[index],trial=M.maps[chapterId(owner)][0].trial,matrix=trial.compare;
  return '<small>모의 관찰 · '+esc(c.unit)+(chosen?' / '+esc(chosen):'')+'</small><h2>'+esc(c.experiment)+'</h2>'+'<div class="ch-controls"><button data-cycle="prev" '+(!index?'disabled':'')+'>← 이전 조건</button><span>'+ (index+1)+' / '+c.states.length+'</span><button data-cycle="next">'+(index===c.states.length-1?'첫 조건':'다음 조건 →')+'</button>'+
    '<span class="cycle-play">'+playControl()+'</span>'+'</div>'+(matrix?comparison(c):choices(c.states))+
   RelationMap.delta(trial,index)+observations(chapterId(owner),c,index)+special()+
   mechanisms.experiment(owner,index)+
    reasoning(c,row)+'<p class="story-proof">확인할 증거　'+esc(M.course[chapterId(owner)].proof)+'</p><details class="story-reveal"><summary>판단 근거와 정답 확인</summary><p class="ch-answer">'+esc(c.answer)+'</p></details>'+architecture.sources(chapterId(owner));
 }
 function render(){
  const n=scenes.indexOf(active),compareMode=active==='compare',c=chapter;
  const names=[M.course[chapterId(owner)].focus,c.primary==='runtime'?chapterTitle(owner):c.unit,c.unit+' 내부',c.experiment];
  panel.innerHTML='<div class="ch-wrap"><div class="ch-heading"><small>'+esc(compareMode?'보조 보기 · 배치 비교':'L'+(n+1)+'　'+labels[n])+'</small>'+button('','장 대표 도식 · '+(reference[c.primary]||'L'+(scenes.indexOf(c.primary)+1)+' '+stageLabels[scenes.indexOf(c.primary)]))+'</div>'+
   (compareMode?(owner==='DEP-03'?compare():'')+mechanisms.topology():n===3?experiment():diagram(n))+
   (compareMode?'':'<div class="ch-continue">'+(n<3?button(scenes[n+1],'L'+(n+2)+' · '+(n===0?'실행 구조 보기':names[n+1])+' →'):chapters.indexOf(study.anchor)<chapters.length-1?'<button data-walk="1">다음 장 · '+esc(chapterTitle(chapters[chapters.indexOf(study.anchor)+1]))+' →</button>':button('','마지막 장 본문으로'))+'</div>')+'</div>';
 }
 function open(name,at=0,restorePoint=null){
  if(!chapter||!valid(owner,name))return;

  cancel();stop();
  if(!active)home=restorePoint||{selected,step,tab,pos:{...pos},scroll:$('main').scrollTop,detail:$('detail-content').scrollTop,server:$('server-view').scrollTop,focus:name};
  active=name;index=Math.max(0,Math.min(Number.isInteger(at)?at:0,(active==='compare'?3:chapter.states.length)-1));
  document.body.classList.add('chapter-open');panel.hidden=false;
  $('parent').disabled=false;$('parent').title='이 장에서 한 단계 위로';
  toolbar();render();architecture.sync();animate();panel.scrollTop=0;$('main').scrollTop=0;
 }
 function back(){
  if(!active)return;
  const saved=home;
  cancel();active='';index=0;home=null;panel.hidden=true;panel.replaceChildren();
  document.body.classList.remove('chapter-open');study.header();toolbar();
  if(saved){
   if(JSON.stringify(saved.selected)!==JSON.stringify(selected)||saved.step!==step){
    selected=saved.selected||null;step=saved.step||0;tab=saved.tab||'overview';
    if(view.typ==='sequence')setStep(step,false,{deferHash:true});
    applySelection();renderDetail();
   }
   nav.querySelector('[data-open-scene="'+saved.focus+'"]')?.focus({preventScroll:true});
   $('main').scrollTop=saved.scroll;$('detail-content').scrollTop=saved.detail;$('server-view').scrollTop=saved.server;
   if(saved.pos){pos={...saved.pos};transform()}
  }
 }
 function restore(path,point){
  const [,kind,name,num]=path.split('/');
  if(kind==='scene'&&valid(owner,name)&&(name==='experiment'||name!==keyOf(chapter)))open(name,Number(num),point);else back();
 }
 function move(name,replace=false){
  if(chapterId(view.id)!==study.anchor||!chapter){go(study.anchor);replace=true}
  if(!name&&!active)return;
  architecture.remember();
  if(name!=='experiment')chosen='';
  if(!name||name===keyOf(chapter))back();
  else {
   const reading=architecture.snapshot()?.s
   if(name==='experiment'&&reading?.at>=0&&!reading.repair)open(name,reading.at)
   else open(name,cases.get(owner+'/'+name)||0)
  }

  if(name==='context'&&view.id==='C1-01'&&$('platform-map').hidden){
   select(null,false);
   mechanisms.mount(view.id);
  }
  architecture.sync();architecture.animateOpen();atlasV3.sceneHistory(!replace);
  if(active)(nav.querySelector('[aria-current]')||panel.querySelector('.ch-heading button')).focus({preventScroll:true});
 }
 function experimentView(at){
  if(!chapter)return;
  const saved=architecture.snapshot()?.s
  open('experiment',at??(saved?.at>=0&&!saved.repair?saved.at:cases.get(owner+'/experiment')||0));
  atlasV3.sceneHistory(true);
 }
 function choose(i,focus){
  const previous=chapter.states[index];
  if(active==="experiment")architecture.setCase(chapterId(owner),i);
  index=i;cases.set(owner+'/'+active,i);
  render();animate(previous);atlasV3.sceneHistory(false);
  const el=panel.querySelector(focus);
  (el?.disabled?panel.querySelector('[data-case][aria-pressed=true]'):el)?.focus({preventScroll:true});
 }
 function click(e){
  const b=e.target.closest('button');if(!b)return;
  const {openScene,cycle}=b.dataset;
  if(b.hasAttribute('data-reference')){
   if(active)move('');
   if(!serverView(view.id)&&['concept','deployment'].includes(chapter.primary))mechanisms.reference();
   return;
  }
  if(b.hasAttribute('data-lab-view')){experimentView();return}
  if(b.dataset.walk){walk(+b.dataset.walk);return}
  if(b.dataset.part!=null){
   const i=+b.dataset.part;
   chosen=chapter.parts[i];
   const scenario=chapter.trace?.[i]??chapter.signals.indexOf(i);
   if(scenario>=0)cases.set(owner+'/experiment',scenario);
   experimentView(scenario>=0?scenario:0);return;
  }
  if(openScene!==undefined){move(openScene);return}
  if(b.dataset.case!=null){chosen='';cancel();choose(+b.dataset.case,'[data-case="'+b.dataset.case+'"]');return}
  if(!cycle)return;
  chosen='';
  const count=chapter.states.length;
  if(cycle==='play'){
   if(timer)cancel();else{
    if(index===count-1)index=0;
    timer=setInterval(()=>{
     if(document.hidden||document.querySelector('dialog[open]'))return;
     if(index+1===count-1)cancel();
     choose(index+1,'[data-cycle="play"]');
    },4100);
   }
   choose(index,'[data-cycle="play"]');
  }else{cancel();choose((index+(cycle==='next'?1:-1)+count)%count,'[data-cycle="'+cycle+'"]')}
 }
 panel.addEventListener('click',click);nav.addEventListener('click',click);$('lesson-tools').addEventListener('click',click);
 return {mount,close,restore,move,experimentView,motionChanged,get home(){return home},get hash(){return active?'#'+owner+'/scene/'+active+'/'+index:''},
 up(){
  if(!chapter||study.anchor!==chapterId(owner))return false;
  const n=scenes.indexOf(active==='compare'?chapter.entry:current());
  if(n>0)move(scenes[n-1]);else if(n<0)move(active?'':'context');
  return true;
 }};
})();

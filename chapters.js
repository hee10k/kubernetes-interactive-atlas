/* In-place chapter scenes. The underlying lesson, form and selection stay mounted. */
window.chapterScenes=(()=>{
 const panel=$('chapter-scene'), nav=$('zoom-ladder');
 const notesById=JSON.parse($('element-data').textContent).records;
 const scenes=['context','runtime','inside','experiment'];
 const labels=['시스템 맥락','실행 구조','내부 기능','동작 실험'];
 const cases=new Map();
 let active='',index=0,home=null,chapter=null,owner='',timer=0;
 const data=()=>M.chapters[chapterId(view.id)];
 const valid=(id,name)=>scenes.includes(name)||(id==='DEP-03'&&name==='compare');
 const button=(name,title,on=false)=>'<button type="button" data-open-scene="'+name+'"'+(on?' aria-current="step"':'')+'>'+esc(title)+'</button>';
 const unit=(role,name,note,major=false)=>'<div class="ch-unit '+(major?'ch-major':'')+'"><small>'+esc(role)+'</small><strong>'+esc(name)+'</strong><span>'+esc(note)+'</span></div>';
 const wire=(title,back=false)=>'<div class="ch-wire '+(back?'backward':'')+'"><span>'+esc(title)+'</span><i></i></div>';
 function cancel(){clearInterval(timer);timer=0}
 function close(){
  cancel();active='';index=0;home=null;chapter=null;owner='';
  panel.hidden=true;panel.replaceChildren();document.body.classList.remove('chapter-open','chapter-home');
 }
 function mount(path=''){
  if(owner!==view.id)close();
  chapter=data();owner=view.id;
  if(!chapter||study.anchor!==chapterId(view.id)){close();return false}
  document.body.classList.add('chapter-home');
  $('layers').hidden=true;
  nav.hidden=false;
  nav.setAttribute('aria-label','이 장에서 살펴보기');
  nav.innerHTML=button('context','구조 보기')+button('experiment',chapter.experiment+' 실험')+
    (view.id==='DEP-03'?button('compare','서버 한 대와 비교'):'');
  $('subtitle').hidden=false;$('subtitle').textContent=chapter.question;
  if(path)restore(path);
  return true;
 }
 function detailNotes(c){
  if(c.insideNote)return '<p class="ch-answer">'+esc(c.insideNote)+'</p>';
  return (c.details||[]).map(k=>'<details class="ch-explain"><summary>'+esc(E[k].name)+' · '+esc(notesById[k].summary)+'</summary><p>'+esc(notesById[k].explanation)+'</p></details>').join('');
 }
 function diagram(n){
  const c=chapter,[actor,intent]=c.actor,[system,purpose]=c.system,[source,input]=c.caller,[target,output]=c.peer;
  if(n===0)return '<div class="ch-context">'+unit('이용 주체',actor,'')+wire(intent)+unit('대상 시스템',system,purpose,true)+'</div>';
  if(n===1)return '<div class="ch-network">'+
   unit('협력 대상',source,'')+wire(input,c.inputDirection==='out')+unit('살펴볼 실행 단위',c.unit,purpose,true)+wire(output)+unit('협력 대상',target,'')+'</div>';
  return '<div class="ch-frame"><b>'+esc(c.unit)+' · 내부 기능</b><div class="ch-parts">'+
   c.parts.map((p,i)=>unit('기능 0'+(i+1),p,i===0?input:i===2?output:'',i===1)).join('')+
   '</div></div><p class="ch-note">함께 동작하는 대상　'+esc(source)+(source===target?'':' · '+esc(target))+'</p>'+detailNotes(c);
 }
 const comparisons=[
  ['직접 실행','systemd','127.0.0.1:8080','서비스 재시작 설정','서버 안의 프로세스를 관리합니다.'],
  ['컨테이너 실행','Docker','api:8080','컨테이너 재시작 정책','사용자 정의 브리지에서 컨테이너 이름으로 연결합니다.'],
  ['1노드 구성','kubelet','shop-api:80','Pod 정책과 컨트롤러','같은 네임스페이스의 Service를 사용합니다. 노드 장애 시 다른 서버는 없습니다.']
 ];
 function compare(){
  const [mode,manager,address,policy,desc]=comparisons[index];
  return '<h2>한 서버에서 무엇이 달라질까?</h2>'+choices(comparisons)+
   '<div class="ch-frame"><b>Linux 서버 01　·　'+mode+'</b><div class="ch-network">'+unit('웹','Nginx','요청 수신')+wire(address)+unit('앱','주문 API','주문 처리',true)+wire('SQL')+unit('저장소','PostgreSQL','주문 기록')+'</div></div>'+
   '<p class="ch-answer"><strong>'+manager+' · '+policy+'</strong><br>'+desc+'</p>';
 }
 function choices(rows){
  return '<div class="ch-choices" role="group" aria-label="조건 선택">'+rows.map(([label],i)=>'<button type="button" data-case="'+i+'" aria-pressed="'+(index===i)+'">'+esc(label)+'</button>').join('')+'</div>';
 }
 function special(){
  if(owner==='DYN-13'||owner==='DYN-17'||owner==='C2-01'||owner==='DYN-04'){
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
  if(owner==='AUX-22')return '<div class="ch-pods">테스트 Pod　→　'+(index===2?'송신 차단　×':index===1?'수신 라벨 검사　→':'격리 없음　→')+'　shop-api · TCP 80</div>';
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
 function experiment(){
  const c=chapter,row=c.states[index],base=c.states[0];
  const numeric=owner==='AUX-12';
  const matrix=c.visual==='comparison';
  const compareWithFirst=!matrix;
  const max=Math.max(...c.states.flatMap(s=>s.slice(1).map(x=>parseFloat(x)||0)),1);
  return '<h2>'+esc(c.experiment)+'</h2>'+(matrix?comparison(c):choices(c.states))+special()+
   '<div aria-live="polite" class="ch-values'+(matrix?' matrix-recap':'')+'">'+c.fields.map((field,i)=>{
    const x=row[i+1],diff=index>0&&base[i+1]!==x;
    const bar=numeric&&Number.isFinite(parseFloat(x))?'<meter min="0" max="'+max+'" value="'+parseFloat(x)+'" aria-label="'+esc(field)+'"></meter>':'';
    return '<div class="'+(diff?'changed':'')+'"><small>'+esc(field)+'</small><strong>'+esc(x)+'</strong>'+bar+(diff&&compareWithFirst?'<span>'+esc(base[0])+' · '+esc(base[i+1])+'</span>':'')+'</div>';
   }).join('')+'</div><div class="ch-controls"><button data-cycle="prev" '+(!index?'disabled':'')+'>← 이전</button><span>'+ (index+1)+' / '+c.states.length+'</span><button data-cycle="next">'+(index===c.states.length-1?'처음으로':'다음 →')+'</button>'+
    ($('motion').getAttribute('aria-pressed')==='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'<button data-cycle="play">'+(timer?'일시정지':'자동 보기')+'</button>':'')+'</div>'+
    '<p class="ch-answer">'+esc(c.answer)+'</p>';
 }
 function render(){
  const n=scenes.indexOf(active),compareMode=active==='compare',c=chapter;
  const names=[c.system[0],c.unit,'내부 기능',c.experiment];
  const path=compareMode?'':'<nav aria-label="현재 장의 설명 범위">'+names.map((label,i)=>button(scenes[i],label,i===n)).join('')+'</nav>';
  const notes=['다음 화면에서는 '+c.system[1]+'에 참여하는 '+c.unit+'의 역할을 살펴봅니다.',
   '가운데 강조한 실행 단위를 펼치면 '+c.parts.join(' · ')+' 기능을 볼 수 있습니다.',
   '다음 실험에서 '+c.fields.join(' · ')+' 항목이 어떻게 달라질지 예상해 보세요.'];
  panel.innerHTML='<div class="ch-wrap"><div class="ch-heading"><small>'+esc(compareMode?'실행 환경 비교':labels[n])+'</small>'+button('',compareMode?'← 1노드 구성으로':'← 본문으로')+'</div>'+path+
   (compareMode?compare():n===3?experiment():'<h2>'+esc(names[n])+'</h2>'+diagram(n)+'<p class="ch-note">'+esc(notes[n])+'</p><div class="ch-continue">'+button(scenes[n+1],names[n+1]+' 보기 →')+'</div>')+
   '</div>';
 }
 function open(name,at=0,restorePoint=null){
  if(!chapter||!valid(owner,name))return;
  cancel();stop();
  if(!active)home=restorePoint||{selected,step,tab,pos:{...pos},scroll:$('main').scrollTop,detail:$('detail-content').scrollTop,server:$('server-view').scrollTop,focus:name};
  active=name;index=Math.max(0,Math.min(Number.isInteger(at)?at:0,(active==='compare'?3:chapter.states.length)-1));
  document.body.classList.add('chapter-open');panel.hidden=false;
  $('parent').disabled=false;$('parent').title='이 장에서 한 단계 위로';
  render();panel.scrollTop=0;$('main').scrollTop=0;
 }
 function back(){
  if(!active)return;
  const saved=home;
  cancel();active='';index=0;home=null;panel.hidden=true;panel.replaceChildren();
  document.body.classList.remove('chapter-open');study.header();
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
  if(kind==='scene'&&valid(owner,name))open(name,Number(num),point);else back();
 }
 function move(name){
  if(name)open(name,cases.get(owner+'/'+name)||0);else back();
  atlasV3.sceneHistory(true);
  if(active)(panel.querySelector('[aria-current]')||panel.querySelector('.ch-heading button')).focus({preventScroll:true});
 }
 function choose(i,focus){
  index=i;cases.set(owner+'/'+active,i);render();atlasV3.sceneHistory(false);
  const el=panel.querySelector(focus);
  (el?.disabled?panel.querySelector('[data-case][aria-pressed=true]'):el)?.focus({preventScroll:true});
 }
 function click(e){
  const b=e.target.closest('button');if(!b)return;
  const {openScene,cycle}=b.dataset;
  if(openScene!==undefined){move(openScene);return}
  if(b.dataset.case!=null){cancel();choose(+b.dataset.case,'[data-case="'+b.dataset.case+'"]');return}
  if(!cycle)return;
  const count=chapter.states.length;
  if(cycle==='play'){
   if(timer)cancel();else{
    if(index===count-1)index=0;
    timer=setInterval(()=>{
     if(document.hidden)return;
     if(index+1===count-1)cancel();
     choose(index+1,'[data-cycle="play"]');
    },3000);
   }
   choose(index,'[data-cycle="play"]');
  }else{cancel();choose((index+(cycle==='next'?1:-1)+count)%count,'[data-cycle="'+cycle+'"]')}
 }
 panel.addEventListener('click',click);nav.addEventListener('click',click);
 return {mount,close,restore,get home(){return home},get hash(){return active?'#'+owner+'/scene/'+active+'/'+index:''},
 up(){if(!active)return false;move(scenes[scenes.indexOf(active)-1]||'');return true}};
})();

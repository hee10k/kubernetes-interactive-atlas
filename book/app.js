'use strict'
const $=s=>document.querySelector(s),svg=$('svg'),side=$('aside'),units=D.units
const levels=['시스템 맥락','실행 구조','내부 구성','동작 확대']
const parts=['실행 환경과 API','제어와 배치','워크로드와 저장소','서비스와 네트워크','설치와 운영','장애 진단']
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(action,value,label,cls='')=>`<button data-${action}="${esc(value)}" class="${cls}">${esc(label)}</button>`
const num=i=>String(i+1).padStart(2,'0')
const mainKey=i=>units[Math.floor(i/4)].ids[0]
const owner=k=>units.findIndex(u=>u.ids.includes(k))
const startBox=()=>[0,0,720,500]
const storage='atlas-book-1'
let progress={read:[],solved:[],last:0}
try{Object.assign(progress,JSON.parse(localStorage.getItem(storage)))}catch{}
function persist(){try{localStorage.setItem(storage,JSON.stringify(progress))}catch{}}
function start(r){return {r,k:mainKey(r),l:r%4,i:0,p:-1,box:startBox(),scroll:0,opened:[],answer:null}}
let state=start(0),trail=[],timer,drag,cards
const chapter=()=>Math.floor(state.r/4)
function snap(){return {...state,box:state.box.slice(),scroll:side.scrollTop,opened:[...side.querySelectorAll('details')].map((d,i)=>d.open?i:-1).filter(i=>i>=0)}}
function saveURL(push=false){
 const {r,k,l,i,p}=state,hash='#read='+r+'&map='+k+'&level='+l+'&event='+i+'&pick='+p
 try{history[push?'pushState':'replaceState']({state:snap(),trail},'',hash)}catch{}
}
function fromHash(){
 const h=new URLSearchParams(location.hash.slice(1)),r=Number(h.get('read'))
 state=start(Number.isInteger(r)&&r>=0&&r<96?r:0)
 trail=[]
 const k=h.get('map'),l=Number(h.get('level')),i=Number(h.get('event')),p=Number(h.get('pick'))
 if(owner(k)>=0&&Number.isInteger(l)&&l>=0&&l<=3){
  if(k!==state.k||l!==state.l||p>=0&&h.has('pick'))trail.push(state)
  state={...state,k,l,i:Number.isInteger(i)&&i>=0&&i<D.chapters[k].states.length?i:0,p:h.has('pick')&&Number.isInteger(p)&&p>=0&&p<10?p:-1}
 }
}
function go(r){
 if(!Number.isInteger(r)||r<0||r>=96)return
 saveURL();stop();state=start(r);trail=[];progress.last=r;persist();render();saveURL(true)
}
function explore(k,l,p=-1){
 saveURL();stop();trail.push(snap());if(trail.length>20)trail.splice(1,1)
 state={...start(state.r),k,l,p,trace:k===state.k?state.trace:undefined,box:p>=0?state.box:startBox()}
 render();saveURL(true)
}
function restore(all){
 if(!trail.length)return
 saveURL();stop();state=all?trail[0]:trail.pop();if(all)trail=[]
 render();saveURL(true)
}
window.onpopstate=e=>{stop();if(e.state?.state){state=e.state.state;trail=e.state.trail}else fromHash();render()}
function stop(){clearInterval(timer);timer=null}
function tick(i,auto=false){
 if(!auto)stop()
 const n=D.chapters[state.k].states.length
 if(i<0||i>=n)return
 state=snap();state.i=i;state.p=-1
 if(state.k==='AUX-04'&&i<3)state.answer=null
 if(i===n-1)stop()
 paint();clock();explain();saveURL()
}
function play(){
 if(timer){stop();clock();return}
 if(state.i===D.chapters[state.k].states.length-1)tick(0)
 timer=setInterval(()=>tick(state.i+1,true),3700);clock()
}
// The additional event sequences have different teaching goals from their structural maps.
Object.assign(D.chapters['C1-01'],{experiment:'앱 요청과 변경 요청',fields:['출발','도착','결과'],states:[
 ['웹 요청','사용자','앱','페이지 요청'],['응답','앱','사용자','200 OK'],['변경 요청','개발자','API 서버','권한 확인'],['권한 부족','API 서버','개발자','403 Forbidden']],answer:'이 예에서는 개발자의 변경 권한이 부족해 수정이 거절됩니다. 앱의 기존 실행 상태와 요청 경로는 유지됩니다.'})
Object.assign(D.chapters['AUX-03'],{experiment:'Pod 교체',fields:['활성','준비','세 번째 자리'],states:[
 ['평형','3','3','Pod C'],['삭제 관측','2','2','빈 자리'],['부족분 계산','2','2','1개 필요'],['생성 요청 수락','3','2','Pod D · 대기'],['노드 배정','3','2','Pod D · 배정'],['실행 시작','3','2','Pod D · 실행'],['준비 확인','3','3','Pod D · 준비']]})
Object.assign(D.chapters['AUX-04'],{experiment:'서비스 접속 실패',fields:['관찰 지점','증거'],states:[
 ['이름 조회','DNS','api → 10.96.0.10'],['대상 주소','EndpointSlice','ENDPOINTS  <none>'],['선택 조건','Service','app=api'],['준비된 Pod','라벨 · 3개 모두 Ready','app=backend'],['조건 수정 후','주소 3개','HTTP 200']],answer:'같은 네임스페이스에서 의도한 대상만 app=backend를 사용합니다. 이 예에서는 Service 조건을 이 라벨에 맞춘 뒤 주소와 HTTP 응답을 재확인합니다.'})
D.chapters['DYN-05'].visual='comparison'
const cases={
 'C1-01':['기존 앱에 대한 사용자 요청입니다.','앱은 현재 정상입니다.','다른 경로로 새 버전을 제출합니다.','인가 단계에서 거절됩니다. 이미 실행 중인 앱과 구분하세요.'],
 'AUX-03':['목표와 활성 수가 모두 3입니다.','기존 Pod C가 목록에서 사라졌습니다.','ReplicaSet 컨트롤러가 3 − 2를 계산합니다.','새 UID를 가진 Pod D가 기록됩니다.','스케줄러가 실행할 노드를 선택합니다.','kubelet이 컨테이너를 시작합니다.','준비 조건이 충족됩니다.'],
 'AUX-04':['클라이언트에서 예상한 ClusterIP로 해석됩니다.','kubectl get endpointslices -l kubernetes.io/service-name=api','kubectl get svc api -o yaml','kubectl get pods --show-labels','수정 전후 결과를 대조하세요.']
}
function label(x,y,value,max=270,cls=''){
 return `<text class="${cls}" data-max="${max}" x="${x}" y="${y}">${esc(value)}</text>`
}
function node(x,y,w,name,caption,body,hot=false,level=null){
 const id=cards.push({name,body,level})-1
 return `<g data-node="${id}" tabindex="0" role="button" class="${state.p===id||state.p<0&&hot?'hot':''}" aria-label="${esc(name+' · '+caption)}"><rect class="card" x="${x-w/2}" y="${y-44}" width="${w}" height="88" rx="13"/>${label(x,y-6,name,w-20,'name')}${label(x,y+23,caption+(level!=null?' ↗':''),w-20,'caption')}</g>`
}
const edge=(d,x,y,txt,w=180)=>`<path d="${d}" class="flow" marker-end="url(#arrow)"/>${label(x,y,txt,w,'verb')}`
const scope=(y,h,t)=>`<rect x="17" y="${y}" width="686" height="${h}" rx="18" class="scope"/>${label(360,y+31,t,625,'caption')}`
function dynamic(c){
 const i=state.i,[title,...v]=c.states[i],n=c.states.length,previous=c.states[i-1]
 let out=label(360,51,c.experiment,610,'caption')+label(360,97,title,620,'name')
 if(state.k==='C1-01'){
  out+=node(138,261,224,v[0],'출발',cases[state.k][i])+node(582,261,224,v[1],'도착',cases[state.k][i],true)
  out+=edge('M250 261H470',360,228,v[2],200)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)out+='<circle r="6" fill="var(--green)"><animateMotion path="M250 261H470" dur="1.1s" fill="freeze"/></circle>'
 }else if(state.k==='AUX-11'&&/^\d+$/.test(v[0])&&/^\d+$/.test(v[1])){
  const n=+v[0],ok=+v[1]
  for(let j=0;j<n;j++){
   const x=360+(j-(n-1)/2)*129
   out+=`<g class="${j<ok?'hot':'change'}"><rect class="card" x="${x-58}" y="163" width="116" height="104" rx="16"/>${label(x,202,'etcd '+(j+1),106,'name')}${label(x,239,j<ok?'응답':'중단',104)}</g>`
  }
  out+=label(360,327,'응답 '+ok+' / '+n+'　·　과반수 '+(Math.floor(n/2)+1)+' 필요',590,'name')+label(360,372,v[2],580)
 }else if(state.k==='DYN-05'){
  const required=parseInt(title)
  ;[400,800].forEach((free,j)=>{
   const y=174+j*98
   out+=label(116,y,'노드 '+(j?'B':'A'),137,'name')+label(116,y+30,free+'m 여유',137,'caption')
   out+=`<rect x="211" y="${y-18}" width="320" height="30" rx="6" fill="var(--line)"/><rect x="211" y="${y-18}" width="${free*.32}" height="30" rx="6" fill="var(--green)"/><path d="M${211+required*.32} ${y-28}v52" stroke="var(--gold)" stroke-width="5"/>`
   out+=label(618,y+5,v[j],110,'name')
  })
  out+=label(360,352,'세로선은 CPU 요청량 '+title,540,'caption')+label(360,387,v[2],620,'name')
 }else if(state.k==='AUX-22'||state.k==='AUX-08'){
  const policy=state.k==='AUX-22'
  const paths=policy?[[c.fields[1],v[1]],[c.fields[2],v[2]]]:[[v[0]+' · '+v[1],v[2]]]
  paths.forEach(([sender,result],j)=>{
   const y=policy?181+j*125:240,ok=result==='허용'
   out+=node(158,y,244,sender,policy?'송신 Pod':'요청 범위',c.answer)
   out+=node(562,y,244,policy?'수신 Pod':'API 서버',result,c.answer,ok)
   if(ok)out+=edge('M280 '+y+'H440',360,y-24,result,135)
   else out+=`<path d="M280 ${y}H360 m-11 -11l22 22m-22 0l22 -22" stroke-width="4" fill="none" stroke="var(--gold)"/>`+label(360,y-23,result,125,'name')
  })
  out+=label(360,390,policy?'수신 조건　'+v[0]:'역할이 허용한 범위와 동사를 확인하세요',576,'caption')
 }else if(state.k==='DYN-11'){
  out+=scope(126,253,'VXLAN · 노드 사이의 전송 구간')
  out+=`<g class="${i?'hot':'change'}"><rect class="card" x="71" y="179" width="578" height="164" rx="18"/>${label(360,217,'바깥쪽　노드 1 → 노드 2',500,'name')}</g><g class="${i?'':'hot'}"><rect class="card" x="126" y="243" width="468" height="73" rx="10"/>${label(360,286,'안쪽　Pod A → Pod B',421,'name')}</g>`
 }else if(state.k==='DEP-01'){
  for(let j=0;j<2;j++){
   const x=195+j*330
   out+=node(x,194,280,c.fields[j],v[j],c.answer,v[j]==='파일 있음')
   out+=`<path class="flow" d="M${x} 238V304"/>`
  }
  out+=node(360,348,596,'공통 이미지 · '+v[2],'읽기 전용 계층',c.answer)
 }else if(state.k==='AUX-04'){
  c.states.forEach(([t,a,b],j)=>{
   let y=151+j*57
   out+=`<g class="${j===i?'hot pulse':''}"><rect class="card" x="40" y="${y-32}" width="640" height="47" rx="8"/>${label(169,y,j<=i?a:t,228)}${label(483,y,j<=i?b:'···',340,'name')}</g>`
  })
 }else if(['AUX-03','DYN-13','DYN-17','C2-01'].includes(state.k)){
  const roll=state.k==='DYN-13',hpa=state.k==='DYN-17',loop=state.k==='C2-01'
  const count=hpa?+v[2]:loop?+v[1]:roll?+v[0]+ +v[1]:+v[0]
  const ready=loop?+v[3]:roll||hpa?count:+v[1],slots=Math.max(hpa?6:roll?4:3,count)
  for(let j=0;j<slots;j++){
   const x=360+(j-(slots-1)/2)*(620/slots),w=570/slots
   const name=j>=count?'—':roll?(j<+v[0]?'v1':'v2'):hpa?'목표 '+(j+1):'Pod '+(j===2&&state.k==='AUX-03'&&i>1?'D':'ABC'[j])
   out+=`<g class="${j>=count?'':j>=ready?'change':'hot'}"><rect class="card" x="${x-w/2}" y="148" width="${w}" height="103" rx="13"/>${label(x,194,name,w-12,'name')}${label(x,225,j>=count?'빈 자리':hpa?'복제본':j>=ready?'준비 전':'Ready',w-12,'caption')}</g>`
  }
  c.fields.forEach((f,j)=>{let x=360+(j-(v.length-1)/2)*640/v.length;out+=label(x,320,f,590/v.length,'caption')+label(x,359,v[j],590/v.length,'name')})
 }else{
  c.fields.forEach((f,j)=>{
   const y=164+j*93,changed=previous&&previous[j+1]!==v[j]
   out+=`<g class="${changed?'change pulse':'hot'}"><rect class="card" x="45" y="${y-39}" width="630" height="78" rx="12"/>${label(183,y+6,f,246)}${label(491,y+6,v[j],320,'name')}</g>`
  })
 }
 const gap=540/(n-1)
 out+='<path d="M90 448H630" stroke="var(--line)" stroke-width="4"/>'
 c.states.forEach((a,j)=>{out+=`<g role="button" tabindex="0" data-step="${j}" aria-label="${esc(a[0])}"><circle cx="${90+j*gap}" cy="448" r="23" fill="${j===i?'var(--green)':'var(--paper)'}" stroke="var(--green)"/><text x="${90+j*gap}" y="455" style="fill:var(--${j===i?'paper':'green'})">${j+1}</text></g>`})
 return out
}
function paint(){
 cards=[]
 const {k,l,box}=state,s=D.storyboards[k],c=D.chapters[k],u=units[owner(k)]
 svg.setAttribute('viewBox',box.join(' '));svg.setAttribute('aria-label',u.title+' · '+levels[l])
 const structure=l<3?RelationMap.make(D,k,l):null
 if(structure)cards=structure.cards
 const art=structure?structure.drawing:dynamic(c)
 svg.innerHTML='<defs><marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" orient="auto" markerWidth="6" markerHeight="6"><path d="M0 0L10 5L0 10Z" fill="var(--green)"/></marker></defs><g text-anchor="middle">'+art+'</g>'
 svg.querySelectorAll('[data-max]').forEach(el=>{
  if(el.getComputedTextLength()>+el.dataset.max){el.setAttribute('textLength',el.dataset.max);el.setAttribute('lengthAdjust','spacingAndGlyphs')}
 })
}
const details=(title,body)=>`<details><summary>${esc(title)}</summary>${body}</details>`
const para=value=>value?`<p>${esc(value)}</p>`:''
const pre=value=>value?`<pre>${esc(value)}</pre>`:''
function highlight(index,node=false){
 const g=D.maps[state.k][state.l]
 RelationMap.select($('main'),g,index,node)
 const note=$('#edge-note')
 if(!note)return
 if(index<0||node){note.textContent='';return}
 const [from,verb,to]=g.edges[index]
 note.textContent=(index+1)+'　'+g.nodes[from]+'　→　'+g.nodes[to]+'　·　'+verb
}
function practice(u){
 const labs=D.cka.filter(a=>u.ids.includes(a.view))
 const tasks=Object.values(D.tasks).filter(a=>u.skills.includes(a.skill)&&
   (u.ids.includes(a.view)||!a.evidence||state.r>=80))
 const skills=u.skills.map(k=>`<p><b>${esc(D.skills[k][0])}</b><br>${esc(D.skills[k][2])}</p>`).join('')
 const examples=labs.map(a=>details(a.title,para(a.start)+para(a.task)+details('명령 예시',pre(a.commands))+para(a.success))).join('')
 const drills=tasks.map(a=>details(a.title,para(a.env)+para(a.prompt)+pre(a.evidence)+details('조사와 조치',pre(a.guide)+para(a.cause)+para(a.fix))+para(a.proof))).join('')
 const mocks=u===units.at(-1)?D.exams.map((paper,i)=>details('종합 실습 '+(i+1),paper.map(([k,question,proof,points],j)=>para((j+1)+'. '+question+' ('+points+'점)')+details('검증 기준 · '+D.skills[k][0],para(proof))).join(''))).join(''):''
 return '<h2>직접 확인하기</h2><p class="muted">예시 명령은 별도의 실습 환경에서만 사용하세요. 이 화면은 클러스터에 연결하거나 실제 수행을 채점하지 않습니다.</p>'+skills+examples+drills+mocks
}
function exercise(u){
 const {answer,k,i}=state
 const early=k==='AUX-04'&&i<3
 const result=answer==null?'':early?'지금까지 확인한 증거만으로 단정할 수 없습니다. 셀렉터와 실제 라벨을 모두 조사해 보세요.':(answer===u.correct?'근거　':'다시 확인할 조건　')+u.why
 return `<h2>판단과 검증</h2>${para(u.quiz)}${u.options.map((o,j)=>btn('answer',j,o,answer===j?'primary':'')).join('')}<div id="result" aria-live="polite">${result?'<div class="note">'+esc(result)+'</div>':''}</div>`
}
function explain(){
 const {r,k,l,p,i}=state,u=units[owner(k)],s=D.storyboards[k],c=D.chapters[k],t=D.course[k],root=u.ids[0]===k
 $('#edge-note').textContent=''
 const picked=cards[p],incoming=owner(k),number=incoming+1
 const links=t.links.map(([name,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)} ↗</a>`).join('　')
 const lead=trail.length?`<div class="fixed">${btn('restore','all','↩ '+(chapter()+1)+'장 '+(r%4+1)+'절 본문 복귀')}</div>`:''
 const position=`<small>${num(incoming)}　/　${root?esc(u.title):'심화 · '+esc(t.title)}　·　${levels[l]}</small>`
 const nextLabels=['실행 구조 보기',c.unit+' 내부 보기',c.experiment+' 살펴보기']
 const title=[root?u.title:t.title,c.unit+' · 요청과 상태 변화',c.unit+' · 내부 처리 경로',c.question][l]
 let body=''
 if(picked){
  body='<h1>'+esc(picked.name)+'</h1>'+para(picked.body)+(picked.level!==null?btn('level',picked.level,nextLabels[l],'primary'):'')+btn('restore','one','선택 닫기')
 }else{
  body='<h1>'+esc(title)+'</h1>'
  if(l===0&&root&&incoming>0){
   const prior=units[incoming-1]
   body+=btn('map',incoming-1,'← 앞 장 연결 · '+prior.title,'muted')
  }
  const f=u.field
  if(l===0){
   body+=para(root?u.intro:c.goal)+para(root?u.body:c.insideNote)
   body+='<h2>관계의 양쪽에서 확인할 것</h2>'+para(s.actor+' · '+s.action)+para(s.other+' · '+s.interaction)
   body+=root?'<div class="note">'+esc(f.check)+'</div>':para(c.question)
  }
  if(l===1){
   body+=para(c.goal)
   if(root)body+='<h2>분석 대상 · 설정 및 조건 발췌</h2>'+pre(f.spec)+para(f.mechanism)
   else body+=para(c.insideNote||c.answer)+pre(t.observe)
   body+='<h2>연결 지점</h2>'+para(c.caller[0]+' · '+c.caller[1])+para(c.peer[0]+' · '+c.peer[1])
  }
  if(l===2){
   body+=para(c.insideNote||c.goal)+c.parts.map((part,j)=>`<p><b>${num(j)}　${esc(part)}</b><br>${esc(c.responsibilities[j])}</p>`).join('')
   if(root)body+='<h2>관찰 명령</h2>'+pre(f.cmd)+'<small>예시 출력 · 일부 발췌</small>'+pre(f.output)+para(f.interpret)
   else body+=pre(t.observe)+para(t.proof)
  }
  if(l===3){
   const row=c.states[i],prior=c.states[i-1]
   const changes=c.fields.flatMap((f,j)=>prior&&prior[j+1]===row[j+1]?[]:[f+'　'+(prior?prior[j+1]+' → ':'')+row[j+1]])
   body+=`<div aria-live="polite" class="note"><b>${esc(row[0])}</b>${para(cases[k]?.[i]||changes.join(' · ')||c.experiment)}</div>`
   if(root)body+=exercise(u)+details('측정 근거와 다음 조사',pre(f.cmd)+'<small>예시 출력</small>'+pre(f.output)+para(f.interpret)+para(f.check))
   body+=details('과정 해설',para(c.answer))+details('관찰할 증거',para(t.proof)+pre(t.observe))
   if(root)body+=practice(u)
  }else body+=btn('level',l+1,nextLabels[l]+' →','primary')

 }
 if(l<3){
  const trial=k==='AUX-04'?RelationMap.repair:D.maps[k][0].trial
  body+='<h2>'+(k==='AUX-04'?'22장 · 연결 복구':trial.compare?'조건 비교':'모의 관찰')+'</h2><div class="rm-strip">'+trial.states.map(([name],j)=>'<button data-observe="'+j+'" aria-pressed="'+(state.trace===j)+'">'+esc(name)+'</button>').join('')+'</div>'
  if(state.trace!=null)body+=RelationMap.delta(trial,state.trace)+para(trial.notes?.[state.trace])
 }
 if(l<3)body+='<h2>상호작용</h2><div class="rm-list">'+RelationMap.make(D,k,l).list+'</div>'+btn('clear',1,'전체 관계')
 if(cards.length)body+=details('지도 요소와 관계',cards.map((a,j)=>btn('pick',j,a.name+' · '+a.body)).join(''))
 body+='<hr><small>공식 자료</small><br>'+links
 if(u.ids.length>1)body+='<h2>이 장의 다른 주제</h2>'+u.ids.filter(id=>id!==k).map(id=>btn('topic',id,D.course[id].title)).join('')
 body+='<h2>관련 지도 탐색</h2>'+u.see.map(n=>btn('map',n-1,n+'장　'+units[n-1].title+' ↗')).join('')
 if(incoming!==chapter())body+=btn('read',incoming*4,'이 장부터 읽기','primary')
 if(l===3&&root&&incoming===chapter()&&r%4===3){
  body+='<hr>'+btn('done',r,progress.read.includes(r)?'✓ 읽음 취소':'읽음 표시')
  if(number<24)body+=`<p class="muted">다음 장　${esc(units[number].intro)}</p>`+btn('read',r+1,units[number].title+' →','primary')
 }
 side.innerHTML=lead+position+body
 side.querySelectorAll('details').forEach((d,j)=>d.open=state.opened.includes(j))
 if(l<3&&p>=0)highlight(p,true)
 else if(l<3&&state.trace!=null){
  const edge=k==='AUX-04'?[[2,3,1,2],[0,3,3,5],[0,2,3,3]][l][state.trace]:D.maps[k][l].trace[state.trace]
  highlight(edge)
 }
 side.scrollTop=state.scroll
}
function clock(){
 const c=D.chapters[state.k],i=state.i,n=c.states.length
 const noun=state.k==='AUX-04'?'단서':D.maps[state.k][0].trial.compare&&state.k!=='C1-01'?'조건':'사건'
 $('#clock').innerHTML=state.l===3?`<button data-delta="-1" ${i===0?'disabled':''}>이전 ${noun}</button><b>${i+1} / ${n}</b>${noun!=='사건'?'':btn('play',1,timer?'정지':i===n-1?'다시 재생':'재생')}${btn('reset',0,'초기화')}<button data-delta="1" ${i===n-1?'disabled':''}>다음 ${noun}</button>`:''
}
function render(){
 const {r,l,k}=state
 document.title=units[chapter()].title+' · Kubernetes Atlas'
 $('#title').textContent=parts[Math.floor(r/16)]+'　/　'+units[chapter()].title
 $('#pos').textContent=(chapter()+1)+'장 '+(r%4+1)+'절'
 $('#meter').style.setProperty('--fill',((r+1)/96*100)+'%')
 $('#prev').disabled=!r
 $('#next').textContent=r===95?'마무리':'다음 절 →'
 $('#back').disabled=$('#undo').disabled=!trail.length
 $('nav').innerHTML=levels.slice(0,l+1).map((t,j)=>`<button data-level="${j}" aria-current="${j===l}">L${j+1} ${t}</button>`).join('')+'<span>'+esc(D.course[k].title)+'</span>'
 paint();clock();explain()
}
function menu(){
 const search=$('#find').value.trim().toLowerCase()
 let html=btn('read',progress.last,'이어서 읽기 · '+(Math.floor(progress.last/4)+1)+'장 '+(progress.last%4+1)+'절','primary')
 html+='<p class="muted">읽은 장 '+progress.read.length+' / 24　·　확인 문제 정답 '+progress.solved.length+' / 24</p>'
 units.forEach((u,j)=>{
  if(!search&&j%4===0)html+='<small>'+num(j/4)+'　'+parts[j/4]+'</small>'
  if(!search||[u.title,u.intro,u.body].join(' ').toLowerCase().includes(search))html+=`<button data-read="${j*4}" aria-current="${j===chapter()}">${num(j)}　${esc(u.title)} ${progress.read.includes(j*4+3)?'✓':''}</button>`
  if(search)u.ids.forEach(k=>{
   if((D.course[k].title+' '+D.chapters[k].unit+' '+D.chapters[k].parts.join(' ')).toLowerCase().includes(search))html+=btn('topic',k,(j+1)+'장 · '+D.course[k].title+' ↗','hit')
  })
 })
 $('#list').innerHTML=html
}
$('#find').oninput=menu
$('#toc').onclick=()=>{stop();clock();$('#find').value='';menu();$('#drawer').showModal();$('#drawer').scrollTop=0}
$('#prev').onclick=()=>go(state.r-1)
$('#next').onclick=()=>{
 if(state.r<95)return go(state.r+1)
 stop();clock()
 $('#drawer .bar b').textContent='학습 기록'
 $('#list').innerHTML=para('읽음 표시 '+progress.read.length+'장 · 확인 문제 정답 '+progress.solved.length+'장')+para('다시 확인할 장')+units.map((u,j)=>progress.solved.includes(j)?'':btn('read',j*4+3,u.title)).join('')+btn('read',95,'종합 실습으로')
 $('#find').hidden=true;$('#drawer').showModal()
}
$('#drawer').onclose=()=>{$('#find').hidden=false;$('#drawer .bar b').textContent='한 권의 지도'}
$('#undo').onclick=()=>restore(false)
$('#back').onclick=()=>restore(true)
function big(on){document.body.classList.toggle('large',on);$('#large').textContent=on?'본문 열기':'지도 크게'}
$('#large').onclick=()=>big(!document.body.classList.contains('large'))
function pick(j){big(false);explore(state.k,state.l,j);side.focus({preventScroll:true})}
document.addEventListener('click',e=>{
 const observation=e.target.closest('aside [data-observe]')
 if(observation){
  state=snap();state.trace=+observation.dataset.observe;state.p=-1
  explain();saveURL();side.querySelector('[data-observe="'+state.trace+'"]').focus({preventScroll:true});return
 }
 const link=e.target.closest('aside [data-rel],aside [data-clear]')
 if(link){if(link.hasAttribute('data-clear')){state=snap();delete state.trace;explain();saveURL()}highlight(Number(link.dataset.rel??-1));return}
 const b=e.target.closest('button[data-level],button[data-map],button[data-topic],button[data-pick],button[data-read],button[data-restore],button[data-answer],button[data-delta],button[data-reset],button[data-play],button[data-done]')
 if(!b)return
 const [a,v]=Object.entries(b.dataset)[0],j=Number(v)
 if($('#drawer').open)$('#drawer').close()
 if(a==='read'){big(false);go(j)}
 if(a==='restore')restore(v==='all')
 if(a==='level'&&(j!==state.l||state.p>=0))explore(state.k,j)
 if(a==='map')explore(units[j].ids[0],0)
 if(a==='topic')explore(v,1)
 if(a==='pick')pick(j)
 if(a==='delta')tick(state.i+j)
 if(a==='reset')tick(0)
 if(a==='play')play()
 if(a==='done'){
  const list=progress.read
  if(list.includes(j))list.splice(list.indexOf(j),1);else list.push(j)
  b.textContent=list.includes(j)?'✓ 읽음 취소':'읽음 표시';persist()
 }
 if(a==='answer'){
  stop();clock();state=snap();state.answer=j
  const idx=owner(state.k)
  if(j===units[idx].correct&&!(state.k==='AUX-04'&&state.i<3)&&!progress.solved.includes(idx)){progress.solved.push(idx);persist()}
  explain();side.querySelector('[data-answer="'+j+'"]').focus({preventScroll:true});$('#result').scrollIntoView({block:'nearest'});saveURL()
 }
})
function zoom(f){
 const [x,y,w,h]=state.box
 if(w*f<125||w*f>1400)return
 state.box=[x+w*(1-f)/2,y+h*(1-f)/2,w*f,h*f];svg.setAttribute('viewBox',state.box.join(' '))
}
$('#fit').onclick=()=>{state.box=startBox();paint()}
$('#minus').onclick=()=>zoom(1.25);$('#plus').onclick=()=>zoom(.8)
svg.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.12:1/1.12)}
function activate(el){
 const edge=el.closest('[data-rel],[data-badge]')
 if(edge){highlight(+(edge.dataset.rel??edge.dataset.badge));return}
 const g=el.closest('g[role]')
 if(!g)return
 if(g.hasAttribute('data-step'))tick(+g.dataset.step)
 else pick(+(g.dataset.rnode??g.dataset.node))
}
svg.onpointerdown=e=>{drag=[e.clientX,e.clientY,state.box.slice(),e.target];svg.setPointerCapture(e.pointerId)}
svg.onpointermove=e=>{
 if(!drag)return
 const [x,y,b]=drag,z=svg.getScreenCTM().a
 state.box=[b[0]+(x-e.clientX)/z,b[1]+(y-e.clientY)/z,b[2],b[3]]
 svg.setAttribute('viewBox',state.box.join(' '))
}
svg.onpointerup=e=>{if(drag&&Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<5)activate(drag[3]);drag=null}
svg.onpointercancel=()=>drag=null
svg.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e.target)}}
document.addEventListener('keydown',e=>{
 if($('#drawer').open||e.target.tagName==='INPUT')return
 if(e.key==='Escape'){if(document.body.classList.contains('large'))big(false);else restore(false)}
 if(e.key==='[')go(state.r-1)
 if(e.key===']')go(state.r+1)
})
window.addEventListener('resize',paint)
if(history.state?.state){state=history.state.state;trail=history.state.trail}else fromHash()
render();saveURL()
let idle
function remember(){clearTimeout(idle);idle=setTimeout(()=>saveURL(),180)}
side.addEventListener('scroll',remember)
side.addEventListener('toggle',remember,true)
svg.addEventListener('pointerup',remember)
svg.addEventListener('wheel',remember)
document.querySelector('footer').addEventListener('click',remember)
window.addEventListener('pagehide',()=>saveURL())

// The training workspace never executes a command or sends a learner's notes.
(()=>{
 const box=document.createElement('dialog');
 box.id='training';box.setAttribute('aria-label','CKA 훈련실');document.body.append(box);
 const {skills,basics,exams}=M;
 const legacy=JSON.parse($('cka-data').textContent);
 const extras={'DEP-01':'A2','DYN-03':'W1','AUX-15':'W4','AUX-24':'T2','DYN-20':'A4'};
 const tasks={};
 for(const l of legacy){
  const links=Object.keys(skills).filter(k=>skills[k][1].includes(l.view));
  tasks[l.view]={...l,prompt:l.task,proof:l.success,guide:l.commands,skill:extras[l.view]||links[0],also:links};
 }
 Object.assign(tasks,M.tasks);
 const ids=Object.keys(tasks);
 const progress=readStore('training',{}), attempts=readStore('assessments',[]);
 const done=k=>progress[k]?['verified','independent'].includes(progress[k]):readStore('cka-completed',[]).includes(k);
 const count=keys=>keys.filter(done).length+'/'+keys.length;
 let filter='all',origin='',session=readStore('active-exam',null),tick;
 const btn=(act,key,text)=>'<button data-op="'+act+'" data-key="'+esc(key)+'">'+esc(text)+'</button>';
 const note=(title,body)=>'<details><summary>'+esc(title)+'</summary>'+body+'</details>';
 const linked=(t,k)=>t.skill===k||t.also?.includes(k);
 const group=(id)=>Object.keys(skills).filter(k=>skills[k][1].includes(id));
 const labName=k=>tasks[k].cause?'진단':'안내';
 function page(title,body,nav=true){
  box.innerHTML='<div class="train-bar"><strong>CKA　/　'+title+'</strong>'+(nav?btn('home','','전체 훈련')+btn('tests','','모의시험'):'')+(nav?btn('close','','닫기'):'')+'</div><div class="train-body">'+body+'</div>';
  if(!box.open)box.showModal();
  box.scrollTop=0;box.querySelector('button').focus({preventScroll:true});
 }
 function list(){
  const matches=ids.filter(k=>{
   const t=tasks[k];
   if(filter==='all')return true;
   if(filter==='review')return progress[k]==='review';
   if(filter==='diag')return labName(k)==='진단';
   if(filter==='guided')return labName(k)==='안내';
   if(filter==='chapter')return t.view===origin||group(origin).some(s=>linked(t,s));
   return linked(t,filter);
  });
  const opts={all:'전체 과제',guided:'안내 실습',diag:'독립 진단',review:'다시 풀기',...(origin?{chapter:M.course[origin].title}:{}),...Object.fromEntries(Object.entries(skills).map(([k,s])=>[k,k+' · '+s[0]]))};
  const s=skills[filter];
  page('실습과 진단','<small>자가 확인 완료　'+count(ids)+'　·　안내 40　/　독립 진단 30</small><h2>수행할 과제를 고르세요</h2>'+
   '<label>학습 범위　<select id="training-filter">'+Object.entries(opts).map(([k,v])=>'<option value="'+k+'" '+(k===filter?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label> '+btn('skills','','27개 역량')+btn('base','','기초 지식 16')+
   (s?'<p>'+esc(s[2])+'</p>':'')+'<p>'+matches.length+'개 과제</p><div class="train-list">'+matches.map(k=>{
    const t=tasks[k];return btn('task',k,(done(k)?'✓ ':'')+k+'　'+t.title);
   }).join('')+'</div>');
 }
 function competency(){
  page('수행 기준',Object.entries({A:'구성 25%',W:'워크로드·배치 15%',N:'서비스·네트워크 20%',S:'스토리지 10%',T:'장애 진단 30%'}).map(([code,title])=>'<h2>'+title+'</h2>'+Object.entries(skills).filter(([k])=>k[0]===code).map(([k,[name,views,goal]])=>note(k+'　'+name+'　'+count(ids.filter(x=>linked(tasks[x],k))),'<p>'+esc(goal)+'</p>'+btn('filter',k,'연결 과제')+views.map(v=>btn('lesson',v,M.course[v].title)).join(''))).join('')).join(''));
 }
 function foundations(id){
  page('기초 지식',Object.entries(basics).filter(([key])=>!id||key===id).map(([k,rows])=>'<h2>'+esc(M.course[k].title)+'</h2>'+rows.map(([title,out,q,a])=>'<h3>'+esc(title)+'</h3><pre>'+esc(out)+'</pre>'+note(q,'<p>'+esc(a)+'</p>')).join('')+btn('lesson',k,'본문 열기')).join(''));
 }
 const statuses={new:'미시도',sim:'모의 완료',verified:'실제 자가 확인',independent:'무힌트 재수행 성공',review:'다시 풀기',blocked:'환경 미충족'};
 function exercise(k,retry=false){
  const t=tasks[k],diag=!!t.cause;
  const files=Object.entries(t.files||{}).map(([f,s])=>note(f,'<pre>'+esc(s)+'</pre>')).join('');
  const variant=retry&&!diag?'이번에는 별도의 실습 환경에서 이름 접미사를 -b로 바꾸고 참조도 함께 갱신하세요. 변경 전후 결과를 독립적으로 기록하세요.':'';
  page(k+' · '+labName(k),btn('list','','← 목록')+'<h2>'+esc(t.prompt)+'</h2><p>'+esc(variant)+'</p>'+
   '<div class="train-note">'+esc(t.env||'실습용 단일 노드')+' · 전용 환경에서 호스트와 kubectl config current-context, 네임스페이스를 확인하세요. 기존 자원은 보존합니다.</div>'+
   (t.start?'<p>'+esc(t.start)+'</p>':'')+'<h3>성공 조건</h3><p>'+esc(t.proof)+'</p>'+
   (diag?'<label>가설과 먼저 확인할 증거<textarea rows="3" placeholder="관찰한 증상에서 어떤 원인을 구별할 수 있나요?"></textarea></label><small>메모는 현재 화면에서만 유지됩니다.</small>'+note('힌트 1 · 첫 관찰','<pre>'+esc(t.guide)+'</pre>')+note('힌트 2 · 모의 출력','<pre>'+esc(t.evidence)+'</pre>')+note('원인과 복구','<p>'+esc(t.cause)+' · '+esc(t.fix)+'</p><p>처음 실패한 검사를 다시 수행하고 다른 원인을 배제한 근거를 설명하세요.</p>'):
    files+note('실행 예시와 해설','<pre>'+esc(t.guide)+'</pre><p>'+esc(t.answer||skills[t.skill][2])+'</p>')+(t.commands?btn('legacy',k,'기존 실습과 시뮬레이터 열기'):''))+
   '<p>완료 후 생성한 실습 자원만 정리하고, 노드 실험은 시작 전 VM 스냅샷으로 복원하세요.</p>'+
   '<label>내 기록　<select id="training-status" data-id="'+k+'">'+Object.entries(statuses).map(([v,label])=>'<option value="'+v+'" '+((progress[k]||(done(k)?'verified':'new'))===v?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
   '<p>'+btn('retry',k,'다시 풀기')+btn('lesson',t.view,'본문 · '+M.course[t.view].title)+btn('mechanism',t.view,'동작 실험')+btn('filter',t.skill,t.skill+' 역량')+'</p>');
 }
 function tests(){
  const recent=attempts.slice(-2);
  const ready=recent.length===2&&recent[0].id!==recent[1].id&&recent.every(a=>a.total>=80&&a.misses.every(i=>a.redone?.includes(i)));
  page('모의시험','<a target="_blank" rel="noopener" href="https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/">시험 범위 ↗</a>　<a target="_blank" rel="noopener" href="https://docs.linuxfoundation.org/tc-docs/certification/certification-resources-allowed">허용 문서 ↗</a><h2>120분 · 실전 자가 평가</h2><p>현재 준비도　'+(ready?'내부 목표 달성':'서로 다른 두 회차 연속 80점 이상과 오답 재수행을 목표로 합니다.')+'</p><p>시작 전 별도 실습 VM과 지문에 맞는 초기 자원을 준비하세요. 이 교재는 클러스터를 생성하거나 자동 채점하지 않습니다. 제한 시간에는 공식 허용 문서만 참고하세요. 시험 중에는 제출 전까지 학습 화면이 잠깁니다. 새로고침 후에도 시간은 흐릅니다.</p>'+
   exams.map((set,i)=>'<h3>'+(i+1)+'회 · '+['생성·설정','제약과 복구','호스트 전환'][i]+'</h3>'+note('환경 준비',set.map(([k,q])=>'<p>'+esc(q)+'</p>').join(''))+btn('start',i,'환경 확인 · 시작')).join('')+
   '<h2>제출 기록</h2>'+attempts.map((a,i)=>btn('result',i,(a.id+1)+'회 · '+a.total+'점 · '+a.duration+'분')).join(''));
 }
 function updateTime(){
  const left=Math.max(0,Math.ceil((session.end-Date.now())/1000));
  if($('remaining'))$('remaining').textContent=Math.floor(left/60)+'분 '+left%60+'초';
  if(!left)finish();
 }
 function exam(){
  clearInterval(tick);
  page((session.id+1)+'회 · <span id="remaining"></span>','<p>전용 환경 · 지시된 변경만 수행하고 결과를 확인한 뒤 표시하세요. 완료 여부는 직접 채점합니다.</p>'+
   exams[session.id].map(([k,q,_,points],i)=>'<label class="exam-row"><input type="checkbox" data-item="'+i+'" '+(session.checks[i]?'checked':'')+'><span>'+esc(q)+'</span><b>'+points+'점</b></label>').join('')+
   note('시험 종료','<p>제출 후에는 답을 바꿀 수 없습니다.</p>'+btn('finish','','제출하고 결과 확인')),false);
  tick=setInterval(updateTime,1000);updateTime();
 }
 function finish(){
  clearInterval(tick);
  const scores={A:0,W:0,N:0,S:0,T:0},misses=[];
  exams[session.id].forEach(([k,,,pts],i)=>session.checks[i]?scores[k[0]]+=pts:misses.push(i));
  attempts.push({id:session.id,scores,misses,total:Object.values(scores).reduce((a,b)=>a+b,0),duration:Math.min(120,Math.ceil((Date.now()-session.start)/60000)),redone:[]});
  session=null;save('active-exam',null);save('assessments',attempts);result(attempts.length-1);
 }
 function result(n){
  const a=attempts[n];
  page('자가 평가','<h2>'+a.total+' / 100점　·　'+a.duration+'분</h2><p>구성 '+a.scores.A+'/25 · 워크로드 '+a.scores.W+'/15 · 네트워크 '+a.scores.N+'/20 · 저장 '+a.scores.S+'/10 · 진단 '+a.scores.T+'/30</p>'+
   exams[a.id].map(([k,q,proof],i)=>note((a.misses.includes(i)?'복습 · ':'✓ ')+q,'<p>'+esc(proof)+'</p>'+btn('filter',k,'유사 과제')+btn('lesson',skills[k][1][0],'원리 보기')+(a.misses.includes(i)?'<label><input type="checkbox" data-redo="'+n+'" value="'+i+'" '+(a.redone.includes(i)?'checked':'')+'>무힌트 재수행 성공</label>':''))).join(''));
 }
 document.addEventListener('change',e=>{
  const id=e.target.dataset.ckaComplete;
  if(id&&!box.contains(e.target)){delete progress[id];save('training',progress)}
 });
 $('cka-reset').addEventListener('click',()=>{
  for(const k of Object.keys(progress))delete progress[k];
  save('training',progress);
 });
 box.addEventListener('keydown',e=>e.stopPropagation());
 box.addEventListener('cancel',e=>{if(session)e.preventDefault()});
 box.addEventListener('change',e=>{
  const el=e.target,d=el.dataset;
  if(el.id==='training-filter'){filter=el.value;list();$('training-filter').focus()}
  if(el.id==='training-status'){
   progress[d.id]=el.value;save('training',progress);
   if(tasks[d.id].commands)atlasV3.markLab(d.id,done(d.id));
  }
  if(d.item!=null){if(Date.now()>=session.end)return finish();session.checks[d.item]=el.checked;save('active-exam',session)}
  if(d.redo!=null){const a=attempts[d.redo];a.redone=a.redone.filter(i=>i!==+el.value);if(el.checked)a.redone.push(+el.value);save('assessments',attempts)}
 });
 box.addEventListener('click',e=>{
  const b=e.target.closest('[data-op]');if(!b)return;
  const {op,key:k}=b.dataset;
  if(op==='close'){if(!session)box.close();return}
  if(op==='start'){session={id:+k,start:Date.now(),end:Date.now()+7200000,checks:{}};save('active-exam',session);exam();return}
  if(op==='finish'){finish();return}
  if(op==='result'){result(+k);return}
  if(op==='task'){exercise(k);return}
  if(op==='retry'){exercise(k==='D29'?'D30':k==='D30'?'D29':k,true);return}
  if(op==='base'){foundations();return}
  if(op==='tests'){tests();return}
  if(op==='skills'){competency();return}
  if(['lesson','legacy','mechanism'].includes(op)){
   box.close();
   if(op==='legacy'){if(chapterScenes.hash)chapterScenes.move('');atlasV3.openLab(k);return}
   if(view.id!==k)go(k);
   if(op==='mechanism')chapterScenes.experimentView();else if(chapterScenes.hash)chapterScenes.move('');
   return;
  }
  if(op==='home')filter='all';
  if(op==='filter')filter=k;
  list();
 });
 if(session)exam();
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-training],[data-basics]');if(!b)return;
  if(session){exam();return}
  if(b.dataset.basics){foundations(b.dataset.basics);return}
  origin=b.dataset.training;filter=origin?'chapter':'all';
  if(origin&&!ids.some(k=>tasks[k].view===origin||group(origin).some(s=>linked(tasks[k],s))))filter='all';
  list();
 });
})();

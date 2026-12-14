// Relationships are authored per topic. Public contracts stay outside process diagrams.
const architecture=(()=>{

 const e=esc;
 const face='<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.7"><circle cx="16" cy="9" r="5"/><path d="M5 28v-3a11 9 0 0 1 22 0v3Z"/></svg>';
 const system='<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.7"><rect x="3" y="5" width="26" height="22" rx="4"/><path d="M3 12h26M8 9h3m-3 9h16m-16 4h9"/></svg>';
 const node=(title,note,person=false)=>'<div class="story-node">'+(person?face:system)+'<b>'+e(title)+'</b><span>'+e(note)+'</span></div>';
 function context(c,id='C1-01'){
  const b=M.storyboards[id], home=id==='C1-01',control=id==='C2-01';
  if(home||control)return '<div class="ac-context" data-story="'+id+'">'+
   '<div class="ac-people">'+node('개발자',control?'목표 수 3개 선언':'앱과 버전 지정',true)+node('운영자',control?'유지 결과 관찰':'정책과 용량 관리',true)+node('CI/CD','배포 자동화')+'</div>'+
   '<div class="ac-down">↓　원하는 상태 전달　 ·　 결과 확인　↑</div>'+
   '<div class="ac-core"><small>소프트웨어 시스템</small> <h3>Kubernetes</h3><p>'+e(home?'여러 서버에서 앱을 실행하고 원하는 상태를 유지합니다.':b.service)+'</p>'+
   (home?'<div class="ac-features">'+M.contexts.map(x=>'<span>'+e(x.label)+'</span>').join('')+'</div>':'')+'</div>'+
   '<div class="ac-out"><div><div class="ac-down">↓ '+(control?'복제 수 유지':'배치와 복구')+'</div>'+node('배포된 앱','사용자 요청 처리')+'<div class="ac-down">↑ 앱 이용</div>'+node('최종 사용자','서비스에 접속',true)+'</div><div><div class="ac-down">↓ 이미지 요청</div>'+node('이미지 저장소','실행할 버전 제공')+'<div class="ac-down">플랫폼 ↔ 인프라</div>'+node('인프라 제공자','서버와 저장 공간 제공')+'</div></div></div>';
  const human=t=>/팀|관리자|운영자|담당자|작성자|사용자|개발자|소유자|신고자|제작자/.test(t);
  const pair=(actor,verb)=>node(actor,verb,human(actor));
  const link=['DYN-08','AUX-09','DYN-09','DYN-11','AUX-19','AUX-22','DYN-07','DEP-13','C2-04','DYN-19'].includes(id);
  if(link)return '<div class="story-context path-context" data-story="'+id+'">'+
   '<div class="story-core"><small>연결 관리</small><strong>Kubernetes</strong><b>'+e(b.service)+'</b></div>'+
   '<div class="story-link">'+(id==='DYN-08'?'주소 응답 후 앱 연결':'관련 시스템과 이용자')+'</div>'+
   '<div class="story-pair">'+pair(b.actor,b.action)+pair(b.other,b.interaction)+'</div></div>';
  const dual=['gate','matrix','filter','capacity','quorum','ownership'].includes(b.kind);
  return '<div class="story-context" data-story="'+id+'">'+
   (dual?'<div class="story-pair">'+pair(b.actor,b.action)+pair(b.other,b.interaction)+'</div><div class="story-link">↓　두 역할의 접점　↓</div>':
    pair(b.actor,b.action)+'<div class="story-link">↓</div>')+
   '<div class="story-core"><small>관리 플랫폼</small><strong>Kubernetes</strong><b>'+e(b.service)+'</b></div>'+
   (dual?'':'<div class="story-link">↕　관련 주체</div>'+pair(b.other,b.interaction))+'</div>';
 }
 function inside(c,id){
  const b=M.storyboards[id];

  const motif={loop:'조정 루프',branches:'기능별 분기',checkpoint:'판정 조건',stack:'실행 계층',ledger:'저장과 합의',pipeline:'처리 경로'}[b.layout];
  const mark={branches:'◇',checkpoint:'?',loop:'↻',ledger:'≡',stack:'↧',pipeline:'↓'}[b.layout];
  return '<div class="story-inside layout-'+b.layout+'" data-story="'+id+'"><div class="story-boundary">'+e(c.caller[0])+'　·　'+e(c.caller[1])+'</div><div class="story-box"><small>'+motif+' · 개념 모델</small><strong>'+e(c.unit)+'</strong>'+
   c.parts.map((p,i)=>(i?'<div class="story-edge">'+mark+'　'+e(b.edges[i-1])+'</div>':'')+
    '<button data-part="'+i+'"><span>0'+(i+1)+'</span><b>'+e(p)+'</b><span>'+e(c.responsibilities[i])+'</span><i>↗</i></button>').join('')+
   (b.layout==='loop'?'<div class="story-loop">↺ 결과를 다시 관측하고 다음 조정 여부 판단</div>':'')+
   '</div><div class="story-boundary">'+e(c.peer[1])+'　→　'+e(c.peer[0])+'</div></div>';
 }
 function sources(id){
  return '<details class="story-sources"><summary>공식 문서 · '+M.course[id].links.length+'</summary>'+M.course[id].links.map(([name,url])=>{
   const [hash,title]=M.source_sections[url];
   return '<a target="_blank" rel="noopener" href="'+e(url+(hash?'#'+hash:''))+'">'+e(name)+' · '+e(title)+' ↗</a>';
  }).join('')+'</details>';
 }

 // Distinct collaborators for the program in focus. Arrows denote requests, not time.
 const api='kube-apiserver', cm='kube-controller-manager';
 const names={'API 서버':api,'런타임':'컨테이너 런타임','노드 커널':'Linux 커널'};
 const extra={
  [api]:['etcd','상태 읽기·쓰기','out'],
  [cm]:['kube-scheduler','생성된 실행 요청 관측','observer'],
  'kube-scheduler':['kubelet','배정 결과 구독','observer'],
  'kubelet':['컨테이너 런타임','CRI로 실행 요청','out'],
  'containerd':['이미지 저장소','이미지 가져오기','out'],
  'CoreDNS':['클라이언트 앱','이름 조회','in'],
  'kube-proxy':['클라이언트 앱','연결 요청','data'],
  'Linux 커널':['클라이언트 앱','연결 요청','in'],
  'Gateway 컨트롤러':['운영 도구','경로 선언','observer'],
  'etcd':['다른 etcd 멤버','로그 복제','out']
 };
 function runtime(c,id){
  const title=x=>names[x]||x,focus=title(c.unit);
  const src=title(c.caller[0]),dst=title(c.peer[0]);
  const peers=new Map();
  const add=(name,verb,out)=>{
   if(!peers.has(name))peers.set(name,[]);
   peers.get(name).push([verb,out]);
  };
  add(src,c.caller[1],c.inputDirection==='out');
  add(dst,c.peer[1],true);
  const clients=extra[focus];
  let aside='';
  if(clients){
   const [other,label,mode]=clients;
   if(mode==='observer'&&peers.has(api)&&['DYN-05','AUX-20','AUX-12','C1-01','DYN-04','C3-13','AUX-03'].includes(id)){
    aside='<div class="ac-related">'+esc(other)+' → '+esc(api)+' · '+esc(label)+'</div>';
   }else if(mode==='data')aside='<div class="ac-related">클라이언트 → 노드 커널 → 대상 앱 · 실제 데이터 경로</div>';
   else if(!['observer','data'].includes(mode)&&!peers.has(other)&&!(focus==='etcd'||(focus==='CoreDNS'&&src==='앱의 리졸버')))add(other,label,mode==='out');
  }
  const related=M.storyboards[id].related;
  if(related)aside='<div class="story-related"><b>'+e(title(related[0]))+'</b><span>'+e(related[1])+' →</span><b>'+e(title(related[2]))+'</b></div>';
  const peerType=k=>k==='etcd'||k==='로컬 저장소'?'데이터 저장소':/저장소|외부 서비스|인프라/.test(k)?'외부 시스템':'협력 실행 단위';
  return '<div class="ac-runtime" data-story="'+id+'"><small>Kubernetes · '+esc(M.contexts[c.context].label)+' 관련 실행 구조</small><div class="ac-links">'+
   '<button class="ac-program" data-open-scene="inside"><small>실행 단위</small><b>'+esc(focus)+'</b><span>'+esc(c.system[1])+'</span><strong>L3 내부 보기 →</strong></button>'+
   Array.from(peers,([peer,verbs])=>'<div class="ac-peer"><div>'+verbs.map(([v,out])=>'<div class="ch-wire '+(out?'':'backward')+'"><span>'+esc(v)+'</span><i></i></div>').join('')+'</div>'+node(peer,peerType(peer))+'</div>').join('')+
   '</div>'+aside+'</div><p class="ch-answer">'+esc(c.goal)+'</p>';
 }
 return {context,runtime,inside,sources};
})();

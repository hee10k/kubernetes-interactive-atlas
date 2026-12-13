// A chapter selects one platform capability. Only the structural zoom exposes processes.
const architecture=(()=>{
 const role=(type,name,relation)=>'<div class="ac-role"><small>'+type+'</small><strong>'+name+'</strong><span>'+relation+'</span></div>';
 function context(c){
  const area=M.contexts[c.context];
  const storage=c.context===4;
  return '<div class="ac-context" aria-label="Kubernetes 시스템 맥락">'+
   '<div class="ac-people">'+role('사람','개발자','앱 배포와 변경 요청')+role('사람','운영자','정책과 운영 환경 관리')+role('외부 시스템','CI/CD','배포 자동화')+'</div>'+
   '<div class="ac-down">↓　원하는 상태 선언　·　결과 확인　↑</div>'+
   '<div class="ac-core"><small>소프트웨어 시스템</small><h3>Kubernetes</h3>'+
   '<p>여러 서버에서 앱을 실행하고 원하는 상태를 유지합니다.</p>'+
   '<div class="ac-features">'+M.contexts.map((ctx,i)=>'<span '+(i===c.context?'class="ac-focus"':'')+'>'+esc(ctx.label)+'</span>').join('')+'</div></div>'+
   '<div class="ac-out"><div><div class="ac-down">↓ 실행·연결 관리</div>'+role('관리 대상','애플리케이션','사용자에게 기능 제공')+
   '<div class="ac-down">↑ 서비스 이용</div>'+role('사람','최종 사용자','앱에 요청을 보냄')+'</div>'+
   '<div><div class="ac-down">↓ 이미지 가져오기</div>'+role('외부 시스템','이미지 저장소','실행 이미지 제공')+
   '<div class="ac-down">플랫폼 ↔ 인프라</div>'+role('외부 시스템 · 환경별',storage?'외부 저장소':'인프라 제공자',storage?'영속 데이터 보관':'서버·저장소·외부 연결 제공')+'</div></div>'+
   '<p class="ac-caption"><strong>'+esc(area.label)+'</strong>　'+esc(area.promise)+'</p></div>';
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
   else if(!['observer','data'].includes(mode)&&!peers.has(other)&&!(focus==='etcd'||(focus==='CoreDNS'&&src==='Pod 리졸버')))add(other,label,mode==='out');
  }
  const peerType=k=>k==='etcd'||k==='로컬 저장소'?'데이터 저장소':/저장소|외부 서비스|인프라/.test(k)?'외부 시스템':'협력 실행 단위';
  return '<div class="ac-runtime"><small>Kubernetes · '+esc(M.contexts[c.context].label)+' 관련 실행 구조</small><div class="ac-links">'+
   '<button class="ac-program" data-open-scene="inside"><small>실행 단위</small><b>'+esc(focus)+'</b><span>'+esc(c.system[1])+'</span><strong>L3 내부 보기 →</strong></button>'+
   Array.from(peers,([peer,verbs])=>'<div class="ac-peer"><div>'+verbs.map(([v,out])=>'<div class="ch-wire '+(out?'':'backward')+'"><span>'+esc(v)+'</span><i></i></div>').join('')+'</div>'+role(peerType(peer),esc(peer),'')+'</div>').join('')+
   '</div>'+aside+'</div><p class="ch-answer">'+esc(c.goal)+'</p>';
 }
 return {context,runtime};
})();

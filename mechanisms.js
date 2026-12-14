// Supplemental models stay in the lesson. No new history or reading milestones.
const mechanisms=(()=>{
 const intro=document.createElement('section');
 intro.id='platform-map';intro.hidden=true;canvas.before(intro);

 const modes={}, opt=(key,items)=>'<div class="model-options">'+items.map((label,i)=>'<button data-model="'+key+'" data-value="'+i+'" aria-pressed="'+((modes[key]??(key==='evidence'?-1:0))===i)+'">'+label+'</button>').join('')+'</div>';
 function overview(){
  intro.innerHTML='<div><small>L1 · 시스템 맥락</small>'+architecture.context(M.chapters['C1-01'])+
   '<button data-platform-zoom>L2 실행 구조 보기 →</button></div>';
 }
 intro.addEventListener('click',e=>{if(e.target.closest('[data-platform-zoom]'))chapterScenes.move('runtime')});
 function reference(){
  intro.hidden=true;document.body.classList.remove('platform-home');
  const cta=$('mobile-read-cta');if(cta)canvas.append(cta);
  requestAnimationFrame(()=>fit());
 }
 intro.addEventListener('click',e=>{
  if(e.target.closest('[data-open-scene=inside]'))chapterScenes.move('inside');
  if(e.target.closest('[data-show-ref]'))reference();
 });
 function mount(id,manual=false){
  if(!manual)modes.network=+!!selected;
  const c=M.chapters[id],guided=c&&['concept','deployment'].includes(c.primary)&&!serverView(id)&&study.anchor===id&&!$('lesson-tools').hidden;
  intro.hidden=(!guided&&id!=='C1-01')||!!selected||modes.network===1;
  document.body.classList.toggle('platform-home',!intro.hidden);
  if(!intro.hidden){
   intro.scrollTop=0;
   if(guided)intro.innerHTML='<div><small>L2 · 실행 구조</small><h2>'+esc(M.course[id].focus)+'</h2>'+architecture.runtime(c,id)+'<button data-show-ref>'+esc(c.primary==='concept'?'객체 관계와 세부 그림':'실제 배치도')+' 보기</button></div>';
   else overview();
  }
  const cta=$('mobile-read-cta');
  if(cta)(intro.hidden?canvas:intro).append(cta);
 }
 function actions(id){
  const skill=Object.values(M.skills).some(([,ids])=>ids.includes(id));
  return '<button data-training="'+id+'">'+(skill?'연결 실습':'CKA 훈련')+'</button>'+(M.basics[id]?'<button data-basics="'+id+'">기초 지식</button>':'')+
   (['DEP-01','DEP-09'].includes(id)?'<button data-open-scene="compare">배치 비교</button>':'');
 }
 function inside(id){
  return (M.structures[id]||[]).map(([key,title,change])=>{
   const v=V[key];
   return '<details class="ch-explain"><summary>전체 내부 구조 · '+esc(title)+'</summary><p>'+esc(change)+'</p><div class="structure-scroll" tabindex="0">'+v.svg.replace(/\bid="/g,'id="deep-'+key+'-').replace(/url\(#/g,'url(#deep-'+key+'-')+'</div>'+
    v.nodes.map(k=>'<details><summary>'+esc(E[k].name)+'</summary>'+esc(E[k].ko)+'</details>').join('')+'</details>';
  }).join('');
 }
 const row=(label,txt)=>'<div class="model-row"><b>'+label+'</b><span>'+txt+'</span></div>';
 function topology(){
  const ha=view.id==='DEP-09', n=modes.layout||0, cp=!ha||n<2?1:3,w=[0,1,2,5,5][n],external=n===4;
  const down=Math.min(cp,modes.down||0),lost=Math.min(w,modes.workers||0);
  const voters=external?3:cp,live=voters-(external?modes.etcd||0:down);
  const quorum=live>voters/2, api=cp>down&&quorum, free=(w>lost||(!w||modes.shared)&&cp>down);
  const nodes=(label,count,off)=>'<div class="ch-pods">'+label+Array.from({length:count},(_,i)=>'<span class="'+(i<off?'ch-down':'')+'">'+(i+1)+(i<off?' 중단':' 정상')+'</span>').join('')+'</div>';
  return '<section class="model"><h3>노드와 장애 범위 · 모의 배치</h3>'+opt('layout',ha?['1대 겸임','제어 1 + 워커 1','제어 3 + 워커 2','제어 3 + 워커 5','외부 etcd']:['1대 겸임','제어 1 + 워커 1','제어 1 + 워커 2'])+
   nodes('제어 평면',cp,down)+opt('down',cp===1?['정상','1대 정지']:['정상','1대 정지','2대 정지'])+
   (w?nodes('워커',w,lost)+opt('workers',w>1?['정상','워커 1대 정지','2대 정지']:['정상','워커 1대 정지'])+opt('shared',['역할 분리','제어 노드도 배치 허용']):opt('process',['실행 정상','컨테이너 종료']))+
   (external?nodes('외부 etcd',3,3-live)+opt('etcd',['정상','멤버 1대 정지','2대 정지']):'')+
   row('etcd 쓰기',live+' / '+voters+' 응답 · '+(quorum?'과반 충족':'불가'))+
   row('API 변경',api?'가능':'중단')+row('신규 배치',api&&free?'후보 있음 · 여유 자원과 제약 확인':'불가')+
   row('기존 실행',!w&&down?'실행 노드 중단':!w&&modes.process?'kubelet이 재시작 시도 (Always)':w&&lost?'중단된 워커의 Pod 손실 · 나머지 위치 확인':'정상 노드의 프로세스는 유지 가능')+
   '<small>공통 접점과 정상 노드 간 통신, 리더 선출 완료를 가정합니다. 외부 etcd 이외에는 제어 노드마다 투표 멤버 하나가 있습니다.</small></section>';
 }
 function packet(){
  const n=modes.route||0, outer=modes.ingress||0;
  const src='10.244.1.10:41000',svc='10.96.0.100:80',dst=n?'10.244.2.10:8080':'10.244.1.20:8080';
  const addr='203.0.113.9:45000',vip='192.0.2.20:443',node='192.0.2.11:30443';
  const internal=[['DNS 응답','web-svc → 10.96.0.100','조회 종료 · 이제 TCP 연결'],['① Pod에서 출발',src+' → '+svc,'ClusterIP · TCP'],['② 대상 선택',src+' → '+dst,'iptables DNAT · 목적지 변경'],
   ...(n===2?[['③ VXLAN','192.0.2.11:53000 → 192.0.2.12:4789','외부 UDP 예시 · 내부 '+src+' → '+dst],['④ 터널 해제',src+' → '+dst,'외부 헤더 제거']]:[[n?'③ 노드 간 라우팅':'③ 같은 노드',src+' → '+dst,'터널 없음']]),
   ['응답',dst+' → '+src,'서버에서 반환'],['역변환',svc+' → '+src,'클라이언트가 보는 출발지']];
  const entry=[['외부 요청',addr+' → '+vip,'연결 A · TCP'],...(outer===0||outer===3?[['노드 대상',addr+' → '+node,'L4 LB · DNAT 예시']]:[]),
   ['서버 도착',addr+' → '+dst,outer===4?'Pod 직접 대상':'로컬 대상 · 원본 IP 유지 가정'],...(outer===5?[['HTTP 프록시','10.244.1.20:52000 → 10.244.1.30:8080','연결 B · 프록시가 새 연결 생성']]:[])];
  const steps=modes.ext?entry:internal;
  const index=Math.min(modes.hop||0,steps.length-1);
  return '<section class="model"><h3>패킷 추적 · 예시 주소</h3>'+opt('ext',['클러스터 내부','외부 진입'])+
   (modes.ext?opt('ingress',['온프레미스 LB','MetalLB L2','MetalLB BGP','클라우드 노드','클라우드 Pod','HTTP 프록시'])+'<p>'+['공개 LB가 NodePort로 전달합니다.','ARP로 VIP 소유 노드에 도달합니다.','라우터가 광고받은 경로로 VIP에 전달합니다.','노드 포트를 대상으로 선택합니다.','노드 포트를 건너뜁니다.','프록시에서 TLS 연결을 종료합니다.'][outer]+'</p>':opt('route',['같은 노드','직접 라우팅','VXLAN']))+opt('hop',steps.map(s=>s[0]))+row(steps[index][0],steps[index][1])+'<p>'+steps[index][2]+'</p></section>';
 }
 const limits=[400,600,1100];
 let cpu=600;
 function cpuResult(){
  return limits.map((m,i)=>row('ABC'[i]+' · '+m+'m','<meter max="1200" value="'+m+'"></meter> '+(cpu<=m?'통과 · '+(m-cpu)+'m 남음':'탈락 · '+(cpu-m)+'m 부족'))).join('');
 }
 document.addEventListener('input',e=>{
  if(e.target.id!=='cpu-demand')return;
  cpu=Number(e.target.value);
  $('cpu-label').textContent=cpu+'m';
  $('cpu-out').innerHTML=cpuResult();
 });
 function supplemental(id,i){
  switch(id){
   case 'C1-01':return opt('apiLoss',['정상','관리 API 중단'])+row('개발자 → 관리 API',modes.apiLoss?'변경 요청 실패 · 새 상태 조회 불가':'변경·조회 가능')+row('사용자 → 기존 앱','이미 설정된 경로와 앱이 정상이면 접속 가능')+'<small>위 복제 수는 관측에 성공한 시점의 예시입니다.</small>';
   case 'C2-03':return opt('interface',['CRI','CNI','CSI'])+row('경계',['kubelet → 런타임','런타임 → 네트워크 플러그인','kubelet → 스토리지 드라이버'][modes.interface||0])+row('먼저 확인',['컨테이너 실행 요청','샌드박스 주소 할당','볼륨 게시와 마운트'][modes.interface||0]);
   case 'C2-05':return opt('binding',['Immediate','WaitForFirstConsumer'])+row('공급 시점',modes.binding?'첫 소비자의 배치 조건이 결정될 때까지 대기 가능':'클레임 생성 후 공급 시작')+row('확인','StorageClass의 volumeBindingMode와 PVC 이벤트');
   case 'C2-07':return row('설치 도구','Helm 또는 Kustomize로 배포 정의 구성')+row('관측','kubectl top nodes · 실제 수집 시각은 Metrics API에서 확인');
   case 'DYN-13':return opt('rollback',['업데이트 관찰','이전 리비전 선택'])+row('배포 기록',modes.rollback?'이전 Pod 템플릿으로 새 롤아웃 · 완료는 별도 확인':'새 버전의 준비와 가용 수 비교')+row('검증','kubectl rollout history deployment/demo · kubectl rollout status deployment/demo');
   case 'DYN-06':return opt('pull',['인증 정상','레지스트리 인증 실패'])+row('이미지 확보',modes.pull?'새 이미지 필요 · ErrImagePull → ImagePullBackOff · 앱 시작 대기':'가져온 이미지로 초기화와 시작 가능');
   case 'C3-13':return opt('routeAccept',['연결 허용','연결 거절'])+row('HTTPRoute · 부모별',modes.routeAccept?'Accepted=False · 연결 조건과 allowedRoutes 확인':'Accepted=True · 백엔드 참조는 ResolvedRefs로 별도 확인')+row('Gateway','Programmed와 실제 요청 성공을 구분');
   case 'AUX-21':return opt('snap',['스냅샷 보존','스냅샷 삭제'])+row('별도 스냅샷 정책',modes.snap?'Delete · 스냅샷 객체 삭제 시 백엔드 스냅샷도 정리':'Retain · 객체 삭제 후에도 스냅샷 콘텐츠와 실데이터 보존')+'<small>스냅샷 지원 드라이버와 컨트롤러가 필요합니다. PV 회수 정책과 독립적입니다.</small>';
   case 'AUX-26':return opt('cert',['유효 기간 충분','만료 임박'])+row('인증서 확인','kubeadm certs check-expiration')+row('운영 판단',modes.cert?'관리 주체·갱신 계획 및 재시작 영향 확인':'버전 호환성과 노드별 여유 용량 확인');
   case 'DYN-03':return opt('schema',['유효한 명세','잘못된 필드 형식'])+row('검증 결과',modes.schema?'형식 오류로 거부 · 새로운 목표가 기록되지 않음':'요청이 허용되면 저장 · 준비 상태는 별도 조회');
   case 'DYN-01':return opt('addon',['네트워크 설치 전','네트워크 설치 후'])+row('네트워크',modes.addon?'노드 Ready와 CoreDNS 준비 상태 확인':'일반적인 kubeadm 구성에서는 네트워크 추가 기능이 없어 CoreDNS가 대기할 수 있음')+row('설치 실습','연결 실습에서 Helm과 Kustomize의 배포 결과 비교');
   case 'AUX-19':return opt('entry',['Ingress','Gateway API'])+row('HTTP 전달',modes.entry?'GatewayClass → Gateway ← HTTPRoute → Service':'IngressClass · Ingress → Service')+row('구현체','리소스만 등록해도 트래픽을 전달하는 프록시가 자동으로 생긴다고 가정하지 않습니다.');

   case 'AUX-12':return '<label for="cpu-demand">다른 요청량으로 계산　<output id="cpu-label">'+cpu+'m</output></label><input type="range" min="50" max="1200" step="50" id="cpu-demand" value="'+cpu+'"><div id="cpu-out" aria-live="polite">'+cpuResult()+'</div><small>위 표는 600m 기준입니다. 아래 계산은 CPU 요청량만 비교합니다.</small>';
   case 'AUX-01':return row('선언 · spec','replicas: '+(i?3:2))+row('관찰 · status','readyReplicas: '+(i===2?3:2))+'<small>조회 결과에는 사용자가 제출한 spec과 별도 주체가 보고한 status가 함께 있습니다.</small>';
   case 'AUX-02':return opt('identity',['처음','라벨만 변경','같은 이름으로 재생성'])+row('이름 / UID','web / '+(modes.identity===2?'B':'A'))+row('app=web 선택자',modes.identity===1?'app=api · 제외':'app=web · 일치');
   case 'AUX-16':return opt('isolation',['같은 Pod','별도 Pod'])+row('프로세스 A','10.244.1.10:8080')+row('프로세스 B',modes.isolation?'10.244.1.11:8080 · A에 Pod IP로 접근':'127.0.0.1:8080으로 A에 접근 · 동일 주소·포트 중복 수신 불가')+'<small>일반 Pod 네트워크와 TCP 수신 소켓을 가정합니다.</small>';
   case 'AUX-03':return opt('owner',['소유 관계','요청 주체'])+(modes.owner?row('Deployment 조정','API 서버에 ReplicaSet 변경 요청')+row('ReplicaSet 조정','API 서버에 Pod 생성·삭제 요청'):row('ownerReferences','Pod → ReplicaSet → Deployment'));
   case 'DYN-14':return row('프로세스 재시작','Pod UID B → B · restartCount 증가')+row('Pod 삭제 후',i===1?'UID B → C · 새 Pod의 카운터는 별도':'이 조건에서는 대체 생성 없음');
   case 'AUX-07':return opt('supply',['호환 PV 있음','기존 후보 없음'])+row('10Gi 요청',modes.supply?'동적 공급 지원 클래스와 프로비저너가 있으면 생성 요청 · 없으면 대기':'후보 C 연결 · 미사용 PV와 호환 접근 모드 가정');
   case 'AUX-22':{
    const allowed=!modes.label&&!modes.port;
    return opt('label',['client=allowed','client=other'])+opt('port',['TCP 80','TCP 81'])+row('정책 판정',!i?'격리 없음':i===2?'송신 격리로 차단':allowed?'수신 허용':'수신 규칙 불일치')+'<small>대상 Pod에 TCP 80과 client=allowed만 허용하는 단일 수신 정책 예시입니다. 정책 허용과 포트 수신은 별개입니다.</small>';
   }
   case 'AUX-27':return '<b>먼저 볼 증거를 고르세요</b>'+opt('evidence',['배정 이벤트','이전 로그','Ready와 대상 목록'])+row('판단',modes.evidence==null?'증상에 맞는 단서를 선택하세요.':modes.evidence===i?'이 증상의 첫 단서입니다. 원인이 확정되지는 않았습니다.':'그 정보만으로는 원인을 좁히기 어렵습니다. 증상이 나타난 단계를 확인하세요.');
   case 'C2-04':return i?row('데이터 경로','클라이언트 → 커널 전달 규칙 → 백엔드') :row('제어 경로','API 변경 구독 → kube-proxy → 커널 규칙 반영');
   default:return '';
  }
 }
 function experiment(id,i){
  let html=supplemental(id,i);
  if(html)return '<section class="model" data-supplement="'+i+'">'+html+'</section>';
  if(['DYN-08','DYN-09','DYN-11','DEP-13'].includes(id))html=packet();
  if(id==='DYN-19'){
   const a=modes.shutdown?9:3,b=modes.sync?8:2;
   html='<section class="model"><h3>삭제 기록 이후 · 모의 시간(초)</h3>'+opt('shutdown',['일반 종료','preStop 지연'])+opt('sync',['일반 전파','규칙 반영 지연'])+
   [['노드',a,'kubelet 관측 → preStop → TERM → 종료'],['연결',b,'terminating=true · ready=false → 전달 규칙 반영']].map(([l,t,s])=>row(l,'<meter max="10" value="'+t+'"></meter> '+t+'초<br>'+s)).join('')+
   '<p>'+(a<b?'프로세스가 먼저 종료되어 이전 규칙으로 향하는 새 연결이 실패할 수 있습니다.':'신규 대상에서 먼저 제외됩니다. 기존 연결 종료는 앱과 전달 구현에 달려 있습니다.')+' serving은 종료 중에도 실제 준비 상태를 나타낼 수 있습니다. 유예 시간이 지나면 강제 종료될 수 있습니다.</p></section>';
  }
  if(id==='AUX-04')html=row('EndpointSlice','A ✓　'+['B ✓','B 선택 제외','B ready=false'][i])+'<button data-open-scene="inside">목록 관리 주체</button> <button data-go="DYN-09">패킷 전달 보기 →</button>';
  if(id==='DYN-05'){
   const need=[300,600,900][i];
   html='<section class="model"><b>CPU 후보 필터 · 요청 '+need+'m</b>'+
    [400,800].map((m,j)=>row('AB'[j]+' · 여유 '+m+'m','<div class="cpu-scale"><i style="width:'+m/9+'%"></i><i class="demand '+(need>m?'over':'')+'" style="transform:scaleX('+need/900+')"></i></div>'+(m>=need?'통과 · '+(m-need)+'m 남음':'제외 · '+(need-m)+'m 부족'))).join('')+
    '<small>위 막대는 요청 가능량, 아래 막대는 새 Pod 요청량입니다.</small></section>';
  }
  return html;
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-network-map')){modes.network=+!modes.network;mount(view.id,true);b.textContent=modes.network?'시스템 맥락으로':'외부 네트워크 상세도';if(modes.network)fit()}
  const key=b.dataset.model;if(!key)return;
  modes[key]=+b.dataset.value;
  {
   if(key==='layout')Object.assign(modes,{down:0,workers:0,etcd:0});
   if(['ext','route','ingress'].includes(key))modes.hop=0;
   const container=b.closest('.model');
   container.outerHTML=container.hasAttribute('data-supplement')?experiment(view.id,+container.dataset.supplement):key==='layout'||['down','workers','shared','etcd','process'].includes(key)?topology():experiment(view.id,0);
  }
  if($('motion').getAttribute('aria-pressed')==='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   if(['hop','route','ingress','ext'].includes(key)){
    const route=$('chapter-scene').querySelector('.model-row span');
    if(route)route.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:640,easing:'ease-out'});
   }
   if(['shutdown','sync'].includes(key)){
    $('chapter-scene').querySelectorAll('.model meter').forEach(m=>{
     m.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:m.value*220,easing:'linear'});
    });
   }
  }
  document.querySelector('[data-model="'+key+'"][aria-pressed=true]')?.focus({preventScroll:true});
 });
 return {actions,mount,reference,inside,experiment,topology,reset(id){modes.layout=id==='DEP-09'?3:0;modes.ext=+(id==='DEP-13');modes.hop=0;Object.assign(modes,{down:0,workers:0,etcd:0})}};
})();

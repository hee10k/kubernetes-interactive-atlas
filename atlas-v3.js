/* Atlas v3 — content-first, single architecture canvas. */
(function(){
'use strict';
const C=JSON.parse($('element-data').textContent).records;
window.atlasLessonRecords=C;
const R=JSON.parse($('relationship-data').textContent).records;
const labs=JSON.parse($('cka-data').textContent);
const labByView=Object.fromEntries(labs.map(lab=>[lab.view,lab]));
ckaOrder=labs.map(lab=>lab.view);
ckaEnv=Object.fromEntries(labs.map(lab=>[lab.view,lab.env||'1노드']));
const completedLabs=new Set(readStore('cka-completed',[]));
const labButton=(id,label)=>'<button type="button" data-cka="'+id+'">'+esc(label)+'</button>';
const diagTablesHtml=[
 ['명령별 관측 대상 비교 (describe · logs · get -o yaml)',['명령','무엇을 볼 때 쓰나요?','대표 단서'],[
  ['kubectl describe','배정 실패, 이미지·볼륨·Probe 오류','Events, Conditions(Ready), Last State(OOMKilled)'],
  ['kubectl logs (--previous)','앱 코드·설정 시작 오류 (CrashLoopBackOff)','스택 트레이스, 표준 오류 메시지, 종료 직전 로그'],
  ['kubectl get ... -o yaml','선언된 실제 필드 값 비교·복제','selector, targetPort, finalizers, ownerReferences']
 ]],
 ['이름 해석부터 API Pod에 도달하기까지',['단계','전달 대상','주요 정보'],[
  ['DNS','Web Pod → kube-dns Service → CoreDNS','api.lab.svc.cluster.local → 10.96.0.100'],
  ['TCP 연결','Web Pod → Service VIP','10.244.1.10:임시포트 → 10.96.0.100:8080'],
  ['Service 규칙','노드 커널 / conntrack','목적지 DNAT → 10.244.2.10:8080'],
  ['원격 Pod 경로','Node A → Node B VXLAN (예시)','외부 Node IP 10.10.20.11 → 10.10.20.12, UDP 4789'],
  ['역캡슐화','Node B → API Pod','내부 IP 패킷을 Pod로 전달'],
  ['응답','API Pod → Web Pod','conntrack 역변환으로 반환']
 ]],
 ['Service 연결이 실패하는 경우',['관측','가능한 원인','다음 확인'],[
  ['이름 해석 실패','CoreDNS·search 도메인·DNS Service','nslookup, cat /etc/resolv.conf, kube-dns endpoint'],
  ['VIP 존재, endpoint 없음','Label/Selector 불일치','kubectl get pods --show-labels, describe svc'],
  ['endpoint 있지만 ready=false','Probe 실패, 앱 초기화 지연','kubectl describe pod, kubectl logs'],
  ['Pod IP 직접 연결도 실패','targetPort/listen(127.0.0.1), NetworkPolicy','ss -lntp, curl/wget, networkpolicy 확인'],
  ['직접 연결만 성공','Service 전달 규칙 동기화 문제','kube-proxy 로그, iptables-save 확인'],
  ['동일 노드 성공, 원격 노드 실패','Underlay, VXLAN, MTU, 방화벽','ip route, ip -d link, tcpdump']
 ]],
 ['PVC가 만들어져도 DB가 실행되지 않는 이유',['상태','의미','다음 확인'],[
  ['PVC Pending','볼륨 공급·바인딩 대기(WFFC 포함)','StorageClass, provisioner, describe pvc 이벤트'],
  ['PVC Bound','PV와 PVC 연결 완료(마운트 전)','PV claimRef, accessModes, volumeHandle'],
  ['Pod Pending','노드 배치 또는 실행 준비 대기','PodScheduled, nodeName, describe pod 이벤트'],
  ['FailedAttachVolume','노드에 디스크 장치 연결 실패','VolumeAttachment, CSI controller 로그'],
  ['FailedMount','노드에서 파일시스템 마운트 실패','CSI node 로그, findmnt, 디렉터리 권한']
 ]],
 ['노드·Control Plane 장애 확인 순서',['증상','원인 위치','첫 확인 명령'],[
  ['kubectl 응답 없음','API Server·etcd 또는 kubelet 정지','노드 SSH → /etc/kubernetes/manifests/, crictl ps -a'],
  ['Node NotReady','kubelet 중지, CNI 미설치, 자원 압박','kubectl describe node, systemctl status kubelet, journalctl -u kubelet'],
  ['Pod CrashLoopBackOff','컨테이너 실행 오류 또는 OOMKilled(137)','kubectl logs --previous, describe pod Last State']
 ]],
 ['Control Plane 정적 파드 3종 장애 감별표',['고장 컴포넌트','대표 증상','점검 파일 · 명령'],[
  ['kube-apiserver','kubectl 전체가 6443 connection refused 먹통','/etc/kubernetes/manifests/kube-apiserver.yaml, crictl logs'],
  ['kube-scheduler','새 Pod가 이벤트 없이 Pending에 계속 멈춤','/etc/kubernetes/manifests/kube-scheduler.yaml, describe pod'],
  ['kube-controller-manager','Deployment를 만들어도 RS·Pod가 생성되지 않음','/etc/kubernetes/manifests/kube-controller-manager.yaml, crictl ps -a']
 ]]
].map(([title,cols,rows])=>'<h3>'+esc(title)+'</h3><div class="table-wrapper" tabindex="0" role="region" aria-label="'+esc(title)+'"><table class="diag-table"><thead><tr>'+cols.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>').join('');
const ckaDomains=[
 {id:'ts',name:'트러블슈팅',weight:30,views:['AUX-05','AUX-06','AUX-27','DYN-15','DYN-16','DYN-14','DYN-19','AUX-24']},
 {id:'arch',name:'클러스터 아키텍처·설치·구성',weight:25,views:['DEP-01','DEP-03','C1-01','C2-01','C2-02','C2-03','AUX-01','AUX-02','C3-01','AUX-08','AUX-23','DEP-09','DYN-01','DYN-02','AUX-11','DYN-20','DYN-18','AUX-26','C2-07','AUX-29']},
 {id:'net',name:'서비스·네트워킹',weight:20,views:['AUX-09','C2-04','AUX-04','DYN-07','DYN-08','DYN-09','AUX-19','DEP-13','C3-13','AUX-22','DYN-11']},
 {id:'work',name:'워크로드·스케줄링',weight:15,views:['AUX-03','DYN-03','DYN-04','DYN-06','AUX-16','AUX-15','DYN-13','AUX-17','AUX-18','AUX-12','DYN-05','AUX-20','AUX-28','DYN-17']},
 {id:'stor',name:'스토리지',weight:10,views:['AUX-07','C2-05','DYN-12','AUX-21']}
];
function openDomainDashboard(){
 const cards=ckaDomains.map(dom=>{
  const readDone=dom.views.filter(id=>isRead(id)).length;
  const domLabs=dom.views.filter(id=>labByView[id]);
  const labDone=domLabs.filter(id=>completedLabs.has(id)).length;
  const pct=Math.round(((readDone+labDone)/Math.max(1,dom.views.length+domLabs.length))*100);
  const nextView=dom.views.find(id=>!isRead(id))||dom.views[0];
  const nextLab=domLabs.find(id=>!completedLabs.has(id))||domLabs[0];
  return '<div class="cka-domain-card"><div class="cka-domain-head"><strong>'+esc(dom.name)+'</strong><span class="pill">시험 비중 '+dom.weight+'%</span></div>'+
   '<div class="cka-domain-meta">도식 읽음 '+readDone+'/'+dom.views.length+' · CKA 실습 '+labDone+'/'+domLabs.length+' ('+pct+'%)</div>'+
   '<div class="cka-domain-bar" role="progressbar" aria-label="'+esc(dom.name)+' 진도" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><div class="cka-domain-fill" style="width:'+pct+'%"></div></div>'+
   '<div class="related"><button type="button" data-go="'+nextView+'">다음 도식 · '+nextView+'</button>'+
   (nextLab?labButton(nextLab,'다음 실습 · '+nextLab):'')+'</div></div>';
 }).join('');
 modal('CKA 5대 시험 영역별 진도 (2025–2026)',
  '<p class="source-note">공식 CNCF CKA 5대 시험 영역과 출제 비중(합계 100%)에 맞춰 57개 본문와 28개 실습의 진행 상태를 집계합니다.</p>'+
  '<div class="cka-domain-list">'+cards+'</div>'+
  '<div class="related"><button type="button" class="primary" data-diag-guide>전 도메인 15문항 실전 모의 점검 시작 ↗</button></div>');
}
const mixedDrills=[
 {tag:'트러블슈팅 30%',q:'증상: curl http://web 가 Connection refused로 실패합니다. kubectl get endpointslice 출력에는 10.244.1.10:81 이 보입니다. 가장 유력한 원인과 첫 확인 명령은?',
  c:['라벨 selector 불일치 → get pods --show-labels','포트(targetPort) 불일치 또는 컨테이너 미수신 → describe svc와 ss -lntp/Pod 포트 확인','CoreDNS 장애 → /etc/resolv.conf 확인'],
  a:1,why:'EndpointSlice에 주소가 이미 있으므로 selector는 일치합니다. 포트가 81로 되어 있는데 앱이 80만 열고 있거나 127.0.0.1에만 listen할 때 Connection refused가 발생합니다.'},
 {tag:'트러블슈팅 30%',q:'증상: kubectl get pods 실행 시 "The connection to the server ...:6443 was refused" 오류가 나며 아무 명령도 먹지 않습니다. 어디부터 점검해야 하나요?',
  c:['kubectl logs kube-apiserver -n kube-system','Control Plane 노드에 SSH 접속 → systemctl status kubelet, crictl ps -a, /etc/kubernetes/manifests/ 확인','Pod의 NetworkPolicy 삭제'],
  a:1,why:'API Server가 내려가면 kubectl 자체가 통신할 수 없으므로 노드에 직접 SSH 접속해 kubelet(systemd)과 Static Pod(crictl)를 확인해야 합니다.'},
 {tag:'트러블슈팅 30%',q:'증상: Deployment로 Pod를 띄웠는데 STATUS가 Pending에서 넘어가지 않습니다. 가장 먼저 실행할 명령은?',
  c:['kubectl logs <Pod명>','kubectl describe pod <Pod명> (Events의 FailedScheduling 사유 확인)','kubectl rollout undo'],
  a:1,why:'Pending은 컨테이너가 아직 시작조차 못 한 상태이므로 logs가 비어 있습니다. describe pod의 Events에서 자원 부족·Taint·PVC 대기 원인을 봐야 합니다.'},
 {tag:'트러블슈팅 30%',q:'증상: Worker 노드 1대가 kubectl get nodes에서 NotReady로 표시되고, describe node에 "Kubelet stopped posting node status"가 찍혔습니다. 첫 조치는?',
  c:['kubectl delete node 후 다시 생성','해당 Worker 노드에 SSH 접속 → systemctl status kubelet, journalctl -u kubelet 및 /etc/kubernetes/kubelet.conf 점검','CoreDNS Pod 재시작'],
  a:1,why:'노드의 kubelet 서비스가 멈추었거나 API 연결 설정이 깨져 Lease 보고가 끊긴 상태입니다. 해당 Worker 노드에 직접 SSH로 들어가 kubelet 서비스와 로그를 복구해야 합니다.'},
 {tag:'스토리지 10%',q:'증상: 새 PVC를 만들었는데 STATUS가 Pending에서 멈춰 있고, StorageClass의 volumeBindingMode가 WaitForFirstConsumer입니다. 원인은?',
  c:['스토리지 디스크 용량이 부족해 즉시 실패함','정상 동작: 이 PVC를 사용하는 Pod가 노드에 배정될 때까지 볼륨 생성과 바인딩을 의도적으로 대기함','kube-proxy가 중지됨'],
  a:1,why:'WaitForFirstConsumer 모드에서는 Pod가 어느 가용 영역 노드에 배정될지 정해진 뒤에 볼륨을 만들어 바인딩합니다. PVC를 마운트하는 Pod를 띄워야 Bound로 바뀝니다.'},
 {tag:'아키텍처 25%',q:'Helm으로 설치한 cka-metrics 릴리스를 업그레이드한 뒤 오류가 발생했습니다. 이전 1번 리비전으로 즉시 되돌리는 올바른 명령은?',
  c:['kubectl -n kube-system rollout undo helm/cka-metrics','helm -n kube-system rollback cka-metrics 1','helm repo update cka-metrics'],
  a:1,why:'Helm 릴리스 이력과 롤백은 kubectl rollout이 아니라 helm history <릴리스>와 helm rollback <릴리스> <리비전>으로 관리합니다.'},
 {tag:'아키텍처 25%',q:'base/와 overlay/kustomization.yaml 구조로 작성된 Kustomize 설정을 클러스터에 적용하려 합니다. 올바른 명령은?',
  c:['kubectl apply -f overlay/kustomization.yaml','kubectl apply -k overlay','kubectl create -f base/'],
  a:1,why:'Kustomize 디렉터리는 -f가 아니라 -k(kubectl apply -k <디렉터리>)로 적용해야 base와 overlay 패치가 병합되어 반영됩니다.'},
 {tag:'아키텍처 25%',q:'CRD를 적용해 Established가 되었고 커스텀 리소스(CR)도 생성되었지만 하위 Pod가 전혀 만들어지지 않습니다. 가장 먼저 확인할 대상은?',
  c:['담당 Operator 컨트롤러 Deployment·Pod 실행 상태와 로그','kube-proxy의 iptables 규칙'],
  a:0,why:'CRD는 API 스키마만 등록합니다. CR을 감시해 실제 Pod·PVC를 생성하는 주체는 별도로 배포된 Operator 컨트롤러입니다.'},
 {tag:'아키텍처 25%',q:'kubeadm 클러스터를 v1.31에서 v1.32로 마이너 업그레이드할 때, apt-get install kubeadm 전에 반드시 선행해야 할 작업과 Worker 노드 업그레이드 명령은?',
  c:['/etc/apt/sources.list.d/kubernetes.list의 pkgs.k8s.io 마이너 버전을 v1.32로 변경 후, Worker는 kubeadm upgrade node 실행','저장소 변경 없이 Worker에서 바로 kubeadm upgrade apply v1.32.0 실행'],
  a:0,why:'v1.29+는 마이너 버전마다 pkgs.k8s.io 저장소 경로가 다르므로 저장소 파일을 먼저 바꾸어야 하며, upgrade apply는 첫 Control Plane에서만, Worker와 추가 CP는 upgrade node를 실행합니다.'},
 {tag:'아키텍처 25%',q:'인증서(CSR)를 발급받은 사용자 dev-user가 kubectl get pods 시 403 Forbidden을 받았습니다. 원인과 권한 검증 명령은?',
  c:['TLS CA 불일치 → openssl x509 확인','신원 인증은 통과했으나 RBAC RoleBinding 권한 부족 → kubectl auth can-i get pods -n <ns> --as=dev-user 확인'],
  a:1,why:'x509는 TLS 연결 오류, 401은 신원 인증 실패, 403은 인증 후 RBAC 권한 부족입니다. kubectl auth can-i --as로 즉시 권한 여부를 검증합니다.'},
 {tag:'네트워킹 20%',q:'Gateway API에서 default Namespace의 HTTPRoute가 lab Namespace의 web Service를 참조했는데 ResolvedRefs=False가 떴습니다. 해결에 필요한 객체는?',
  c:['lab Namespace에 ReferenceGrant 생성','default Namespace에 ClusterIP Service 복제'],
  a:0,why:'Gateway API는 보안을 위해 교차 Namespace 참조를 기본 차단하므로, 참조되는 대상 Namespace(lab)에 ReferenceGrant를 선언해야 ResolvedRefs=True가 됩니다.'},
 {tag:'네트워킹 20%',q:'NetworkPolicy의 ingress.from에서 특정 Namespace(env=frontend) 안의 특정 Pod(role=api)만 AND 조건으로 허용하려면 YAML을 어떻게 써야 하나요?',
  c:['하나의 하이픈(-) 항목 안에 namespaceSelector와 podSelector를 나란히 작성','namespaceSelector와 podSelector 앞에 각각 하이픈(-)을 붙여 두 항목으로 분리'],
  a:0,why:'한 항목(단일 하이픈) 안에 두 selector를 나란히 적어야 AND 조건이 되며, 하이픈을 분리하면 둘 중 하나만 맞아도 통과하는 OR 조건이 됩니다.'},
 {tag:'워크로드 15%',q:'autoscaling/v2 HorizontalPodAutoscaler를 생성했는데 TARGETS가 <unknown>/50%에서 바뀌지 않습니다. 가장 유력한 원인과 축소 대기 시간 조절 필드는?',
  c:['Metrics Server 미설치 또는 Deployment의 resources.requests.cpu 누락 / behavior.scaleDown.stabilizationWindowSeconds','limits.memory 누락 / terminationGracePeriodSeconds'],
  a:0,why:'HPA CPU 백분율은 현재 사용량을 requests.cpu로 나누어 계산하므로 requests.cpu가 필수이며, 축소 안정화 창은 behavior.scaleDown.stabilizationWindowSeconds로 조정합니다.'},
 {tag:'워크로드 15%',q:'노드 메모리 압박(MemoryPressure)이 발생했을 때 kubelet이 가장 먼저 퇴거(Evict)시키는 QoS 등급과, 특정 Taint 노드로만 Pod를 묶기 위해 Toleration과 함께 써야 할 설정은?',
  c:['Guaranteed부터 퇴거 / Toleration만 단독 지정','BestEffort → Burstable → Guaranteed 순으로 퇴거 / nodeAffinity 또는 nodeSelector 함께 지정'],
  a:1,why:'requests/limits가 없는 BestEffort가 가장 먼저 퇴거됩니다. Toleration은 거부를 면제할 뿐이므로 특정 노드로 묶으려면 nodeAffinity/nodeSelector를 함께 지정해야 합니다.'},
 {tag:'트러블슈팅 30%',q:'PVC를 삭제했는데 Terminating 상태에서 사라지지 않고 metadata.finalizers에 kubernetes.io/pvc-protection이 남아 있습니다. 가장 안전한 첫 조치는?',
  c:['해당 PVC를 마운트하고 있는 실행 중 Pod를 찾아 먼저 정리','StorageClass를 삭제'],
  a:0,why:'kubernetes.io/pvc-protection은 사용 중인 볼륨의 실수 삭제를 막는 보호 장치이므로, 마운트 중인 Pod를 종료하면 안전하게 자동 삭제됩니다.'}
];
let mixedAnswers={};
function updateMixedScore(){
 const el=$('mixed-score');if(!el)return;
 const done=Object.keys(mixedAnswers).length,ok=Object.values(mixedAnswers).filter(Boolean).length;
 el.textContent='진행 현황: '+done+' / '+mixedDrills.length+' 문항 응답 · 정답 '+ok+'개';
}
function openDiagGuide(){
 mixedAnswers={};
 const drills=mixedDrills.map((m,i)=>'<div class="cka-quiz" data-mixed-idx="'+i+'"><p><span class="pill">'+esc(m.tag)+'</span> 실전 판단 '+(i+1)+' · '+esc(m.q)+'</p><div class="cka-quiz-choices">'+
  m.c.map((opt,j)=>'<button type="button" data-mixed-quiz="'+i+':'+j+'">'+esc(opt)+'</button>').join('')+
  '</div><div class="cka-quiz-why" hidden></div></div>').join('');
 modal('CKA 트러블슈팅 진단 표 · 전 도메인 15문항 모의 점검',
  '<p class="source-note">명령 비교, 증상별 원인 표, Control Plane 장애 감별표와 CKA 5대 영역 혼합 실전 문제 15문항을 한곳에 모았습니다.</p>'+
  diagTablesHtml+'<h3>CKA 전 도메인 실전 판단 연습 (15문항)</h3>'+
  '<div id="mixed-score" class="v3-docs-kw" role="status" aria-live="polite">진행 현황: 0 / '+mixedDrills.length+' 문항 응답 · 정답 0개</div>'+drills);
}
function openPrepGuide(){
 modal('실습 준비 · CKA 시험장 치트시트 · 학습 로드맵',
  '<h3>1. 비전공자 CKA 추천 학습 로드맵 및 5대 시험 영역</h3>'+
  '<p class="v3-explanation">최신 CKA(2025–2026)는 트러블슈팅 30%, 아키텍처·설치·구성 25%, 서비스·네트워킹 20%, 워크로드·스케줄링 15%, 스토리지 10% 비중으로 출제됩니다. 아래 순서대로 진행하며 영역별 진도를 점검하세요.</p>'+
  '<div class="related">'+
  '<button type="button" data-go="C1-01">① 전체 구조 (C1-01)</button>'+
  '<button type="button" data-go="DEP-01">② 이미지와 컨테이너 (DEP-01)</button>'+
  '<button type="button" data-go="C2-01">③ 프로그램 지도 (C2-01)</button>'+
  '<button type="button" data-go="C2-02">④ 제어·노드·네트워크·스토리지 (C2-02~05)</button>'+
  labButton('DYN-03','⑤ 1노드 실습 22개 시작 (DYN-03)')+
  '<button type="button" data-domain-dash>⑥ 5대 시험 영역 진도 보기 ↗</button>'+
  '<button type="button" data-diag-guide>⑦ 15문항 전 도메인 모의 점검 ↗</button>'+
  '</div>'+
  '<h3>2. CKA 시험장 허용 문서 & 시간 단축 치트시트</h3>'+
  '<p class="v3-explanation">시험장 브라우저에서는 <code>kubernetes.io/docs</code>, <code>kubernetes.io/blog</code>, <code>helm.sh/docs</code>, <code>gateway-api.sigs.k8s.io</code> 등을 참고합니다. 응시 전 <a href="https://docs.linuxfoundation.org/tc-docs/certification/certification-resources-allowed" target="_blank" rel="noopener">공식 허용 목록</a>을 확인하세요. YAML을 백지에서 암기하지 말고 명령형 생성과 <code>kubectl explain</code>을 적극 활용하세요.</p>'+
  codeBlock('# 0. 문제마다 맨 처음 실행: 대상 클러스터 컨텍스트 전환\nkubectl config use-context <문제에_주어진_컨텍스트명>\nkubectl config set-context --current --namespace=<작업_네임스페이스>\n\n# 1. 단축 별칭·환경 변수·vi YAML 들여쓰기 설정\nalias k=kubectl\nexport do="--dry-run=client -o yaml"\nexport now="--force --grace-period=0"\n# ~/.vimrc: set tabstop=2 shiftwidth=2 expandtab\n\n# 2. YAML 뼈대 즉시 생성·수정·불변 Pod 재생성·스케일\nk run web --image=nginx:1.27 --port=80 $do > pod.yaml\nk create deploy web --image=nginx:1.27 --replicas=3 $do > deploy.yaml\nk expose deploy web --port=80 --target-port=80 $do > svc.yaml\nk create job check --image=busybox:1.36 $do -- sh -c "echo ok" > job.yaml\nk replace --force -f pod.yaml      # 단독 Pod 불변 필드 수정 시 즉시 재생성\nk scale deploy/web --replicas=3\nk set image deploy/web web=nginx:1.27-alpine\n\n# 3. 필드 구조·권한·이벤트·리소스·파일 복사 빠른 점검\nk explain pod.spec.containers.securityContext --recursive\nk auth can-i list pods -n lab --as=system:serviceaccount:lab:lab-reader\nk events -n lab --for pod/web\nk top pod -A --sort-by=cpu | head -n 5\nk cp lab/web:/etc/nginx/nginx.conf ./nginx.conf\nk port-forward -n lab svc/web 8080:80\n\n# 4. Helm · Kustomize 1줄 핵심 명령\nhelm upgrade --install <릴리스> <차트> -n <ns> -f values.yaml\nhelm -n <ns> history <릴리스> && helm -n <ns> rollback <릴리스> 1\nkubectl apply -k overlay/\n\n# 5. 시험 단골 정렬·JSONPath 출력 & 노드 SSH 복구 습관\nk get pods -A --sort-by=.metadata.creationTimestamp\nk get pv --sort-by=.spec.capacity.storage\nk get nodes -o jsonpath="{range .items[*]}{.metadata.name}{\"\\t\"}{.status.addresses[?(@.type==\"InternalIP\")].address}{\"\\n\"}{end}"\nk get pods -n lab -o custom-columns=NAME:.metadata.name,NODE:.spec.nodeName,IP:.status.podIP\nssh <노드명> && sudo -i   # 복구 후 exit 두 번으로 원래 터미널 복귀') +
  '<h3>3. 로컬 연습용 클러스터 만들기 (1노드 실습용)</h3>'+
  '<p class="v3-explanation">사이드바의 <code>1노드</code> 표시 실습(22개)은 내 PC의 kind 또는 minikube로 바로 연습할 수 있습니다. <code>멀티노드</code>·<code>VM·SSH</code> 실습(6개)은 다중 노드 kind나 별도 Linux VM이 필요하지만, 핵심 장애 복구는 브라우저 모의 실습으로도 연습할 수 있습니다.</p>'+
  codeBlock('# kind 설치 후 단일 노드 클러스터 생성 예시\nkind create cluster --name cka-lab\nkubectl get nodes\n# 실습용 2개 이상 워커 노드가 필요할 때: kind-config.yaml에 worker 2대 정의') +
  '<h3>4. 실습 명령에 나오는 Linux 셸 기호</h3>'+
  '<div class="table-wrapper" tabindex="0" role="region" aria-label="실습 명령에 나오는 Linux 셸 기호"><table class="diag-table"><thead><tr><th scope="col">표기</th><th scope="col">의미</th></tr></thead><tbody>'+
  '<tr><td><code>|</code> (파이프)</td><td>앞 명령의 출력 결과를 다음 명령의 입력으로 넘깁니다. 예: <code>... | base64 -d</code></td></tr>'+
  '<tr><td><code>&gt;</code> / <code>&gt;&amp;2</code></td><td>출력을 파일로 저장(<code>&gt;</code>)하거나 표준 오류(<code>&gt;&amp;2</code>)로 보냅니다.</td></tr>'+
  '<tr><td><code>&amp;&amp;</code> / <code>|| true</code></td><td>앞 명령이 성공할 때만 다음 실행(<code>&amp;&amp;</code>), 일부러 실패를 유도할 때 에러 종료 무시(<code>|| true</code>)</td></tr>'+
  '<tr><td><code>grep</code> / <code>awk</code> / <code>sed</code></td><td>텍스트에서 특정 줄 찾기(<code>grep</code>), 열 추출(<code>awk</code>), 문자열 치환(<code>sed</code>)</td></tr>'+
  '</tbody></table></div>'+
  '<h3>5. 실습 후 정리 범위 구분 (중요)</h3>'+
  '<p class="v3-explanation"><code>kubectl delete namespace lab</code>은 Namespace 안에 만든 Deployment·Pod·Service·PVC·Role만 삭제합니다. 아래처럼 클러스터 전체에 속한 리소스는 별도로 삭제해야 남지 않습니다.</p>'+
  codeBlock('# Namespace 단위 일괄 정리\nkubectl delete namespace lab\n# 클러스터 범위(Cluster-scope) 리소스 별도 정리 대상 예시\nkubectl delete pv manual-pv\nkubectl delete priorityclass high-priority\nkubectl delete clusterrole node-viewer && kubectl delete clusterrolebinding lab-node-viewer\nkubectl delete namespace cnpg-system && kubectl delete crd clusters.postgresql.cnpg.io')
 );
}
function simHtml(id,sim){
 if(!sim)return '';
 return '<div class="cka-sim" data-sim-lab="'+id+'"><p><b>브라우저 모의 실습</b> · '+esc(sim.prompt)+'</p><pre tabindex="0"><code>'+esc(sim.broken)+'</code></pre>'+
  sim.fields.map((f,i)=>'<label class="cka-sim-row"><span>'+esc(f.label)+'</span><select data-sim-field="'+i+'">'+f.options.map(o=>'<option value="'+esc(o)+'">'+esc(o)+'</option>').join('')+'</select></label>').join('')+
  '<button type="button" data-cka-sim="'+id+'">실행 검증 (모의)</button><pre class="cka-sim-out" hidden><code></code></pre></div>';
}
function quizHtml(id,quiz){
 if(!quiz)return '';
 return '<div class="cka-quiz" data-quiz-lab="'+id+'"><p>확인 질문 · '+esc(quiz.question)+'</p><div class="cka-quiz-choices">'+
  quiz.choices.map((c,i)=>'<button type="button" data-cka-quiz="'+id+':'+i+'">'+esc(c)+'</button>').join('')+
  '</div><div class="cka-quiz-why" hidden></div></div>';
}
function codeBlock(content){return '<div class="cka-code"><button type="button" class="cka-copy" data-copy-pre>복사</button><pre tabindex="0"><code>'+esc(content)+'</code></pre></div>';}
function openTermModal(key){
 const found=termDefs.find(([k])=>k===key);if(!found)return;
 const [k,d]=found;
 const relLabs=labs.filter(l=>matchTerm([l.title,l.start,l.task,l.commands,l.answer].join(' '),k));
 const relViewsList=M.views.filter(v=>!M.archivedViews?.[v.id]&&matchTerm(v.chapter,k)).slice(0,6);
 modal('기초·핵심 용어 · '+k,'<p class="v3-explanation">'+esc(d)+'</p>'+
  (relLabs.length?'<h3>관련 CKA 실습</h3><div class="related">'+relLabs.map(l=>labButton(l.view,l.view+' · '+l.title)).join('')+'</div>':'')+
  (relViewsList.length?'<h3>관련 도식</h3>'+related(relViewsList.map(v=>v.id)):''));
}
function labPanel(id){
 const lab=labByView[id];
 if(!lab)return '';
 const next=labs[labs.indexOf(lab)+1];
 const extraNext=lab.next.filter(viewId=>!next||viewId!==next.view);
 const files=Object.entries(lab.files||{}).map(([name,content])=>
  '<details><summary>'+esc(name)+'</summary>'+codeBlock(content)+'</details>').join('');
 const labTerms=terms([lab.start,lab.task,lab.commands,lab.answer].join(' '));
 return '<details class="l2-guide cka-lab"><summary>CKA 실습 · '+esc(lab.title)+'</summary>'+
  '<h3>시작 상태</h3><p>'+esc(lab.start)+'</p><h3>과제</h3><p>'+esc(lab.task)+'</p>'+
  '<h3>성공 조건</h3><p>'+esc(lab.success)+'</p>'+files+
  '<details><summary>실행 명령과 해설</summary>'+codeBlock(lab.commands)+'<p>'+esc(lab.answer)+'</p></details>'+
  (lab.contrast?'<details class="practice-change"><summary>조건을 바꿔 보기 · '+esc(lab.contrast[0])+'</summary><p>'+esc(lab.contrast[1])+'</p>'+codeBlock(lab.contrast[2])+'</details>':'')+
  quizHtml(id,lab.quiz)+simHtml(id,lab.sim)+labTerms+
  '<p><a href="'+esc(lab.docs)+'" target="_blank" rel="noopener">실습 공식 문서 ↗</a></p>'+
  '<label class="cka-complete"><input type="checkbox" data-cka-complete="'+id+'" '+(completedLabs.has(id)?'checked':'')+'> 성공 조건을 직접 확인함</label>'+
  '<div class="related">'+(next?labButton(next.view,'다음 실습 · '+next.title):'')+
  extraNext.map(viewId=>labByView[viewId]?labButton(viewId,titleFor(viewId)):'<button data-go="'+viewId+'">'+esc(titleFor(viewId))+'</button>').join('')+
  '<button type="button" data-diag-guide>트러블슈팅 진단 표 ↗</button>'+
  '<button type="button" data-prep-guide>준비·치트시트·로드맵 ↗</button>'+
  '</div></details>';
}
function openLab(id){
 if(!labByView[id])return;
 $('modal').close();
 if(ckaFilter==='local'&&ckaEnv[id]!=='1노드'){ckaFilter='all';document.querySelectorAll('.cka-filter button').forEach(b=>{const on=b.dataset.navFilter==='all';b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}
 $('by-type').click();
 if(view.id!==id&&!(serverView(view.id)&&id==='DEP-01'))go(id);
 else if(selected)select(null,true);
 shell.classList.remove('hide-detail','maximized');
 if(innerWidth<=720)shell.classList.add('hide-side');
 syncPanelAria?.();
 const panel=document.querySelector('.cka-lab');
 if(panel){panel.open=true;panel.querySelector('summary')?.focus();panel.scrollIntoView({block:'nearest'});}
}
$('cka-start').onclick=()=>openLab(labs.find(lab=>!completedLabs.has(lab.view))?.view||labs[0].view);
if($('diag-open'))$('diag-open').onclick=openDiagGuide;
function markLab(id,checked){
 if(!labByView[id])return;
 if(checked)completedLabs.add(id);else completedLabs.delete(id);
 save('cka-completed',[...completedLabs]);
 const existing=document.querySelector('[data-cka-complete="'+id+'"]');
 if(existing)existing.checked=checked;
 renderNav();
}
document.addEventListener('change',event=>{
 if(event.target.dataset.ckaComplete)markLab(event.target.dataset.ckaComplete,event.target.checked);
});
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-cka]');
 if(button){openLab(button.dataset.cka);return;}
 const diag=event.target.closest('button[data-diag-guide]');
 if(diag){openDiagGuide();return;}
 const prep=event.target.closest('button[data-prep-guide]');
 if(prep){openPrepGuide();return;}
 const domBtn=event.target.closest('button[data-domain-dash]');
 if(domBtn){openDomainDashboard();return;}
 const sbtn=event.target.closest('button[data-cka-sim]');
 if(sbtn){
  const id=sbtn.dataset.ckaSim,sim=labByView[id]?.sim;if(!sim)return;
  const box=sbtn.closest('.cka-sim'),vals=[...box.querySelectorAll('select[data-sim-field]')].map(el=>el.value);
  const allOk=sim.fields.every((f,i)=>vals[i]===f.correct);
  let outKey=allOk?'ok':(id==='AUX-04'?(vals[0]!==sim.fields[0].correct?'bad_selector':'bad_port'):'bad');
  const outEl=box.querySelector('.cka-sim-out');
  outEl.hidden=false;outEl.className='cka-sim-out '+(allOk?'ok':'bad');
  outEl.querySelector('code').textContent=sim.outputs[outKey];
  return;
 }
 const tbtn=event.target.closest('button[data-term-modal]');
 if(tbtn){openTermModal(tbtn.dataset.termModal);return;}
 const cbtn=event.target.closest('button[data-copy-pre]');
 if(cbtn){
  const text=cbtn.parentElement?.querySelector('code')?.textContent||'';
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).catch(()=>{});
  else{const ta=document.createElement('textarea');ta.value=text;document.body.append(ta);ta.select();try{document.execCommand('copy')}catch{}ta.remove();}
  cbtn.textContent='복사됨';setStatus('명령어를 클립보드에 복사했습니다.');setTimeout(()=>{cbtn.textContent='복사';},1400);
  return;
 }
 const qbtn=event.target.closest('button[data-cka-quiz]');
 if(qbtn){
  const [id,idx]=qbtn.dataset.ckaQuiz.split(':');
  const quiz=labByView[id]?.quiz;if(!quiz)return;
  const box=qbtn.closest('.cka-quiz');
  box.querySelectorAll('button[data-cka-quiz]').forEach((b,i)=>{b.classList.toggle('ok',i===quiz.answer);b.classList.toggle('no',i===+idx&&i!==quiz.answer);});
  const why=box.querySelector('.cka-quiz-why');
  save('review-'+id,+idx!==quiz.answer);
  why.hidden=false;
  why.innerHTML='<b>'+(+idx===quiz.answer?'정답입니다. ':'오해하기 쉬운 부분입니다. ')+'</b>'+esc(quiz.why);
  return;
 }
 const mbtn=event.target.closest('button[data-mixed-quiz]');
 if(mbtn){
  const [mi,idx]=mbtn.dataset.mixedQuiz.split(':'),m=mixedDrills[+mi];if(!m)return;
  const box=mbtn.closest('.cka-quiz');
  box.querySelectorAll('button[data-mixed-quiz]').forEach((b,i)=>{b.classList.toggle('ok',i===m.a);b.classList.toggle('no',i===+idx&&i!==m.a);});
  const why=box.querySelector('.cka-quiz-why');
  why.hidden=false;
  why.innerHTML='<b>'+(+idx===m.a?'정답입니다. ':'다시 생각해 보세요. ')+'</b>'+esc(m.why);
  mixedAnswers[mi]=(+idx===m.a);
  updateMixedScore();
  return;
 }
 const ccbtn=event.target.closest('button[data-concept-check]');
 if(ccbtn){
  const [vid,idx]=ccbtn.dataset.conceptCheck.split(':'),ck=conceptChecks[vid];if(!ck)return;
  const box=ccbtn.closest('.v3-check');
  box.querySelectorAll('button[data-concept-check]').forEach((b,i)=>{b.classList.toggle('ok',i===ck.a);b.classList.toggle('no',i===+idx&&i!==ck.a);});
  const why=box.querySelector('.cka-quiz-why');
  save('review-'+vid,+idx!==ck.a);
  why.hidden=false;
  why.innerHTML='<b>'+(+idx===ck.a?'정답입니다. ':'핵심을 다시 확인해 보세요. ')+'</b>'+esc(ck.why);
  return;
 }
 const fbtn=event.target.closest('button[data-nav-filter]');
 if(fbtn){
  ckaFilter=fbtn.dataset.navFilter;
  document.querySelectorAll('.cka-filter button').forEach(b=>{const on=b.dataset.navFilter===ckaFilter;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
  renderNav();
  return;
 }
 const seqBtn=event.target.closest('button[data-seq-go]');
 if(seqBtn){
  go(seqBtn.dataset.seqGo);
  return;
 }
 const stepStart=event.target.closest('button[data-start-steps]');
 if(stepStart){
  if(window.chapterScenes?.hash)chapterScenes.move('');
  setStep(0,true);
 }
});
const B={diagram:renderDiagram,detail:renderDetail,header:renderHeader,go,record,select,step:setStep,relation:relationKo,fit,parent,drill};

const titleFor=chapterTitle;
const eName=k=>E[k]?.name||k;
const rel=(v,i)=>R[v.id]?.[i];
const types={Person:'사람',System:'시스템','External system':'외부 시스템',Infrastructure:'인프라',Container:'독립 실행 단위','Data store':'저장소',Executable:'실행 파일','Execution environment':'실행 환경','Component / function':'내부 기능',Component:'내부 기능','API object':'API 객체',Field:'데이터 필드',Namespace:'논리적 이름 공간',Namespaces:'논리적 이름 공간',Scope:'논리 범위',Phase:'Pod 단계','Container state':'컨테이너 상태',Identity:'API 신원',Host:'서버 / VM',Pod:'Pod 실행 단위','Virtual address':'가상 주소',Packet:'패킷',Header:'헤더',Frame:'프레임',Condition:'조건',Decision:'판단','Leader (example)':'리더 예시',Follower:'복제 멤버',Input:'입력','Filter fail':'후보 제외','Filter pass':'조건 통과','Old / New':'복제 수 변화','Fault domain':'장애 영역',Outcome:'결과',Configuration:'설정 방식'};
const palette={A:'#235fa4',O:'#8055a8',D:'#168575',S:'#9b6522',C:'#3e7890',L:'#65758a',I:'#476d87',N:'#168575',F:'#b64c46',P:'#65758a',R:'#526f99'};
const short={
 user:'HTTP 요청 처리',ops:'배포·운영',lab:'웹·API·DB 업무 처리',k8s:'앱 배치·상태 관리',reg:'실행 이미지 저장·제공',extdns:'도메인 이름 해석',edgefw:'포트 차단·DNAT 변환',extlb:'클라이언트 연결 분산',apilb:'관리 API 연결 분산',nodeport:'노드 30443 포트 수신',ingressnode:'WK-04 호스트·커널',idp:'외부 인증 토큰 발급',ci:'빌드·검증·배포 자동화',store:'영속 데이터 저장',extdb:'외부 업무 DB',monitor:'메트릭·경보',backup:'복구 사본 저장',browser:'클라이언트 단말의 웹 프로그램',web:'웹 파일·API 요청 전달',app:'리소스·요청 처리',pg:'리소스·앱 데이터',redis:'선택적 캐시',api:'클러스터 상태 조회·변경',etcd:'클러스터 상태 저장',cm:'목표 상태에 맞게 조정',sched:'실행할 노드 선택',kl:'노드의 Pod 실행 관리',ct:'이미지·컨테이너 관리',shim:'태스크 실행 보조',runc:'격리된 프로세스 시작',kernel:'실제 프로세스·I/O 실행',proxy:'Service 전달 규칙 관리',cni:'Pod 주소·인터페이스 설정',felix:'노드 경로·정책 반영',calctrl:'Calico 상태 조정',rules:'커널 패킷 전달',dns:'서비스 이름 해석',updns:'외부 이름 조회',prov:'볼륨 생성 요청',attach:'노드 볼륨 연결 요청',csic:'저장소 공급·연결',csin:'노드 볼륨 사용 준비',registrar:'CSI 소켓 등록',gwc:'Gateway 설정 변환',gwd:'실제 HTTP/TLS 전달',metrics:'최근 자원 사용량 제공',ccm:'클라우드 인프라 연동',cloud:'외부 인프라 관리 API',obs:'로그·메트릭 수집',kubectl:'관리 명령을 API로 전송',
 'C3-01_auth':'요청자 신원 확인','C3-01_az':'요청 권한 검사','C3-01_ad':'변경 정책·검증','C3-01_rest':'API 요청 분기','C3-01_storage':'객체 읽기·쓰기','C3-01_watch':'변경 관측용 캐시',
 'C3-02_rpc':'KV·Watch 요청 수신','C3-02_raft':'과반수 로그 합의','C3-02_wal':'합의 로그 디스크 기록','C3-02_mvcc':'키별 변경 버전','C3-02_back':'실제 키·값 저장','C3-02_snap':'합의 로그 유지·복구','C3-02_backup':'외부 시점 스냅샷 사본',
 'C3-03_inf':'객체 목록·변경 관측','C3-03_queue':'컨트롤러별 작업 대기','C3-03_dep':'ReplicaSet 관리','C3-03_rs':'Pod 수 조정','C3-03_end':'서비스 연결 대상 관리','C3-03_node':'Node 상태·taint 관리',
 'C3-04_obs':'Deployment·RS 관측','C3-04_plan':'교체할 복제 수 계산','C3-04_mut':'ReplicaSet 생성·조정','C3-04_status':'가용·진행 상태 계산',
 'C3-05_cache':'Pod·Node 로컬 상태','C3-05_queue':'미배정 Pod 대기','C3-05_filter':'필수 조건 검사','C3-05_score':'적격 후보 점수 평가','C3-05_reserve':'예약·승인 대기','C3-05_bind':'선택 노드 기록',
 'C3-06_source':'배정·Static Pod 확인','C3-06_worker':'Pod별 실행 상태 조정','C3-06_runtime':'런타임 실행 호출','C3-06_probe':'시작·생존·준비 검사','C3-06_vol':'볼륨 마운트 준비','C3-06_status':'상태·생존 신호 보고',
 'C3-07_cri':'kubelet CRI 요청 처리','C3-07_content':'이미지 콘텐츠 저장','C3-07_image':'이름·콘텐츠 참조','C3-07_snap':'파일시스템 준비','C3-07_runtime':'실행 태스크 관리',
 'C3-08_watch':'Service·대상 관측','C3-08_cache':'로컬 연결 정보','C3-08_sync':'전달 규칙 계산','C3-08_ipt':'커널 iptables 갱신',
 'C3-09_conf':'CNI 설정 해석','C3-09_ipam':'IP 할당·반납','C3-09_veth':'인터페이스·경로 설정','C3-09_end':'Pod 연결 정보 등록',
 'C3-10_server':'DNS 53 질의 수신','C3-10_chain':'플러그인 처리 경로','C3-10_cache':'DNS 응답 임시 저장','C3-10_kube':'클러스터 이름 해석','C3-10_forward':'외부 이름 전달',
 'C3-11_grpc':'CSI 관리 요청 수신','C3-11_create':'볼륨 생성·삭제','C3-11_publish':'선택적 연결·해제','C3-11_backend':'저장소 제품별 호출',
 'C3-12_grpc':'CSI 노드 요청 수신','C3-12_stage':'공용 경로 준비','C3-12_publish':'Pod 경로 게시','C3-12_mount':'장치·파일시스템 준비',
 'C3-13_watch':'Gateway·Route 관측','C3-13_validate':'참조·권한 확인','C3-13_translate':'프록시 설정 변환','C3-13_program':'실행 프록시에 적용','C3-13_status':'적용 결과 보고',
 'C3-14_discover':'수집 대상 노드 검색','C3-14_scrape':'자원 메트릭 수집','C3-14_cache':'최근 측정값 보관','C3-14_serve':'메트릭 API 응답',
 'C3-15_target':'현재 복제 수 읽기','C3-15_metric':'메트릭 읽기','C3-15_calc':'목표 복제 수 계산','C3-15_behavior':'안정화·한도 적용','C3-15_write':'목표 복제 수 기록',
 'AUX-04_svc':'10.96.0.100 · 가상 접점','AUX-04_sel':'app: web','AUX-04_p1':'10.244.1.10 · Ready (전달)','AUX-04_p2':'10.244.2.10 · NotReady (제외)','AUX-04_ctrl':'대상 Pod를 관측·반영','AUX-04_es':'백엔드 IP·포트·준비 목록',
 'AUX-01_o':'API 그룹·종류','AUX-01_m':'이름·UID·Namespace','AUX-01_s':'복제 수·셀렉터·Pod 틀','AUX-01_st':'현재 실행 수·상태 조건','AUX-01_rv':'동시 수정 충돌 방지 토큰',
 'AUX-02_cluster':'Node·PV·SC·ClusterRole','AUX-02_sys':'시스템 Pod·Service','AUX-02_lease':'노드 생존 신호 Lease','AUX-02_pub':'공개 정보 (cluster-info)','AUX-02_labns':'업무 객체 (lab 예시)','AUX-02_cal':'Calico CNI Pod','AUX-02_other':'선택 확장 프로그램',
 'AUX-03_d':'목표 복제 3개 선언','AUX-03_rs':'실제 Pod 개수 유지','AUX-03_p1':'Pod A · 고유 UID','AUX-03_p2':'Pod B · 고유 UID','AUX-03_p3':'Pod C · 고유 UID',
 'AUX-05_pend':'배정·이미지 준비 대기','AUX-05_run':'배정 완료·컨테이너 기동','AUX-05_fail':'오류로 최종 종료','AUX-05_ok':'정상 완료 종료 (Job 등)','AUX-05_unk':'노드 통신 두절·상태 불명',
 'AUX-06_w':'이미지 받기·재시작 대기','AUX-06_r':'프로세스 실행 중','AUX-06_t':'종료 코드·사유 기록','AUX-06_p':'Always·OnFailure·Never',
 'AUX-07_pod':'volumes·volumeMounts 선언','AUX-07_pvc':'10Gi 저장 공간 요청','AUX-07_sc':'동적 공급 정책·드라이버','AUX-07_pv':'실제 볼륨·volumeHandle',
 'AUX-08_pod':'serviceAccountName: api-sa','AUX-08_sa':'lab Namespace API 신원','AUX-08_rb':'주체와 Role 연결','AUX-08_role':'허용 동사·리소스 규칙','AUX-08_crb':'클러스터 전체 권한 연결','AUX-08_cr':'클러스터·전체 NS 규칙',
 'AUX-09_a':'10.10.20.11','AUX-09_pa':'10.244.1.10','AUX-09_b':'10.10.20.12','AUX-09_pb':'10.244.2.10','AUX-09_vip':'10.96.0.100:8080',
 'AUX-10_eth':'외부 MAC · 다음 홉 전달','AUX-10_ip':'Node A IP → Node B IP','AUX-10_udp':'외부 UDP 목적지 :4789','AUX-10_vx':'VNI · 오버레이 터널 식별','AUX-10_inner':'내부 MAC·Pod IP·TCP·데이터',
 'AUX-11_leader':'리더 A · 변경 로그 제안','AUX-11_b':'멤버 B · 복제 응답(정상)','AUX-11_c':'멤버 C · 장애 가정','AUX-11_q':'과반 2/3 · 쓰기 합의 가능','AUX-11_bad':'1/3 · 과반 상실(쓰기 중단)',
 'AUX-12_req':'요청 CPU 2 · 4Gi','AUX-12_a':'WK-01 · 여유 CPU 1 / RAM 4 (탈락)','AUX-12_b':'WK-02 · 여유 CPU 4 / RAM 8 (적격)','AUX-12_c':'WK-03 · 여유 CPU 3 / RAM 1 (탈락)','AUX-12_score':'통과 후보 점수 비교',
 'AUX-14_cp':'제어 계층 3멤버·과반수','AUX-14_wk':'Worker 풀·복제 여유','AUX-14_edge':'DNS·LB·Gateway 진입','AUX-14_svc':'클라이언트 요청 종단 성공','AUX-14_db':'DB 복제·복구 전략','AUX-14_st':'영속 볼륨·백업 저장소',
 'AUX-15_n1':'무상태 복제·롤링 배포','AUX-15_n2':'고정 이름·개별 PVC','AUX-15_n3':'모든 노드당 1개 실행','AUX-15_n4':'1회 완료 배치 작업','AUX-15_n5':'주기별 예약 Job 생성','AUX-15_n6':'최소 배포·실행 단위',
 'AUX-16_n1':'Pod IP·공유 네트워크','AUX-16_n2':'선행 준비 후 종료','AUX-16_n3':'앱과 나란히 상시 실행','AUX-16_n4':'메인 앱·보안 컨텍스트',
 'AUX-17_n1':'비민감 환경 설정 저장','AUX-17_n2':'비밀 정보(base64)','AUX-17_n3':'env·볼륨으로 값 주입',
 'AUX-18_n1':'스케줄링 최소 보장량','AUX-18_n2':'커널 상한·OOM 기준','AUX-18_n3':'Guaranteed·Burstable','AUX-18_n4':'배정 가능 총량·Quota',
 'AUX-19_n1':'고정 가상 IP·포트 매핑','AUX-19_n2':'내부·노드포트·외부 LB','AUX-19_n3':'개별 Pod DNS·별칭','AUX-19_n4':'L7 도메인·경로·TLS',
 'AUX-20_n1':'Filter·Score·Bind 결정','AUX-20_n2':'노드 라벨 선호·필수','AUX-20_n3':'노드 진입 제한·허용','AUX-20_n4':'영역·노드 균등 분산','AUX-20_n5':'PriorityClass 우선 선점',
 'AUX-21_n1':'mountPath로 디스크 사용','AUX-21_n2':'용량·모드 요청·확장','AUX-21_n3':'실제 볼륨·Retain/Delete','AUX-21_n4':'시점 스냅샷·복원(참고)',
 'AUX-22_n1':'논리 구분(기본 통신 허용)','AUX-22_n2':'Ingress·Egress 방화벽','AUX-22_n3':'허용 라벨·DNS 53 확인','AUX-22_n4':'보호 대상 DB 포트 제한',
 'AUX-23_n1':'CA 서명·x509 인증서','AUX-23_n2':'신원 확인(실패 시 401)','AUX-23_n3':'권한 검사(실패 시 403)','AUX-23_n4':'저장 전 최종 정책 검증',
 'AUX-24_n1':'필드 소유권 추적(참고)','AUX-24_n2':'외부 정책·변환 훅','AUX-24_n3':'metadata 수명 필드','AUX-24_n4':'삭제 보류 잠금 키','AUX-24_n5':'ownerReferences 연쇄 삭제',
 'AUX-25_n1':'MVCC 키-값 저장소','AUX-25_n2':'과거 리비전 압축','AUX-25_n3':'빈 디스크 공간 반환','AUX-25_n4':'시점 스냅샷 백업',
 'AUX-26_n1':'API≥kubelet 버전 규칙','AUX-26_n2':'CP 먼저 upgrade apply','AUX-26_n3':'Drain→upgrade node','AUX-26_n4':'만료 점검·인증서 갱신',
 'AUX-27_n1':'상태·Events 1차 확인','AUX-27_n2':'로그·종료 코드 추적','AUX-27_n3':'호스트·Static Pod 복구','AUX-27_n4':'Endpoint·DNS·PVC 확인',
 'AUX-28_n1':'CPU·메모리 기반 Pod 확장','AUX-28_n2':'컨테이너 스펙 조정(별도)','AUX-28_n3':'자원 부족 시 Pending','AUX-28_n4':'클라우드 VM 노드 추가',
 'AUX-29_n1':'새 API 리소스 스키마','AUX-29_n2':'사용자 정의 목표 객체','AUX-29_n3':'CR 감시·자동 운영 제어','AUX-29_n4':'확장 API 연결(심화 참고)','AUX-29_n5':'별도 API 서버(심화 참고)'
};
const captions={
 'C1-01':V['C1-01'].summary,
 'C1-02':V['C1-02'].summary,
 'C2-01':'API Server는 공통 관리 접점입니다. Controller는 목표 상태를 조정하고 Scheduler는 노드를 선택하며 kubelet은 해당 노드에서 실제 실행을 관리합니다.',
 'C2-02':'상태 저장과 배치 판단, 목표 상태 조정은 서로 다른 프로그램의 역할입니다. 각 프로그램은 공통 API를 사용합니다.',
 'C2-03':'Pod가 API에 기록된 뒤 kubelet이 실행을 요청합니다. containerd와 OCI 런타임은 이미지와 실행 설정을 Linux 프로세스로 연결합니다.',
 'C2-04':'관리 객체를 읽어 전달 규칙을 설정하는 프로그램과 실제 클라이언트 패킷을 처리하는 커널 경로를 구분합니다.',
 'C2-05':'볼륨을 요청하는 API 객체, 저장소 공급 프로그램, 실제 파일 읽기·쓰기는 서로 다른 계층입니다.',
 'C2-06':V['C2-06'].summary,
 'DEP-01':'서버 한 대에서 웹 서버, API 서버, DB를 직접 실행합니다. 먼저 쿠버네티스 없이도 웹 앱이 동작한다는 점을 이해합니다.',
 'DEP-02':'같은 프로그램을 이미지 기반 컨테이너로 실행합니다. 사용자 공간을 재현하지만 호스트 커널과 외부 저장소는 별도입니다.',
 'DEP-03':'실행 환경 위에 Kubernetes 관리 프로그램을 추가합니다. 한 노드에 제어와 실행 역할이 함께 배치된 예시입니다.',
 'DEP-09':V['DEP-09'].summary,
 'DYN-04':'목표 복제 수가 API에 기록된 뒤 Controller가 Pod 객체를 만들고 Scheduler가 실행 위치를 기록합니다. 실제 실행은 다음 흐름입니다.',
 'DYN-10':V['DYN-10'].summary
};
const termDefs=[
 ['Pod','Kubernetes의 배치 단위. 하나 이상의 컨테이너가 네트워크와 지정된 볼륨 등을 공유합니다.'],
 ['API 객체','클러스터의 설정·목표·관측 상태를 표현하는 데이터. 실행 프로그램이 아닙니다.'],
 ['List/Watch','목록을 먼저 읽고 이후 변경 알림을 받는 API 사용 방식입니다.'],
 ['CRI','kubelet이 컨테이너 런타임과 통신하는 표준 규약입니다. 실제로 kubelet이 /run/containerd/containerd.sock으로 gRPC 요청을 보내 Sandbox와 컨테이너를 띄웁니다.'],
 ['OCI','컨테이너 이미지 형식과 실행 방식을 표준화한 규격입니다. containerd가 OCI 이미지를 풀고 runc가 OCI 설정대로 Linux 프로세스를 시작합니다.'],
 ['Request','스케줄링 시 노드의 남은 자원을 계산할 때 쓰는 최소 보장 요구량입니다. 예: 실시간 사용률이 5%라도 requests.cpu 합이 꽉 차면 새 Pod는 Pending 됩니다.'],
 ['Allocatable','노드 전체 스펙에서 OS·kubelet 몫을 빼고 실제 Pod에 배정할 수 있는 총량입니다.'],
 ['EndpointSlice','Service 백엔드의 IP·포트·ready 조건을 담는 API 객체입니다. 예: Pod Ready가 꺼지면 EndpointSlice의 ready가 false로 바뀝니다.'],
 ['Service','재시작마다 바뀌는 Pod IP 대신 고정 가상 IP와 DNS 이름(예: web)을 제공하는 논리적 접근점입니다.'],
 ['targetPort','Service로 들어온 트래픽을 Pod 안의 몇 번 포트로 전달할지 지정합니다. 예: Service port 80을 컨테이너 수신 포트 8080으로 연결할 때 targetPort: 8080을 씁니다.'],
 ['PVC','필요한 저장 용량(1Gi)과 접근 모드(ReadWriteOnce)를 선언하는 요청 객체입니다.'],
 ['PV','실제 디스크 볼륨과 회수 정책(Retain/Delete)을 표현하는 클러스터 범위 API 객체입니다.'],
 ['CSI','다양한 외부 스토리지를 연결하기 위한 표준 플러그인 규약입니다. 중앙의 CSI Controller가 볼륨 생성·노드 Attach를, 노드의 CSI Node가 포맷·마운트를 분담합니다.'],
 ['CNI','Container Network Interface의 약자입니다. 쿠버네티스가 Pod에 가상 네트워크 인터페이스와 IP를 붙일 때 Calico·Cilium 같은 외부 네트워크 플러그인을 호출하는 표준 규격입니다.'],
 ['Calico','CNI 표준을 구현한 대표적인 오픈소스 네트워크 플러그인입니다. 각 노드의 Pod IP 대역 할당, 노드 간 패킷 전달(VXLAN/BGP), NetworkPolicy 방화벽 규칙을 실제로 구현합니다.'],
 ['Felix','Calico 플러그인 안에서 모든 노드마다 1개씩 실행(calico-node DaemonSet)되는 현장 에이전트입니다. API Server의 Pod·NetworkPolicy 변경을 감시해 자기 노드 Linux 커널의 라우팅 테이블과 iptables 규칙을 직접 갱신합니다.'],
 ['kube-proxy','모든 노드에서 실행(DaemonSet)되며 API Server의 Service·EndpointSlice 변경을 감시해 Linux 커널에 Service VIP→Pod IP 변환(DNAT) 규칙을 써넣는 프로그램입니다. 실제 패킷을 직접 중계하지는 않습니다.'],
 ['Gateway','TCP 4계층 포트만 보는 Service·L4 LB와 달리, 클러스터 입구에서 HTTPS(TLS) 암호화를 풀고 도메인 이름이나 URL 경로(/api, /)별로 내부 Service에 트래픽을 갈라주는 L7 진입점(Gateway API·Ingress)입니다.'],
 ['DNS','사람이 읽는 이름(web)을 IP 주소(10.96.0.100)로 바꿔 주는 시스템입니다.'],
 ['search','/etc/resolv.conf에 들어 있는 기본 도메인 접미사 목록입니다. 예: lab Namespace에서는 web만 쳐도 web.lab.svc.cluster.local로 자동 확장됩니다.'],
 ['CIDR','IP 대역 크기를 슬래시 표기로 나타낸 것입니다. 예: 10.244.1.0/24는 256개 주소를 뜻하며, 노드마다 서로 다른 /24 대역을 나누어 Pod IP 충돌을 막습니다.'],
 ['VIP','네트워크 카드에 직접 박힌 IP가 아니라 커널 규칙이나 로드밸런서에서 논리적으로 제공하는 가상 IP(예: ClusterIP 10.96.0.100)입니다.'],
 ['127.0.0.1','자신의 네트워크 공간(루프백)만 가리키는 주소입니다. 컨테이너가 127.0.0.1에만 listen하면 같은 Pod 안 Sidecar만 붙고 다른 Pod·Service는 접속할 수 없습니다.'],
 ['0.0.0.0','Pod가 가진 모든 네트워크 인터페이스에서 요청을 받겠다는 바인딩 주소입니다. 외부·Service 트래픽을 받으려면 이 주소(또는 Pod IP)로 열어야 합니다.'],
 ['DNAT','패킷 헤더의 목적지 IP·포트를 바꾸는 주소 변환입니다. 예: 외부 방화벽이 공인 203.0.113.10:443을 내부 사설 LB 10.10.1.10:443으로 바꾸거나, 노드 커널이 Service VIP 10.96.0.100:80을 실제 Pod IP 10.244.1.10:8080으로 바꿔 전달하고 응답 시 역변환합니다.'],
 ['SNAT','패킷의 출발지 IP 주소를 바꾸는 주소 변환입니다. 예: externalTrafficPolicy: Cluster인 NodePort로 들어온 패킷을 다른 노드로 넘길 때 노드 IP로 출발지를 바꿉니다.'],
 ['conntrack','Linux 커널이 진행 중인 TCP/UDP 연결의 변환 전후 주소를 기억하는 추적 테이블입니다. 기존 연결을 역변환해 돌려주므로 기존 장기 연결은 새 백엔드가 추가돼도 바로 옮겨가지 않습니다.'],
 ['iptables','Linux 커널의 netfilter 규칙을 설정해 패킷 필터링과 NAT를 수행하는 도구입니다.'],
 ['커널','Linux 운영체제의 핵심 영역(커널 공간)입니다. 프로세스 격리, 메모리 회수, iptables 패킷 전달을 직접 실행하므로 사용자 공간 프로그램과 구분됩니다.'],
 ['namespace','Linux 커널의 자원 격리 기능(network/PID 등)과 Kubernetes의 논리적 이름 공간(Namespace) 두 맥락에서 쓰입니다. 같은 localhost라도 network namespace가 다르면 서로 다른 공간입니다.'],
 ['cgroup','Linux 커널이 프로세스 그룹의 CPU·메모리 사용량 상한을 제어하는 기능입니다.'],
 ['OOMKilled','컨테이너가 메모리 limit을 초과해 Linux 커널 OOM Killer에 의해 강제 종료(SIGKILL, 종료 코드 137)된 상태입니다.'],
 ['Unix socket','네트워크 IP·포트 대신 로컬 파일 경로(/run/containerd/containerd.sock 등)를 통해 같은 호스트 내 프로세스끼리 통신하는 방식입니다.'],
 ['VXLAN','원래 프레임을 외부 UDP/IP 패킷으로 감싸 다른 노드로 전달하는 방식입니다.'],
 ['MTU','네트워크 인터페이스 한 번에 보낼 수 있는 최대 패킷 크기입니다. VXLAN처럼 캡슐화 헤더가 추가되면 MTU 여유를 고려해야 합니다.'],
 ['Host 헤더','HTTP 요청 안에 포함되는 도메인 이름 정보입니다. Ingress나 Gateway가 같은 IP로 들어온 요청을 도메인별로 분기할 때 사용합니다.'],
 ['PKI','CA가 서명한 인증서와 개인키로 통신 상대의 신원을 검증하는 공개키 기반 구조입니다.'],
 ['x509','TLS 통신에서 사용하는 표준 디지털 인증서 형식입니다. CA 불일치나 만료 시 x509 검증 오류가 발생합니다.'],
 ['401','누구인지 신원을 확인하지 못한 인증(Authentication) 실패 응답입니다.'],
 ['403','신원은 확인되었으나 RBAC 등 권한(Authorization)이 부족해 거부된 응답입니다.'],
 ['Raft','여러 멤버의 변경 로그 순서를 합의하는 프로토콜입니다.'],
 ['과반수','Raft 합의에 필요한 최소 정상 멤버 수(⌊N/2⌋+1)입니다. 3멤버에서는 2멤버가 살아 있어야 쓰기 합의가 가능합니다.'],
 ['systemd','Linux 호스트의 시스템 데몬(예: kubelet, containerd)을 시작·재시작·감시하는 서비스 관리자입니다.'],
 ['Lease','노드 생존 신호나 리더 선출 등에서 사용하는 API 객체입니다.'],
 ['Static Pod','kubelet이 /etc/kubernetes/manifests 등 로컬 매니페스트를 읽어 API Server 없이도 직접 관리하는 Pod입니다.'],
 ['Ready','트래픽을 받을 준비가 되었는지를 나타내는 조건입니다.'],
 ['Taint','노드의 배치 또는 실행 제한을 표현하는 속성입니다.'],
 ['Toleration','Pod가 대응되는 taint를 허용하도록 설정하는 조건입니다.'],
 ['TCP','연결을 맺고 순서·재전송을 보장하며 데이터를 주고받는 전송 프로토콜입니다. HTTP·SQL·SSH 등이 TCP 위에서 동작합니다.'],
 ['UDP','연결 설정 없이 빠르게 데이터그램을 보내는 전송 프로토콜입니다. DNS 질의(53)나 VXLAN 터널(4789)에 주로 사용합니다.'],
 ['HTTP','웹 페이지와 REST API 요청·응답을 주고받는 애플리케이션 계층 프로토콜입니다.'],
 ['TLS','네트워크 통신을 암호화하고 인증서로 서버·클라이언트 신원을 확인하는 보안 프로토콜입니다.'],
 ['YAML','들여쓰기(보통 공백 2칸)로 계층을 표현하는 설정 문서 형식입니다. 쿠버네티스 매니페스트 작성의 기본 형식입니다.'],
 ['JSON','중괄호와 키-값 쌍으로 데이터를 표현하는 형식입니다. kubectl patch나 API 서버 내부 데이터 교환에 많이 씁니다.'],
 ['base64','이진 데이터를 ASCII 문자로 변환하는 인코딩 방식입니다. 암호화가 아니므로 Secret의 값은 base64 -d로 바로 읽을 수 있습니다.'],
 ['swap','메모리가 부족할 때 디스크 일부를 메모리처럼 사용하는 기능입니다. kubelet은 정확한 자원 제어와 OOM 동작을 위해 기본적으로 swap 비활성화를 요구합니다.'],
 ['StatefulSet','고정된 Pod 이름(web-0, web-1)과 순서, 개별 영속 볼륨(volumeClaimTemplates)을 유지해야 하는 상태 저장 워크로드 객체입니다.'],
 ['PDB','PodDisruptionBudget의 약자입니다. 노드 drain 같은 자발적 중단 중에도 최소한 유지해야 할 가용 Pod 수(또는 최대 허용 중단 수)를 제한합니다.'],
 ['kubectl debug','셸 도구가 없는 최소 이미지나 실행 중인 Pod에 임시 디버깅 컨테이너를 붙여 상태를 점검할 수 있게 해주는 명령입니다.'],
 ['프로세스','운영체제 메모리에 올라와 실제로 실행 중인 프로그램 인스턴스입니다. 컨테이너도 별도 VM이 아니라 Linux 커널 위에서 격리되어 도는 일반 프로세스입니다.'],
 ['포트','같은 IP 주소를 쓰는 서버 안에서 어떤 프로그램(예: 웹 80/443, API Server 6443, etcd 2379)으로 통신을 보낼지 구분하는 문 번호(1~65535)입니다.'],
 ['마운트','디스크 파티션이나 외부 볼륨을 Linux 디렉터리 경로(예: /var/lib/postgresql/data)에 연결해 앱이 일반 폴더처럼 파일을 읽고 쓰게 만드는 작업입니다.'],
 ['파일시스템','디스크의 저장 공간을 폴더와 파일 구조로 관리하는 방식(예: ext4, xfs)입니다. 블록 스토리지는 처음 마운트 전에 파일시스템 포맷이 필요합니다.'],
 ['블록 장치','AWS EBS나 로컬 SSD처럼 원시 디스크 공간 단위(/dev/xvdf 등)로 제공되는 저장 장치입니다. 보통 노드 1대에 연결(Attach)해 포맷한 뒤 마운트합니다.'],
 ['소켓','프로그램끼리 데이터를 주고받는 통신 창구입니다. 네트워크 IP·포트를 쓰는 TCP/UDP 소켓과, 같은 서버 안 파일 경로(/run/containerd/containerd.sock)를 쓰는 Unix 소켓이 있습니다.'],
 ['rootfs','컨테이너 프로세스가 최상위 루트 폴더(/)로 인식하는 격리된 파일시스템 영역입니다. OCI 이미지 레이어를 겹쳐 만듭니다.'],
 ['REST','HTTP 메서드(GET 조회, POST 생성, PUT/PATCH 수정, DELETE 삭제)와 URL 경로로 데이터를 다루는 웹 API 방식입니다. kube-apiserver의 기본 통신 방식입니다.'],
 ['gRPC','구글이 만든 고성능 바이너리 원격 호출(RPC) 규약입니다. kube-apiserver↔etcd, kubelet↔containerd(CRI), kubelet↔CSI 드라이버 간 내부 통신에 씁니다.'],
 ['L4','네트워크 4계층(전송 계층)으로, TCP/UDP의 IP 주소와 포트 번호만 보고 패킷을 전달합니다. 도메인이나 URL 경로는 읽지 못합니다.'],
 ['L7','네트워크 7계층(애플리케이션 계층)으로, HTTP 도메인(Host 헤더)과 URL 경로(/api, /)를 읽고 TLS 암호화를 풀 수 있습니다. Gateway·Ingress가 L7에서 동작합니다.'],
 ['공인 IP','전 세계 인터넷에서 직접 접근할 수 있는 고유한 외부 주소(예: 203.0.113.10)입니다. 보안을 위해 입구 방화벽·LB에만 제한적으로 둡니다.'],
 ['사설 IP','사내망이나 클러스터 내부에서만 쓰는 비공개 주소(예: 10.x.x.x, 192.168.x.x)입니다. 인터넷에서 직접 닿지 않으므로 외부 접속 시 방화벽 DNAT를 거칩니다.'],
 ['veth','Virtual Ethernet의 약자로, 양쪽 끝이 한 쌍으로 연결된 가상 랜선입니다. 한쪽은 Pod 안에, 다른 한쪽은 호스트 노드 커널에 꽂아 Pod 네트워크를 연결합니다.'],
 ['캡슐화','원래 패킷(Pod IP → Pod IP)을 겉봉투(Node IP → Node IP, UDP 4789)로 한 번 더 감싸서 물리 네트워크를 건너가게 하는 기술입니다(VXLAN 등).'],
 ['TTL','Time To Live의 약자입니다. DNS 응답을 캐시에 보관할 수 있는 유효 시간(초)이나 패킷이 거칠 수 있는 최대 홉 수를 뜻합니다.'],
 ['etcd','쿠버네티스의 모든 설정과 리소스 상태가 저장되는 분산 키-값 데이터베이스입니다. Raft 과반수 합의를 쓰며 CKA에서는 etcdctl 스냅샷 백업·복구가 핵심입니다.'],
 ['인증서','PKI 기반 TLS 통신에서 서버나 사용자의 신원을 증명하는 디지털 신분증(x509)입니다. 만료되거나 CA가 다르면 kubectl·kubelet 연결이 거부됩니다.'],
 ['StorageClass','동적 볼륨 생성 시 어떤 CSI 드라이버(provisioner), 디스크 종류, 바인딩 시점(WaitForFirstConsumer)을 쓸지 정의해 둔 스토리지 정책 템플릿입니다.'],
 ['Probe','kubelet이 컨테이너 상태를 주기적으로 확인하는 건강 검사입니다. 준비 여부(readinessProbe), 생존 여부(livenessProbe), 초기 기동(startupProbe) 세 가지가 있습니다.'],
 ['Readiness','Pod가 트래픽을 받을 준비가 되었는지 검사하는 Probe입니다. 실패해도 컨테이너를 재시작하지 않고 Service EndpointSlice 대상에서만 제외합니다.'],
 ['Liveness','컨테이너 안의 앱이 멈추지 않고 살아 있는지 검사하는 Probe입니다. 실패하면 kubelet이 컨테이너를 강제 재시작합니다.'],
 ['ClusterIP','클러스터 내부에서만 접속할 수 있는 기본 Service 유형입니다. 고정 가상 IP와 내부 DNS 이름을 제공합니다.'],
 ['NodePort','모든 노드의 특정 포트(30000~32767)를 열어 외부 트래픽을 Service로 받아들이는 유형입니다. 외부 L4 LB 뒤쪽 진입점으로 자주 씁니다.'],
 ['LoadBalancer','클라우드나 외부 장비와 연동해 외부 진입용 로드밸런서 IP를 자동 할당받는 Service 유형입니다.'],
 ['Headless','spec.clusterIP: None으로 설정해 가상 IP 없이 DNS 조회 시 개별 Pod IP 목록을 직접 돌려주는 Service입니다. StatefulSet과 함께 자주 씁니다.'],
 ['Ingress','클러스터 입구에서 HTTP/HTTPS 도메인·경로별 라우팅과 TLS 종료를 선언하는 전통적인 L7 API 객체입니다. 최신 확장 규격이 Gateway API입니다.'],
 ['ServiceAccount','사람 대신 Pod 안의 프로그램이 kube-apiserver에 인증할 때 쓰는 전용 신원 계정입니다. RBAC으로 필요한 최소 권한만 부여합니다.'],
 ['RBAC','Role-Based Access Control의 약자입니다. Role/ClusterRole(허용 규칙)과 Binding(대상 연결)으로 누구에게 어떤 API 동작을 허용할지 제어합니다.'],
 ['NetworkPolicy','특정 라벨을 가진 Pod로 들어오거나(Ingress) 나가는(Egress) 네트워크 트래픽을 허용·차단하는 클러스터 내부 방화벽 규칙입니다(Calico 등 CNI가 집행).'],
 ['kubeconfig','kubectl이 어느 클러스터 API 주소에 어떤 인증서와 컨텍스트로 접속할지 적어 둔 설정 파일(기본 ~/.kube/config)입니다.'],
 ['Cordon','특정 노드를 SchedulingDisabled 상태로 표시해 새 Pod가 더 이상 배정되지 않게 막는 명령입니다. 기존 Pod는 그대로 실행됩니다.'],
 ['Drain','노드 점검·업그레이드 전에 Cordon을 걸고 기존 Pod들을 다른 정상 노드로 안전하게 퇴거(Eviction)시키는 명령입니다.'],
 ['Helm','복잡한 쿠버네티스 YAML 묶음을 차트(Chart) 패키지로 설치·업그레이드·롤백할 수 있게 해 주는 패키지 관리자입니다.'],
 ['Kustomize','원본 YAML을 건드리지 않고 환경별(dev/prod) 덮어쓰기(overlay) 패치만 얹어 최종 매니페스트를 만드는 도구입니다(kubectl apply -k).'],
 ['CRD','CustomResourceDefinition의 약자입니다. 사용자가 쿠버네티스에 새로운 API 리소스 종류(예: PostgreSQL Cluster)를 직접 추가하는 확장 정의입니다.'],
 ['Operator','CRD로 추가한 사용자 정의 객체를 감시하며 백업·복구·업그레이드 같은 운영 작업을 자동 수행하는 전용 컨트롤러입니다.'],
 ['JSONPath','kubectl get 출력에서 원하는 필드만 정확히 뽑아내는 조회 문법(예: -o jsonpath="{.items[*].metadata.name}")입니다.'],
 ['Finalizer','리소스 삭제 시 관련 외부 정리 작업이 끝나기 전까지 객체가 완전히 사라지지 않도록 잠가 두는 metadata 목록입니다.'],
 ['SecurityContext','Pod나 컨테이너의 실행 사용자(runAsUser), 비루트 강제(runAsNonRoot), 읽기 전용 루트 FS, Linux 권한(capabilities)을 제한하는 보안 설정입니다.'],
 ['ResourceQuota','특정 Namespace 안에서 만들 수 있는 총 Pod 개수와 CPU·메모리 Request/Limit 합계 상한을 강제하는 객체입니다.'],
 ['LimitRange','Namespace 안의 컨테이너에 resources를 생략했을 때 기본 Request/Limit을 자동 주입하고 최소·최대 범위를 제한하는 객체입니다.'],
 ['PriorityClass','노드 자원이 부족할 때 중요한 Pod를 먼저 배치하고 낮은 우선순위 Pod를 선점(Preemption)할 수 있게 우선순위 숫자를 부여하는 클러스터 범위 객체입니다.'],
 ['QoS','Quality of Service의 약자로, Pod의 Request/Limit 설정에 따라 Guaranteed·Burstable·BestEffort 3등급을 부여해 노드 메모리 압박 시 퇴거 순서를 결정합니다.'],
 ['nftables','Linux 커널의 차세대 패킷 필터 프레임워크입니다. 최신 쿠버네티스(v1.31+)의 kube-proxy가 기존 iptables의 성능 한계를 보완하기 위해 지원하는 전달 모드입니다.'],
 ['IPVS','Linux 커널 기반 L4 로드밸런싱 모듈로, 대규모 Service 환경에서 kube-proxy가 해시 테이블 기반으로 빠르게 트래픽을 분산할 때 선택하는 모드입니다.'],
 ['ndots','/etc/resolv.conf의 옵션(기본 ndots:5)입니다. 조회할 도메인 이름에 점(.)이 5개 미만이면 외부 DNS보다 먼저 클러스터 search 도메인을 붙여 조회합니다.'],
 ['Pod Security Admission','PSA로 줄여 부릅니다. Namespace 라벨(pod-security.kubernetes.io/enforce=restricted 등)만으로 비보안 Pod 생성을 차단하는 내장 Admission 컨트롤러입니다.'],
 ['seccompProfile','컨테이너 프로세스가 Linux 커널에 호출할 수 있는 시스템 콜(syscall)을 제한하는 보안 프로필입니다. Restricted 표준에서는 RuntimeDefault가 요구됩니다.'],
 ['RWOP','ReadWriteOncePod 접근 모드입니다. RWO(단일 노드 내 다중 Pod 허용)보다 더 엄격하게 클러스터 전체에서 단 하나의 Pod만 독점 읽기·쓰기 마운트할 수 있습니다.'],
 ['VolumeSnapshot','CSI 드라이버를 통해 실행 중인 PVC의 특정 시점 데이터 사본을 만드는 API 객체입니다. 새 PVC의 dataSource로 지정해 복제·복원할 수 있습니다.'],
 ['ReferenceGrant','Gateway API에서 다른 Namespace에 있는 Service나 TLS Secret을 안전하게 참조할 수 있도록 대상 Namespace에 명시하는 허용 객체입니다.'],
 ['SystemdCgroup','containerd가 cgroup을 관리할 때 호스트의 systemd와 같은 드라이버를 쓰도록 맞추는 설정(/etc/containerd/config.toml)입니다. kubeadm 클러스터 안정성의 필수 항목입니다.'],
 ['pkgs.k8s.io','쿠버네티스 공식 패키지 저장소입니다. v1.29 이후 마이너 버전마다 경로(/stable:/v1.XX/deb/)가 분리되어 업그레이드 시 저장소 파일을 먼저 바꿔야 합니다.'],
 ['etcdutl','etcd 스냅샷 파일(.db)의 상태 확인(snapshot status)과 오프라인 복원(snapshot restore)을 수행하는 전용 유틸리티입니다. 인증서·엔드포인트 없이 로컬 파일로 동작합니다.']
];
function matchTerm(text,k){
 if(/^[a-z0-9./-]+$/i.test(k)){
  const escRe=k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return new RegExp('(?:^|[^a-z0-9])'+escRe+'(?:$|[^a-z0-9])','i').test(text);
 }
 return text.toLowerCase().includes(k.toLowerCase());
}
function terms(text){
 const found=termDefs.filter(([k])=>matchTerm(text,k)).slice(0,12);
 return found.length?'<details class="v3-terms"><summary>기초·핵심 용어 ('+found.length+'개)</summary><dl>'+found.map(([k,d])=>'<dt>'+esc(k)+'</dt><dd>'+esc(d)+'</dd>').join('')+'</dl></details>':'';
}
function elementInfo(k,location){
 const e=E[k],c=C[k];if(!e||!c)return '';
 let h='<p class="v3-explanation">'+esc(c.explanation)+'</p>';
 if(location||c.location)h+='<p class="v3-location"><b>실행 위치 / 소속</b> '+esc(location||c.location)+'</p>';
 if(c.detail)h+='<p class="v3-contrast"><b>구분할 점</b> '+esc(c.detail[3])+'</p>';
 if(e.drill&&e.drill!==view.id)h+='<button class="primary" data-drill="'+e.drill+'">내부 구조 확대</button>';
 return h+terms(c.explanation+(c.detail?.[3]||''));
}
function relationshipInfo(v,i){
 let r=rel(v,i);if(!r)return '';
 let a=v.typ==='sequence'?v.participants[+r.source]:eName(r.source),b=v.typ==='sequence'?v.participants[+r.target]:eName(r.target);
 return '<span class="pill">'+esc(r.kind)+' · '+v.id+'</span><h2>'+esc(r.labelKo)+'</h2><div class="relation"><div><small>그림의 출발</small><strong>'+esc(a)+'</strong></div><div><small>그림의 도착</small><strong>'+esc(b)+'</strong></div></div><p class="v3-explanation">'+esc(r.explanation)+'</p>'+terms(r.explanation)+'<p class="source-note">'+esc(r.label)+' · '+esc(r.id)+'</p>';
}
function linkList(v,k){
 const list=v.edges.map((r,i)=>({r,i})).filter(({r})=>r[0]===k||r[1]===k);
 return list.length?'<h3>직접 연결된 관계</h3><div class="v3-link-list">'+list.map(({r,i})=>'<button data-edge-select="'+i+'"><b>'+esc(rel(v,i).labelKo)+'</b><small>'+esc(eName(r[0]))+' → '+esc(eName(r[1]))+'</small></button>').join('')+'</div>':'';
}
const viewFaqs={
 'C1-01':[
  ['외부 방화벽의 DNAT는 무엇이고 왜 필요한가요?','인터넷에는 공인 IP 입구 하나(203.0.113.10:443)만 공개하고 실제 내부 로드밸런서와 서버들은 외부에서 직접 접근할 수 없는 사설 IP 대역에 숨겨 보호하기 위한 목적지 주소 변환 기술입니다. 방화벽이 패킷 헤더의 목적지 IP를 사설 L4 LB(10.10.1.10:443)로 덮어써 전달하고 변환 기록을 상태 테이블에 남겨 두었다가, 응답이 나갈 때 출발지를 다시 공인 IP로 되돌립니다(클러스터 내부에서도 Service VIP를 실제 Pod IP로 바꿀 때 같은 DNAT 원리를 씁니다).','find','C1-01|edgefw','외부 방화벽'],
  ['API LB(6443)와 서비스 LB(443)는 왜 따로 나누어 두나요?','API LB(6443)는 운영자·CI·노드의 kubelet이 Control Plane에 접속하는 관리 경로이고, 서비스 LB(443)는 클라이언트 브라우저가 Gateway Proxy를 통해 웹 앱 앱으로 들어오는 업무 트래픽 경로입니다. 두 경로를 분리해 두면 관리 계층을 점검하거나 API Server가 잠시 멈추어도 클라이언트 요청 트래픽은 영향을 받지 않습니다.','find','C1-01|apilb','API LB']
 ],
 'C2-01':[
  ['Calico는 기본 내장 프로그램인가요, 왜 필요한가요?','쿠버네티스 기본 내장 프로그램이 아니라 표준 네트워크 규격(CNI)에 맞춰 별도로 설치하는 대표적인 네트워크 플러그인 제품입니다(환경에 따라 Cilium·Flannel 등으로 대체 가능). 서로 다른 노드에 떠 있는 Pod끼리 고유 IP로 통신하게 해 주고 NetworkPolicy 방화벽 규칙을 실제로 구현합니다.','find','C2-01|felix','Calico Felix'],
  ['Felix는 Calico와 어떤 관계인가요?','Calico 제품군 안에서 모든 노드마다 1개씩 실행(calico-node DaemonSet)되는 현장 에이전트 프로그램입니다. kube-apiserver에서 Pod 위치와 NetworkPolicy 변경을 감시해 자기 노드 Linux 커널의 라우팅 경로와 iptables 필터를 갱신하며, 실제 클라이언트 패킷은 Felix를 거치지 않고 커널이 바로 전달합니다.','find','C2-01|felix','Calico Felix'],
  ['kube-proxy는 패킷을 직접 중계하는 프록시 서버인가요?','이름과 달리 패킷을 받아 중계하지 않고, 모든 노드에서 Linux 커널에 Service 주소 변환(DNAT) 규칙만 써넣는 관리 데몬입니다. Service VIP(예: 10.96.0.100:80)와 정상 Pod 목록(EndpointSlice)을 읽어 커널 iptables/nftables를 갱신해 두면, 실제 패킷 변환과 전달은 커널이 직접 수행합니다.','find','C2-01|proxy','kube-proxy'],
  ['CSI controller driver와 CSI node driver는 서로 어떤 관계인가요?','같은 스토리지 제조사(예: AWS EBS CSI, Ceph CSI)가 한 세트로 제공하는 중앙 관리자(Deployment)와 노드 현장 작업자(DaemonSet)입니다. 중앙의 CSI Controller가 스토리지 API를 원격 호출해 디스크를 만들고 노드에 꽂아 주면(Attach), 그 노드의 CSI Node가 kubelet 요청을 받아 디스크를 포맷하고 Pod 경로(/data)에 마운트합니다.','find','C2-01|csic','CSI Controller'],
  ['노드에 볼륨을 연결(Attach)하는 작업은 언제, 누가 하나요?','PVC를 만든 시점이 아니라 그 PVC를 쓰는 Pod가 Scheduler에 의해 특정 노드(예: WK-05)에 배정된 직후에 실행됩니다. kube-controller-manager가 VolumeAttachment 객체를 기록하면 중앙의 CSI Controller Pod(external-attacher + CSI Controller driver)가 스토리지 API를 호출해 해당 노드에 디스크를 장착합니다(단, NFS 같은 공유 파일 스토리지는 Attach 단계 없이 노드에서 바로 마운트합니다).','go','C2-05','C2-05 스토리지 구조'],
  ['Storage backend에는 어떤 종류가 있고 데이터는 어떻게 오가나요?','① 노드 1대에 가상 디스크로 꽂아 포맷해 쓰는 블록 스토리지(AWS EBS·Ceph RBD, 주로 RWO), ② 여러 노드가 네트워크 폴더로 동시 마운트하는 공유 파일 스토리지(NFS·EFS, RWX 가능), ③ 특정 노드 디스크를 직접 쓰는 로컬 스토리지(hostPath·Local PV) 세 가지가 대표적입니다. CSI 드라이버는 초기 연결·마운트 때만 관여하며, 이후 DB의 실제 파일 읽기·쓰기는 노드 Linux 커널이 Storage backend와 직접 수행합니다.','find','C2-01|store','Storage backend'],
  ['Service와 외부 LB가 있는데 Gateway는 언제, 왜 필요한가요?','Service와 L4 LB는 IP와 포트 번호(TCP 4계층)만 보므로, 공인 IP 하나로 들어온 요청을 도메인(lab.example.com vs admin.example.com)이나 URL 경로(/api vs /)별로 다른 앱에 갈라주거나 HTTPS(TLS) 암호화를 풀지 못합니다. 이 외부 HTTP/HTTPS(7계층) 도메인·경로 분기와 TLS 종료가 필요할 때 입구에 Gateway(또는 Ingress)를 두며, 클러스터 내부 Pod 간 통신에는 필요하지 않습니다.','find','C2-01|gwd','Gateway Proxy'],
  ['Gateway Controller는 왜 kube-apiserver와 연결되나요?','운영자가 프록시 설정 파일을 직접 수정하는 대신 Gateway·HTTPRoute YAML과 TLS 인증서(Secret)를 kubectl로 kube-apiserver에 등록하기 때문입니다. Gateway Controller는 kube-apiserver를 감시(Watch)해 이 규칙과 백엔드 EndpointSlice를 읽어 Gateway Proxy에 적용할 뿐이며, 클라이언트의 실제 HTTP 트래픽은 Gateway Proxy로만 흐릅니다.','find','C2-01|gwc','Gateway Controller']
 ],
 'C2-02':[
  ['왜 모든 컴포넌트가 etcd에 직접 붙지 않고 API Server만 통하나요?','여러 프로그램이 DB를 제각각 고치면 인증·권한 검사가 빠지고 데이터 충돌이 발생합니다. API Server 한 곳에서만 인증·RBAC·유효성 검증을 통과시켜 etcd에 기록하고 Watch 알림을 중계해야 클러스터 상태가 깨지지 않습니다.','find','C2-02|api','kube-apiserver'],
  ['Controller Manager와 Scheduler는 무엇이 다른가요?','Controller Manager는 "목표 3개인데 현재 2개" 같은 수량 차이를 보고 부족한 Pod 객체를 API에 새로 등록합니다. Scheduler는 그 미배정 Pod를 보고 자원·Taint 조건에 맞는 Worker 노드 이름(spec.nodeName)만 골라 적어 줍니다.','find','C2-02|sched','kube-scheduler'],
  ['Control Plane이 잠시 멈추면 실행 중인 앱 Pod도 바로 죽나요?','아닙니다. 이미 Worker 노드에 떠 있는 앱 컨테이너와 클라이언트 서비스 접속은 그대로 유지됩니다. 다만 복구되는 동안 새 배포(kubectl apply), 장애 Pod 자동 재생성, 스케줄링 같은 관리 동작만 멈춥니다.','go','DYN-16','Control Plane 장애 흐름']
 ],
 'C2-03':[
  ['왜 kubelet이 직접 프로세스를 띄우지 않고 containerd·runc로 나뉘어 있나요?','쿠버네티스는 특정 컨테이너 엔진에 종속되지 않도록 표준 규격(CRI)만 정의합니다. kubelet이 CRI 소켓으로 요청하면 containerd가 이미지·네트워크 Sandbox를 준비하고, 표준 OCI 도구인 runc가 커널에 격리 프로세스를 띄우는 계층 분업 구조입니다.','find','C2-03|ct','containerd'],
  ['containerd-shim은 왜 따로 있나요? runc와 무엇이 다른가요?','runc는 컨테이너 프로세스를 시작하자마자 종료되는 일회성 실행 도구이고, shim은 실행 중인 앱 옆에 계속 남아 로그와 종료 코드(Exit Code)를 관리합니다. 덕분에 containerd 데몬을 업그레이드·재시작해도 실행 중인 앱 컨테이너가 죽지 않습니다.','find','C2-03|shim','containerd-shim'],
  ['컨테이너는 가상머신(VM)과 어떻게 다르고 OOMKilled(137)는 누가 일으키나요?','컨테이너는 별도 OS를 부팅하지 않고 호스트의 Linux 커널 하나를 공유하면서 namespace(공간 격리)와 cgroup(자원 상한)만 적용한 프로세스입니다. 앱이 메모리 limit을 넘기면 Linux 커널 OOM Killer가 SIGKILL(종료 코드 137)로 즉시 종료시킵니다.','find','C2-03|kernel','Linux kernel']
 ],
 'C2-04':[
  ['요청 1건이 오갈 때 CoreDNS·kube-proxy·Calico·커널은 각각 언제 일하나요?','① 먼저 앱이 web 이름을 물어보면 CoreDNS가 Service VIP(10.96.0.100)를 알려 줍니다. ② 앱이 그 VIP로 패킷을 보내면 Linux 커널이 kube-proxy가 미리 써둔 DNAT 규칙으로 실제 Pod IP(10.244.2.10)로 바꿉니다. ③ Calico(Felix)가 미리 설정한 커널 라우팅·NetworkPolicy 규칙에 따라 커널이 목적지 노드로 패킷을 전달합니다.','find','C2-04|rules','Kernel datapath'],
  ['Service의 ClusterIP는 어느 서버의 랜카드(NIC)에 붙어 있는 IP인가요?','어느 서버의 실제 네트워크 카드에도 붙어 있지 않은 가상 주소(VIP)입니다. kube-proxy가 모든 노드의 커널 iptables/nftables에 변환 규칙을 깔아 두기 때문에, 어느 노드에서 호출해도 커널이 가로채 정상 Pod IP로 바꿔 줍니다.','find','C2-04|proxy','kube-proxy'],
  ['nslookup은 성공했는데 curl·wget 접속이 실패하면 어디가 문제인가요?','이름 해석(CoreDNS)은 정상이라는 뜻입니다. 다음으로 Service의 EndpointSlice가 비어 있는지(selector 라벨 오타), targetPort가 컨테이너 수신 포트와 맞는지, 또는 NetworkPolicy가 차단하는지 순서대로 확인합니다.','go','AUX-04','Service 연결 진단'],
  ['다른 Worker 노드에 떠 있는 Pod끼리는 패킷이 어떻게 건너가나요?','출발 노드의 커널이 Pod 패킷을 외부 Node IP 헤더(예: VXLAN UDP 4789)로 감싸 물리 서버망으로 보내고, 목적지 노드의 커널이 겉봉투를 벗겨(역캡슐화) 목적지 Pod로 전달합니다.','go','DYN-11','노드 간 VXLAN 전달']
 ],
 'C2-05':[
  ['왜 볼륨 하나를 쓰는 데 PVC·PV·StorageClass 3개로 쪼개 놓았나요?','앱 개발자는 인프라 세부 설정을 몰라도 PVC로 "10Gi, RWO 주세요"라고 요구사항만 적고, 클러스터 운영자는 StorageClass에 어떤 스토리지 드라이버·디스크 타입을 쓸지 미리 정의해 역할을 분리하기 위함입니다. 실제 만들어진 디스크가 PV 객체로 연결됩니다.','go','AUX-07','PVC·PV·SC 관계'],
  ['PVC가 Bound인데도 Pod가 ContainerCreating에서 멈추는 이유는 무엇인가요?','Bound는 저장소에 볼륨이 확보되어 PVC와 짝지어졌을 뿐, 아직 노드에 연결·마운트된 상태가 아닙니다. Pod가 배정된 직후 CSI Controller의 디스크 연결(FailedAttachVolume)이나 노드의 포맷·마운트(FailedMount) 단계에서 오류가 났는지 describe pod 이벤트를 봐야 합니다.','find','C2-05|attach','external-attacher'],
  ['emptyDir과 PVC 영속 볼륨은 Pod가 재시작·교체될 때 어떻게 다른가요?','emptyDir은 Pod가 떠 있는 노드의 임시 공간이라 Pod가 삭제되면 함께 사라집니다. 반면 PVC에 연결된 외부 Storage backend 볼륨은 Pod가 지워져도 데이터가 남아 새 Pod가 다시 마운트해 이어 쓸 수 있습니다.','find','C2-05|store','Storage backend']
 ],
 'DEP-09':[
  ['왜 Control Plane(stacked etcd)은 2대가 아니라 3대로 구성하나요?','etcd Raft 합의는 과반수(⌊N/2⌋ + 1)가 살아 있어야 쓰기를 진행합니다. 2대 구성은 과반수가 2대라 1대만 죽어도 쓰기가 멈추지만, 3대 구성은 과반수가 2대이므로 1대 장애를 버팁니다.','go','AUX-11','etcd 과반수 원리'],
  ['8노드 그림에서 어떤 순서로 시선을 따라가야 하나요?','먼저 상단 Control Plane 3대(관리 API 6443·etcd 합의)를 보고, 다음으로 하단 Worker 5대(Web·API·Gateway·DB Pod 실행), 마지막으로 우측 외부 L4 LB → WK-04 NodePort(30443) → Gateway(8443) 화살표를 따라가면 전체가 한눈에 들어옵니다.','go','DEP-13','NodePort 진입 원리']
 ],
 'C3-13':[
  ['기존 Ingress에서 Gateway API로 옮길 때 필드가 어떻게 대응되나요?','IngressClass는 GatewayClass로, Ingress의 TLS·포트(spec.tls)는 인프라 담당자의 Gateway(listeners)로, 도메인·경로 분기(spec.rules)는 앱 담당자의 HTTPRoute(hostnames·rules)로 역할이 깔끔하게 나뉩니다.','find','C3-13|C3-13_translate','설정 변환'],
  ['HTTPRoute를 적용했는데 404 또는 503이 나면 어디부터 보나요?','404는 요청 Host 헤더나 path prefix가 HTTPRoute 규칙과 어긋난 경우이고, 503은 규칙은 맞지만 backendRefs의 Service 이름·포트가 틀리거나 EndpointSlice에 Ready Pod가 비어 있는 경우입니다.','find','C3-13|C3-13_status','상태 보고']
 ],
 'AUX-22':[
  ['NetworkPolicy YAML에서 하이픈(-) 위치에 따라 AND와 OR이 어떻게 달라지나요?','하나의 하이픈(-) 항목 안에 namespaceSelector와 podSelector를 나란히 적으면 두 조건을 모두 만족해야 하는 AND이고, 각각 하이픈(-)을 붙여 두 항목으로 나누면 둘 중 하나만 맞아도 허용되는 OR이 됩니다.','find','AUX-22|AUX-22_n2','NetworkPolicy'],
  ['특정 Namespace의 모든 트래픽을 일단 막는(Default Deny) 기본 패턴은 무엇인가요?','podSelector: {}로 전체 Pod를 선택하고 policyTypes에 Ingress(또는 Egress)를 넣은 뒤 허용 규칙(ingress: [] / egress: [])을 비워 두면 기본 전체 차단이 적용됩니다. Egress 차단 시 DNS(UDP/TCP 53) 허용을 꼭 기억하세요.','find','AUX-22|AUX-22_n3','Java API Pod']
 ],
 'AUX-23':[
  ['kubeconfig 파일은 어떤 3가지 블록으로 이루어져 있나요?','어느 API 서버에 붙는지 적는 clusters(주소·CA), 누구로 인증할지 적는 users(클라이언트 인증서·토큰), 그리고 이 둘과 기본 Namespace를 묶어 이름 붙인 contexts로 구성됩니다.','find','AUX-23|AUX-23_n1','TLS / PKI'],
  ['x509 오류, 401, 403은 각각 어느 관문에서 거절된 것인가요?','x509는 TLS 인증서 만료·CA 불일치(연결 단계), 401 Unauthorized는 신원 확인 실패(인증 단계), 403 Forbidden은 신원은 맞지만 RBAC 권한 부족(인가 단계)입니다.','find','AUX-23|AUX-23_n3','RBAC']
 ],
 'AUX-27':[
  ['CKA 시험에서 4가지 대표 장애 증상을 만났을 때 첫 30초 행동 수칙은?','① Pending → describe pod의 Events(자원·Taint·PVC), ② CrashLoopBackOff → logs --previous와 Exit Code(1 vs 137), ③ Service 503/거부 → get endpointslice와 targetPort·nslookup, ④ kubectl 6443 거부·Node NotReady → 해당 노드 SSH 후 systemctl status kubelet과 crictl ps -a를 즉시 확인합니다.','find','AUX-27|AUX-27_n1','get / describe'],
  ['kubectl 자체가 connection refused로 먹통이면 왜 kube-apiserver 로그를 kubectl로 볼 수 없나요?','kubectl은 kube-apiserver에 HTTPS로 물어보는 클라이언트가므로 API Server가 죽으면 어떤 kubectl 명령도 통하지 않습니다. Control Plane 노드에 SSH 접속해 /etc/kubernetes/manifests/kube-apiserver.yaml과 crictl logs로 직접 복구해야 합니다.','find','AUX-27|AUX-27_n3','Node SSH·crictl']
 ],
 'DYN-15':[
  ['Worker 노드가 NotReady가 되는 CKA 4대 단골 원인은 무엇인가요?','① 호스트의 kubelet 서비스 중지(systemctl enable --now kubelet), ② containerd 런타임 중지, ③ /etc/kubernetes/kubelet.conf 또는 /var/lib/kubelet/config.yaml 설정 오타(잘못된 API 포트 6444 등), ④ CNI 네트워크 플러그인 Pod 장애 네 가지입니다.','go','AUX-27','CKA 진단 흐름'],
  ['노드가 꺼진 뒤 다른 노드에 Pod가 바로 안 뜨고 몇 분 걸리는 이유는 무엇인가요?','Control Plane이 일시적 네트워크 끊김과 진짜 장애를 구분하기 위해 기본 40초(node-monitor-grace-period) 뒤에 Unknown으로 바꾸고, 이후 Pod의 기본 tolerationSeconds(300초) 동안 기다렸다가 퇴거·대체 생성을 진행하기 때문입니다.','go','DYN-18','계획된 Drain 비교']
 ],
 'AUX-05':[
  ['kubectl get pod의 STATUS 열에 뜨는 오류들은 각각 어느 Phase에 속하나요?','ImagePullBackOff·CreateContainerConfigError·Init:Error는 컨테이너가 아직 뜨지 못해 Pending Phase에 속하고, CrashLoopBackOff나 OOMKilled 재시작 반복 중에는 주로 Running(0/1) Phase로 표시됩니다.','find','AUX-05|AUX-05_pend','Pending 보기'],
  ['Phase가 Running인데 서비스가 안 되는 이유는 무엇인가요?','Running은 컨테이너가 최소 1개 생성·실행 중이라는 뜻일 뿐 트래픽 준비 완료가 아닙니다. readinessProbe가 실패해 READY 0/1이거나 앱이 127.0.0.1에만 listen 중일 수 있습니다.','go','DYN-07','Readiness Probe 흐름']
 ],
 'AUX-26':[
  ['Control Plane과 Worker 노드의 kubeadm 업그레이드 명령은 무엇이 다른가요?','첫 Control Plane에서는 kubeadm upgrade plan으로 점검한 뒤 kubeadm upgrade apply v1.xx.y를 실행하고, 추가 Control Plane과 모든 Worker 노드에서는 kubeadm upgrade node를 실행합니다.','find','AUX-26|AUX-26_n2','Control Plane 절차'],
  ['패키지 업그레이드 후 꼭 잊지 말아야 할 두 가지 마무리 단계는?','① 각 노드에서 kubelet 교체 직후 sudo systemctl daemon-reload && sudo systemctl restart kubelet을 실행해야 새 버전이 반영되고, ② Control Plane에서 kubectl uncordon <노드>를 실행해야 다시 Pod가 배정됩니다.','find','AUX-26|AUX-26_n3','Worker Drain 절차']
 ],
 'DEP-01':[
  ['일반 Linux 서버의 프로세스·포트·디스크는 쿠버네티스에서 각각 무엇에 대응하나요?','앱 프로세스는 Pod 안의 컨테이너, 서버 IP:포트 연결은 Service(ClusterIP/NodePort), 로컬 디스크는 PersistentVolume(PV/PVC), systemd 자동 재시작은 kubelet과 Deployment/ReplicaSet으로 대응됩니다.','go','DEP-02','컨테이너 단계 보기']
 ],
 'DEP-02':[
  ['docker, ctr, crictl은 각각 무엇이 다른가요?','docker는 개발자 친화적 CLI, ctr은 containerd 내부 저수준 CLI이며, CKA 시험장 쿠버네티스 노드에서 컨테이너 상태를 진단할 때는 CRI 표준 도구인 crictl(crictl ps, crictl logs)을 사용합니다.','go','C2-03','노드 실행 계층 보기']
 ],
 'DEP-03':[
  ['1노드 클러스터에서 Control Plane에 일반 Pod가 안 뜨면 어떻게 하나요?','기본 Control Plane Taint(node-role.kubernetes.io/control-plane:NoSchedule) 때문입니다. 연습용 1노드에서는 kubectl taint nodes --all node-role.kubernetes.io/control-plane- 명령으로 제거합니다.','go','AUX-20','Taint·Toleration 보기']
 ],
 'AUX-01':[
  ['YAML에서 apiVersion과 필드 이름이 시험 중에 기억나지 않으면 어떻게 하나요?','kubectl api-resources로 정확한 API 그룹과 축약어를 확인하고, kubectl explain <리소스>.<필드> --recursive로 공식 문서 검색 없이 터미널에서 즉시 스키마를 조회할 수 있습니다.','go','DYN-03','첫 배포 실습 보기'],
  ['metadata.labels와 metadata.annotations는 어떻게 구분해 쓰나요?','labels는 Service·ReplicaSet·NetworkPolicy의 selector가 대상을 매칭할 때 쓰는 식별 키-값이고, annotations는 selector 대상이 아닌 보조 설명·도구 설정(예: kubernetes.io/change-cause, 기본 StorageClass 표시)을 적는 공간입니다.','find','AUX-01|AUX-01_m','metadata 보기']
 ],
 'AUX-03':[
  ['Deployment의 spec.selector.matchLabels는 생성 후 수정할 수 있나요?','아니요, Deployment의 selector는 생성 후 바꿀 수 없는 불변 필드입니다. selector를 변경해야 하면 기존 Deployment를 삭제 후 다시 생성하거나 kubectl replace --force를 사용해야 합니다.','go','DYN-13','Rolling Update 보기']
 ],
 'DYN-03':[
  ['단독 Pod YAML의 command를 고쳐 kubectl apply했는데 오류가 나면 어떻게 하나요?','실행 중인 Pod의 command·ports·volumes 등은 수정 불가(immutable) 필드입니다. kubectl replace --force -f pod.yaml로 삭제 후 즉시 재생성해야 합니다.','go','AUX-01','API 객체 구조 보기']
 ],
 'DYN-04':[
  ['Deployment를 만들었는데 Pod가 0개이고 아예 생성되지 않을 때 어디를 보나요?','kubectl describe deploy로 ReplicaSet 이름을 확인한 뒤 kubectl describe rs <RS명>의 Events를 확인하세요. ResourceQuota 초과, 없는 ServiceAccount 참조, Admission 정책 거부가 주로 찍힙니다.','go','AUX-18','ResourceQuota 보기']
 ],
 'AUX-06':[
  ['컨테이너 Exit Code 0, 1, 127, 137, 143은 각각 무엇을 뜻하나요?','0은 정상 완료, 1은 앱 내부 오류, 127은 실행 명령 파일 없음(오타), 137(128+9)은 SIGKILL(주로 메모리 limit 초과 OOMKilled), 143(128+15)은 SIGTERM 정상 종료 신호를 뜻합니다.','go','AUX-18','OOMKilled 실습 보기']
 ],
 'AUX-16':[
  ['일반 initContainer와 네이티브 Sidecar(restartPolicy: Always)는 어떻게 다른가요?','일반 initContainer는 앱 시작 전 1회 실행 후 종료되어야 다음 단계로 넘어가지만, initContainers에 restartPolicy: Always를 주면 앱과 동시에 계속 살아 있으며 Job이 끝날 때 자동으로 함께 종료됩니다.','find','AUX-16|AUX-16_n3','Sidecar 보기']
 ],
 'AUX-15':[
  ['Deployment, StatefulSet, DaemonSet, Job은 어떤 기준으로 고르나요?','웹·API 같은 교체 가능한 무상태 앱은 Deployment, 고정 이름(db-0)·전용 PVC가 필요한 DB는 StatefulSet, 모든 노드에 1개씩 띄우는 로그·네트워크 에이전트는 DaemonSet, 1회 완료 배치는 Job을 선택합니다.','find','AUX-15|AUX-15_n2','StatefulSet 보기']
 ],
 'AUX-17':[
  ['ConfigMap을 볼륨으로 마운트했는데 값을 고쳐도 컨테이너 안 파일이 안 바뀌는 경우는?','volumeMounts에 subPath를 사용해 단일 파일만 마운트한 경우에는 kubelet이 파일 변경을 자동 갱신하지 않습니다. 자동 갱신이 필요하면 subPath 없이 디렉터리 전체를 마운트하거나 Pod를 재시작해야 합니다.','find','AUX-17|AUX-17_n1','ConfigMap 보기']
 ],
 'AUX-18':[
  ['QoS 3등급(Guaranteed·Burstable·BestEffort)은 어떻게 갈리고 퇴거 순서는 무엇인가요?','모든 컨테이너의 CPU·메모리 request와 limit이 같으면 Guaranteed, 하나라도 설정되어 있으면 Burstable, 전혀 없으면 BestEffort입니다. 노드 메모리 부족 시 BestEffort → Burstable → Guaranteed 순으로 먼저 퇴거됩니다.','find','AUX-18|AUX-18_n3','QoS class 보기'],
  ['ResourceQuota가 걸린 Namespace에서 resources를 안 적은 Pod가 왜 거부되나요?','CPU·메모리 Quota가 설정된 Namespace에서는 API Server가 요청량을 합산해야 하므로 resources가 비어 있는 Pod 생성을 Admission에서 거부합니다. 같은 Namespace에 LimitRange(defaultRequest·default·min·max)를 두면 기본값이 자동 주입되어 통과합니다.','find','AUX-18|AUX-18_n1','Request 보기']
 ],
 'AUX-20':[
  ['Taint의 NoSchedule, PreferNoSchedule, NoExecute는 어떻게 다른가요?','NoSchedule은 새 Pod 진입만 차단(기존 실행 Pod 유지), PreferNoSchedule은 가급적 피하는 연성 제한, NoExecute는 새 Pod 차단뿐 아니라 허용 조건(Toleration) 없는 기존 실행 Pod까지 즉시(또는 tolerationSeconds 후) 퇴거시킵니다.','find','AUX-20|AUX-20_n3','Taint / Toleration']
 ],
 'AUX-04':[
  ['Selector가 없는 Service는 언제 사용하나요?','클러스터 외부의 고정 IP DB나 레거시 서버를 클러스터 내부 Service 이름으로 추상화할 때 spec.selector 없이 Service를 만들고 같은 이름의 EndpointSlice를 수동으로 연결합니다.','find','AUX-04|AUX-04_es','EndpointSlice 보기']
 ],
 'DYN-07':[
  ['startupProbe, readinessProbe, livenessProbe를 함께 쓸 때 실행 순서는?','Pod가 시작되면 먼저 startupProbe가 성공할 때까지 readinessProbe와 livenessProbe가 대기합니다. startupProbe가 한 번 성공하면 종료되고, 이후 readiness(트래픽 허용)와 liveness(재시작 판단)가 주기적으로 동작합니다.','go','AUX-05','Pod Phase 보기']
 ],
 'DYN-08':[
  ['/etc/resolv.conf의 options ndots:5는 무슨 뜻인가요?','조회할 도메인에 점(.)이 5개 미만이면 외부 DNS로 바로 보내지 않고 search 목록(예: lab.svc.cluster.local)을 먼저 붙여 질의한다는 설정입니다. 덕분에 짧은 이름 web가 동작합니다.','go','C2-04','네트워크 구조 보기']
 ],
 'AUX-19':[
  ['ClusterIP, NodePort, LoadBalancer, ExternalName, Headless는 언제 쓰나요?','내부 통신은 ClusterIP, 노드 포트로 외부 노출은 NodePort(30000~32767), 클라우드 외부 LB 자동 연동은 LoadBalancer, 외부 도메인 CNAME 별칭은 ExternalName, 개별 Pod IP 직접 조회(StatefulSet)는 Headless(clusterIP: None)를 씁니다.','find','AUX-19|AUX-19_n2','Service 유형 보기']
 ],
 'AUX-07':[
  ['PVC에서 storageClassName을 생략하는 것과 빈 문자열("")로 적는 것은 어떻게 다른가요?','필드를 생략하면 클러스터의 기본(default) StorageClass로 동적 프로비저닝을 시도하지만, storageClassName: ""으로 명시하면 동적 생성을 끄고 storageClassName이 비어 있는 정적 PV만 찾습니다.','find','AUX-07|AUX-07_sc','StorageClass 보기']
 ],
 'AUX-21':[
  ['Retain 정책 PV가 Released 상태에 멈춰 새 PVC에 안 붙을 때 어떻게 재사용하나요?','기존 PVC와의 연결 흔적인 spec.claimRef가 남아 있기 때문입니다. 데이터 안전을 확인한 뒤 kubectl patch pv <이름> --type=json -p \'[{"op":"remove","path":"/spec/claimRef"}]\'로 지우면 Available로 바뀌어 재바인딩됩니다.','find','AUX-21|AUX-21_n3','PV 보기']
 ],
 'AUX-08':[
  ['Role YAML에서 Pod·Service 같은 기본 리소스의 apiGroups를 비워 두는 이유는?','Pod·Service·Secret·ConfigMap·Node는 코어 API 그룹(v1) 소속이므로 apiGroups: [""]로 적어야 합니다. 반면 Deployment·DaemonSet은 ["apps"], NetworkPolicy·Ingress는 ["networking.k8s.io"]를 적습니다.','find','AUX-08|AUX-08_role','Role 보기']
 ],
 'DYN-20':[
  ['etcd 스냅샷 복원 후 etcd.yaml에서 --data-dir과 hostPath.path 중 무엇을 바꿔야 하나요?','volumes[name=etcd-data].hostPath.path만 새 복구 경로(/var/lib/etcd-restored)로 바꾸고, 컨테이너 내부 mountPath와 --data-dir은 /var/lib/etcd 그대로 두는 것이 가장 안전합니다. 두 곳을 엇갈리게 고치면 etcd가 빈 디렉터리를 읽습니다.','go','AUX-11','etcd 과반수 보기']
 ],
 'DYN-18':[
  ['kubectl drain에서 --force 옵션은 언제 조심해야 하나요?','Deployment·ReplicaSet 같은 컨트롤러 소속이 아닌 단독(bare) Pod 때문에 drain이 거부될 때 --force를 주면 그 Pod가 다른 노드로 옮겨지지 않고 영구 삭제됩니다.','go','AUX-26','클러스터 업그레이드 보기']
 ],
 'C2-07':[
  ['CKA 시험에서 Helm과 Kustomize는 어떤 명령이 주로 나오나요?','Helm은 repo add/update, show values, template, upgrade --install (-f/--set), history, rollback, uninstall이 핵심이고, Kustomize는 base/overlay 구조에서 kubectl kustomize 미리 보기와 kubectl apply -k 적용이 핵심입니다.','go','AUX-28','HPA 확장 보기']
 ],
 'AUX-28':[
  ['HPA와 VPA를 같은 Deployment의 CPU 지표에 동시에 적용해도 되나요?','아니요, HPA는 Pod 개수를 조절하고 VPA는 Pod의 CPU/메모리 requests를 바꾸므로 같은 메트릭에 동시에 걸면 서로 목표를 흔드는 충돌이 발생합니다. HPA는 CPU/메모리, VPA는 권고 모드(Off)나 다른 지표로 분리합니다.','go','DYN-17','HPA 동작 흐름 보기']
 ],
 'AUX-29':[
  ['CRD를 삭제(kubectl delete crd)하면 이미 만들어진 커스텀 리소스(CR)는 어떻게 되나요?','해당 CRD에 속한 모든 커스텀 리소스(CR)와 함께 삭제(가비지 컬렉션)됩니다. 따라서 운영 환경에서 CRD 삭제는 극도로 주의해야 합니다.','find','AUX-29|AUX-29_n1','CRD 보기']
 ],
 'DYN-19':[
  ['Pod 종료 시 왜 preStop에 sleep 5를 넣는 패턴을 자주 쓰나요?','kubelet의 SIGTERM 전송과 EndpointSlice·kube-proxy의 트래픽 제외가 비동기 병렬로 일어나기 때문입니다. preStop에서 몇 초 대기하면 모든 노드의 커널 규칙에서 빠진 뒤 앱이 종료되어 502 오류를 막을 수 있습니다.','go','DYN-07','Readiness 흐름 보기']
 ],
 'AUX-24':[
  ['PVC 삭제 시 kubernetes.io/pvc-protection finalizer는 강제로 지워야 하나요?','아닙니다. 이 finalizer는 실행 중인 Pod가 그 PVC를 아직 마운트하고 있다는 보호 신호입니다. 먼저 해당 PVC를 사용하는 Pod를 찾아 종료·삭제하면 finalizer가 자동으로 풀리며 안전하게 삭제됩니다.','find','AUX-24|AUX-24_n4','Finalizer 보기']
 ]
};
const docsKeywords={
 'DEP-01':'Kubernetes Components / Debug Running Pods',
 'DEP-02':'Containers / Container Runtimes',
 'DEP-03':'Static Pods / Creating a cluster with kubeadm',
 'C1-01':'Kubernetes Components / Cluster Architecture',
 'C2-01':'Kubernetes Components / Control Plane',
 'C2-02':'Kubernetes Components / kube-apiserver',
 'C2-03':'Container Runtimes / CRI',
 'AUX-01':'Understanding Kubernetes Objects / kubectl api-resources',
 'AUX-02':'Namespaces',
 'AUX-03':'Deployments / ReplicaSet',
 'DYN-03':'kubectl Quick Reference / Declarative Management',
 'DYN-04':'Deployments / ReplicaSet / Controllers',
 'DYN-06':'Pod Lifecycle / Container Runtimes / Init Containers',
 'AUX-05':'Pod Lifecycle / Pod Phase',
 'AUX-06':'Pod Lifecycle / Container States',
 'AUX-16':'Init Containers / Sidecar Containers / Security Context',
 'AUX-15':'StatefulSets / DaemonSet / Jobs / CronJob',
 'DYN-13':'Deployments / Rolling Back a Deployment',
 'AUX-17':'ConfigMaps / Secrets',
 'AUX-18':'Resource Management / Resource Quotas / Limit Ranges',
 'AUX-12':'Kubernetes Scheduler / Node Allocatable',
 'DYN-05':'Assigning Pods to Nodes / nodeName',
 'AUX-20':'Taints and Tolerations / Node Affinity / Pod Priority and Preemption',
 'AUX-09':'Cluster Networking / Service',
 'C2-04':'Service / DNS for Services and Pods / Network Policies',
 'AUX-04':'Service / EndpointSlices / Debug Services',
 'DYN-07':'Configure Liveness, Readiness and Startup Probes',
 'DYN-08':'DNS for Services and Pods / Debugging DNS Resolution',
 'DYN-09':'Service / Virtual IPs and Service Proxies',
 'AUX-19':'Service / Publishing Services (ServiceTypes)',
 'DEP-13':'Service / externalTrafficPolicy / NodePort',
 'C3-13':'Gateway API (gateway.networking.k8s.io) / Ingress',
 'AUX-22':'Network Policies',
 'DYN-11':'Cluster Networking / Network Plugins',
 'AUX-07':'Persistent Volumes / Storage Classes',
 'C2-05':'Volumes / CSI / VolumeAttachment',
 'DYN-12':'Dynamic Volume Provisioning / Configure a Pod to Use a PersistentVolume',
 'AUX-21':'Persistent Volumes / Reclaiming / Expanding Persistent Volumes',
 'C3-01':'Controlling Access to the Kubernetes API',
 'AUX-08':'Using RBAC Authorization / Configure Service Accounts',
 'AUX-23':'Certificates / Certificate Signing Requests / kubeconfig',
 'DEP-09':'Options for Highly Available Topology',
 'DYN-01':'Creating a cluster with kubeadm',
 'DYN-02':'kubeadm join / kubeadm token',
 'AUX-11':'Operating etcd clusters for Kubernetes',
 'DYN-20':'Operating etcd clusters for Kubernetes (snapshot save / restore)',
 'DYN-18':'Safely Drain a Node / Pod Disruption Budgets',
 'AUX-26':'Upgrading kubeadm clusters / Certificate Management with kubeadm',
 'C2-07':'Helm / Kustomize / Resource Metrics Pipeline',
 'AUX-28':'HorizontalPodAutoscaler / JSONPath Support',
 'DYN-17':'Horizontal Pod Autoscaling Walkthrough',
 'AUX-29':'Custom Resources / Operator pattern',
 'AUX-27':'Troubleshooting Clusters / Troubleshooting Applications',
 'DYN-15':'Troubleshooting Clusters / Debug Nodes',
 'DYN-16':'Options for Highly Available Topology / Operating etcd',
 'DYN-14':'ReplicaSet / Deployments / Self-healing',
 'DYN-19':'Pod Lifecycle / Termination of Pods / preStop',
 'AUX-24':'Finalizers / Owners and Dependents / Garbage Collection'
};
const conceptChecks={
 'DEP-02':{q:'컨테이너가 가상머신(VM)보다 훨씬 가볍고 빠르게 뜨는 핵심 이유는?',c:['각 컨테이너마다 별도 게스트 OS 커널을 경량 설치하기 때문입니다.','호스트 Linux 커널 하나를 공유하면서 namespace(격리)와 cgroup(자원 제한)만 적용한 프로세스이기 때문입니다.'],a:1,why:'컨테이너는 별도 OS 부팅 없이 호스트 커널을 공유하므로 초 단위로 실행됩니다.'},
 'DEP-03':{q:'1노드 kubeadm 환경에서 kube-apiserver와 etcd는 누가 시작하나요?',c:['kubelet이 /etc/kubernetes/manifests/ 파일을 직접 읽어 Static Pod로 띄웁니다.','Deployment Controller가 API Server에 요청해 띄웁니다.'],a:0,why:'API Server가 아직 없는 초기 부팅 단계이므로 호스트 systemd로 뜬 kubelet이 로컬 manifests 폴더를 직접 읽어 Static Pod를 시작합니다.'},
 'C1-01':{q:'Control Plane의 kube-apiserver가 설정 오타로 잠시 멈추면, 이미 Worker 노드에 떠 있는 웹·API Pod로의 외부 클라이언트 접속도 바로 끊기나요?',c:['예, 모든 클라이언트 HTTP 요청이 API Server를 통과하므로 즉시 중단됩니다.','아니요, 관리 경로(6443)와 서비스 트래픽 경로(443→Gateway→Pod)가 분리되어 있어 기존 앱 접속은 유지됩니다.'],a:1,why:'API Server는 배포·조회·복구 같은 관리 요청만 처리하며, 클라이언트 트래픽은 외부 LB와 Gateway Proxy, Worker 노드 커널을 통해 직접 흐릅니다.'},
 'C2-01':{q:'Calico(CNI), CSI 드라이버, Gateway Controller의 공통점은 무엇인가요?',c:['쿠버네티스 기본 바이너리에 고정 내장되어 교체할 수 없습니다.','쿠버네티스가 정한 표준 규격에 맞춰 클러스터에 별도 설치·교체할 수 있는 플러그인 구현체입니다.'],a:1,why:'쿠버네티스는 네트워크(CNI), 스토리지(CSI), L7 진입(Gateway)을 표준 인터페이스로 분리해 환경에 맞는 제품을 선택해 설치합니다.'},
 'C2-02':{q:'Control Plane에서 etcd에 직접 읽고 쓰는 유일한 컴포넌트는 무엇인가요?',c:['kube-apiserver만 etcd에 직접 연결하며, Controller Manager·Scheduler·kubelet은 모두 API Server와 통신합니다.','Scheduler와 Controller Manager도 성능을 위해 etcd에 직접 접속해 수정합니다.'],a:0,why:'모든 변경이 kube-apiserver 한 곳을 통과해야 인증·RBAC·Admission 검증과 데이터 일관성이 보장됩니다.'},
 'C2-03':{q:'containerd 데몬을 업그레이드하거나 재시작해도 이미 실행 중인 앱 컨테이너가 죽지 않는 이유는?',c:['containerd와 앱 프로세스 사이에 있는 containerd-shim이 프로세스 생명주기와 입출력을 유지하기 때문입니다.','runc가 데몬으로 계속 떠서 컨테이너를 보호하기 때문입니다.'],a:0,why:'runc는 컨테이너 시작 직후 종료되지만, containerd-shim이 옆에 남아 앱 프로세스의 부모 역할을 유지하므로 containerd 재시작과 분리됩니다.'},
 'AUX-01':{q:'Deployment YAML에서 metadata.labels와 metadata.annotations의 차이는?',c:['labels는 Service·ReplicaSet이 대상을 선택(selector)할 때 쓰고, annotations는 선택용이 아닌 보조 메타정보·메모입니다.','둘 다 동일하며 selector에서 자유롭게 교차 사용합니다.'],a:0,why:'Service와 컨트롤러의 selector는 오직 labels만 매칭하며, annotations는 도구 설정이나 change-cause 같은 비선택 정보를 적는 공간입니다.'},
 'AUX-02':{q:'kubectl delete namespace lab을 실행했을 때 함께 삭제되지 않고 클러스터에 남는 리소스는?',c:['lab 안의 Deployment, Service, PVC','PV, StorageClass, ClusterRole 같은 클러스터 범위(Cluster-scope) 리소스'],a:1,why:'PV·StorageClass·ClusterRole은 특정 Namespace에 속하지 않으므로 Namespace를 지워도 남습니다(kubectl api-resources --namespaced=false로 확인).'},
 'AUX-03':{q:'Deployment가 관리하는 Pod 중 하나를 kubectl delete pod로 지우면 어떻게 되나요?',c:['ReplicaSet Controller가 수량 부족을 감지해 새 이름과 새 IP를 가진 대체 Pod를 즉시 생성합니다.','기존 Pod가 지워진 채로 복제 수가 1개 줄어듭니다.'],a:0,why:'Deployment 아래의 ReplicaSet이 항상 spec.replicas 목표 수를 유지하므로 삭제 즉시 새 UID의 Pod가 생성됩니다(단독 Pod는 복구 안 됨).'},
 'DYN-04':{q:'Deployment YAML을 적용할 때 Deployment Controller가 ReplicaSet Controller와 Scheduler를 직접 네트워크 호출하나요?',c:['예, 내부 RPC로 차례대로 직접 호출합니다.','아니요, 각 컨트롤러가 kube-apiserver를 감시(Watch)하다가 새 객체가 기록되면 독립적으로 반응합니다.'],a:1,why:'모든 쿠버네티스 컨트롤러는 서로 직접 호출하지 않고 API Server의 객체 상태 변경을 감시해 비동기 연쇄 반응으로 목표 상태를 맞춥니다.'},
 'DYN-06':{q:'노드에 배정된 Pod에서 이미지 태그 오타로 내려받기가 실패하면 어떤 상태가 찍히나요?',c:['FailedCreatePodSandBox','ErrImagePull / ImagePullBackOff'],a:1,why:'CNI 네트워크 실패는 FailedCreatePodSandBox, Registry 이미지 태그·인증 실패는 ErrImagePull/ImagePullBackOff로 구분해 진단합니다.'},
 'AUX-05':{q:'kubectl get pod에서 STATUS가 Pending으로 멈춰 있을 때 가장 먼저 실행할 명령은?',c:['kubectl logs <Pod명>','kubectl describe pod <Pod명> (하단 Events의 FailedScheduling 확인)'],a:1,why:'Pending은 컨테이너가 아직 시작되지 않아 로그가 비어 있으므로 describe pod의 Events에서 자원 부족·Taint·PVC 대기 사유를 확인해야 합니다.'},
 'AUX-06':{q:'kubectl describe pod의 Last State에 Reason: OOMKilled, Exit Code: 137이 찍혔다면 원인은?',c:['컨테이너가 메모리 limit을 초과해 Linux 커널 OOM Killer에 의해 강제 종료(SIGKILL)되었습니다.','컨테이너 실행 명령 파일에 오타가 있어 즉시 종료되었습니다.'],a:0,why:'Exit Code 137(128+9)은 SIGKILL 종료이며, 쿠버네티스에서는 주로 메모리 limit 초과(OOMKilled)를 뜻합니다.'},
 'AUX-12':{q:'노드의 실시간 CPU 사용률이 5%밖에 안 되는데 새 Pod가 Insufficient cpu로 Pending에 걸리는 이유는?',c:['Scheduler는 실시간 사용률이 아니라 이미 배정된 Pod들의 선언된 requests.cpu 합계를 Allocatable에서 빼서 계산하기 때문입니다.','Metrics Server가 설치되지 않았기 때문입니다.'],a:0,why:'kubectl describe node의 Allocated resources 표에서 예약된 requests 합계가 꽉 차면 실제 사용률과 무관하게 새 Pod가 탈락합니다.'},
 'DYN-05':{q:'kube-scheduler가 장애로 멈추어 있을 때도 Pod를 특정 노드(wk-01)에 즉시 띄우는 CKA 우회 방법은?',c:['Pod YAML의 spec.nodeName: wk-01을 직접 지정해 적용합니다(수동 스케줄링).','kubectl scale 명령으로 복제 수를 늘립니다.'],a:0,why:'spec.nodeName이 이미 채워진 Pod는 Scheduler를 거치지 않고 해당 노드의 kubelet이 직접 감지해 실행합니다.'},
 'AUX-09':{q:'클러스터 내부에서 Service의 ClusterIP(10.96.0.100)에 ping을 보냈는데 응답이 없습니다. 정상인가요?',c:['네, ClusterIP는 커널 iptables 규칙 안에만 존재하는 가상 IP이므로 ping(ICMP)이 응답하지 않는 것이 정상입니다.','아니요, CoreDNS가 죽었다는 뜻입니다.'],a:0,why:'ClusterIP는 실제 랜카드 IP가 아니므로 ping 대신 curl·wget·nc 같은 TCP/UDP 요청으로 서비스 포트를 검증해야 합니다.'},
 'C2-04':{q:'앱이 web 이름으로 다른 노드의 Pod에 접속할 때 관여하는 올바른 순서는?',c:['CoreDNS(이름→VIP) → 커널 iptables/kube-proxy 규칙(VIP→Pod IP DNAT) → Calico/커널 라우팅(노드 간 전달)','Calico → CoreDNS → kube-proxy 프로세스 직접 중계'],a:0,why:'CoreDNS가 IP를 알려 주고, 실제 패킷은 kube-proxy와 Calico가 규칙을 써넣은 Linux 커널이 직접 변환·전달합니다.'},
 'DYN-09':{q:'이미 열려 있는 장기 TCP(Keep-Alive) 연결이 있는데 백엔드 Pod를 3개로 늘려도 기존 연결 트래픽이 새 Pod로 분산되지 않는 이유는?',c:['Linux 커널 conntrack 테이블이 이미 맺어진 TCP 연결의 기존 목적지 Pod IP 매핑을 기억해 유지하기 때문입니다.','kube-proxy가 새 EndpointSlice를 영영 읽지 못하기 때문입니다.'],a:0,why:'conntrack이 기존 연결의 DNAT 상태를 유지하므로 새로 맺어지는 TCP 연결부터 확장된 Pod들로 분산됩니다.'},
 'DEP-13':{q:'NodePort Service에서 externalTrafficPolicy: Local을 설정했을 때의 특징은?',c:['다른 노드로 패킷을 홉(SNAT)하지 않아 클라이언트 원본 IP가 유지되지만, 해당 노드에 Ready Pod가 없으면 트래픽이 드롭됩니다.','항상 모든 노드에 균등 분산하며 클라이언트 IP를 노드 IP로 바꿉니다.'],a:0,why:'Cluster(기본)는 다른 노드로 넘기며 SNAT가 발생하고, Local은 로컬 Ready Pod로만 전달해 원본 IP를 보존합니다.'},
 'DYN-11':{q:'같은 Worker 노드 안의 Pod끼리는 통신되는데 서로 다른 Worker 노드의 Pod끼리만 타임아웃될 때 우선 점검할 지점은?',c:['노드 간 CNI 터널 포트(예: VXLAN UDP 4789)·방화벽·라우팅과 /etc/cni/net.d/·CNI Pod 상태','CoreDNS의 /etc/resolv.conf search 도메인'],a:0,why:'동일 노드 통신이 정상이라면 Pod IP와 앱은 정상이므로 노드 간 오버레이/라우팅과 CNI 에이전트 상태를 확인합니다.'},
 'AUX-07':{q:'StorageClass의 volumeBindingMode가 WaitForFirstConsumer일 때 PVC만 만들면 상태는?',c:['즉시 Bound 상태로 바뀝니다.','PVC를 마운트하는 Pod가 노드에 배정될 때까지 Pending 상태로 정상 대기합니다.'],a:1,why:'WaitForFirstConsumer는 Pod가 배치될 노드의 가용 영역을 확인한 뒤 그 영역에 볼륨을 생성해 바인딩하기 위해 의도적으로 대기합니다.'},
 'C2-05':{q:'블록 스토리지(EBS 등) 볼륨이 Pod에서 실제 DB 파일을 읽고 쓸 때 어느 계층이 데이터 I/O를 처리하나요?',c:['모든 파일 읽기·쓰기가 CSI Controller와 CSI Node gRPC를 매번 거칩니다.','마운트 이후 실제 데이터 I/O는 CSI 드라이버를 거치지 않고 노드의 Linux 커널이 Storage backend와 직접 주고받습니다.'],a:1,why:'CSI Controller(생성·Attach)와 CSI Node(포맷·Mount)는 준비 단계만 담당하며, 이후 I/O는 커널이 직접 수행합니다.'},
 'C3-01':{q:'kubectl 실행 시 신원은 확인되었지만 권한이 부족할 때 반환되는 HTTP 상태 코드와 관문은?',c:['401 Unauthorized (Authentication 단계)','403 Forbidden (Authorization / RBAC 단계)'],a:1,why:'x509는 TLS 연결 오류, 401은 신원 인증 실패, 403은 인증 후 RBAC 권한 부족으로 구분합니다.'},
 'AUX-08':{q:'ClusterRole의 규칙을 RoleBinding으로 특정 Namespace(lab)에 연결하면 권한 범위는?',c:['클러스터의 모든 Namespace에 권한이 열립니다.','RoleBinding이 속한 lab Namespace 한 곳에만 권한이 제한 적용됩니다.'],a:1,why:'ClusterRole + RoleBinding 조합은 공통 권한 템플릿을 재사용하되 효력은 특정 Namespace 한 곳으로 묶는 CKA 핵심 패턴입니다.'},
 'DEP-09':{q:'8노드 기준 구성에서 WK-01(Web Pod 1대)이 꺼질 때와 WK-05(단일 DB Pod)가 꺼질 때의 차이는?',c:['WK-01 장애는 다른 노드의 Web 복제본이 트래픽을 이어받지만, 단일 인스턴스 DB(WK-05) 장애는 별도 DB HA 없이는 쓰기가 중단됩니다.','쿠버네티스가 모든 단일 DB를 자동으로 무중단 이중화하므로 둘 다 영향이 없습니다.'],a:0,why:'쿠버네티스 자체 HA(CP 3대)와 애플리케이션·DB 자체의 복제 HA는 별개로 설계해야 합니다.'},
 'AUX-11':{q:'etcd 멤버가 2대인 클러스터와 3대인 클러스터의 최대 장애 허용 대수는 각각 몇 대인가요?',c:['2대 → 0대 허용(과반수 2), 3대 → 1대 허용(과반수 2)','2대 → 1대 허용, 3대 → 2대 허용'],a:0,why:'과반수 ⌊N/2⌋ + 1 공식에 따라 2대는 1대만 죽어도 쓰기가 멈추므로 HA 구성은 반드시 홀수(3대·5대)로 구축합니다.'},
 'DYN-17':{q:'HPA를 생성했는데 TARGETS 열이 <unknown>/50%에서 벗어나지 않을 때 가장 유력한 두 가지 원인은?',c:['Metrics Server 미설치 또는 대상 Pod의 resources.requests.cpu 선언 누락','Service의 NodePort 미지정 또는 CoreDNS 중지'],a:0,why:'HPA는 현재 사용량(Metrics Server)을 분모(requests.cpu)로 나누어 비율을 구하므로 둘 중 하나라도 빠지면 <unknown>이 됩니다.'},
 'DYN-16':{q:'3대 Control Plane(stacked etcd) 중 2대가 동시에 중단(1/3 정상)되면 어떤 현상이 발생하나요?',c:['etcd 과반수(2/3) 상실로 kubectl apply·스케줄링 같은 상태 변경이 모두 차단됩니다.','남은 1대가 자동으로 새 리더가 되어 정상 배포가 계속됩니다.'],a:0,why:'과반수(2/3)를 잃으면 데이터 분열(Split-brain) 방지를 위해 새 쓰기 합의가 중단됩니다.'},
 'DYN-14':{q:'Deployment 소속 Pod를 kubectl delete pod로 지웠을 때 새로 뜨는 대체 Pod의 특징은?',c:['기존과 완전히 같은 Pod 이름과 같은 Pod IP로 되살아납니다.','새 해시 이름, 새 UID, 새 Pod IP를 가진 완전히 새로운 Pod가 생성됩니다.'],a:1,why:'Deployment Pod는 교체 가능한 무상태 객체이므로 삭제 시 새 UID·IP로 대체되며, 고정 이름 유지가 필요하면 StatefulSet을 씁니다.'},
 'DYN-19':{q:'CKA 시험장에서 테스트용 Pod를 30초 기다리지 않고 즉시 지울 때 쓰는 명령과 운영 주의점은?',c:['kubectl delete pod <이름> --force --grace-period=0으로 즉시 지울 수 있으나, 운영 앱에서는 preStop·정상 종료가 생략되어 연결이 끊길 수 있습니다.','--force를 쓰면 항상 preStop까지 모두 기다린 뒤 안전하게 종료됩니다.'],a:0,why:'시험장 시간 단축에는 유용하지만, 운영 서비스에서는 preStop과 terminationGracePeriodSeconds 유예 시간을 지켜야 무중단 종료가 보장됩니다.'}
};
for(const [id,lesson] of Object.entries(M.atlas.maps)) conceptChecks[id]=lesson.quiz;
function docsKwBox(id){
 const kw=docsKeywords[id]||M.atlas.maps[id]?.refs.split(' ').map(r=>M.references[r][0]).slice(0,2).join(' / ');if(!kw)return '';
 const site=id==='C2-07'?'kubernetes.io/docs · helm.sh/docs':id==='C3-13'?'gateway-api.sigs.k8s.io · kubernetes.io/docs':'kubernetes.io/docs';
 return '<div class="v3-docs-kw"><b>공식 문서 검색어 ('+site+')</b><code>'+esc(kw)+'</code></div>';
}
function conceptCheckBox(id){
 const ck=conceptChecks[id];if(!ck)return '';
 return '<div class="v3-check"><p>10초 핵심 확인 · '+esc(ck.q)+'</p><div class="cka-quiz-choices">'+
  ck.c.map((opt,i)=>'<button type="button" data-concept-check="'+id+':'+i+'">'+esc(opt)+'</button>').join('')+
  '</div><div class="cka-quiz-why" hidden></div></div>';
}
function faqPanel(id){
 const list=viewFaqs[id];if(!list)return '';
 return '<details class="l2-guide v3-faq"><summary>자주 묻는 핵심 질문 ('+list.length+'개)</summary><dl>'+
  list.map(([q,a,act,target,btn])=>'<dt><span>'+esc(q)+'</span>'+(act?'<button type="button" data-'+act+'="'+esc(target)+'">'+esc(btn)+' →</button>':'')+'</dt><dd>'+esc(a)+'</dd>').join('')+
  '</dl></details>';
}
function seqPager(id){
 const idx=chapters.indexOf(chapterId(window.study?.anchor||id));if(idx<0)return '';
 if(id.startsWith('ABS'))return '<nav class="v3-pager"><button data-seq-go="'+chapters[idx]+'">본문 시작 · '+esc(chapterTitle(chapters[idx]))+' →</button></nav>';
 const prev=idx>0?chapters[idx-1]:null,next=idx<chapters.length-1?chapters[idx+1]:null;
 const lesson=M.course[chapters[idx]];
 const proof='<section class="proof"><b>관찰할 근거</b><p>'+esc(lesson.proof)+'</p><details><summary>실제 환경에서 확인</summary><p>학습용 환경의 대상과 권한을 확인하세요. 꺾쇠와 예시 이름은 실제 값으로 바꿉니다. 구성에 따라 별도 도구와 인증 설정이 필요합니다.</p><pre>'+esc(lesson.observe)+'</pre></details>'+lesson.links.filter(([,url])=>!V[id].refs.split(/\s+/).some(ref=>M.references[ref]?.[1]===url)).map(([label,url])=>'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+esc(label)+' ↗</a>').join(' · ')+(next?'<p>다음 질문 · '+esc(M.chapters[next].question)+'</p>':'')+'</section>';
 return proof+'<nav class="v3-pager" aria-label="학습 목차 이동"><div class="v3-pager-pos">학습 순서 · '+(idx+1)+' / '+chapters.length+' · '+esc(V[id].part)+' (단축키: [ 이전 / ] 다음)</div><div class="v3-pager-btns">'+
  (prev?'<button type="button" data-seq-go="'+prev+'">← 이전 · '+esc(titleFor(prev))+'</button>':'')+
  (next?'<button type="button" class="primary" data-seq-go="'+next+'">다음 ('+(idx+2)+'/'+chapters.length+') · '+esc(titleFor(next))+' →</button>':'<button type="button" class="primary" data-diag-guide>'+chapters.length+'페이지 완주! CKA 전 도메인 15문항 모의 점검 ↗</button><button type="button" data-domain-dash>5대 시험 영역별 진도 확인 ↗</button>')+
  '</div></nav>';
}
function overview(v){let s=chapterSections(v),h='<p class="v3-explanation">'+esc(v.id.startsWith('C3-')?v.summary:s.intro.trim()||v.summary)+'</p>';for(const [k,t] of Object.entries(s))if(k!=='intro')h+='<h3>'+esc(k)+'</h3>'+md(t);if(v.typ==='sequence')h+='<button type="button" class="primary" data-start-steps>1단계부터 단계별 동작 해설 보기 ('+v.steps.length+'단계) ▶</button>';if(v.id==='DEP-01'||v.id==='C1-01')h+='<button type="button" class="diag-inline-btn" data-prep-guide>비전공자 학습 로드맵 · CKA 시험 치트시트 ↗</button>';if(['AUX-04','AUX-27','DYN-08','DYN-12','DYN-15','DYN-16','DYN-20'].includes(v.id))h+='<button type="button" class="diag-inline-btn" data-diag-guide>트러블슈팅 진단 표 보기 ↗</button>';return h+docsKwBox(v.id)+conceptCheckBox(v.id)+faqPanel(v.id)+terms(v.chapter);}
function sources(v){return '<details class="l2-guide"><summary>공식 참고 자료</summary>'+references(v)+'</details>';}
function guide(v){return '<details class="l2-guide"><summary>전체 도식 해설 · '+v.id+'</summary>'+overview(v)+sources(v)+'</details>';}
function relatedClean(ids){let a=[...new Set(ids.map(id=>M.archivedViews?.[id]||id))].filter(id=>V[id]&&id!==view.id);return a.length?'<h3>이어서 볼 구조</h3>'+related(a):'';}
const continuation={
 'AUX-04':['DYN-07','C2-04','DYN-09','DYN-08'],
 'C2-02':['C3-01','C3-02','C3-03','C3-05'],'C2-03':['C3-06','C3-07','DYN-06'],'C2-04':['AUX-09','C3-09','C3-08','C3-10','C3-13'],'C2-05':['AUX-07','C3-11','C3-12','DYN-12'],'C2-07':['C3-14','C3-15','DYN-17'],
 'C3-01':['DYN-03','AUX-01','AUX-08'],'C3-02':['AUX-11','DYN-16','DYN-20'],'C3-03':['AUX-03','DYN-04','C3-04'],'C3-04':['DYN-13'],'C3-05':['AUX-12','DYN-05'],'C3-06':['DYN-06','DYN-07','AUX-05','AUX-06'],'C3-07':['DYN-06','C2-03'],'C3-08':['AUX-04','DYN-09','DEP-13'],'C3-09':['DYN-11','AUX-10'],'C3-10':['DYN-08','AUX-09'],'C3-11':['AUX-07','DYN-12'],'C3-12':['DYN-12','AUX-07'],'C3-13':['DEP-13','DEP-17','DYN-10'],'C3-14':['DYN-17','C3-15'],'C3-15':['DYN-17'],'DYN-13':['C3-04','AUX-03','DYN-19'],'AUX-13':['DYN-13'],

 'DEP-01':['DEP-03','C2-06'],'DEP-02':['DEP-03','C2-03'],'DEP-03':['C2-01','DEP-04'],'C1-01':['DEP-13','ABS-01','ABS-05','C2-01','DEP-09','DEP-01'],'C1-02':['DEP-13','DEP-14','DEP-15','DEP-16','DEP-17','DYN-10','C2-06','DEP-09'],'SL-01':['C1-01','C1-02','DEP-12','DEP-09'],'C2-06':['C1-02','DYN-10','DEP-09','DEP-11'],'C2-01':['C2-02','C2-03','C2-04','C2-05','C2-07','DEP-09'],'DYN-03':['DYN-04'],'DYN-04':['DYN-05','DYN-06'],'DYN-05':['DYN-06'],'DYN-06':['DYN-07'],'DYN-07':['DYN-09'],'DYN-08':['DYN-09','DYN-10'],'DYN-09':['DYN-11','DYN-10'],'DYN-10':['DEP-13','C1-02','C2-06','DYN-09'],'DYN-12':['AUX-07'],'DEP-09':['DEP-13','DEP-14','DEP-15','DEP-16','DEP-17','DYN-10','DEP-12'],'DEP-12':['DEP-13','DEP-14','DEP-15','DEP-16','DEP-17','DEP-09'],'DEP-13':['DEP-14','DEP-15','DEP-16','DEP-17','DYN-10','DEP-09'],'DEP-14':['DEP-13','DEP-15','DEP-16','DEP-17'],'DEP-15':['DEP-13','DEP-14','DEP-16','DEP-17'],'DEP-16':['DEP-13','DEP-14','DEP-15','DEP-17'],'DEP-17':['DEP-13','DEP-14','DEP-15','DEP-16']
};
function deploymentKeys(label){
 let out=[];const items=[[/API Server/i,'api'],[/\betcd\b/i,'etcd'],[/Scheduler/i,'sched'],[/Controller Manager/i,'cm'],[/kubelet/i,'kl'],[/containerd/i,'ct'],[/kube-proxy/i,'proxy'],[/calico-node/i,'felix'],[/CoreDNS/i,'dns'],[/CSI controller/i,'csic'],[/CSI node/i,'csin'],[/gateway-system.*controller/i,'gwc'],[/gateway-system.*proxy/i,'gwd'],[/Nginx|\bWeb\b/i,'web'],[/Java API|lab:.*\bAPI\b/i,'app'],[/PostgreSQL|\bDB Pod\b|\bDB\*/i,'pg']];
 for(const [r,k] of items)if(r.test(label))out.push(k);return [...new Set([...out,...findEntities(label)].filter(k=>E[k]))];
}
const actorNotes={"kubeadm":"설치 시 인증서·kubeconfig·Static Pod manifest 등을 생성하고 초기 API 설정을 적용하는 부트스트랩 CLI입니다. 지속 실행되는 Controller가 아닙니다.","Filesystem":"Linux 파일시스템의 /etc/kubernetes/manifests 등 설정 경로입니다. kubelet이 로컬 manifest를 읽어 초기 Static Pod를 관리합니다.","API / etcd":"Static Pod로 시작되는 API Server와 etcd의 조합입니다. API Server가 정상 etcd 접점에 연결되어야 관리 객체의 영속 저장이 가능합니다.","CSR controller":"CSR을 관측하는 인증서 제어 기능입니다. 설정된 승인·서명 정책을 충족한 요청에 대해 인증서를 발급하며 승인과 서명은 별개 단계입니다.","Filter / Score":"Scheduler의 확장 지점입니다. Filter는 필수 조건, Score는 적격 후보의 선호도를 평가합니다.","Bind plugins":"Scheduler가 선택 노드를 API에 기록하는 확장 지점입니다. Binding 실패 시 재평가할 수 있으며 컨테이너 시작은 별개입니다.","shim / runc":"shim은 태스크의 실행 생명주기를 보조하고 runc는 OCI 설정에 따라 격리된 Linux 프로세스를 생성·시작합니다.","DNS Service path":"Pod resolver가 DNS Service IP에 UDP/TCP 53 질의를 보내면 노드의 전달 구현이 CoreDNS Pod로 전달합니다.","Kernel netfilter":"Linux 커널의 패킷 필터링·주소 변환 프레임워크입니다. iptables 규칙과 conntrack이 실제 전달 및 역변환을 처리합니다.","Node A veth":"출발 Pod와 노드 사이를 연결하는 가상 Ethernet 인터페이스입니다. Pod 패킷이 호스트 커널 데이터 경로로 들어갑니다.","Node B veth":"목적 노드의 호스트와 목적 Pod의 네트워크 namespace를 연결하는 가상 Ethernet 인터페이스입니다.","VXLAN A":"출발 노드의 VXLAN 인터페이스와 커널 캡슐화 기능입니다. 내부 프레임을 외부 UDP/IP 헤더로 감싸 원격 노드에 전달합니다.","VXLAN B":"목적 노드의 VXLAN 인터페이스와 커널 역캡슐화 기능입니다. 외부 헤더를 제거해 내부 프레임을 목적 Pod 경로로 전달합니다.","Taint eviction ctrl":"Node의 NoExecute taint와 Pod toleration 조건에 따라 Pod 삭제를 처리합니다. 물리 노드의 프로세스 종료를 보장하는 것은 아닙니다.","Eviction / PDB":"Eviction API는 Pod의 자발적 퇴거를 처리합니다. PDB는 허용되는 동시 퇴거를 제한하며 물리 장애나 모든 직접 삭제를 막지는 못합니다.","Restore tooling":"etcdutl 등의 복구 도구는 검증된 snapshot으로 새 데이터 디렉터리와 멤버십을 준비합니다. API 연결과 revision 처리는 별도입니다.","Recovered etcd":"검증한 snapshot으로 복구된 etcd 멤버 집합입니다. 기존 멤버와 충돌하지 않도록 격리하고 멤버 상태 및 API 연결을 검증합니다.","Pod A":"출발 노드의 예시 Pod입니다. Pod IP와 TCP 연결을 사용해 목적 Pod 또는 Service에 요청을 보냅니다.","Pod B":"목적 노드의 예시 Pod입니다. 독립 Pod IP와 실행 상태를 가지며 노드 데이터 경로로 요청을 받습니다."},actorAliases={"Runtime":"ct","Controller":"cm","Controller B":"cm","API Pod":"app","Web Pod":"web","DNS":"extdns","Edge Firewall":"edgefw","WK-04 kernel":"ingressnode","Java API":"app","Backup store":"backup","Workload ctrl":"cm","App":"app","HPA ctrl":"C3-15_calc"};
const routes=[
 {name:'관리 API 연결',text:'운영자와 kubelet 등 관리 클라이언트는 API LB 또는 구성된 관리 접점의 TCP 6443으로 연결합니다. API LB는 정상 API Server로 전달합니다.',ids:['C2-02','DYN-03']},
 {name:'etcd 멤버 간 합의',text:'Control Plane의 세 etcd 멤버가 피어 연결(기준 포트 2380)로 Raft 로그를 복제합니다. 두 멤버의 정상 통신 등 과반수 조건이 필요합니다.',ids:['AUX-11','DYN-16']},
 {name:'클라이언트 서비스 진입',text:'기준 클라이언트 경로: 203.0.113.10:443 → 10.10.1.10:443 → 10.10.20.14:30443 → 10.244.4.20:8443. 외부 방화벽에서 DNAT하고 외부 L4 LB가 WK-04 NodePort를 선택합니다. 커널이 Gateway Pod로 변환합니다. MetalLB 미사용.',ids:['DEP-13','DYN-10','C2-06']},
 {name:'Worker의 관리 경로',text:'각 Worker kubelet과 시스템 에이전트가 설정된 관리 API 접점을 사용하여 상태를 관측하거나 보고합니다. 실제 연결은 노드망에서 이루어집니다.',ids:['C2-02','C3-06']},
 {name:'노드 간 Pod 네트워크',text:'예시에서 다른 노드의 Web Pod와 API Pod는 Calico의 구성된 데이터 경로를 통해 통신합니다. Service VIP는 논리적 주소이며 VXLAN 터널은 노드 IP를 사용합니다.',ids:['DYN-09','DYN-11','AUX-09']},
 {name:'업무 데이터 저장',text:'Java API가 PostgreSQL로 SQL 연결을 사용합니다. PostgreSQL의 파일 I/O는 노드에서 준비된 영속 볼륨을 사용합니다. 이 DB는 단일 인스턴스 예시이며 HA가 보장되지 않습니다.',ids:['C2-06','DYN-12','AUX-07']},
 {name:'PostgreSQL 영속 볼륨 경로',text:'WK-05의 DB 프로세스가 마운트된 경로에서 파일 I/O를 수행합니다. CSI Node Plugin은 볼륨 사용 준비를 담당하고 실제 읽기·쓰기는 Linux의 파일시스템 및 저장소 연결 경로가 수행합니다.',ids:['C2-05','DYN-12','AUX-07']}
];
const deployNotes={
 'systemd / Linux':['Linux 호스트의 서비스 관리자(systemd)와 OS 커널입니다. 쿠버네티스 없는 일반 서버에서는 systemd가 웹·API·DB 프로세스의 시작과 자동 재시작을 직접 맡으며, 쿠버네티스 노드에서는 kubelet과 containerd를 systemd 데몬으로 실행합니다.','노드가 NotReady가 되었을 때 호스트 SSH에서 systemctl status kubelet으로 가장 먼저 점검하는 계층이 바로 systemd입니다.'],
 'Local disk: DB data':['서버 본체에 직접 연결된 로컬 디스크(/var/lib/postgresql 등)입니다. 속도는 빠르지만 이 서버가 고장 나거나 컨테이너가 다른 노드로 옮겨 가면 기존 데이터에 접근할 수 없습니다.','쿠버네티스에서는 Pod 수명과 데이터 수명을 분리하기 위해 외부 Storage backend(PV/PVC)를 연결해 씁니다.'],
 'Persistent volume':['컨테이너 내부 파일시스템은 컨테이너 삭제 시 사라지므로, DB 데이터처럼 보존해야 할 파일만 호스트 또는 외부 영속 볼륨에 마운트해 컨테이너 수명과 분리합니다.','쿠버네티스에서는 이를 PVC·PV·StorageClass API로 표준화해 Pod가 재시작·재배치되어도 같은 데이터를 이어 씁니다.'],
 'gpu-system: device plugin*':['GPU 같은 특수 하드웨어를 노드의 확장 자원(nvidia.com/gpu)으로 kubelet에 등록하는 선택적 Device Plugin DaemonSet 예시입니다.','CKA 기본 시험 범위에서는 필수가 아니며, 노드별 하드웨어 연동도 DaemonSet 형태로 배포된다는 참고 예시로 이해하면 충분합니다.']
};
renderDetail=function(){
 if(window.study&&view.id==='SYS'){study.contextDetail();return;}
 if(window.study&&serverView(view.id)&&!selected){
  $('detail-content').innerHTML=serverLesson.detail()+labPanel('DEP-01')+docsKwBox(view.id)+relatedClean(['DEP-03','C2-03'])+sources({...view,refs:'R02 R49 R90 R96 R97 R05'})+seqPager(view.id);
  return;
 }
 let v=view,d=selected,h='',ids=[...(v.related||[]),...(continuation[v.id]||[])];
 if(!d){ids=[...ids,...Object.keys(M.atlas.meta).filter(id=>parentMap[id]===v.id)];
  if(v.id==='C3-13')ids.push('DYN-08','DYN-09');
  if(v.id==='ABS-02')ids.unshift('C2-01');
  const lesson=M.atlas.maps[v.id];
  const nextCase={'AUX-04':'DYN-07','DYN-07':'AUX-27','AUX-27':'DYN-13','DYN-13':'AUX-04'}[v.id];
  if(nextCase)ids=ids.filter(i=>i!==nextCase);
  const heading=lesson?'핵심 원리':v.title;
  const body=v.id==='C1-01'?'<p class="v3-explanation">'+esc(v.summary)+'</p><button data-network-map>외부 네트워크 상세도</button><details><summary>외부 연결 심화</summary>'+overview(v)+'</details>':lesson?'<p class="v3-explanation">'+esc(v.summary)+'</p>'+(window.learning?.lesson(v)||'')+conceptCheckBox(v.id)+docsKwBox(v.id):(window.learning?.lesson(v)||'')+labPanel(v.id)+(window.study?.extra(v.id)||'')+overview(v);
  h='<span class="pill">'+esc(v.id)+'</span><h2>'+esc(heading)+'</h2>'+(!lesson&&M.atlas.meta[v.id]?'<p class="study-question">'+esc(M.atlas.meta[v.id].question)+'</p>':'')+body+relatedClean(ids)+sources(v);}
 else if(d.type==='node'){
  let e=E[d.key];h='<span class="pill">'+esc(types[e.kind]||e.kind)+'</span><h2>'+esc(e.name)+'</h2>'+elementInfo(d.key)+linkList(v,d.key)+relatedClean([...(relViews[d.key]||[]),...C[d.key].related.filter(id=>id!==e.drill)])+guide(v);
 }else if(d.type==='edge'||d.type==='step'){
  h=relationshipInfo(v,+d.key);
  if(d.type==='edge'){let [a,b]=v.edges[+d.key];h+=relatedClean([M.nav[a],M.nav[b],...(relViews[a]||[]),...(relViews[b]||[])]);}
  else h+=relatedClean(ids);
  h+=guide(v);
 }else if(d.type==='actor'){
  let p=v.participants[+d.key],k=actorAliases[p]||findEntity(p);if(p==='Admission')k='C3-01_ad';
  h='<span class="pill">동작 참여자</span><h2>'+esc(p)+'</h2>'+(actorNotes[p]?'<p class="v3-explanation">'+esc(actorNotes[p])+'</p>':k?elementInfo(k):'<p>'+esc(p)+'의 역할은 선택한 연결 관계에서 확인할 수 있습니다.</p>')+guide(v);
 }else if(d.type==='deploy'){
  let [i,j,k]=d.key.split(':'),row=v.layout[+i],label=+j<0?row[0]:row[1][+j],ks=k&&E[k]?[k]:+j<0?[]:deploymentKeys(label);
  h='<span class="pill">실행 배치 · '+esc(row[0])+'</span><h2>'+esc(k&&E[k]?eName(k):label)+'</h2>';
  if(+j<0)h+='<p>'+esc(row[2]==='cp'?'제어 프로그램과 노드 자체의 실행 환경입니다. 혼합 역할은 앱도 실행할 수 있습니다.':'프로그램이 실행되는 물리 또는 가상 환경입니다.')+'</p><div class="v3-link-list">'+row[1].map((item,n)=>'<button data-deploy-select="'+i+':'+n+'">'+esc(item)+'</button>').join('')+'</div>';
  else if(ks.length)h+=ks.map((k,n)=>(ks.length>1?'<h3>'+esc(eName(k))+'</h3>':'')+elementInfo(k,row[0])).join('');
  else if(deployNotes[label])h+='<p class="v3-explanation">'+esc(deployNotes[label][0])+'</p><p class="v3-location"><b>실행 위치 / 소속</b> '+esc(row[0])+'</p><p class="v3-contrast"><b>구분할 점</b> '+esc(deployNotes[label][1])+'</p>';
  else h+='<p>'+esc(label)+'은 '+esc(row[0])+'에 속하는 예시 구성입니다.</p>';
  h+=relatedClean(['C2-01','C2-03',...ks.flatMap(k=>[M.nav[k],...(relViews[k]||[])])])+guide(v);
 }else if(d.type==='route'&&v.id==='DEP-09'&&routes[+d.key]){
  let r=routes[+d.key];h='<span class="pill">실행 배치의 연결 경로</span><h2>'+esc(r.name)+'</h2><p>'+esc(r.text)+'</p>'+relatedClean(r.ids)+guide(v);
 }else h='<h2>인프라 연결</h2><p>'+esc(v.extra||v.summary)+'</p>'+guide(v);
 $('detail-content').innerHTML=h+(d?labPanel(v.id):'')+seqPager(v.id);
 window.learning?.paint();
};
const NS='http://www.w3.org/2000/svg';
function textFit(t,width){
 // Keep Korean labels within the existing topology; native SVG textLength is used only for small overflow.
 let n=t.getComputedTextLength();if(n>width&&width>20){t.setAttribute('textLength',String(width));t.setAttribute('lengthAdjust','spacingAndGlyphs');}
}
function localizeGraph(){
 const svg=world.querySelector('svg');
 svg.querySelectorAll('[data-node]').forEach(g=>{
  let k=g.dataset.node,e=E[k],ts=[...g.querySelectorAll('text')].filter(t=>!t.closest('g[aria-hidden]')&&t.textContent!=='+');if(!e||!ts.length)return;
  const geom=g.querySelector('rect,path,polygon,ellipse');let w=geom?geom.getBBox().width-14:160;
  ts[0].setAttribute('font-weight','700');let category=ts.find(t=>/^\[.*\]$/.test(t.textContent));if(category){category.textContent=types[e.kind]||e.kind;category.setAttribute('fill','#526579');textFit(category,w);}
  const description=category?ts.slice(ts.indexOf(category)+1):ts.slice(1);
  if(short[k]&&description.length){description[0].textContent=short[k];description.slice(1).forEach(t=>t.textContent='');textFit(description[0],w);}
  else if(short[k]&&category){category.textContent=short[k];textFit(category,w);}
  // Object is represented by a folded-corner symbol, internal functions by their enclosing boundary.
  if(e.kind==='API object'&&geom){let b=geom.getBBox(),p=document.createElementNS(NS,'path');p.setAttribute('d','M'+(b.x+b.width-15)+' '+(b.y+1)+' v13 h13');p.setAttribute('stroke','#8055a8');p.setAttribute('fill','none');p.setAttribute('pointer-events','none');g.append(p);}
  g.setAttribute('aria-label',e.name+' · '+(types[e.kind]||e.kind)+' · '+(short[k]||e.ko));
 });
 svg.querySelectorAll('[data-edge]').forEach(g=>{
  let r=rel(view,+g.dataset.edge);if(!r)return;let ts=[...g.querySelectorAll('text')];if(ts.length){let widths=ts.map(t=>t.getComputedTextLength());let max=Math.max(58,...widths);ts[0].textContent=r.labelKo;ts.slice(1).forEach(t=>t.textContent='');ts[0].setAttribute('fill','#243a50');textFit(ts[0],max+15);}
  const color=palette[r.kindCode]||'#53697d';g.querySelectorAll('path:not(.hit),line:not(.hit)').forEach(p=>{p.setAttribute('stroke',color);if(['O','L','P'].includes(r.kindCode))p.setAttribute('stroke-dasharray','5 3');else p.removeAttribute('stroke-dasharray')});g.querySelectorAll('polygon').forEach(p=>{p.setAttribute('stroke',color);p.setAttribute('fill',color)});
  g.setAttribute('aria-label',r.labelKo+' · '+r.kind+' · '+eName(r.source)+' → '+eName(r.target));
 });
}
function deploymentSvg(v){
 // Explicit instance identity in the 8-node reference topology. No extra deployment view.
 const W=1320,H=920,blocks=[],out=['<svg xmlns="'+NS+'" viewBox="0 0 '+W+' '+H+'" class="v3-deployment"><rect width="100%" height="100%" fill="white"/><defs><marker id="dep-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="context-stroke"/></marker></defs>'];
 const rect=(x,y,w,h,fill,stroke,rx=6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'"/>';
 const txt=(x,y,s,n=14,b=false,anchor='middle')=>'<text x="'+x+'" y="'+y+'" font-family="Arial, sans-serif" font-size="'+n+'" font-weight="'+(b?'bold':'normal')+'" text-anchor="'+anchor+'" fill="#172e45">'+esc(s)+'</text>';
 const route=(i,d,c,label,x,y,dash=false)=>'<g data-route="'+i+'"><title>'+esc(routes[i].name)+'</title><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2.5" '+(dash?'stroke-dasharray="6 4"':'')+' marker-end="url(#dep-arrow)"/><path d="'+d+'" fill="none" stroke="transparent" stroke-width="17"/>'+txt(x,y,label,12,true)+'</g>';
 out.push(rect(16,8,1288,49,'#f5f8fc','#c5d2e2'),txt(660,27,'kubeadm · stacked etcd · Calico VXLAN · iptables',16,true),txt(660,44,'3 Control Plane + 5 Worker · 예시 배치 (DB와 Gateway는 단일 인스턴스)',12));
 out.push(rect(42,70,330,44,'#e3f1fc','#235fa4'),txt(207,88,'관리 API LB 10.10.10.10:6443',15,true),txt(207,105,'운영자·노드 관리 프로그램',11));
 out.push(rect(948,70,330,44,'#e0f3ef','#168575'),txt(1113,88,'외부 L4 LB 10.10.1.10:443',15,true),txt(1113,105,'공인 203.0.113.10 → Firewall DNAT → LB',11));
 out.push(rect(18,142,1284,282,'#f4f7fc','#9bb1c3'),txt(35,161,'Control Plane · 공통 클러스터 상태 관리',15,true,'start'));
 out.push(rect(18,466,1284,336,'#f2f9f7','#9abbb1'),txt(35,488,'Worker pool · 클라이언트 프로그램 실행',15,true,'start'));
 const node=(i,x,y,w,h)=>{
  let [name,items,kind]=v.layout[i],cp=kind==='cp';
  let s=rect(x,y,w,h,'#fff',cp?'#235fa4':'#168575')+'<g data-deploy="'+i+':-1">'+rect(x+5,y+5,w-10,28,cp?'#e3f1fc':'#e0f3ef','#b3c6d7')+txt(x+w/2,y+24,name,15,true)+'</g>';
  let yy=y+40;
  for(const [j,item] of items.entries()){
   const ks=deploymentKeys(item);if(!ks.length){s+='<g data-deploy="'+i+':'+j+'">'+rect(x+6,yy,w-12,19,'#f5f8fc','#dce4ee',3)+txt(x+w/2,yy+13,item.includes('static Pods')?'kube-system · Static Pod':item,10)+'</g>';yy+=22;continue;}
   let ww=(w-16-(ks.length-1)*4)/ks.length;
   for(let n=0;n<ks.length;n++){let k=ks[n],xx=x+8+n*(ww+4),label={api:'API Server',cm:'Controller Mgr',sched:'Scheduler',kl:'kubelet',ct:'containerd',felix:'calico-node',proxy:'kube-proxy',csic:'CSI Controller',csin:'CSI Node',gwc:'Gateway Ctrl',gwd:'Gateway Proxy',app:'Java API',pg:'PostgreSQL',web:'Nginx',dns:'CoreDNS'}[k]||eName(k);s+='<g data-deploy="'+i+':'+j+':'+k+'">'+rect(xx,yy,ww,24,['kl','ct'].includes(k)?'#edf1f5':k==='etcd'||k==='pg'?'#fbefd9':cp?'#e3f1fc':'#e0f3ef','#b6c9d7',3)+txt(xx+ww/2,yy+16,label,Math.min(12,(ww-8)/Math.max(5,label.length)*1.6),true)+'</g>';}
   yy+=28;
  }
  return s;
 };
 // Dedicated routing lanes avoid lines pretending to pass through unrelated programs.
 out.push(route(0,'M207 114 V130 H228 V172 M207 130 H660 V172 M660 130 H1092 V172','#235fa4','관리 연결',436,126));
 out.push(route(1,'M228 411 V436 H1092 V411 M660 411 V436','#9b6522','etcd 피어 합의 (TCP 2380)',660,453,true));
 out.push(route(2,'M1113 114 H1310 V459 H914 V501','#168575','WK-04 10.10.20.14:30443 → Pod :8443',1100,454));
 out.push(route(3,'M142 501 V460 H21 V130 H207','#235fa4','노드 관리 경로 (대표)',170,454,true));
 out.push(route(4,'M394 762 V816 H910 V762 M650 762 V816','#168575','노드망 · Pod 간 통신 (대표 경로)',650,838,true));
 out.push(route(5,'M914 768 V782 H1168 V768','#9b6522','SQL :5432',1045,796));
 out.push(rect(1020,864,284,38,'#fbefd9','#9b6522'),txt(1162,887,'Storage backend · 영속 볼륨',13,true));
 out.push('<g data-route="6"><path d="M1168 768 V864" fill="none" stroke="#9b6522" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#dep-arrow)"/><path d="M1168 768 V864" fill="none" stroke="transparent" stroke-width="17"/>'+txt(1240,848,'파일 / 볼륨 I/O',11,true)+'</g>');
 for(let i=0;i<3;i++)out.push(node(i,30+i*430,172,400,238));
 for(let i=0;i<5;i++)out.push(node(i+3,30+i*254,501,244,267));
 out.push('</svg>');return out.join('');
}
// Generate a lifeline for each real participant. Narrow canvases show the active exchange.
const picker=$('c4-links');
function measureDiagram(){
 const vb=world.querySelector('svg').viewBox.baseVal;
 size={w:vb.width,h:vb.height};fit();
}
picker.addEventListener('change',()=>{
 const value=picker.value;
 AtlasC4.update({overview:value==='map'});
 select(value===''||value==='map'?null:{type:'edge',key:value},false);
 picker.value=value;
 measureDiagram();
});
renderDiagram=function(){
 const supported=AtlasC4.supports(view);
 document.body.classList.toggle('engined',supported);
 picker.hidden=!supported||view.typ==='sequence'||view.id==='SYS';
 if(supported){
  const items=Object.fromEntries((view.nodes||[]).map(k=>{
   const e=E[k];
   return [k,{name:e.name,desc:short[k]||e.ko,kind:types[e.kind]||e.kind,drill:!!e.drill&&e.drill!==view.id}];
  }));
  if(!picker.hidden){
   picker.replaceChildren(new Option((canvas.clientWidth<520?'대표 관계':'전체 구조')+' · 연결 관계 '+view.edges.length+'개 살펴보기',''),
    ...(canvas.clientWidth<520?[new Option('전체 구조 보기','map')]:[]),
    ...view.edges.map(([a,b,label],i)=>new Option((i+1)+'. '+items[a].name+' → '+items[b].name+' · '+(rel(view,i)?.labelKo||label),String(i))));
  }
  AtlasC4.mount(world,{v:view,items,relations:R[view.id]||[],compact:canvas.clientWidth<520});
  mini=null;$('minimap').replaceChildren();measureDiagram();return;
 }
 AtlasC4.release();
 let old=view.svg,custom=view.id==='DEP-09';if(custom)view.svg=deploymentSvg(view);
 if(view.compactSvg && canvas.clientWidth<520)view.svg=view.compactSvg;
 try{B.diagram()}finally{view.svg=old}
 if(view.typ==='graph'&&!view.contextLayout)localizeGraph();
 const svg=world.querySelector('svg');svg.querySelectorAll('[data-deploy]').forEach(g=>{let [i,j,k]=g.dataset.deploy.split(':'),row=view.layout[+i];g.setAttribute('aria-label',row[0]+' · '+(k?eName(k):+j<0?'노드':row[1][+j]));});
 // Detailed deployment views can pan across a wide cluster.
 if(innerWidth>720&&pos.z<.86&&!view.contextLayout&&view.typ==='deployment'){pos.z=.86;pos.x=Math.max(12,(canvas.clientWidth-size.w*pos.z)/2);pos.y=Math.max(16,(canvas.clientHeight-size.h*pos.z)/2);transform();}
 $('legend').textContent=view.typ==='graph'?'실선: 동작·통신　점선: 관측·설정·논리·의존　선 선택: 상세 의미':view.typ==='sequence'?'번호 순서: 대표적인 인과관계 (실제는 비동기)':'노드와 내부 항목을 선택해 실행 위치 확인';
};
let navIndex=0,navMax=0;
renderHeader=function(){
 B.header();const c=ancestors(view.id);
 $('crumb').innerHTML=c.filter(id=>id!==view.id).map(id=>'<button type="button" data-go="'+id+'">'+esc(titleFor(id))+'</button> › ').join('')+'<strong>'+esc(view.id==='ABS-00'?'웹 앱로 배우는 쿠버네티스':view.id)+'</strong>';
 const seqIdx=chapters.indexOf(chapterId(window.study?.anchor||view.id));
 $('scope').textContent=(seqIdx>=0?(seqIdx+1)+' / '+chapters.length+' · ':'')+({ABS:'개념 지도',C1:'전체 시스템',C2:'실행 프로그램',C3:'내부 기능',DEP:'실제 배치',DYN:'동작 흐름',AUX:'보조 개념',SL:'전체 인프라'})[view.id.split('-')[0]]+' · '+view.id;
 $('subtitle').textContent=M.chapters[chapterId(view.id)]?.question||'';$('subtitle').hidden=!$('subtitle').textContent;
 document.querySelector('.layerbar').hidden=false;$('layers').hidden=true;
 const mcta=$('mobile-read-cta');
 if(mcta){mcta.textContent='해설 읽기'+(seqIdx>=0?' ('+(seqIdx+1)+'/'+chapters.length+')':'')+' ↑';}
 if(window.study)study.header();
 syncHistoryButtons();
};
const stateRows={
 'DYN-01':['인증서·Static Pod 매니페스트 준비','kubelet이 로컬 목표 상태 읽음','CRI 실행 요청','제어용 컨테이너 시작','API Server와 etcd 연결','제어 기능 준비 확인','초기 객체 및 Add-on 설정 적용'],
 'DYN-02':['접점·CA 신뢰 확인','kubelet 부트스트랩 설정','인증서 요청 생성','조건 충족 시 승인·서명','클라이언트 인증서 확보','Node 등록·Lease 갱신','런타임·네트워크 준비 확인','Node 상태 보고'],
 'DYN-03':['변경 요청 접수','신원·권한 확인','변경 정책 평가','허용 시 저장 진행','객체 상태 기록','저장 결과 반환','관리 API 응답 완료 ≠ 앱 실행','제어 루프가 변경 관측'],
 'DYN-04':['Deployment 목표 3 · RS 0 · Pod 0','목표와 기존 RS 비교','RS 목표 3 · Pod 0','RS 목표와 Pod 수 비교','Pod 객체 3 · 미배정','배치 후보 평가','예시: Pod 3개 배정 · 실제 실행 별도'],
 'DYN-05':['Pod 미배정 · 노드 정보 읽음','Request/정책 평가','적격 후보와 점수','후속 배정 조건 준비','spec.nodeName 기록','해당 노드 실행 준비'],
 'DYN-06':['배정 완료 · Sandbox 준비','일반 Pod 네트워크 구성','Pod IP·인터페이스 준비','이미지 존재 및 정책 확인','이미지 콘텐츠 확보','컨테이너 생성·시작 요청','프로세스 실행','런타임 태스크 상태 관측','Pod 상태 보고 · Ready는 별도'],
 'DYN-07':['컨테이너 실행 · 준비 여부 검사','준비 검사 결과','Pod Ready 조건 변경','Service와 Pod 상태 관측','EndpointSlice 조건 반영','전달 구현이 변경 관측','규칙 반영 · 새 연결 대상 가능'],
 'DYN-08':['DNS 이름 질의 생성','DNS Pod에 도달','API 정보는 백그라운드에서 갱신','이름·캐시 조회','외부 이름일 때만 상위 DNS','DNS 응답 생성','주소 획득 · 실제 연결은 다음'],
 'DYN-09':['Service/EndpointSlice 상태 읽음','커널 규칙 구성','목적지 10.96.0.100:8080','목적지 → 선택된 Pod IP:8080','백엔드 Pod로 TCP 전달','백엔드 응답','conntrack 역변환 후 응답'],
 'DYN-10':["DNS: lab.example.test","A → 203.0.113.10","TCP/TLS → 공인 IP:443","DNAT → 10.10.1.10:443","LB → 10.10.20.14:30443","DNAT → 10.244.4.20:8443","TLS 종료 → Web Service","/api → API Service :8080","SQL 트랜잭션 :5432","DB 커밋 결과","HTTP 201","HTTP 응답","TLS 응답 패킷","NodePort 연결 응답","LB 응답","공인 IP:443 → 클라이언트"],
 'DYN-11':['내부 Pod 패킷 생성','목적지 원격 노드 선택','외부 UDP/IP에 내부 프레임 캡슐화','목적 노드에서 터널 해제','목적 Pod IP로 전달','역방향 응답'],
 'DYN-12':['PVC 조건 확인 · WFFC는 배치 연계','토폴로지에 맞춘 볼륨 생성 요청','볼륨 식별자 확보','PV/PVC 연결 · 마운트 별도','필요할 때 노드 연결 대상 관측','노드 연결 요청','연결 상태 반영','kubelet이 볼륨 사용 준비','지원 시 공용 경로 준비','Pod 대상 경로 게시'],
 'DYN-13':['구/신 목표 3/0 · v2 템플릿으로 변경','구/신 3/0 · 롤아웃 조정 시작','구/신 3/1 · 새 RS 목표 증가','구/신 3/1 · 새 Pod 객체 생성','구/신 3/1 · 배정된 Pod 실행 준비','구/신 3/1 · Ready 관측','구/신 3/1 · Available 평가','구/신 2/1 · 기존 RS 목표 감소','구/신 2/1 · 기존 Pod 종료 진행 (반복하여 0/3 수렴)'],
 'DYN-14':['기존 Pod 삭제 요청','기존 실행 종료 진행','목표 수 부족 관측','새 UID의 대체 Pod 생성','새 노드 배정','새 컨테이너 실행 준비','대체 상태 보고'],
 'DYN-15':['정상 Lease 갱신','갱신 중단 · 즉시 판정 아님','감지 조건 충족','Node 상태와 taint 변경','퇴거 정책·시간 평가','조건 충족 Pod 삭제 요청','복제 수 부족에 따라 대체 객체 생성','정상 노드에 새 Pod 배정'],
 'DYN-16':['CP A 장애 · 2멤버 정상 가정','정상 API 인스턴스 접점','정상 etcd 요청','필요 시 리더 선출·복제','정상 2/3 과반수','상태 변경 결과 반환','제어 프로그램 리더 상태 갱신','독립 제어 루프 재개'],
 'DYN-17':['자원 메트릭 수집','최근 샘플 보관','현재 scale과 목표 읽기','메트릭 API 요청','측정값 확보','목표 수·정책 평가','목표 replica 수 변경','Controller가 실제 객체 수 조정'],
 'DYN-18':['노드 신규 배치 제한','Eviction 요청','PDB 조건 평가','허용 또는 거절','허용 시 Pod 삭제 표시','대체 객체 생성','적격 노드 배정'],
 'DYN-19':['삭제·유예 기간 설정','kubelet이 종료 상태 관측','EndpointSlice 종료 조건','독립 제어 루프 관측','설정 시 preStop','CRI 종료 요청','프로세스 종료 신호','필요 시 강제 종료','상태 보고·정리'],
 'DYN-20':['스냅샷 요청','스냅샷 데이터 확보','별도 보관·검증','안전한 복구 환경 격리','검증된 데이터 읽기','복구 멤버십 구성','API 접점 재연결 준비','복구 상태 조회']
};
const stateStrip=document.createElement('div');stateStrip.id='v3-state';stateStrip.hidden=true;$('player').before(stateStrip);
function renderState(){
 stateStrip.hidden=view.typ!=='sequence';if(view.typ!=='sequence')return;
 let row=stateRows[view.id]?.[step],r=rel(view,step);stateStrip.innerHTML='<b>현재 상태</b> <span>'+esc(row||r?.labelKo||'')+'</span>';
}
const baseSetStep=B.step;
results=function(q){
 let s=q.toLowerCase().trim();if(!s){$('results').innerHTML='<h3>추천 시작점</h3><button class="result" data-cka="DYN-03"><b>CKA 첫 실습 시작</b><small>DYN-03 · 첫 배포부터 순서대로 실습하기</small></button><button class="result" data-prep-guide><b>실습 준비 · CKA 시험장 치트시트 · 학습 로드맵</b><small>4단계 로드맵, --dry-run/explain 치트시트, kind 클러스터, 정리 범위 안내</small></button><button class="result" data-diag-guide><b>CKA 트러블슈팅 진단 표</b><small>증상별 원인 좁히기 (DNS·Service·PVC·노드)</small></button>'+['DEP-01','C1-01','C2-01','AUX-03','DEP-09'].map(id=>'<button class="result" data-go="'+id+'">'+id+' · '+esc(V[id].title)+'</button>').join('');return;}
 const aliases={파드:'pod',포드:'pod',스케줄러:'scheduler',컨트롤러:'controller',노드:'node',서비스:'service',컨테이너:'container',볼륨:'volume',디플로이먼트:'deployment',네임스페이스:'namespace',쿠버네티스:'kubernetes',이티씨디:'etcd',인증서:'인증서',권한:'rbac',백업:'snapshot',스냅샷:'snapshot',복구:'restore',업그레이드:'upgrade',포트:'포트',로그:'logs',방화벽:'networkpolicy',자동확장:'hpa',용량:'pvc',스케줄링:'taint',종료:'oomkilled',리소스:'request',접속:'service',도메인:'dns',스왑:'swap',스테이트풀셋:'statefulset',정리:'cleanup',칼리코:'calico',펠릭스:'felix',큐브프록시:'kube-proxy',게이트웨이:'gateway',스토리지:'csi',네트워크플러그인:'cni',프로브:'probe',시큐리티:'securitycontext',보안컨텍스트:'securitycontext',쿼터:'resourcequota',리밋레인지:'limitrange',우선순위:'priorityclass',치트시트:'준비',로드맵:'준비',엔닷:'ndots',보안등급:'pod security admission',롤백:'helm',컨텍스트:'kubeconfig',레퍼런스그랜트:'referencegrant',확장:'hpa'};
 s=aliases[s]||s;let result=[];
 if(['준비','클러스터','kind','minikube','cleanup','정리','셸','리눅스','치트시트','로드맵','use-context','explain'].some(k=>k.includes(s)||s.includes(k))){
  result.push({score:78,html:'<button class="result" data-prep-guide><b>실습 준비 · CKA 시험장 치트시트 · 학습 로드맵</b><small>4단계 로드맵, --dry-run/explain 치트시트, kind 클러스터, 정리 범위 안내</small></button>'});
 }
 for(const lab of labs){
  if([lab.title,lab.task,lab.answer,lab.commands].some(text=>text.toLowerCase().includes(s))){
   result.push({score:lab.title.toLowerCase().includes(s)?90:35,html:'<button class="result" data-cka="'+lab.view+'"><b>'+esc(lab.title)+'</b><small>CKA 실습 · '+lab.view+'</small></button>'});
  }
 }
 for(const t of M.topics){
  if(t.name.toLowerCase().includes(s)||t.levels.some(row=>row.nodes.flat().join(' ').toLowerCase().includes(s))){
   result.push({score:110,html:'<button class="result" data-go="'+study.entry[t.key]+'"><b>'+esc(t.name)+'</b><small>학습 주제 · L1~L4</small></button>'});
  }
 }
 for(const [k,d] of termDefs){
  let kl=k.toLowerCase(),dl=d.toLowerCase(),score=kl===s?95:kl.startsWith(s)?75:kl.includes(s)?60:dl.includes(s)?22:0;
  if(score)result.push({score,html:'<button class="result" data-term-modal="'+esc(k)+'"><b>용어 · '+esc(k)+'</b><small>'+esc(d)+'</small></button>'});
 }
 if(['진단','트러블슈팅','장애','실패','pending','service','pvc'].some(k=>k.includes(s)||s.includes(k))){
  result.push({score:75,html:'<button class="result" data-diag-guide><b>CKA 트러블슈팅 진단 표</b><small>증상별 원인 좁히기 (DNS·Service·PVC·노드)</small></button>'});
 }
 for(const [k,e] of Object.entries(E)){let name=e.name.toLowerCase(),desc=(e.ko+' '+e.desc).toLowerCase(),score=name===s?100:name.startsWith(s)?80:name.includes(s)?65:desc.includes(s)?20:0;if(!score)continue;let id=M.nav[k]&&V[M.nav[k]]?.nodes?.includes(k)?M.nav[k]:matchingViews(k)[0];if(id)result.push({score,html:'<button class="result" data-find="'+id+'|'+esc(k)+'"><b>'+esc(e.name)+'</b><small>'+esc(e.ko)+' · '+id+'</small></button>'});}
 for(const v of M.views.filter(v=>!M.archivedViews?.[v.id])){let title=(v.id+' '+v.title).toLowerCase(),score=v.id.toLowerCase()===s?100:title.includes(s)?65:v.chapter.toLowerCase().includes(s)?10:0;if(score)result.push({score,html:'<button class="result" data-go="'+v.id+'"><b>'+v.id+' · '+esc(v.title)+'</b><small>다이어그램 · '+esc(v.summary)+'</small></button>'});}
 for(const v of M.views.filter(v=>!M.archivedViews?.[v.id])){for(const [i,r] of (R[v.id]||[]).entries()){if(r.label.toLowerCase().includes(s))result.push({score:30,html:'<button class="result" data-l2-find-relation="'+v.id+'|'+i+'"><b>'+esc(r.label)+'</b><small>관계 · '+v.id+' · '+esc(r.explanation)+'</small></button>'});}}
 result.sort((a,b)=>b.score-a.score);const shown=result.slice(0,60);$('results').innerHTML=shown.map(x=>x.html).join('')||'<p>일치하는 항목이 없습니다.</p>';const sc=$('search-count');if(sc)sc.textContent=shown.length?'검색 결과 '+shown.length+'건':'일치하는 검색 결과가 없습니다.';
};
function restoreHash(hash=location.hash){
 const [id,type,key,st]=hash.slice(1).split('/');if(!V[id]&&!window.study?.alias(id))return null;if(!V[id])return {id};let d=null,k='';try{k=decodeURIComponent(key||type||'')}catch{return {id}}
 const v=V[id];if(type==='node'&&v.nodes.includes(k))d={type,key:k};else if(type==='edge'&&v.edges?.[+k]&&String(+k)===k)d={type,key:k};else if(type==='step'&&v.steps?.[+k]&&String(+k)===k)d={type,key:k};else if(type==='actor'&&v.participants?.[+k])d={type,key:k};else if(type==='deploy'&&v.layout?.[+k.split(':')[0]]&&/^\d+:-?\d+(?::[\w-]+)?$/.test(k)){let [i,j,instance]=k.split(':');i=+i;j=+j;if((j===-1||v.layout[i][1][j])&&(!instance||E[instance]))d={type,key:k}}else if(type==='route'&&v.typ==='deployment'&&/^\d+$/.test(k))d={type,key:k};else if(v.nodes.includes(k))d={type:'node',key:k};
 const stepValue=d?.type==='step'?+d.key:Number(st||0);
 return {id,selected:d,step:Number.isFinite(stepValue)?stepValue:0};
}
function syncHistoryButtons(){
 $('back').disabled=!(navIndex>0||cursor>0);
 $('forward').disabled=!(navIndex<navMax||cursor<hist.length-1);
}
function buildHash(){
 if(window.chapterScenes?.hash)return chapterScenes.hash;
 const d=selected;
 return '#'+view.id+(d?'/'+d.type+'/'+encodeURIComponent(d.key):'')+(view.typ==='sequence'&&d?.type!=='step'&&d?'/'+step:'');
}
function historySnapshot(){
 return {atlas:true,chapterPath:window.chapterScenes?.hash,chapterHome:window.chapterScenes?.home,id:view.id,selected:selected?{...selected}:null,step,course:window.study?.state(),mapDomain:window.learning?.domain,scene:window.learning?.scene,trail:[...trail],tab,histIndex:cursor,navIndex};
}
function updateDocTitle(){
 const selLabel=selected?.type==='node'?' · '+eName(selected.key):selected?.type==='step'?' · '+(step+1)+'단계':'';
 document.title=view.title+selLabel+' ('+view.id+') · Kubernetes Atlas';
}
function syncHash(push=false){
 updateDocTitle();
 const hash=buildHash();
 try{
  if(push&&hash!==location.hash){
   navIndex++;navMax=navIndex;
   history.pushState(historySnapshot(),'',hash);
  }else{
   history.replaceState(historySnapshot(),'',hash);
  }
 }catch{}
 syncHistoryButtons();
}
record=function(){B.record();if(cursor>=0)Object.assign(hist[cursor],{step,tab,selected:selected?{...selected}:null});};
back=function(delta){if(cursor+delta<0||cursor+delta>=hist.length)return;record();cursor+=delta;let h=hist[cursor];go(h.id,{history:true,trail:h.trail||[],pos:h.pos,selected:h.selected,step:h.step,tab:h.tab});};
go=function(id,opts={}){
 if(window.study){
  if(!V[id]&&!study.alias(id))return;
  if(opts.drill&&view.id==='C2-01'&&id==='C3-03'&&study.anchor===view.id){chapterScenes.move('inside');return}
  chapterScenes.close();
  id=study.resolve(id,opts);
  document.body.classList.toggle('server-mode',serverView(id));
  $('server-view').hidden=!serverView(id);
 }
 if(!V[id])return;window.learning?.before(id,opts);
 canvas.hidden=false;
 B.go(id,{...opts,deferHash:true});
 if(view.typ==='sequence'){
  if(opts.selected&&opts.selected.type!=='step'){selected=opts.selected;applySelection();}
  else if(!opts.selected&&!(opts.step>0)){selected=null;applySelection();}
 }
 if(opts.tab)tab=opts.tab;
 renderDetail();
 if(!opts.fromPopstate)syncHash(!opts.history&&!opts.replace);
 else updateDocTitle();
 renderState();window.learning?.mount();if(opts.drill&&$('motion').getAttribute('aria-pressed')==='true'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)world.animate?.([{opacity:.25},{opacity:1}],{duration:220});
};
parent=function(){if(window.chapterScenes?.up()||window.study?.up())return;const id=parentMap[view.id];if(id)go(id,{parentRestore:true});};
select=function(d,show=true,opts={}){
 B.select(d,show,{...opts,deferHash:true});
 if(cursor>=0&&hist[cursor]?.id===view.id)hist[cursor].selected=selected?{...selected}:null;
 if(!opts.fromPopstate)syncHash(Boolean(show&&d&&!opts.replace));
 else updateDocTitle();
};
setStep=function(n,show=true,opts={}){
 B.step(n,show);
 if(cursor>=0&&hist[cursor]?.id===view.id)hist[cursor].step=step;
 if(!opts.deferHash)syncHash(false);
 renderState();
 if(view.typ==='sequence'){$('step-desc').textContent=rel(view,step)?.labelKo||$('step-desc').textContent;}
};
$('back').onclick=()=>{if(navIndex>0)history.back();else back(-1);};
$('forward').onclick=()=>{if(navIndex<navMax)history.forward();else back(1);};
$('parent').onclick=parent;
$('play').onclick=function(){if(view.typ!=='sequence')return;if(playing){stop();return}if($('motion').getAttribute('aria-pressed')==='false')$('motion').click();if(step===view.steps.length-1)setStep(0);$('play').textContent='Ⅱ 일시정지';playing=setInterval(()=>{if(step>=view.steps.length-1){stop();return}setStep(step+1)},5000/Number($('speed').value))};
$('speed').onchange=()=>{if(playing){stop();$('play').click()}};

function goRelatedRelation(id,i){$('modal').close();if(V[id]?.typ==='sequence'){go(id,{step:i});shell.classList.remove('hide-detail','maximized');syncPanelAria?.();}else{go(id,{selected:{type:'edge',key:String(i)}});shell.classList.remove('hide-detail','maximized');syncPanelAria?.();}}
document.addEventListener('click',e=>{let b=e.target.closest('button[data-l2-find-relation]');if(b){let [id,i]=b.dataset.l2FindRelation.split('|');goRelatedRelation(id,+i)}});

const sw=$('sidebar').querySelector('.switch');
if(sw){const fl=document.createElement('div');fl.className='cka-filter';fl.setAttribute('role','group');fl.setAttribute('aria-label','목록 필터');fl.innerHTML='<button type="button" data-nav-filter="all" class="active" aria-pressed="true">전체</button><button type="button" data-nav-filter="local" aria-pressed="false">1노드만</button>';sw.after(fl);}
const sf=$('sidebar').querySelector('.side-footer span');
if(sf){
 const db=document.createElement('button');db.id='cka-domains';db.type='button';db.title='CKA 5대 시험 영역별 진도';db.textContent='시험 진도';db.onclick=openDomainDashboard;
 const rb=document.createElement('button');rb.id='cka-reset';rb.type='button';rb.title='CKA 실습 완료 기록 초기화';rb.textContent='실습 초기화';rb.onclick=()=>{completedLabs.clear();save('cka-completed',[]);renderNav();renderDetail();setStatus('CKA 실습 완료 기록을 초기화했습니다.');};
 sf.replaceWith(db,rb);
}
const mctaBtn=document.createElement('button');mctaBtn.id='mobile-read-cta';mctaBtn.type='button';mctaBtn.className='mobile-read-cta';mctaBtn.textContent='해설 읽기 ↑';mctaBtn.onclick=()=>{shell.classList.remove('hide-detail','maximized');shell.classList.add('hide-side');syncPanelAria?.();$('detail-content').scrollTop=0;};canvas.append(mctaBtn);
$('help').onclick=()=>modal('지도 사용법','<p>학습 목차에서 순서대로 읽거나 주제별로 탐색하세요. 상단 화살표로 L1 시스템 맥락 → L2 실행 구조 → L3 내부 구성 → L4 동작 원리 순서로 이동합니다. L4 다음은 새 장의 L1입니다. 개념도와 배치도는 별도 자료입니다. 하단 이전 장·다음 장은 본문끼리 이동합니다.</p><p>휠·핀치로 확대, 드래그로 이동합니다. 항목이나 연결선을 선택하면 해설이 열립니다. + 표시 항목을 더블클릭하거나 연속 확대하면 내부 구조를 탐색합니다.</p><p>키보드 <code>[</code>(이전 페이지) · <code>]</code>(다음 페이지)로 57개 학습 순서를 책처럼 넘길 수 있습니다. 동작 도식은 재생 컨트롤이나 단계 클릭으로 확인합니다.</p>');
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||e.metaKey||e.ctrlKey)return;
 const idx=chapters.indexOf(chapterId(window.study?.anchor||view.id));if(idx<0)return;
 if(e.key===']'&&!$('course-next').disabled){e.preventDefault();$('course-next').click();return;}
 if(e.key==='['&&idx>0){e.preventDefault();go(chapters[idx-1]);}

});
const initial=restoreHash(initialAtlasHash);
if(initial){
 hist=[];cursor=-1;
 go(initial.id,{selected:initial.selected,step:initial.step,replace:true});
}else {renderNav();renderHeader();renderDiagram();applySelection();renderDetail();syncHash(false);}
renderState();
function restoreFromBrowser(st){
 const path=location.hash;
 const same=path.split('/')[0]==='#'+view.id;
 if(same&&(window.chapterScenes?.hash||path.includes('/scene/'))){
  if(Number.isInteger(st?.navIndex))navIndex=st.navIndex;
  chapterScenes.restore(path,st?.chapterHome);syncHistoryButtons();return;
 }
 if(st?.atlas&&V[st.id]){
  if(Number.isInteger(st.navIndex)){navIndex=st.navIndex;if(navIndex>navMax)navMax=navIndex;}
  if(Number.isInteger(st.histIndex)&&hist[st.histIndex]?.id===st.id)cursor=st.histIndex;
  if(st.id===view.id&&(!st.course||JSON.stringify(st.course)===JSON.stringify(window.study?.state()))){
   tab=st.tab||'overview';
   if(view.typ==='sequence'){B.step(st.step||0,false);if(st.selected&&st.selected.type!=='step')selected=st.selected;else if(!st.selected&&!(st.step>0))selected=null;applySelection();renderDetail();renderState();updateDocTitle();}
   else{select(st.selected||null,Boolean(st.selected),{fromPopstate:true});if(!st.selected&&innerWidth<=720){shell.classList.add('hide-detail');syncPanelAria?.();}}
   renderHeader();syncHistoryButtons();
   return;
  }
  const savedPos=hist[cursor]?.id===st.id?hist[cursor].pos:undefined;
  go(st.id,{history:true,course:st.course,mapDomain:st.mapDomain,scene:st.scene,fromPopstate:true,selected:st.selected||null,step:st.step||0,trail:st.trail||[],tab:st.tab||'overview',pos:savedPos});
  chapterScenes.restore(path,st.chapterHome);syncHistoryButtons();
  return;
 }
 const h=restoreHash(location.hash);
 if(h){go(h.id,{history:true,fromPopstate:true,selected:h.selected,step:h.step});chapterScenes.restore(path);syncHistoryButtons();}else go(study.start,{replace:true});
}
window.addEventListener('popstate',e=>restoreFromBrowser(e.state));
window.addEventListener('hashchange',()=>{
 const cur=buildHash();
 if(location.hash&&location.hash!==cur)restoreFromBrowser(history.state);
});
window.atlasV3={openLab,markLab,sceneHistory:syncHash,version:3,coverage:Object.values(R).reduce((n,x)=>n+x.length,0),elements:Object.keys(C).length};
})();

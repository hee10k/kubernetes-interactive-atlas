'use strict';
const initialAtlasHash=location.hash;
const initialCourse=history.state?.course;
const initialChapterHome=history.state?.chapterHome;
let lastCanvasSize=null;
const M=JSON.parse(document.getElementById('atlas-data').textContent), V=Object.fromEntries(M.views.map(v=>[v.id,v])), E=M.elements;
const $=id=>document.getElementById(id), shell=document.querySelector('.shell'), canvas=$('canvas'), world=$('world');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const readStore=(k,d)=>{try{return JSON.parse(localStorage.getItem('atlas-'+k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('atlas-'+k,JSON.stringify(v))}catch{}};
let read=new Set(readStore('read',[])), marks=new Set(readStore('marks',[])), mode='part', selected=null, view=V[M.order[0]]||V['C1-01'], pos={x:0,y:0,z:1}, size={w:1,h:1}, fitScale=1, trail=[], hist=[], cursor=-1, playing=null, step=0, tab='overview', mini=null, lastTransition=0, wheelIntent={key:null,n:0}, dark=readStore('dark',false), pendingResize=null, lastModalTrigger=null;
// The two execution modes share a chapter but keep independent URLs and stars.
const serverView=id=>id==='DEP-01'||id==='DEP-02';
const chapterId=id=>serverView(id)?'DEP-01':id;
const chapters=Object.keys(M.course);
const isRead=id=>read.has(chapterId(id))||(serverView(id)&&read.has('DEP-02'));
function setRead(id,value){
 if(value)read.add(chapterId(id));
 else{read.delete(chapterId(id));if(serverView(id))read.delete('DEP-02')}
 save('read',[...read]);
}
const chapterTitle=id=>serverView(id)?M.course['DEP-01'].title:V[id]?.title||id;
function syncPanelAria(){const mob=innerWidth<=720,max=shell.classList.contains('maximized'),sideOpen=!max&&!shell.classList.contains('hide-side'),detOpen=!max&&!shell.classList.contains('hide-detail');$('menu')?.setAttribute('aria-expanded',String(sideOpen));$('detail-toggle')?.setAttribute('aria-expanded',String(detOpen));$('maximize')?.setAttribute('aria-pressed',String(max));const scrim=$('mobile-scrim');if(scrim)scrim.hidden=!(mob&&sideOpen);}
const attrs=['node','edge','step','actor','deploy','route']; const selector=attrs.map(a=>'[data-'+a+']').join(',');
const categories={'C1':'C1 · 서비스와 실행 환경','SL':'전체 인프라','C2':'C2 · 실행 프로그램','C3':'C3 · 내부 컴포넌트','DEP':'배치 · Deployment','DYN':'동작 · Dynamic','AUX':'보조 개념'};
const kkind={'Person':'사용자','System':'소프트웨어 시스템','External system':'외부 시스템','Container':'독립 실행 프로그램','Data store':'데이터 저장소','Infrastructure':'인프라','Component / function':'내부 기능','Executable':'실행 파일','Execution environment':'실행 환경','API object':'API 객체','Field':'객체 필드','Namespace':'논리적 범위'};
const parentMap={'DEP-13':'C1-02','DEP-14':'DEP-13','DEP-15':'DEP-13','DEP-16':'DEP-13','DEP-17':'DEP-13','DEP-12':'C1-01','SL-01':'C1-01','C1-02':'C1-01','AUX-13':'DYN-13','C2-01':'C1-01','C2-06':'C1-02','C2-02':'C2-01','C2-03':'C2-01','C2-04':'C2-01','C2-05':'C2-01','C2-07':'C2-01','C3-01':'C2-02','C3-02':'C2-02','C3-03':'C2-02','C3-04':'C3-03','C3-05':'C2-02','C3-06':'C2-03','C3-07':'C2-03','C3-08':'C2-04','C3-09':'C2-04','C3-10':'C2-04','C3-11':'C2-05','C3-12':'C2-05','C3-13':'C2-04','C3-14':'C2-07','C3-15':'C3-03'};
for (const [id,meta] of Object.entries(M.atlas.meta)) parentMap[id]=meta.parent;
const relViews={nodeport:['DEP-13','DYN-10'],edgefw:['DEP-12','DEP-13','DEP-14','DEP-15'],extdns:['DEP-13','DEP-14','DEP-15','DEP-16','DEP-17'],extlb:['DEP-13','DYN-10'],lbsvc:['DEP-14','DEP-15','DEP-16'],cloudctrl:['DEP-16','DEP-17'],mlbctrl:['DEP-14','DEP-15'],mlbspeaker:['DEP-14','DEP-15'],mlbspeaker2:['DEP-14','DEP-15'],api:['DYN-03','DEP-09'],etcd:['AUX-11','DYN-16','DYN-20'],cm:['DYN-04','DYN-14','DYN-15'],sched:['DYN-05','AUX-12'],kl:['DYN-06','DYN-07','DYN-19'],ct:['DYN-06'],proxy:['DYN-09','AUX-04'],cni:['DYN-11','AUX-10'],dns:['DYN-08'],gwc:['DYN-10'],gwd:['DYN-10','C3-13'],csic:['DYN-12','AUX-07'],csin:['DYN-12','AUX-07'],metrics:['DYN-17','C3-15'],k8s:['DEP-09','C2-02','C2-03','C2-04','C2-05'],lab:['C2-06','DYN-10','DEP-09'],web:['DYN-10','DYN-09'],pg:['C2-05','DEP-11'], 'C3-03_dep':['DYN-13','AUX-03'],'C3-03_rs':['DYN-14','AUX-03'],'C3-05_filter':['AUX-12','DYN-05']};
function setStatus(s){$('status').textContent=s;}
function related(ids){return '<div class="related">'+[...new Set(ids.map(id=>M.archivedViews?.[id]||id))].filter(id=>V[id]&&id!==view.id).map(id=>`<button type="button" data-go="${id}">${id} · ${esc(V[id].title)}</button>`).join('')+'</div>'}
function inline(s){return esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1 ↗</a>')}
function md(s){return s.split(/\n\s*\n/).map(p=>{p=p.trim();if(!p)return '';if(p.startsWith('#### ')){let [h,...b]=p.split('\n');return `<h3>${esc(h.slice(5))}</h3>`+(b.length?`<p>${inline(b.join('\n'))}</p>`:'')}if(p.startsWith('```'))return `<pre>${esc(p.replace(/^```[^\n]*\n|```$/g,''))}</pre>`;return `<p>${inline(p).replace(/\n/g,'<br>')}</p>`}).join('')}
function chapterSections(v){let raw=v.chapter.replace(/^원본 지도책[^\n]*\n*/,'');let chunks=raw.split(/^#### /m);let intro=chunks.shift();let secs={intro};for(let c of chunks){let i=c.indexOf('\n');secs[c.slice(0,i).trim()]=c.slice(i+1).trim()}return secs;}
function references(v){return '<h3>공식 참고 자료</h3>'+v.refs.split(/\s+/).filter(k=>M.references[k]).map(k=>`<p class="source-note"><a href="${esc(M.references[k][1])}" target="_blank" rel="noopener">${esc(M.references[k][0])} ↗</a></p>`).join('')}
function explanation(v){let s=chapterSections(v);return md(tab==='fault'?(s['문제가 발생하면']||v.check):tab==='flow'?(s['그림의 구성과 흐름']||v.chapter)+'\n\n#### 실제 동작과 사례\n\n'+(s['실제 동작과 사례']||''):v.chapter)}
function tabs(){return '<div class="section-tabs" role="tablist">'+[['overview','전체 해설'],['flow','동작 원리'],['fault','장애 대응']].map(([k,t])=>`<button type="button" role="tab" aria-selected="${tab===k}" data-tab="${k}" class="${tab===k?'active':''}">${t}</button>`).join('')+'</div>'}
function matchingViews(k){return M.views.filter(v=>!M.archivedViews?.[v.id]&&v.nodes.includes(k)).map(v=>v.id)}
// Explain the type and direction of a selected relationship; preserve the exact source label.
const exactKo={
'Manages workloads [HTTPS]':'운영자는 HTTPS로 API Server에 객체 생성·조회·변경을 요청합니다. 클라이언트의 요청 경로와는 별개입니다.',
'Sends requests [HTTPS]':'클라이언트는 웹 앱의 HTTPS 인터페이스를 통해 리소스를 조회하고 변경합니다.',
'Orchestrates workload lifecycle':'쿠버네티스는 웹 앱 실행 환경의 배치와 복제·복구를 관리합니다. 요청 업무 자체를 처리하지 않습니다.',
'Pulls OCI images [HTTPS]':'노드 런타임이 Registry에서 필요한 OCI 이미지의 manifest와 레이어를 가져옵니다.',
'Read / write [gRPC TLS]':'API Server의 저장 계층이 TLS로 보호된 etcd gRPC API를 사용해 클러스터 객체 상태를 읽거나 기록합니다.',
'List/watch; update [HTTPS]':'Controller Manager는 API 객체를 관측하고 목표 상태와 차이가 있으면 관련 객체를 갱신합니다.',
'Watch; bind [HTTPS]':'Scheduler가 미배정 Pod 및 노드 정보를 관측하고 실행 노드를 선택한 뒤 Binding을 API에 기록합니다.',
'Watch; report [HTTPS]':'kubelet이 배정된 Pod의 목표 상태를 관측하고 Pod 및 노드 상태를 API에 보고합니다.',
'CRI [gRPC / Unix socket]':'kubelet이 로컬 CRI 소켓을 통해 containerd에 Sandbox·이미지·컨테이너 관리 요청을 보냅니다.',
'List / watch Pods and Nodes':'Scheduler는 API Server에서 Pod 및 Node 객체를 조회하고 변경 사항을 관측해 배치 판단에 사용할 정보를 유지합니다.',
'Evaluate candidates':'Filter 단계에서 Request, Taint, Affinity 등 필수 조건을 검사하고 Score 단계에서 통과한 노드의 순위를 계산합니다.',
'Feasible nodes and scores':'필수 배치 조건을 통과한 노드와 점수 평가 결과를 Scheduler에 제공해 최종 후보를 선택하도록 합니다.',
'Reserve / Permit / PreBind':'선택한 후보를 예약하고 필요한 경우 승인을 대기한 뒤 Binding에 필요한 사전 작업을 수행합니다.',
'Bind to selected Node':'선택한 노드에 Pod를 배정하는 API 요청을 수행합니다. 아직 실제 컨테이너가 실행되었다는 뜻은 아닙니다.',
'Watch assigned Pod':'해당 노드의 kubelet이 자신에게 배정된 Pod를 API로 관측한 뒤 실행 준비를 진행합니다.',
'Queue unbound Pod':'미배정 Pod를 스케줄링 대기열에 넣습니다.',
'Next Pod':'대기열에서 다음 Pod를 가져와 배치 가능 조건을 검사합니다.',
'Node snapshot':'캐시의 노드 및 기존 Pod 정보를 이용해 후보 노드의 자원과 정책 조건을 계산합니다.',
'Feasible nodes':'필수 조건을 통과한 노드만 다음 점수 평가 대상으로 넘깁니다.',
'Selected node':'점수 평가 결과에 따라 후보 노드 하나를 선택합니다.',
'Proceed / approve':'예약·승인 조건을 충족한 뒤 Binding 절차로 진행합니다.',
'Binding request':'선택된 노드에 Pod를 배정하도록 API에 요청합니다.',
'RunPodSandbox':'kubelet이 CRI 런타임에 Pod의 격리된 실행 환경을 준비하도록 요청합니다.',
'CNI ADD (non-hostNetwork)':'일반 Pod의 네트워크 인터페이스와 IP 주소, 경로 등을 CNI 구현이 설정합니다.',
'PATCH / apply object':'kubectl이 선언된 객체를 API Server에 변경 요청으로 제출합니다. 성공 응답이 곧 실행 완료를 뜻하지는 않습니다.',
'Authenticate / authorize':'API Server가 요청자의 신원 및 해당 API 동작의 권한을 확인합니다.',
'Apply Deployment':'운영자가 Deployment의 목표 상태를 API에 제출합니다.',
'Delete managed Pod':'관리되는 Pod의 삭제를 API에 요청합니다. ReplicaSet의 목표 수는 유지되므로 이후 대체 Pod가 생성될 수 있습니다.',
'Mark Node unschedulable':'노드를 cordon하여 일반 신규 Pod의 스케줄링을 제한합니다. 기존 Pod를 즉시 삭제하는 것은 아닙니다.',
'Request eviction':'Eviction API를 통해 대상 Pod의 제거를 요청합니다. PDB 등 정책에 따라 허용되지 않을 수 있습니다.',
'Check disruption budget':'자발적 중단으로 가용 Pod 수가 PDB 조건에 위배되는지 판단합니다.',
'Node failure: no renewals':'노드 장애로 kubelet이 Lease 갱신을 중단합니다. 즉각 대체 배치되는 것은 아니며 장애 감지와 퇴거 과정이 뒤따릅니다.',
'Renew Lease (before failure)':'kubelet이 노드 생존 상태를 Lease 객체 갱신으로 주기적으로 알립니다.',
'CreateVolume':'동적 공급자가 CSI Controller에 요구 용량과 접근 조건에 맞는 볼륨 생성을 요청합니다.',
'Scrape CPU / memory metrics':'Metrics Server가 kubelet에서 최근 CPU와 메모리 자원 사용량을 수집합니다.',
'Store recent samples':'수집한 최근 메트릭을 Metrics API 제공을 위해 메모리에 저장합니다.',
'Resolve lab.example.test':'브라우저가 웹 앱 도메인 이름에 대응하는 IP 주소를 DNS에 질의합니다.',
'Return service VIP':'DNS가 외부 서비스 진입점의 가상 IP를 반환합니다. 다음 HTTPS 연결은 별도의 요청입니다.',
'DNS query :53':'웹 Pod가 서비스 이름을 해석하기 위해 DNS 포트 53으로 질의를 보냅니다.',
'Watch Service / EndpointSlice':'kube-proxy가 Service 및 EndpointSlice 변경을 API로 관측하여 전달 규칙 갱신에 사용합니다.',
'Program iptables rules':'kube-proxy가 Service IP와 포트에 대응하는 커널 netfilter 규칙을 갱신합니다. 실제 클라이언트 패킷은 보통 kube-proxy 프로세스를 거치지 않습니다.',
'Inner IP packet':'Pod에서 생성한 원래 패킷이 호스트의 가상 네트워크 인터페이스로 전달됩니다.',
'Route to remote Pod':'목적지 Pod가 다른 노드에 있으므로 호스트 라우팅이 원격 Pod 경로를 선택합니다.',
'Update image v1 to v2':'Deployment Pod 템플릿의 이미지 버전을 변경합니다. Controller가 새 ReplicaSet과 기존 ReplicaSet의 복제 수를 조정합니다.',
'Observe template change':'Deployment Controller가 Pod 템플릿 변경을 관측하고 새로운 버전의 배포를 계획합니다.'};
function relationKo(label){if(exactKo[label])return exactKo[label];const l=label.toLowerCase();const rules=[[/list.*watch|watch|observe/,'API 상태 또는 변경을 관측하는 관계입니다. Watch는 클라이언트가 연결하여 변경 알림을 받는 방식이며, 직접 실행 명령을 전달하는 것과 다릅니다.'],[/binding|\bbind\b/,'선택한 대상과 객체의 연결 또는 배정 정보를 반영합니다. 스케줄링의 Binding은 실행 노드를 API에 기록하는 작업이며 컨테이너 실행 자체가 아닙니다.'],[/replicat|raft|quorum|commit/,'상태 또는 로그를 복제하고 합의·커밋 조건을 충족하는 과정입니다. 정확한 보장 범위는 해당 구성 요소의 프로토콜을 확인합니다.'],[/dns|resolv|query.*53/,'이름 조회 요청 또는 그 응답을 전달합니다. DNS 조회와 이후 서비스 접속은 서로 다른 동작입니다.'],[/dnat|netfilter|iptables|conntrack/,'Service 주소 또는 패킷의 전달 경로에 적용할 커널 규칙·주소 변환과 관련된 관계입니다.'],[/vxlan|encapsul|packet|frame|veth/,'네트워크 패킷 또는 프레임을 다음 인터페이스나 노드로 전달하는 데이터 경로입니다.'],[/mount|publishvolume|stagevolume|attach|volume|pvc/,'볼륨의 공급·연결·마운트 또는 관련 객체 상태를 처리합니다. 실제 작업은 저장소 종류 및 CSI 드라이버에 따라 달라집니다.'],[/pull.*image|image|registry|blob/,'컨테이너 이미지 또는 이미지 콘텐츠를 공급·관리하는 관계입니다.'],[/probe|readiness|health/,'실행 상태나 서비스 준비 상태를 확인하고 관측 결과를 반영합니다.'],[/metric|scrape|cpu|memory/,'관측한 자원 또는 성능 데이터를 수집·조회하거나 계산에 사용합니다.'],[/lease|heartbeat/,'노드의 생존 상태 또는 리더 선출 등에 사용하는 Lease 상태와 관련된 동작입니다.'],[/scale|replica|reconcil/,'원하는 복제 수나 상태에 맞추어 관련 API 객체를 조정합니다.'],[/auth|permission|identity|oidc/,'신원 확인 또는 권한·접근 정책 확인에 관련된 관계입니다.'],[/sql|reads.*writes|db/,'데이터 조회·저장에 관련된 통신입니다. 업무 데이터와 클러스터 상태는 구분합니다.'],[/backup|snapshot|restore/,'복구에 사용할 상태 사본을 생성하거나 복원하는 관계입니다.'],[/cri|sandbox|runtime|container/,'노드의 실행 환경을 준비하거나 컨테이너의 생명주기를 관리하는 관계입니다.'],[/cni|ipam|route|policy/,'네트워크 설정·경로·정책을 구성하거나 반영하는 관계입니다.'],[/http|tls|proxy|forward/,'표시된 프로토콜 또는 전달 방식으로 요청·응답을 주고받는 관계입니다.'],[/create|delete|update|patch|apply|status|write/,'대상에 표시된 상태를 생성·변경·삭제하거나 관측 결과를 기록하는 동작입니다.'],[/select|filter|score|candidate|eligible/,'후보의 조건을 비교하고 선택하거나 순위를 평가하는 관계입니다.'],[/owns|owner|reference|selector|matches|scope/,'API 객체의 소유·참조·선택 또는 범위를 나타내는 논리 관계이며, 반드시 네트워크 통신을 의미하지는 않습니다.']];return rules.find(([r])=>r.test(l))?.[1]||'그림에 표시된 기능 또는 논리적 관계입니다. 아래 원본 관계 명칭과 해당 장의 흐름을 함께 읽어 구체적인 의미를 확인할 수 있습니다.'}
function sourceContext(v,d){if(!d)return '';let secs=chapterSections(v),flow=secs['그림의 구성과 흐름']||v.summary;let terms=[];if(d.type==='node')terms=[E[d.key].name,E[d.key].desc];if(d.type==='edge'){let [a,b,l]=v.edges[+d.key];terms=[E[a].name,E[b].name,l]}if(d.type==='step'){let [a,b,l]=v.steps[+d.key];terms=[v.participants[+a],v.participants[+b],l]}if(d.type==='actor')terms=[v.participants[+d.key]];if(d.type==='deploy'){let [i,j]=d.key.split(':').map(Number);terms=[j<0?v.layout[i][0]:v.layout[i][1][j]]}let tokens=[...new Set(terms.flatMap(t=>String(t).toLowerCase().match(/[a-z][a-z0-9-]{2,}/g)||[]))].filter(t=>!['api','the','and','state','pod','node','from','with','for','server','data','system'].includes(t));let sentences=flow.split(/(?<=\.)\s+(?=[A-Z가-힣0-9])/).filter(Boolean);let ranked=sentences.map((t,i)=>({t,i,n:tokens.filter(k=>t.toLowerCase().includes(k)).length})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||a.i-b.i).slice(0,3).sort((a,b)=>a.i-b.i);let excerpt=ranked.length?ranked.map(x=>x.t).join(' '):flow;return '<h3>해설서에서 읽기</h3><p>'+inline(excerpt)+'</p><p class="source-note">'+v.id+' · 그림의 구성과 흐름 발췌</p>'}
function renderDetail(){let d=selected,v=view,head='',body='',rel=[];if(!d){head=`<span class="pill">${esc(v.scope)} · ${v.id}</span><h2>${esc(v.title)}</h2><p class="lead">${esc(v.summary)}</p><p class="source-note">그림의 항목이나 연결선을 선택하면 개별 설명을 볼 수 있습니다.</p>`;rel=[parentMap[v.id],...Object.values(M.nav).filter(id=>v.nodes.some(k=>M.nav[k]===id))];}
else if(d.type==='node'){let e=E[d.key];head=`<span class="pill">${esc(kkind[e.kind]||e.kind)}</span><h2>${esc(e.name)}</h2><p class="lead">${esc(e.ko)}</p><p class="source-note">원본 역할: ${esc(e.desc)}</p>`;if(e.drill&&e.drill!==v.id)head+=`<button class="primary" data-drill="${e.drill}">내부 구조 탐색 ↗</button>`;let items=v.edges.map((r,i)=>({r,i})).filter(({r})=>r.includes(d.key));if(items.length)body+='<h3>직접 연결된 관계</h3><div class="related">'+items.map(({r,i})=>`<button data-edge-select="${i}">${esc(E[r[0]].name)} → ${esc(E[r[1]].name)}<br><small>${esc(r[2])}</small></button>`).join('')+'</div>';rel=[e.drill,...(relViews[d.key]||[]),...matchingViews(d.key)];}
else if(d.type==='edge'){let [a,b,l]=v.edges[+d.key];head=`<span class="pill">연결 관계 · ${v.id}</span><h2>${esc(l)}</h2><div class="relation"><div><small>출발</small><strong>${esc(E[a].name)}</strong></div><div><small>도착</small><strong>${esc(E[b].name)}</strong></div></div><p>${esc(relationKo(l))}</p><h3>관계의 양 끝</h3><p><b>${esc(E[a].name)}</b> — ${esc(E[a].ko)}</p><p><b>${esc(E[b].name)}</b> — ${esc(E[b].ko)}</p><p class="source-note">관계 유형 안내 및 원본 라벨을 함께 표시합니다. 아래 해설은 해당 도식의 원문입니다.</p>`;rel=[...(relViews[a]||[]),...(relViews[b]||[]),M.nav[a],M.nav[b]];}
else if(d.type==='step'){let [a,b,l]=v.steps[+d.key];head=`<span class="pill">동작 단계 ${+d.key+1} / ${v.steps.length}</span><h2>${esc(l)}</h2><div class="relation"><div><small>출발</small>${esc(v.participants[+a])}</div><div><small>도착</small>${esc(v.participants[+b])}</div></div><p>${esc(relationKo(l))}</p><p class="source-note">대표적인 인과관계를 나타낸 학습용 시퀀스입니다. 실제 구현의 비동기 동작과 지연은 다를 수 있습니다.</p>`;rel=[...v.participants.map(p=>findEntity(p)).filter(Boolean).flatMap(k=>[M.nav[k],...(relViews[k]||[])])];}
else if(d.type==='actor'){let p=v.participants[+d.key],k=findEntity(p);head=`<span class="pill">시나리오 참여자</span><h2>${esc(p)}</h2>${k?`<p class="lead">${esc(E[k].ko)}</p>`:''}`;rel=k?[M.nav[k],...(relViews[k]||[])]:[];}
else if(d.type==='deploy'){let [i,j]=d.key.split(':').map(Number), [name,items,kind]=v.layout[i];let label=j<0?name:items[j],ks=j<0?[]:findEntities(label);head=`<span class="pill">배치 · ${esc(name)}</span><h2>${esc(label)}</h2><p class="lead">${j<0?(kind==='cp'?'제어 프로그램의 실행 위치입니다. 혼합 역할에서는 앱 Pod도 실행할 수 있습니다.':kind==='worker'?'워크로드의 실행 위치입니다. 실제 배치는 스케줄링 정책에 따라 달라집니다.':'외부 실행 환경 또는 저장소입니다.'):'이 행은 해당 노드에 실행되거나 연결되는 구성의 예시입니다.'}</p>`;if(j<0)body+='<h3>배치된 구성</h3>'+items.map((item,n)=>`<button class="result" data-deploy-select="${i}:${n}">${esc(item)}</button>`).join('');else body+=ks.map(k=>`<p><b>${esc(E[k].name)}</b> — ${esc(E[k].ko)}</p>${M.nav[k]?`<button data-drill="${M.nav[k]}">내부 구조 탐색 ↗</button>`:''}`).join('');rel=[...ks.flatMap(k=>[M.nav[k],...(relViews[k]||[])]),'C2-01','DEP-09'];}
else {head='<span class="pill">배치 경로</span><h2>인프라 연결</h2><p>'+esc(v.extra||v.summary)+'</p><p class="source-note">배치도의 경로는 예시이며, 실제 방화벽 및 네트워크 정책에 따라 달라집니다.</p>';}
$('detail-content').innerHTML=head+sourceContext(v,d)+body+(rel.filter(Boolean).length?'<h3>관련 다이어그램</h3>'+related(rel):'')+'<h3>해설서 · '+v.id+'</h3>'+tabs()+explanation(v)+references(v);}
function findEntity(p){let s=p.toLowerCase();const alias=[[/api server|apiserver/,'api'],[/etcd/,'etcd'],[/scheduler/,'sched'],[/kubelet/,'kl'],[/containerd/,'ct'],[/core.?dns/,'dns'],[/kube-proxy/,'proxy'],[/deployment ctrl/,'C3-03_dep'],[/replicaset ctrl/,'C3-03_rs'],[/endpointslice ctrl/,'C3-03_end'],[/node lifecycle/,'C3-03_node'],[/hpa ctrl/,'C3-15_calc'],[/metrics server/,'metrics'],[/gateway proxy/,'gwd'],[/csi controller/,'csic'],[/csi node/,'csin'],[/cni/,'cni'],[/registry/,'reg'],[/provisioner/,'prov'],[/attacher/,'attach'],[/browser/,'browser'],[/postgresql/,'pg'],[/kubectl/,'kubectl'],[/operator/,'ops'],[/service lb/,'extlb'],[/api lb/,'apilb'],[/upstream dns/,'updns'],[/nginx/,'web']];return Object.keys(E).find(k=>E[k].name.toLowerCase()===s)||alias.find(([r])=>r.test(s))?.[1];}
function findEntities(s){let found=s.split(/\s*[·/]\s*/).map(findEntity).filter(Boolean);for(const [r,k] of [[/Java API|lab: API/i,'app'],[/Web/i,'web'],[/Controller Manager/i,'cm'],[/Calico/i,'felix'],[/DB Pod|PostgreSQL/i,'pg'],[/CoreDNS/i,'dns']])if(r.test(s))found.push(k);return [...new Set(found)]}
let ckaOrder=[],ckaEnv={},ckaFilter='all';
function renderNav(){
 const done=new Set(readStore('cka-completed',[])),nav=$('nav');
 const current=chapterId(window.study?.anchor||view.id);
 const practice=mode==='type';
 if(mode==='level'&&window.study)study.nav();
 else{
  const ids=practice?ckaOrder.filter(id=>ckaFilter!=='local'||ckaEnv[id]==='1노드'):chapters;
  const groups=new Map();
  for(const id of ids){
   const name=practice?(ckaFilter==='local'?'1노드 실습 목록':'CKA 실습'):V[id].part;
   if(!groups.has(name))groups.set(name,[]);
   groups.get(name).push(id);
  }
  const offset=nav.scrollTop;
  nav.innerHTML=[...groups].map(([name,items],n)=>{
   const open=practice||items.includes(current)||(!chapters.includes(current)&&n===0);

   const start='';
   const count=items.filter(id=>practice?done.has(id):isRead(id)).length;
   return '<details '+(open?'open':'')+'><summary>'+esc(name)+' · '+count+'/'+items.length+'</summary>'+start+items.map((id,i)=>{
    const active=current===id;
    const env=practice?'<span class="cka-env">'+esc(ckaEnv[id])+'</span>':'';
    const tick=practice?done.has(id)?'<span class="cka-done">실습✓</span>':'':isRead(id)?'<span class="done">✓</span>':'';
    return '<button class="navitem '+(active?'active':'')+'" data-go="'+id+'" '+(active?'aria-current="page"':'')+'><span class="id">'+String(practice?i+1:chapters.indexOf(id)+1).padStart(2,'0')+'</span><span>'+esc(chapterTitle(id))+'</span>'+env+tick+'</button>';
   }).join('')+'</details>';
  }).join('');
  nav.scrollTop=offset;
  const active=nav.querySelector('[aria-current="page"]');
  if(active){
   const rect=active.getBoundingClientRect(),bounds=nav.getBoundingClientRect();
   if(rect.top<bounds.top||rect.bottom>bounds.bottom)nav.scrollTop+=rect.top-bounds.top-(bounds.height-rect.height)/2;
  }
 }
 $('progress').textContent=practice?'실습 '+done.size+'/'+ckaOrder.length:chapters.filter(isRead).length+'/'+chapters.length;
 $('readmark').textContent=isRead(view.id)?'✓ 학습 완료됨':'✓ 학습 완료';
 $('readmark').setAttribute('aria-pressed',String(isRead(view.id)));
 $('star').textContent=marks.has(view.id)?'★':'☆';
 $('star').setAttribute('aria-pressed',String(marks.has(view.id)));
 $('star').setAttribute('aria-label',marks.has(view.id)?'북마크 해제':'현재 도식 북마크');
}
function ancestors(id){let a=[];while(parentMap[id]&&!a.includes(id)){id=parentMap[id];a.unshift(id)}return a;}
function renderHeader(){let v=view;$('title').textContent=v.title;$('scope').textContent=v.id+' / '+v.scope;$('subtitle').textContent=v.summary;let c=ancestors(v.id);$('crumb').innerHTML=c.filter(id=>id!==v.id).map(id=>`<button data-go="${id}">${esc(id)}</button> › `).join('')+`<strong>${v.id}</strong>`;$('parent').disabled=!parentMap[v.id];$('back').disabled=cursor<1;$('forward').disabled=cursor>=hist.length-1;$('layers').hidden=true;$('stats').textContent=v.typ==='graph'?`${v.nodes.length} 요소 · ${v.edges.length} 관계`:v.typ==='sequence'?`${v.participants.length} 참여자 · ${v.steps.length} 단계`:`${v.layout.length} 배치 영역`;}
function renderDiagram(){world.innerHTML=view.svg;let svg=world.querySelector('svg');let vb=svg.viewBox.baseVal;size={w:vb.width,h:vb.height};svg.setAttribute('width',size.w);svg.setAttribute('height',size.h);for(let g of svg.querySelectorAll(selector)){g.setAttribute('tabindex','0');g.setAttribute('role','button');let type=attrs.find(k=>g.hasAttribute('data-'+k)),key=g.dataset[type];g.setAttribute('aria-label',type==='node'?E[key].name:type==='edge'?view.edges[+key][2]:type==='step'?view.steps[+key][2]:type==='actor'?view.participants[+key]:type==='deploy'?'배치 '+key:'배치 경로');if(!g.querySelector('.hit')&&(type==='edge'||type==='step')){for(let p of g.querySelectorAll('path,line')){let h=p.cloneNode();h.removeAttribute('id');h.classList.add('hit');g.insertBefore(h,p)}}if(type==='node'&&E[key].drill&&E[key].drill!==view.id){let b=g.getBBox();let mark=document.createElementNS('http://www.w3.org/2000/svg','g');mark.setAttribute('pointer-events','none');mark.innerHTML=`<circle cx="${b.x+b.width-3}" cy="${b.y+3}" r="7" fill="#245fc1" stroke="white" stroke-width="1.5"/><text x="${b.x+b.width-3}" y="${b.y+6.5}" fill="white" font-size="11" text-anchor="middle" font-family="sans-serif">+</text>`;g.append(mark)}}
let copy=svg.cloneNode(true);copy.removeAttribute('width');copy.removeAttribute('height');copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));copy.querySelectorAll('.hit').forEach(n=>n.remove());copy.querySelectorAll('[tabindex]').forEach(n=>n.removeAttribute('tabindex'));$('minimap').innerHTML='';$('minimap').append(copy);mini=document.createElement('div');mini.className='window';$('minimap').append(mini);fit();}
function transform(){world.style.transform=`translate(${pos.x}px,${pos.y}px) scale(${pos.z})`;$('zoom-value').textContent=Math.round(pos.z/fitScale*100)+'%';if(mini){let r=$('minimap').getBoundingClientRect(),s=Math.min(r.width/size.w,r.height/size.h),ox=(r.width-size.w*s)/2,oy=(r.height-size.h*s)/2;let l=Math.max(0,Math.min(size.w,-pos.x/pos.z)),t=Math.max(0,Math.min(size.h,-pos.y/pos.z)),rr=Math.max(l,Math.min(size.w,(canvas.clientWidth-pos.x)/pos.z)),bb=Math.max(t,Math.min(size.h,(canvas.clientHeight-pos.y)/pos.z));Object.assign(mini.style,{left:ox+l*s+'px',top:oy+t*s+'px',width:(rr-l)*s+'px',height:(bb-t)*s+'px'})}}
function fit(){let w=canvas.clientWidth,h=canvas.clientHeight;lastCanvasSize={w,h};fitScale=Math.min(Math.max(80,w-(view.compactSvg?12:36))/size.w,Math.max(80,h-(view.compactSvg?104:92))/size.h,1.65);pos.z=fitScale;pos.x=(w-size.w*pos.z)/2;pos.y=(h-size.h*pos.z)/2;transform()}
function zoom(f,x=canvas.clientWidth/2,y=canvas.clientHeight/2){let z=Math.min(fitScale*10,Math.max(fitScale*.28,pos.z*f)),r=z/pos.z;pos.x=x-(x-pos.x)*r;pos.y=y-(y-pos.y)*r;pos.z=z;transform()}
function record(){if(cursor>=0)hist[cursor]={id:view.id,trail:[...trail],pos:{...pos},selected};}
function go(id,opts={}){if(!V[id])return;if(!opts.history&&!(hist[cursor]?.id===id&&!opts.selected&&!selected&&!opts.drill)){record();hist=hist.slice(0,cursor+1);hist.push({id});cursor=hist.length-1}stop();let prev=view.id;view=V[id];trail=opts.trail??(opts.drill?[...trail,prev]:[]);selected=opts.selected||null;tab='overview';step=0;renderHeader();renderNav();renderDiagram();if(opts.pos){pos={...opts.pos};transform()}if(view.typ==='sequence')setStep(opts.step||0,false,{deferHash:opts.deferHash});else $('player').hidden=true;applySelection();renderDetail();$('detail-content').scrollTop=0;if(innerWidth<=720)shell.classList.add('hide-side');syncPanelAria();if(!opts.deferHash){try{history.replaceState(null,'','#'+id+(selected?.type==='node'?'/'+encodeURIComponent(selected.key):''))}catch{}}setStatus('');}
function back(delta){if(cursor+delta<0||cursor+delta>=hist.length)return;record();cursor+=delta;let h=hist[cursor];go(h.id,{history:true,trail:h.trail||[],pos:h.pos,selected:h.selected});}
function parent(){if(trail.length){let old=trail.slice();let id=old.pop();go(id,{trail:old})}else if(parentMap[view.id])go(parentMap[view.id]);}
function getPick(target){
 const entry=target?.closest?.('[data-index]');
 if(entry&&world.contains(entry))return {type:'edge',key:entry.dataset.index};
 let g=target?.closest?.(selector);if(!g||!world.contains(g))return null;let type=attrs.find(k=>g.hasAttribute('data-'+k));return {type,key:g.dataset[type]}}
function select(d,show=true,opts={}){selected=d;tab='overview';applySelection();renderDetail();$('detail-content').scrollTop=0;if(show){shell.classList.remove('hide-detail','maximized');if(innerWidth<=720)shell.classList.add('hide-side')}syncPanelAria();if(!opts.deferHash&&d?.type==='node'){try{history.replaceState(null,'','#'+view.id+'/'+encodeURIComponent(d.key))}catch{}}}
function applySelection(){
 if(window.AtlasC4?.active){
  AtlasC4.update({selected,step});
  $('c4-links').value=selected?.type==='edge'?selected.key:AtlasC4.overview&&AtlasC4.compact?'map':'';
  return;
 }
 let d=selected;let activeNodes=new Set();if(d?.type==='node'){activeNodes.add(d.key);view.edges.forEach(([a,b])=>{if(a===d.key||b===d.key){activeNodes.add(a);activeNodes.add(b)}})}else if(d?.type==='edge'){view.edges[+d.key].slice(0,2).forEach(k=>activeNodes.add(k))}for(let g of world.querySelectorAll(selector)){let type=attrs.find(k=>g.hasAttribute('data-'+k)),key=g.dataset[type],same=d?.type===type&&d?.key===key,dim=false;if(d&&view.typ==='graph'){if(type==='node')dim=!activeNodes.has(key);if(type==='edge'){let [a,b]=view.edges[+key];dim=d.type==='node'?a!==d.key&&b!==d.key:d.type==='edge'&&!same}}if(view.typ==='sequence'&&type==='step')dim=+key!==step;g.classList.toggle('selected',same||(view.typ==='sequence'&&type==='step'&&+key===step));g.classList.toggle('dim',dim)}}
function drill(d){let id=d?.type==='node'?M.nav[d.key]:d?.type==='actor'?M.nav[findEntity(view.participants[+d.key])]:null;if(id&&id!==view.id){lastTransition=Date.now();go(id,{drill:true});return true}return false}
canvas.addEventListener('wheel',e=>{e.preventDefault();let r=canvas.getBoundingClientRect(),d=getPick(e.target),f=Math.exp(-e.deltaY*(e.deltaMode===1?.045:.0025));let k=d?.type==='node'&&M.nav[d.key]&&M.nav[d.key]!==view.id?d.key:null;if(e.deltaY<0&&k){if(wheelIntent.key===k)wheelIntent.n++;else wheelIntent={key:k,n:1}}else wheelIntent={key:null,n:0};if($('semantic').checked&&Date.now()-lastTransition>700){if(e.deltaY<0&&k&&pos.z/fitScale>1.65&&wheelIntent.n>=2){wheelIntent={key:null,n:0};if(drill(d))return}if(e.deltaY>0&&pos.z/fitScale<.5&&(trail.length||parentMap[view.id])){lastTransition=Date.now();parent();return}}zoom(f,e.clientX-r.left,e.clientY-r.top)},{passive:false});
let pointers=new Map(), moved=false, startPick=null, lastTap={t:0,key:''};function distance(){let p=[...pointers.values()];return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}
canvas.addEventListener('pointerdown',e=>{if(e.target.closest('#zoom-controls,#minimap,#mobile-read-cta'))return;let r=canvas.getBoundingClientRect();pointers.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});if(pointers.size===1){moved=false;startPick=getPick(e.target)}else moved=true;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let r=canvas.getBoundingClientRect(),old=pointers.get(e.pointerId),p={x:e.clientX-r.left,y:e.clientY-r.top},before=pointers.size===2?distance():0;pointers.set(e.pointerId,p);if(pointers.size===2){let a=[...pointers.values()];let f=distance()/Math.max(1,before),cx=(a[0].x+a[1].x)/2,cy=(a[0].y+a[1].y)/2;let hit=getPick(document.elementFromPoint(r.left+cx,r.top+cy));if($('semantic').checked&&Date.now()-lastTransition>850){if(f>1&&pos.z/fitScale>1.9&&hit&&drill(hit)){moved=true;return}if(f<1&&pos.z/fitScale<.48&&(trail.length||parentMap[view.id])){lastTransition=Date.now();parent();moved=true;return}}zoom(f,cx,cy);moved=true;return}let dx=p.x-old.x,dy=p.y-old.y;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;if(moved){pos.x+=dx;pos.y+=dy;canvas.classList.add('dragging');transform()}});
function pointerEnd(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(pointers.size)return;canvas.classList.remove('dragging');if(!moved&&e.type==='pointerup'){if(startPick){let d=startPick,k=d.type+':'+d.key,now=Date.now();if(now-lastTap.t<360&&lastTap.key===k&&drill(d)){lastTap={t:0,key:''};return}lastTap={t:now,key:k};if(d.type==='step')setStep(+d.key);else select(d)}else select(null,false)}}canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',pointerEnd);
world.addEventListener('keydown',e=>{let d=getPick(e.target);if(!d)return;if(e.key==='Enter'){e.preventDefault();if(e.shiftKey&&drill(d))return;d.type==='step'?setStep(+d.key):select(d)}else if(e.key===' '){e.preventDefault()}});world.addEventListener('keyup',e=>{let d=getPick(e.target);if(d&&e.key===' '){e.preventDefault();if(e.shiftKey&&drill(d))return;d.type==='step'?setStep(+d.key):select(d)}});
$('minimap').addEventListener('click',e=>{let r=$('minimap').getBoundingClientRect(),s=Math.min(r.width/size.w,r.height/size.h),x=(e.clientX-r.left-(r.width-size.w*s)/2)/s,y=(e.clientY-r.top-(r.height-size.h*s)/2)/s;pos.x=canvas.clientWidth/2-x*pos.z;pos.y=canvas.clientHeight/2-y*pos.z;transform()});
function stop(){if(playing)clearInterval(playing);playing=null;$('play').textContent='▶ 재생'}
function setStep(n,show=true){if(view.typ!=='sequence')return;step=Math.max(0,Math.min(view.steps.length-1,n));let [a,b,l]=view.steps[step];$('player').hidden=false;$('step-label').textContent=`${step+1} / ${view.steps.length}`;$('scrub').max=view.steps.length-1;$('scrub').value=step;$('prevstep').disabled=step===0;$('nextstep').disabled=step===view.steps.length-1;$('step-desc').textContent=`${view.participants[+a]} → ${view.participants[+b]} · ${l}`;selected={type:'step',key:String(step)};applySelection();if(show){renderDetail();$('detail-content').scrollTop=0;}}
function play(){if(view.typ!=='sequence')return;if(playing){stop();return}if(step===view.steps.length-1)setStep(0);$('play').textContent='Ⅱ 일시정지';playing=setInterval(()=>{if(step>=view.steps.length-1){stop();return}setStep(step+1)},1800/Number($('speed').value))}
function modal(title,html){const dlg=$('modal');if(!dlg.open&&document.activeElement instanceof HTMLElement&&!dlg.contains(document.activeElement))lastModalTrigger=document.activeElement;$('modal-title').textContent=title;$('modal-body').innerHTML=html;if(!dlg.open)dlg.showModal()}
$('modal').addEventListener('close',()=>{if(lastModalTrigger&&document.contains(lastModalTrigger)&&(document.activeElement===document.body||!document.activeElement||$('modal').contains(document.activeElement)))lastModalTrigger.focus();lastModalTrigger=null;});
if(!('closedBy' in HTMLDialogElement.prototype)){$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').close()});}
function search(){modal('통합 검색','<label for="query" class="visually-hidden">도식, 구성요소, 용어, 실습 검색</label><input type="search" id="query" placeholder="예: Scheduler, 스케줄링, etcd, PVC" autocomplete="off"><p id="search-count" class="visually-hidden" role="status" aria-live="polite"></p><div id="results"></div>');let q=$('query');q.addEventListener('input',()=>results(q.value));q.value=window.atlasQuery||'';results(q.value);q.addEventListener('input',()=>{window.atlasQuery=q.value;window.atlasScroll=0});$('results').parentElement.scrollTop=window.atlasScroll||0;q.focus({preventScroll:true});q.select()}
function results(q){let s=q.toLowerCase().trim(),out=[];if(!s){out=['C1-01','C2-01','DEP-09','DYN-04','C3-05'].map(id=>`<button class="result" data-go="${id}">${id} · ${esc(V[id].title)}</button>`)}else{for(let [k,e] of Object.entries(E)){if((e.name+' '+e.ko+' '+e.desc).toLowerCase().includes(s)){let id=matchingViews(k)[0];if(id)out.push(`<button class="result" data-find="${id}|${k}">${esc(e.name)}<small>${esc(e.ko)} · ${id}</small></button>`)}}for(let v of M.views){if((v.id+' '+v.title+' '+v.chapter).toLowerCase().includes(s))out.push(`<button class="result" data-go="${v.id}">${v.id} · ${esc(v.title)}<small>${esc(v.summary)}</small></button>`)}}$('results').innerHTML=out.slice(0,80).join('')||'<p>일치하는 항목이 없습니다.</p>'}
let alive=[true,true,true];function fault(){modal('Control Plane 장애 실습','<p>3멤버 stacked etcd의 정상 노드를 선택하세요. API LB, 남은 멤버 간 통신, 리더 재선출이 정상이라는 가정입니다.</p><div id="fault-inner"></div>');renderFault()}
function renderFault(){let n=alive.filter(Boolean).length;$('fault-inner').innerHTML='<div class="fault-nodes">'+alive.map((a,i)=>`<button class="${a?'up':'down'}" data-fault="${i}"><strong>CP-0${i+1}</strong><br>${a?'정상':'장애'}</button>`).join('')+'</div><div class="fault-result"><b>정상 멤버 '+n+'/3 · 과반수 '+(n>=2?'유지':'상실')+'</b><p>'+(n>=2?'새 로그 커밋 및 제어 기능을 유지할 수 있습니다.':'새 상태 변경 및 신규 스케줄링이 제한됩니다. 기존 워크로드는 다른 의존성이 정상일 경우 유지될 수 있습니다.')+'</p></div><button data-reset-fault>초기화</button> <button data-go="DYN-16">Control Plane 장애 시퀀스</button> <button data-go="AUX-11">Raft 과반수</button>'}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.go){$('modal').close();go(d.go)}else if(d.drill){go(d.drill,{drill:true})}else if(d.tab){tab=d.tab;renderDetail()}else if(d.edgeSelect!==undefined)select({type:'edge',key:d.edgeSelect});else if(d.deploySelect!==undefined)select({type:'deploy',key:d.deploySelect});else if(d.find){let [id,k]=d.find.split('|');$('modal').close();if(id===view.id)select({type:'node',key:k});else{go(id,{selected:{type:'node',key:k}});shell.classList.remove('hide-detail','maximized');syncPanelAria();}}else if(d.fault!==undefined){alive[+d.fault]=!alive[+d.fault];renderFault()}else if('resetFault'in d){alive=[true,true,true];renderFault()}});
$('menu').onclick=()=>{shell.classList.remove('maximized');shell.classList.toggle('hide-side');if(innerWidth<=720)shell.classList.add('hide-detail');syncPanelAria()};$('detail-toggle').onclick=()=>{shell.classList.remove('maximized');shell.classList.toggle('hide-detail');if(innerWidth<=720)shell.classList.add('hide-side');syncPanelAria()};$('close-detail').onclick=()=>{shell.classList.add('hide-detail');syncPanelAria();$('detail-toggle')?.focus()};$('mobile-scrim')?.addEventListener('click',()=>{shell.classList.add('hide-side');syncPanelAria();$('menu')?.focus()});$('maximize').onclick=()=>{shell.classList.toggle('maximized');if(innerWidth<=720){shell.classList.add('hide-side','hide-detail')}syncPanelAria()};$('fit').onclick=fit;$('zoomin').onclick=()=>zoom(1.3);$('zoomout').onclick=()=>zoom(1/1.3);$('parent').onclick=parent;$('back').onclick=()=>back(-1);$('forward').onclick=()=>back(1);$('by-type').onclick=()=>{mode='type';$('by-type').classList.add('active');$('by-part').classList.remove('active');$('by-type').setAttribute('aria-pressed','true');$('by-part').setAttribute('aria-pressed','false');renderNav()};$('by-part').onclick=()=>{mode='part';$('by-part').classList.add('active');$('by-type').classList.remove('active');$('by-part').setAttribute('aria-pressed','true');$('by-type').setAttribute('aria-pressed','false');renderNav()};$('readmark').onclick=()=>{setRead(view.id,!isRead(view.id));renderNav()};$('star').onclick=()=>{marks.has(view.id)?marks.delete(view.id):marks.add(view.id);save('marks',[...marks]);renderNav()};$('bookmarks').onclick=()=>modal('북마크',[...marks].map(id=>`<button type="button" class="result" data-go="${id}">${id} · ${esc(V[id]?.title)}</button>`).join('')||'<p>다이어그램 제목 옆 별을 선택해 저장하세요.</p>');$('search-open').onclick=search;$('modal-close').onclick=()=>$('modal').close();$('theme').onclick=()=>{dark=!dark;document.body.classList.toggle('dark',dark);$('theme').setAttribute('aria-pressed',String(dark));save('dark',dark)};$('help').onclick=()=>modal('아키텍처 지도 사용법','<p><b>탐색</b> — 휠 또는 핀치로 확대하고 드래그로 이동합니다. + 표시가 있는 항목 위에서 연속 확대하거나 더블클릭하면 내부 구조로 이동합니다. 상위 버튼이나 충분히 축소하면 상위 계층으로 돌아갑니다.</p><p><b>해설</b> — 항목·관계선·동작 단계 클릭, Tab과 Enter로도 선택할 수 있습니다. Shift+Enter는 내부 구조로 이동합니다.</p><p><b>동작</b> — Dynamic 도식에서 단계 재생, 정지, 슬라이더를 사용하세요. 이는 실제 클러스터를 변경하지 않는 교육용 시뮬레이션입니다.</p><p>해설의 원문은 기존 171페이지 해설서이며, 영문 도식의 표현은 원본과 동일합니다. 개별 연결 설명은 원본 관계와 관련 해설을 조합합니다.</p>');$('rewind').onclick=()=>{stop();setStep(0)};$('prevstep').onclick=()=>{stop();setStep(step-1)};$('nextstep').onclick=()=>{stop();setStep(step+1)};$('play').onclick=play;$('scrub').oninput=()=>{stop();setStep(+$('scrub').value)};$('speed').onchange=()=>{if(playing){stop();play()}};
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(e.key==='/'){e.preventDefault();search()}else if(e.key==='Escape'){if(innerWidth<=720&&!shell.classList.contains('hide-side')){shell.classList.add('hide-side');syncPanelAria();$('menu')?.focus()}else if(innerWidth<=720&&!shell.classList.contains('hide-detail')&&!selected){shell.classList.add('hide-detail');syncPanelAria();$('detail-toggle')?.focus()}else select(null,false)}else if(e.key==='+'||e.key==='=')zoom(1.2);else if(e.key==='-')zoom(1/1.2);else if(e.key==='0')fit()});
function resizeViewport(){
 let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 if(window.AtlasC4?.active||view.compactSvg){
  if((w<520)!==(window.AtlasC4?.active?AtlasC4.compact:size.w===440)){renderDiagram();applySelection();window.learning?.paint()}
  fit();return;
 }
 if(!lastCanvasSize){fit();return}
 if(w===lastCanvasSize.w&&h===lastCanvasSize.h)return;
 pos.x+=(w-lastCanvasSize.w)/2;pos.y+=(h-lastCanvasSize.h)/2;
 lastCanvasSize={w,h};
 fitScale=Math.min(Math.max(80,w-(view.compactSvg?12:36))/size.w,Math.max(80,h-(view.compactSvg?104:92))/size.h,1.65);transform();
}
new ResizeObserver(()=>{clearTimeout(pendingResize);pendingResize=setTimeout(resizeViewport,60)}).observe(canvas);document.body.classList.toggle('dark',dark);$('theme')?.setAttribute('aria-pressed',String(dark));if(innerWidth<=720)shell.classList.add('hide-side','hide-detail');else if(innerWidth<=960)shell.classList.add('hide-side');window.addEventListener('resize',syncPanelAria);let [id,k]=location.hash.slice(1).split('/');if(!V[id])id=M.order[0]||'C1-01';let key;try{key=decodeURIComponent(k||'')}catch{}go(id,{selected:E[key]&&V[id].nodes.includes(key)?{type:'node',key}:null});syncPanelAria();

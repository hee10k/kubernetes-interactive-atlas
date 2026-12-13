/* Learning Atlas v2 — original 71 views remain available. */
(function(){
'use strict';
const L=JSON.parse($('learning-data').textContent), R=JSON.parse($('relationship-data').textContent).records;
const B={diagram:renderDiagram,detail:renderDetail,header:renderHeader,go,record,select,step:setStep,relation:relationKo,fit,parent,drill};
let display=readStore('v2-display',innerWidth<=720?'reader':'map');
if(!['map','reader','original'].includes(display))display='map';
let lesson=Math.min(9,Math.max(0,Number(readStore('lesson-index',0))||0)), answers=readStore('lesson-answers',{}), guided=false, labStep=0, labType='deploy', labFault='sched', drillStack=[], chosenInstance=null;
const groupNames={'Control Plane':'제어 계층','Node runtime':'노드 실행 환경','Add-ons':'시스템 및 확장 프로그램','Network control':'네트워크 제어','Web application':'웹 서비스','Optional add-ons':'선택 확장 프로그램'};
const titleFor=id=>V[id]?.title||id;
const eName=k=>E[k]?.name||k;
const relationType=(s,t,label)=>{
 const l=label.toLowerCase();
 if(/owns|contains|matches|roleRef|subject|claimref|hosts|encapsulates|associated|references|binds to/i.test(label))return '논리 관계';
 if(/watch|observe|list|scrape|metric|probe|health|heartbeat|lease/i.test(label))return '상태 관측';
 if(/sql|volume|mount|storage|snapshot|persist|wal|i\/o|raft|gRPC TLS/i.test(label))return '저장·합의';
 if(/packet|vxlan|dnat|tcp|http|dns query|forward|response|route to remote/i.test(label)&&!(/api|manage|bind|watch|cri/i.test(label)))return '데이터 통신';
 if(/configure|program|apply changes|rules/i.test(label))return '설정·규칙';
 return '요청·상태 변경';
};
const palette={'논리 관계':'#718096','상태 관측':'#8058b4','저장·합의':'#ae7128','데이터 통신':'#168575','설정·규칙':'#5b7694','요청·상태 변경':'#326ce5'};
const rel=(v,i)=>R[v.id]?.[i];
function groups(v){
 let used=new Set(), result=[];
 for(const [g,ids] of Object.entries(v.groups||{})){let list=ids.filter(k=>v.nodes.includes(k)&&!used.has(k));list.forEach(k=>used.add(k));if(list.length)result.push([groupNames[g]||g,list]);}
 let rest=v.nodes.filter(k=>!used.has(k));if(rest.length)result.push([result.length?'연결된 외부·관련 요소':'구성 요소',rest]);
 return result;
}
function wrap(s,max,lines=2){
 let out=[],line='',n=0;for(const c of String(s)){let z=/[^\x00-\x7f]/.test(c)?2:1;if(n+z>max&&line){out.push(line.trim());line='';n=0}line+=c;n+=z}
 if(line.trim())out.push(line.trim());return out.length<=lines?out:out.slice(0,lines-1).concat(out[lines-1].slice(0,-1)+'…');
}
function graphSvg(v){
 const cells={},blocks=[],W=848,CW=252,CH=94,margin=18,gap=16;let y=12;
 for(const [g,keys] of groups(v)){let start=y;y+=34;
 keys.forEach((k,i)=>{cells[k]={x:margin+12+(i%3)*(CW+gap),y:y+Math.floor(i/3)*(CH+gap),w:CW,h:CH};});
 y+=Math.ceil(keys.length/3)*(CH+gap)+4;blocks.push({g,y:start,h:y-start-3});y+=12;}
 const H=y+8,svg=[];
 svg.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" class="learning-map"><defs>'+Object.entries(palette).map(([k,c],i)=>'<marker id="l2-arrow'+i+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="'+c+'"/></marker>').join('')+'</defs>');
 blocks.forEach(b=>svg.push('<g class="l2-boundary"><rect x="18" y="'+b.y+'" width="812" height="'+b.h+'" rx="12"/><text x="30" y="'+(b.y+23)+'" font-size="14" font-weight="700">'+esc(b.g)+'</text></g>'));
 v.edges.forEach(([a,b,l],i)=>{
  let A=cells[a],T=cells[b];if(!A||!T)return;
  let ax=A.x+A.w/2,ay=A.y+A.h/2,bx=T.x+T.w/2,by=T.y+T.h/2,dx=bx-ax,dy=by-ay;
  if(Math.abs(dx)>Math.abs(dy)){ax+=Math.sign(dx)*A.w/2;bx-=Math.sign(dx)*T.w/2}else{ay+=Math.sign(dy)*A.h/2;by-=Math.sign(dy)*T.h/2}
  let mx=(ax+bx)/2,my=(ay+by)/2,kind=relationType(a,b,l),color=palette[kind],n=Object.keys(palette).indexOf(kind),dash=kind==='상태 관측'||kind==='논리 관계'?' stroke-dasharray="5 4"':'';
  svg.push('<g data-edge="'+i+'" class="l2-edge"><title>'+esc(eName(a)+' → '+eName(b)+' · '+(rel(v,i)?.explanation||l))+'</title><path d="M'+ax+' '+ay+' L'+bx+' '+by+'" fill="none" stroke="'+color+'" stroke-width="2"'+dash+' marker-end="url(#l2-arrow'+n+')"/><circle cx="'+mx+'" cy="'+my+'" r="10" fill="white" stroke="'+color+'"/><text x="'+mx+'" y="'+(my+4)+'" text-anchor="middle" font-size="11" fill="'+color+'">'+(i+1)+'</text></g>');
 });
 for(const [k,p] of Object.entries(cells)){
  const e=E[k],type=kkind[e.kind]||e.kind,sub=wrap(e.ko,31,2),name=wrap(e.name,30,2),col=e.kind==='API object'||e.kind==='Field'||e.kind==='Namespace'?'#8058b4':e.kind==='Data store'?'#ae7128':e.kind==='Component / function'?'#168575':'#326ce5';
  svg.push('<g data-node="'+esc(k)+'" class="l2-node"><title>'+esc(e.name+' · '+e.ko)+'</title><rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" rx="'+(e.kind==='API object'?2:9)+'" stroke="'+col+'" stroke-width="1.6" class="l2-card"/><rect x="'+p.x+'" y="'+p.y+'" width="5" height="'+p.h+'" rx="2" fill="'+col+'"/><text x="'+(p.x+12)+'" y="'+(p.y+15)+'" font-size="10" fill="'+col+'">'+esc(type)+( ['metrics','csic','csin','gwc','gwd','ccm','redis','idp'].includes(k)?' · 선택 구성':'')+'</text>');
  name.forEach((s,i)=>svg.push('<text x="'+(p.x+12)+'" y="'+(p.y+33+i*15)+'" font-size="15" font-weight="700">'+esc(s)+'</text>'));
  sub.forEach((s,i)=>svg.push('<text x="'+(p.x+12)+'" y="'+(p.y+67+i*15)+'" font-size="13">'+esc(s)+'</text>'));
  svg.push('</g>');
 }
 svg.push('</svg>');return svg.join('');
}
const reader=document.createElement('section');reader.id='l2-reader';reader.hidden=true;reader.setAttribute('aria-label','읽기 쉬운 구성 요소와 관계 목록');
canvas.parentNode.insertBefore(reader,canvas.nextSibling);
const controls=document.createElement('div');controls.className='l2-controls';controls.innerHTML='<div class="l2-mode" role="group" aria-label="표현 방식"><button data-l2-display="map">학습 지도</button><button data-l2-display="reader">읽기 목록</button><button data-l2-display="original">원본 도식</button></div><button id="l2-relations">관계 목록</button><button id="l2-course">입문 과정</button>';
document.querySelector('.layerbar').after(controls);
const coursebar=document.createElement('div');coursebar.id='l2-coursebar';coursebar.hidden=true;document.querySelector('.view-head').before(coursebar);
$('sidebar').querySelector('.quick').insertAdjacentHTML('beforebegin','<button id="l2-start" class="primary">기초부터 학습하기</button>');
$('sidebar').querySelector('.quick').insertAdjacentHTML('beforeend','<button data-l2-lab="deploy">배포 통합 실습</button><button data-l2-lab="network">요청·통신 실습</button><button data-l2-lab="fault">구성 요소 장애</button>');
function syncDisplay(){
 for(const b of document.querySelectorAll('[data-l2-display]'))b.setAttribute('aria-pressed',String(b.dataset.l2Display===display));
 canvas.hidden=display==='reader';reader.hidden=display!=='reader';$('l2-relations').hidden=view.typ==='deployment'; 
 if(display==='reader')renderReader();
 $('legend').textContent=display==='map'?'번호를 선택하면 관계 해설 · 점선: 관측/논리 관계':'기존 아틀라스 원본';
}
function nodeButton(k,extra=''){
 let e=E[k];return '<button class="l2-entry" data-l2-node="'+esc(k)+'"><small>'+esc(kkind[e.kind]||e.kind)+extra+'</small><strong>'+esc(e.name)+'</strong><span>'+esc(e.ko)+'</span></button>';
}
function relationButton(v,i){
 let a=v.typ==='sequence'?v.steps[i]:v.edges[i],p=v.typ==='sequence'?v.participants: E,s=v.typ==='sequence'?p[+a[0]]:eName(a[0]),t=v.typ==='sequence'?p[+a[1]]:eName(a[1]);
 return '<button class="l2-link" data-l2-relation="'+i+'"><b>'+String(i+1).padStart(2,'0')+' · '+esc(s)+' → '+esc(t)+'</b><span>'+esc(rel(v,i)?.explanation||a[2])+'</span><small>'+esc(a[2])+'</small></button>';
}
function renderReader(){
 let v=view,h='<p class="l2-reader-intro">각 항목을 선택하면 해설이 열립니다. 전체 도식에서 위치를 확인하려면 학습 지도 또는 원본 도식을 선택하세요.</p>';
 if(v.typ==='graph'){for(const [g,keys] of groups(v))h+='<h2>'+esc(g)+'</h2><div class="l2-card-grid">'+keys.map(k=>nodeButton(k)).join('')+'</div>';h+='<h2>관계 '+v.edges.length+'개</h2>'+v.edges.map((_,i)=>relationButton(v,i)).join('');}
 else if(v.typ==='sequence'){h+='<h2>참여자</h2><div class="l2-card-grid">'+v.participants.map((p,i)=>'<button class="l2-entry" data-l2-actor="'+i+'"><strong>'+esc(p)+'</strong></button>').join('')+'</div><h2>단계별 상호작용</h2>'+v.steps.map((_,i)=>relationButton(v,i)).join('');}
 else {h+='<p>'+esc(v.extra||v.summary)+'</p>';for(const [i,[name,items,kind]] of v.layout.entries()){h+='<h2>'+esc(name)+'</h2><div class="l2-card-grid">';for(const [j,item] of items.entries()){let ks=findEntities(item).filter(k=>E[k]);if(ks.length){for(const k of ks)h+='<button class="l2-entry" data-l2-instance="'+i+':'+j+':'+esc(k)+'"><small>'+esc(name)+' · '+esc(kkind[E[k].kind]||E[k].kind)+'</small><strong>'+esc(eName(k))+'</strong><span>'+esc(E[k].ko)+'</span></button>';}else h+='<button class="l2-entry" data-deploy-select="'+i+':'+j+'"><strong>'+esc(item)+'</strong></button>';}h+='</div>';}}
 reader.innerHTML=h;
}
renderDiagram=function(){
 canvas.hidden=false;
 let original=view.svg,custom=display==='map'&&view.typ==='graph';
 if(custom)view.svg=graphSvg(view);
 try{B.diagram()}finally{view.svg=original}
 syncDisplay();
 if(custom&&fitScale<.85){let z=Math.min(1,Math.max(.85,fitScale));pos={x:(canvas.clientWidth-size.w*z)/2,y:Math.max(22,(canvas.clientHeight-size.h*z)/2),z};if(size.w*z>canvas.clientWidth)pos.x=12;transform();}
};
function chosenRelation(){return selected&&(selected.type==='edge'||selected.type==='step')?rel(view,+selected.key):null;}
relationKo=function(label){const r=chosenRelation();return r&&r.label===label?r.explanation:B.relation(label)};
sourceContext=function(){return ''};
function roleDetails(k,where){
 const e=E[k],c=L.concepts[k];if(!e)return '';
 const physical=where||({api:'Control Plane · kubeadm Static Pod',etcd:'Control Plane · kubeadm stacked etcd Static Pod',cm:'Control Plane · kubeadm Static Pod',sched:'Control Plane · kubeadm Static Pod',kl:'각 노드 · 호스트 프로세스',ct:'각 노드 · 호스트 프로세스',proxy:'해당 노드 · 일반적으로 DaemonSet',felix:'Calico 노드 에이전트',dns:'클러스터 내 CoreDNS Pod',csic:'CSI Controller 실행 환경 (선택)',csin:'적격 노드의 CSI Node Plugin (선택)',gwc:'Gateway Controller 실행 환경 (선택)',gwd:'Gateway 데이터 경로 (선택)',metrics:'클러스터 Add-on Pod (선택)'})[k];
 let parent=groups(view).find(([_,ks])=>ks.includes(k))?.[0];
 let h='<section class="l2-detail-block"><h3>이 구성 요소 이해하기</h3><p>'+esc(e.ko)+'</p>';
 if(physical||parent)h+='<p><b>위치 / 소속</b> · '+esc(physical||parent)+'</p>';
 if(c)h+='<dl class="l2-dl">'+[['왜 필요한가요?',c[0]],['입력',c[1]],['처리 결과',c[2]],['혼동하지 않기',c[3]]].map(([a,b])=>'<dt>'+a+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl>';
 else h+='<p class="source-note">이 항목의 원본 역할은 '+esc(e.desc)+'입니다. 내부 기능은 독립 서버가 아닐 수 있고 API 객체는 실행 프로그램이 아닙니다. 아래 도식 해설에서 구체적인 맥락을 확인합니다.</p>';
 return h+'</section>';
}
renderDetail=function(){
 B.detail();let el=$('detail-content'),d=selected;
 if(d?.type==='node'){el.querySelector('h2')?.insertAdjacentHTML('afterend',roleDetails(d.key));let lead=el.querySelector('.lead');if(lead)lead.remove();}
 if(d?.type==='deploy'&&chosenInstance){let [i,j,k]=chosenInstance.split(':');if(d.key===i+':'+j&&E[k])el.querySelector('h2')?.insertAdjacentHTML('afterend','<h3>선택한 실행 인스턴스 · '+esc(eName(k))+'</h3>'+roleDetails(k,view.layout[+i][0]));}
 if(d&&(d.type==='edge'||d.type==='step')){
  const r=chosenRelation();if(r){let a=d.type==='edge'?eName(r.source):view.participants[+r.source],b=d.type==='edge'?eName(r.target):view.participants[+r.target];let kind=relationType(a,b,r.label);el.querySelector('h2')?.insertAdjacentHTML('afterend','<p class="l2-relation-type"><b>'+esc(kind)+'</b> · '+esc(a)+' → '+esc(b)+'</p>');
  el.querySelectorAll('.source-note').forEach(p=>{if(p.textContent.includes('관계 유형 안내'))p.textContent='관계 ID '+r.id+' · 원본 도식에 연결된 개별 해설';});}
 }
 let guide=[...el.children].find(n=>n.tagName==='H3'&&n.textContent.startsWith('해설서 · '));
 if(guide){let disclosure=document.createElement('details');disclosure.className='l2-guide';disclosure.open=!d||tab!=='overview';let s=document.createElement('summary');s.textContent='원문 해설과 참고 자료 · '+view.id;disclosure.append(s);guide.before(disclosure);let cur=guide.nextSibling;guide.remove();while(cur){let next=cur.nextSibling;disclosure.append(cur);cur=next}}
 el.setAttribute('aria-live','polite');
};
renderHeader=function(){
 B.header();const c=trail.length?trail:ancestors(view.id);$('crumb').innerHTML=c.filter(id=>id!==view.id).map(id=>'<button data-go="'+id+'">'+esc(titleFor(id))+'</button> › ').join('')+'<strong>'+esc(view.title)+'</strong>';
 $('scope').textContent=({C1:'전체 시스템',C2:'실행 프로그램',C3:'내부 기능',DEP:'실제 배치',DYN:'동작 흐름',AUX:'보조 개념',SL:'전체 인프라'})[view.id.split('-')[0]]+' · '+view.id;
 if(view.id==='C2-01')$('subtitle').textContent='쿠버네티스를 구성하는 독립 실행 프로그램입니다. C4 Container는 Kubernetes Container와 다른 개념입니다.';
 renderCoursebar();
};
function renderCoursebar(){
 coursebar.hidden=!guided;if(!guided)return;
 let l=L.lessons[lesson];coursebar.innerHTML='<b>입문 '+(lesson+1)+'/10</b><span>'+esc(l.title)+'</span><button data-l2-lesson="'+lesson+'">학습 설명</button><button data-l2-lesson="'+Math.min(9,lesson+1)+'" '+(lesson===9?'disabled':'')+'>다음</button>';
}
function displayMode(mode){
 if(!['map','reader','original'].includes(mode))return;if(mode===display)return;display=mode;save('v2-display',mode);
 if(mode!=='reader')canvas.hidden=false;
 renderDiagram();applySelection();syncDisplay();
}
function selectNode(k){chosenInstance=null;if(E[k]&&view.nodes.includes(k))select({type:'node',key:k});}
function showRelations(){let v=view;modal('관계 목록 · '+v.id,(v.typ==='sequence'?v.steps:v.edges||[]).map((_,i)=>relationButton(v,i)).join('')||'<p>이 배치도는 노드별 실행 위치를 보여줍니다.</p>');}
function selectRelation(i){$('modal').close();if(view.typ==='sequence'){stop();setStep(i);}else select({type:'edge',key:String(i)});shell.classList.remove('hide-detail','maximized');}
function lessonModal(n){
 lesson=Math.max(0,Math.min(9,n));guided=true;save('lesson-index',lesson);renderCoursebar();let l=L.lessons[lesson],a=answers[lesson];
 modal('입문 과정 '+(lesson+1)+' / '+L.lessons.length,'<div class="l2-lesson"><div class="l2-progress"><span style="width:'+(Object.keys(answers).filter(k=>answers[k]===L.lessons[+k]?.answer).length/10*100)+'%"></span></div><h2>'+esc(l.title)+'</h2><p class="l2-situation">'+esc(l.situation)+'</p><div class="l2-card-grid">'+l.concepts.map(([n,d])=>'<div class="l2-concept"><b>'+esc(n)+'</b><p>'+esc(d)+'</p></div>').join('')+'</div><h3>그림에서 확인하기</h3><div class="related">'+l.views.map(id=>'<button data-l2-lesson-view="'+id+'">'+esc(titleFor(id))+'</button>').join('')+'</div>'+(l.lab?'<button class="primary" data-l2-lab="'+l.lab+'">상태 변화 실습 시작</button>':'')+'<h3>이해도 확인</h3><p>'+esc(l.question)+'</p>'+l.choices.map((t,i)=>'<button class="result l2-answer '+(a===i?'chosen':'')+'" data-l2-answer="'+i+'">'+esc(t)+'</button>').join('')+(a===undefined?'':'<p class="l2-feedback '+(a===l.answer?'correct':'incorrect')+'">'+(a===l.answer?'정답입니다. ':'다시 생각해 보세요. ')+esc(l.why)+'</p>')+'<div class="l2-lesson-actions"><button data-l2-lesson="'+(lesson-1)+'" '+(lesson===0?'disabled':'')+'>이전 학습</button><button data-l2-lesson-index>전체 과정</button><button class="primary" data-l2-lesson="'+(lesson+1)+'" '+(lesson===9?'disabled':'')+'>다음 학습</button></div></div>');
}
function courseIndex(){modal('쿠버네티스 입문 학습','<p>서버 한 대에서 시작해 8노드 클러스터까지 학습합니다. 다이어그램 열람과 이해도 확인은 별도로 기록합니다.</p>'+L.lessons.map((l,i)=>'<button class="result" data-l2-lesson="'+i+'"><strong>'+String(i+1).padStart(2,'0')+' · '+esc(l.title)+'</strong><small>'+(answers[i]===l.answer?'✓ 개념 확인 완료':'학습 및 이해도 확인')+'</small></button>').join('')+'<button id="l2-free">자유 탐색 계속하기</button>');}
const deploySteps=[
 ['배포 전','운영자가 API Deployment의 replicas: 3을 준비합니다. 아직 객체가 없습니다.','없음','0','0','0','DYN-03'],
 ['API 객체 등록','API Server가 변경 요청을 검증하고 상태를 기록합니다.','3','0','0','0','DYN-03'],
 ['ReplicaSet과 Pod 생성','Controller가 목표에 맞춰 ReplicaSet과 Pod 객체를 생성합니다.','3','3','0','0','DYN-04'],
 ['노드 배정','Scheduler가 미배정 Pod 각각에 실행 노드를 선택합니다. 예시는 세 Worker에 분산한 경우입니다.','3','3','3','0','DYN-05'],
 ['런타임 실행','kubelet이 CRI를 통해 이미지와 Sandbox를 준비하고 컨테이너를 실행합니다.','3','3','3','0','DYN-06'],
 ['Ready 및 연결 대상','이 예시에서는 모두 준비 검사에 성공하고 EndpointSlice에 반영됩니다.','3','3','3','3','DYN-07']
];
const netSteps=[
 ['이름 조회','클라이언트 측 DNS 리졸버에서 도메인 주소를 조회합니다.','lab.example.test','DNS → 192.0.2.20','DYN-08'],
 ['외부 HTTPS','브라우저가 서비스 진입 주소로 TCP/TLS 연결을 시작합니다.','브라우저','192.0.2.20:443','DYN-10'],
 ['Gateway / Nginx','설정된 프록시가 TLS를 처리하고 HTTP 요청을 Web 경로로 전달합니다.','Gateway proxy','Web backend','DYN-10'],
 ['API Service 접속','Nginx가 API Service의 논리 VIP에 새 TCP 연결을 요청합니다.','10.244.1.10','10.96.0.100:8080','DYN-09'],
 ['커널 DNAT','iptables 예시에서 커널이 백엔드를 선택하고 목적지 IP를 변경합니다.','10.244.1.10','10.244.2.10:8080','DYN-09'],
 ['노드 간 전달','원격 Pod라면 Calico VXLAN 예시에서 외부 UDP 터널을 통해 내부 패킷을 전달합니다.','Node A → Node B','UDP 4789 · 내부 Pod IP 보존','DYN-11'],
 ['데이터 저장','Java API가 PostgreSQL로 별도의 SQL 연결을 사용해 트랜잭션을 수행합니다.','Java API','PostgreSQL :5432','C2-06'],
 ['응답','요청 성공 예시에서 HTTP 201을 반환합니다. TCP 응답은 필요한 역변환을 거칩니다.','API / 프록시','브라우저','DYN-10']
];
const faultData={
 api:['API Server','새 상태 조회·변경 제한','기존 앱과 설치된 전달 규칙은 유지될 수 있음','다른 정상 API Server와 etcd의 가용성 확인','C3-01'],
 etcd:['etcd 과반수 상실','새 로그 커밋 제한','기존 앱은 다른 의존성이 정상이라면 유지 가능','멤버 간 통신·디스크·리더·과반수 확인','AUX-11'],
 sched:['Scheduler','신규 미배정 Pod의 배정 지연','이미 배정된 컨테이너와 클라이언트 트래픽 유지 가능','Pod 이벤트와 Scheduler 리더·로그 확인','DYN-05'],
 cm:['Controller Manager','복제 수 조정·대체 객체 생성 지연','이미 실행된 Pod 유지 가능','Controller 리더 및 API 객체 상태 확인','DYN-14'],
 kl:['kubelet','해당 노드의 새 실행 관리·상태 보고 제한','이미 실행 중인 컨테이너는 일시 유지 가능','Lease, Node 상태, 런타임 및 kubelet 로그 확인','DYN-15'],
 dns:['CoreDNS','새 클러스터 이름 조회 실패 가능','기존 연결 및 캐시된 주소 접근 유지 가능','DNS Pod, Service와 EndpointSlice 상태 확인','DYN-08'],
 proxy:['kube-proxy','Service 전달 규칙 갱신 지연','기존 규칙은 남을 수 있음','커널 규칙과 EndpointSlice 변경 비교','DYN-09'],
 cni:['CNI / 네트워크','새 Pod 네트워크 설정 또는 통신 실패 가능','기존 연결의 영향은 고장 범위에 따라 다름','CNI 오류, Node 경로, 정책 확인','DYN-11'],
 csin:['CSI Node','새 볼륨 준비·게시 실패 가능','기존 마운트는 저장소 장애 여부에 따라 유지 가능','PVC, VolumeAttachment, CSI 로그 확인','DYN-12'],
 pg:['PostgreSQL','리소스·DB 작업 실패 가능','DB가 필요 없는 정적 웹 페이지는 유지 가능','DB 연결, 저장소와 트랜잭션 상태 확인','DEP-11']
};
function lab(kind,reset=true){
 if(reset)labStep=0;labType=kind;
 if(kind==='fault'){
 let f=faultData[labFault];
 modal('구성 요소 장애 실습','<p>해당 기능의 정상 대체 인스턴스가 없고 다른 의존성은 정상이라는 교육용 가정입니다. 실제 장애를 실행하지 않습니다.</p><div class="l2-card-grid">'+Object.entries(faultData).map(([k,a])=>'<button class="l2-entry '+(k===labFault?'l2-failed':'')+'" data-l2-fault="'+k+'"><b>'+esc(a[0])+'</b><span>'+(k===labFault?'장애 가정':'정상 가정')+'</span></button>').join('')+'</div><div class="l2-feedback incorrect"><b>제한 기능</b><p>'+esc(f[1])+'</p></div><div class="l2-feedback correct"><b>유지 가능 기능</b><p>'+esc(f[2])+'</p></div><p><b>확인 순서</b> '+esc(f[3])+'</p><button data-go="'+f[4]+'">상세 도식 열기</button> <button id="l2-quorum">3멤버 Quorum 실습</button>');return;
 }
 let steps=kind==='deploy'?deploySteps:netSteps,i=Math.max(0,Math.min(steps.length-1,labStep)),s=steps[i];
 let state=kind==='deploy'?'<div class="l2-state">'+[['목표 복제 수',s[2]],['Pod 객체',s[3]],['배정',s[4]],['Ready',s[5]]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div><div class="l2-card-grid">'+[0,1,2].map(n=>'<div class="l2-concept"><b>WK-0'+(n+2)+'</b><p>'+(i<3?'아직 미배정':i===3?'API Pod · 배정됨':i===4?'API Pod · 실행 중':'API Pod · Ready')+'</p></div>').join('')+'</div>':'<div class="l2-packet"><div><small>출발</small><b>'+esc(s[2])+'</b></div><span aria-hidden="true">→</span><div><small>목적지 / 관측값</small><b>'+esc(s[3])+'</b></div></div>';
 modal(kind==='deploy'?'배포 전체 과정':'클라이언트 요청과 패킷 경로','<p class="source-note">대표적인 성공 인과관계를 단계별로 단순화한 예시입니다. 실제 작업은 비동기적이며 주소·배치·구현에 따라 다릅니다.</p><div class="l2-progress"><span style="width:'+((i+1)/steps.length*100)+'%"></span></div><h2>'+(i+1)+' / '+steps.length+' · '+esc(s[0])+'</h2><p>'+esc(s[1])+'</p>'+state+'<div class="l2-lesson-actions"><button data-l2-lab-step="'+(i-1)+'" '+(i===0?'disabled':'')+'>이전</button><button data-l2-lab-step="'+(i+1)+'" '+(i===steps.length-1?'disabled':'')+'>다음 단계</button><button data-go="'+s.at(-1)+'">관련 원본 도식</button></div><div class="l2-steps">'+steps.map((a,j)=>'<button aria-current="'+(j===i?'step':'false')+'" data-l2-lab-step="'+j+'">'+(j+1)+'. '+esc(a[0])+'</button>').join('')+'</div>');
}
results=function(q){
 let s=q.toLowerCase().trim();if(!s){$('results').innerHTML='<h3>추천 시작점</h3>'+['DEP-01','C1-01','C2-01','AUX-03','DEP-09'].map(id=>'<button class="result" data-go="'+id+'">'+id+' · '+esc(V[id].title)+'</button>').join('');return;}
 const aliases={파드:'pod',포드:'pod',스케줄러:'scheduler',컨트롤러:'controller',노드:'node',서비스:'service',컨테이너:'container',볼륨:'volume',디플로이먼트:'deployment',네임스페이스:'namespace',쿠버네티스:'kubernetes',이티씨디:'etcd'};
 s=aliases[s]||s;let result=[];
 for(const [k,e] of Object.entries(E)){let name=e.name.toLowerCase(),desc=(e.ko+' '+e.desc).toLowerCase(),score=name===s?100:name.startsWith(s)?80:name.includes(s)?65:desc.includes(s)?20:0;if(!score)continue;let id=M.nav[k]&&V[M.nav[k]]?.nodes.includes(k)?M.nav[k]:matchingViews(k)[0];if(id)result.push({score,html:'<button class="result" data-find="'+id+'|'+esc(k)+'"><b>'+esc(e.name)+'</b><small>'+esc(e.ko)+' · '+id+'</small></button>'});}
 for(const v of M.views){let title=(v.id+' '+v.title).toLowerCase(),score=v.id.toLowerCase()===s?100:title.includes(s)?65:v.chapter.toLowerCase().includes(s)?10:0;if(score)result.push({score,html:'<button class="result" data-go="'+v.id+'"><b>'+v.id+' · '+esc(v.title)+'</b><small>다이어그램 · '+esc(v.summary)+'</small></button>'});}
 for(const v of M.views){for(const [i,r] of (R[v.id]||[]).entries()){if(r.label.toLowerCase().includes(s))result.push({score:30,html:'<button class="result" data-l2-find-relation="'+v.id+'|'+i+'"><b>'+esc(r.label)+'</b><small>관계 · '+v.id+' · '+esc(r.explanation)+'</small></button>'});}}
 result.sort((a,b)=>b.score-a.score);$('results').innerHTML=result.slice(0,60).map(x=>x.html).join('')||'<p>일치하는 항목이 없습니다.</p>';
};
function restoreHash(hash=location.hash){
 const [id,type,key,st]=hash.slice(1).split('/');if(!V[id])return null;let d=null,k='';try{k=decodeURIComponent(key||type||'')}catch{return {id}}
 const v=V[id];if(type==='node'&&v.nodes.includes(k))d={type,key:k};else if(type==='edge'&&v.edges?.[+k]&&String(+k)===k)d={type,key:k};else if(type==='step'&&v.steps?.[+k]&&String(+k)===k)d={type,key:k};else if(type==='actor'&&v.participants?.[+k])d={type,key:k};else if(type==='deploy'&&v.layout?.[+k.split(':')[0]]&&/^\d+:-?\d+$/.test(k)){let [i,j]=k.split(':').map(Number);if(j===-1||v.layout[i][1][j])d={type,key:k}}else if(type==='route'&&v.typ==='deployment'&&/^\d+$/.test(k))d={type,key:k};else if(v.nodes.includes(k))d={type:'node',key:k};
 const stepValue=d?.type==='step'?+d.key:Number(st||0);
 return {id,selected:d,step:Number.isFinite(stepValue)?stepValue:0};
}
function syncHash(){
 const d=selected;let hash='#'+view.id+(d?'/'+d.type+'/'+encodeURIComponent(d.key):'')+(view.typ==='sequence'&&d?.type!=='step'&&d?'/'+step:'');
 try{history.replaceState(null,'',hash)}catch{}
}
record=function(){B.record();if(cursor>=0)Object.assign(hist[cursor],{step,tab,selected:selected?{...selected}:null});};
back=function(delta){if(cursor+delta<0||cursor+delta>=hist.length)return;record();cursor+=delta;let h=hist[cursor];go(h.id,{history:true,trail:h.trail||[],pos:h.pos,selected:h.selected,step:h.step,tab:h.tab});};
go=function(id,opts={}){
 if(!V[id])return;chosenInstance=null;if(opts.drill)drillStack.push({id:view.id,trail:[...trail],pos:{...pos},selected,step,tab});else if(!opts.history&&!opts.parentRestore)drillStack=[];
 if(display!=='reader')canvas.hidden=false;
 B.go(id,opts);
 if(opts.selected&&view.typ==='sequence'&&opts.selected.type!=='step'){selected=opts.selected;applySelection();}
 if(opts.tab)tab=opts.tab;
 renderDetail();syncHash();if(opts.drill&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&display!=='reader')world.animate?.([{opacity:.25},{opacity:1}],{duration:220});renderCoursebar();
};
parent=function(){let p=drillStack.pop();if(p&&p.id===trail.at(-1)){go(p.id,{...p,parentRestore:true});return}B.parent()};
select=function(d,show=true){if(d?.type!=='deploy'||(chosenInstance&&!chosenInstance.startsWith(d.key+':')))chosenInstance=null;B.select(d,show);syncHash();if(display==='reader'){reader.querySelectorAll('[data-l2-node],[data-l2-relation],[data-l2-actor],[data-l2-instance]').forEach(b=>{let active=d&&(d.type==='node'&&b.dataset.l2Node===d.key||d.type==='edge'&&b.dataset.l2Relation===d.key||d.type==='actor'&&b.dataset.l2Actor===d.key||d.type==='deploy'&&b.dataset.l2Instance===chosenInstance);b.classList.toggle('l2-selected',!!active);if(active)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}};
setStep=function(n,show=true){B.step(n,show);syncHash();if(view.typ==='sequence'){$('step-desc').textContent=rel(view,step)?.explanation||$('step-desc').textContent;}};
$('back').onclick=()=>back(-1);$('forward').onclick=()=>back(1);$('parent').onclick=parent;
$('play').onclick=function(){if(view.typ!=='sequence')return;if(playing){stop();return}if(step===view.steps.length-1)setStep(0);$('play').textContent='Ⅱ 일시정지';playing=setInterval(()=>{if(step>=view.steps.length-1){stop();return}setStep(step+1)},5000/Number($('speed').value))};
$('speed').onchange=()=>{if(playing){stop();$('play').click()}};
$('l2-relations').onclick=showRelations;$('l2-course').onclick=courseIndex;$('l2-start').onclick=()=>lessonModal(lesson);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.l2Display)displayMode(d.l2Display);
 else if(d.l2Node)selectNode(d.l2Node);
 else if(d.l2Relation!==undefined)selectRelation(+d.l2Relation);
 else if(d.l2Actor!==undefined)select({type:'actor',key:d.l2Actor});
 else if(d.l2Instance){chosenInstance=d.l2Instance;let [i,j]=d.l2Instance.split(':');select({type:'deploy',key:i+':'+j});}
 else if(d.l2Lesson!==undefined)lessonModal(+d.l2Lesson);
 else if(d.l2LessonIndex!==undefined)courseIndex();
 else if(d.l2LessonView){$('modal').close();go(d.l2LessonView);}
 else if(d.l2Answer!==undefined){answers[lesson]=+d.l2Answer;save('lesson-answers',answers);lessonModal(lesson);}
 else if(d.l2Lab)lab(d.l2Lab);
 else if(d.l2LabStep!==undefined){labStep=+d.l2LabStep;lab(labType,false)}
 else if(d.l2Fault){labFault=d.l2Fault;lab('fault',false)}
 else if(d.l2FindRelation){let [id,i]=d.l2FindRelation.split('|');$('modal').close();go(id);selectRelation(+i)}
 else if(b.id==='l2-free'){guided=false;renderCoursebar();$('modal').close()}
 else if(b.id==='l2-quorum')fault();
});
const initial=restoreHash(initialAtlasHash);if(initial&&initial.id!==view.id||initial?.selected)go(initial.id,{selected:initial.selected,step:initial.step});
else {renderHeader();renderDiagram();applySelection();renderDetail();syncHash()}
window.addEventListener('hashchange',()=>{let h=restoreHash();if(h)go(h.id,{selected:h.selected,step:h.step})});
if(!readStore('v2-welcome',false)&&(!initial||initial.id==='C1-01'&&!initial.selected)){save('v2-welcome',true);courseIndex();}
window.atlasV2={version:2,coverage:Object.values(R).reduce((n,x)=>n+x.length,0),lessonCount:L.lessons.length};
})();

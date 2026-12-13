/* Experimental atlas: a continuous coordinate space, shared reference data, separate from v3. */
(function(){
'use strict';
const M=JSON.parse(document.getElementById('atlas-data').textContent), E=M.elements, V=Object.fromEntries(M.views.map(v=>[v.id,v]));
const C=JSON.parse(document.getElementById('element-data').textContent).records,R=JSON.parse(document.getElementById('relationship-data').textContent).records;
const $=id=>document.getElementById(id), N='http://www.w3.org/2000/svg';
const el=(name,attrs={},parent)=>{let n=document.createElementNS(N,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(parent)parent.append(n);return n;};
const text=(parent,x,y,str,size=40,fill='#20354d',weight=600,anchor='start')=>{let n=el('text',{x,y,'font-size':size,fill,'font-weight':weight,'text-anchor':anchor,'pointer-events':'none'},parent);n.textContent=str;return n;};
const html=(tag,props={},parent)=>{let n=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='text')n.textContent=v;else if(k==='class')n.className=v;else n.setAttribute(k,v);}if(parent)parent.append(n);return n;};
const color={control:'#366bb7',runtime:'#117d75',network:'#117d75',storage:'#a16a25',app:'#177d75',external:'#687d94',logical:'#8259a8',fault:'#b64c46'};
const fill={control:'#eaf1fc',runtime:'#e7f5f1',network:'#e7f5f1',storage:'#fff2df',app:'#e8f5ef',external:'#f1f4f8',logical:'#f2ebfa'};
const short={k8s:'앱 배치·실행 상태 관리',lab:'HTTP 요청 처리 처리',user:'클라이언트',ops:'배포·운영',api:'공통 상태 조회·변경',etcd:'관리 객체 상태 저장',cm:'목표 상태 조정',sched:'실행 노드 결정',kl:'노드의 Pod 실행 관리',ct:'이미지·컨테이너 관리',shim:'태스크 실행 보조',runc:'격리된 프로세스 시작',kernel:'호스트 실행·I/O',proxy:'Service 전달 규칙',cni:'Pod 네트워크 구성',felix:'경로·정책 규칙 설정',calctrl:'Calico 상태 조정',rules:'실제 커널 패킷 전달',dns:'서비스 이름 해석',prov:'볼륨 생성 요청',attach:'노드 볼륨 연결 요청',csic:'저장소 관리 RPC',csin:'노드 볼륨 사용 준비',registrar:'드라이버 소켓 등록',gwc:'프록시 설정 변환',gwd:'실제 HTTP/TLS 전달',metrics:'최근 사용량 제공',ccm:'클라우드 연동',obs:'로그·메트릭 수집',browser:'클라이언트 단말',web:'정적 파일·API 전달',app:'요청 업무 처리',pg:'리소스·앱 데이터',redis:'선택적 캐시',reg:'실행 이미지 공급',store:'실제 영속 저장소',extdns:'공개 이름 해석',extlb:'클라이언트 연결 분산',apilb:'관리 연결 분산',idp:'외부 신원 검증',ci:'빌드·배포 자동화',monitor:'관측·경보',backup:'복구 사본',updns:'외부 이름 조회',extdb:'선택적 외부 DB',cloud:'외부 인프라 API',kubectl:'관리 CLI'};
const names={api:'API Server',cm:'Controller Manager',sched:'Scheduler',kl:'kubelet',ct:'containerd',gwc:'Gateway Controller',gwd:'Gateway Proxy',csic:'CSI Controller',csin:'CSI Node',felix:'Calico Felix',calctrl:'Calico controllers',cni:'Calico CNI',rules:'Kernel datapath',kernel:'Linux kernel',prov:'Provisioner',attach:'Attacher',registrar:'CSI Registrar',metrics:'Metrics Server',proxy:'kube-proxy',app:'Java API',web:'Nginx',pg:'PostgreSQL'};
const name=k=>names[k]||E[k]?.name||k;
const baseShell=document.querySelector('.shell'),header=document.querySelector('header');
const gnb=html('div',{class:'atlas-gnb',role:'navigation','aria-label':'아틀라스 버전'});
for(const [mode,label] of [['classic','기존 아틀라스'],['experimental','실험 아틀라스']])html('button',{'data-atlas-mode':mode,text:label},gnb);
header.after(gnb);document.body.classList.add('atlas-gnb-ready');
const root=html('section',{id:'exp-atlas',hidden:'','aria-label':'실험 아틀라스'},document.body);
root.innerHTML='<main id="exp-main"><div class="exp-head"><div><h1>통합 아키텍처 지도</h1><p>휠·핀치로 확대하고 드래그로 이동합니다. 항목 선택: 해설 · 더블클릭: 확대.</p></div><div class="exp-head-actions"><button data-exp-focus="system">전체 구조</button><button data-exp-focus="logical">논리 구조</button><button data-exp-focus="physical">8노드 배치</button><button id="exp-inspect-toggle" aria-label="해설 표시">해설</button></div></div><div id="exp-canvas" tabindex="0" aria-label="연속 확대 지도"><svg id="exp-svg" xmlns="'+N+'" role="group" aria-label="쿠버네티스 통합 지도"></svg><div class="exp-map-tools"><button id="exp-minus" aria-label="축소">−</button><span id="exp-scale">100%</span><button id="exp-plus" aria-label="확대">+</button><button id="exp-fit" aria-label="전체 맞춤">⛶</button></div><div id="exp-minimap" aria-label="미니맵"></div><div class="exp-map-legend">실선: 상호작용 · 점선: 관측·의존 · 선택한 관계는 해설에서 확인</div></div><div id="exp-scenario"><div class="exp-scenario-row"><label for="exp-scenario-select">동작 시나리오</label><select id="exp-scenario-select"><option value="">선택 안 함</option></select><button id="exp-prev" aria-label="이전 단계">◀</button><button id="exp-play">재생</button><button id="exp-next" aria-label="다음 단계">▶</button><input id="exp-scrub" type="range" min="0" max="0" value="0" aria-label="동작 단계"><span id="exp-count"></span><label class="exp-follow"><input id="exp-follow" type="checkbox" checked> 경로 따라가기</label></div><div id="exp-state" hidden></div></div></main><aside id="exp-inspector"><div class="exp-inspector-head"><b>해설</b><button id="exp-close" aria-label="해설 닫기">×</button></div><div id="exp-detail"></div></aside>';
const canvas=$('exp-canvas'),svg=$('exp-svg'),detail=$('exp-detail');
const WW=7600,HH=5150, anchors=new Map(), layers=[], links=[], boxes={}, nodes=[], physicalNodes={}, overviewLabels=[];
let camera={x:0,y:0,z:.1},initialized=false,mode='classic',selection=null,scenario=null,step=0,playing=null,raf=0,pointer=new Map(),gesture=null,moved=false,downPick=null,focusAnim=0;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const world=el('g',{},svg);
const defs=el('defs',{},svg);
for(const [key,col] of Object.entries(color)){let m=el('marker',{id:'exp-arrow-'+key,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto-start-reverse'},defs);el('path',{d:'M0 0L10 5L0 10Z',fill:col},m);}
const bg=el('g',{},world), edgeLayer=el('g',{},world), cardLayer=el('g',{},world), overlay=el('g',{'pointer-events':'none'},world);
function box(parent,b,style={}){
 return el('rect',{x:b.x,y:b.y,width:b.w,height:b.h,rx:style.rx??28,fill:style.fill||'#fff',stroke:style.stroke||'#b5c4d4','stroke-width':style.sw||4,...(style.dash?{'stroke-dasharray':'16 10'}:{})},parent);
}
function anchor(id,b){anchors.set(id,{...b,cx:b.x+b.w/2,cy:b.y+b.h/2});}
function layer(g,limit){layers.push([g,limit]);return g;}
function hit(g,kind,id){g.setAttribute('data-exp-'+kind,id);g.setAttribute('tabindex','0');g.setAttribute('role','button');return g;}
function region(id,b,title,sub,theme='external',limit=0){
 boxes[id]=b;anchor(id,b);let g=el('g',{},bg);
 box(g,b,{fill:fill[theme],stroke:color[theme],sw:6,rx:42});
 let titleGroup=el('g',{},g);hit(titleGroup,'region',id);box(titleGroup,{x:b.x+20,y:b.y+18,w:b.w-40,h:140},{fill:fill[theme],stroke:'none',rx:20});
 let t=text(titleGroup,b.x+55,b.y+90,title,78,color[theme],750), subtext=text(titleGroup,b.x+57,b.y+135,sub,36,'#526579',500);overviewLabels.push({id,b,t,subtext,title});
 let children=el('g',{},cardLayer);if(limit)layer(children,limit);return children;
}
function zone(parent,b,title,theme){
 let behind=el('g',{},bg);layer(behind,b.y>=3100?.09:.105);box(behind,b,{fill:'#fff',stroke:color[theme],sw:3,dash:true,rx:25});let g=el('g',{},parent);
 text(g,b.x+30,b.y+59,title,49,color[theme],700);return g;
}
function simple(parent,id,k,b,theme='external',limit=0,loc=null,label=null){
 anchor(id,b);let g=hit(el('g',{},parent),'node',id);if(limit)layer(g,limit);g.setAttribute('aria-label',name(k)+(loc?' · '+loc:''));
 box(g,b,{fill:fill[theme],stroke:color[theme],sw:4,rx:23});
 text(g,b.x+22,b.y+46,label||name(k),Math.min(42,Math.max(22,b.w/Math.max(7,(label||name(k)).length)*1.45)),color[theme],740);
 if(b.h>88)text(g,b.x+22,b.y+85,short[k]||E[k]?.ko||'',Math.min(27,Math.max(17,b.w/Math.max(9,(short[k]||E[k]?.ko||'').length)*.8)),'#425a71',500);
 nodes.push({id,k,b,loc,g,theme});return g;
}
function edge(parent,id,from,to,kind,label,meta,visibleAt=0,bend=null){
 const a=anchors.get(from),b=anchors.get(to);if(!a||!b)return;
 let dx=b.cx-a.cx,dy=b.cy-a.cy,ax=a.cx,ay=a.cy,bx=b.cx,by=b.cy;
 if(Math.abs(dx)/(a.w+b.w)>Math.abs(dy)/(a.h+b.h)){ax+=Math.sign(dx)*a.w/2;bx-=Math.sign(dx)*b.w/2}else{ay+=Math.sign(dy)*a.h/2;by-=Math.sign(dy)*b.h/2}
 let d=bend||('M'+ax+' '+ay+(Math.abs(dx)>Math.abs(dy)?' H'+((ax+bx)/2)+' V'+by+' H'+bx:' V'+((ay+by)/2)+' H'+bx+' V'+by));
 let g=hit(el('g',{},parent),'edge',id);if(visibleAt)layer(g,visibleAt);
 let col=color[kind]||color.external;
 let p=el('path',{d,fill:'none',stroke:col,'stroke-width':7,'marker-end':'url(#exp-arrow-'+(color[kind]?kind:'external')+')',...(kind==='logical'?{'stroke-dasharray':'20 12'}:{})},g);
 el('path',{d,fill:'none',stroke:'transparent','stroke-width':40},g);
 let t=el('title',{},g);t.textContent=label;g.setAttribute('aria-label',label);
 links.push({id,from,to,kind,label,meta,g,p});return g;
}
const sectionLogical=region('logical',{x:650,y:120,w:5000,h:2750},'Kubernetes · 논리 구조','관리 상태와 실제 실행을 연결하는 프로그램', 'control',.105);
const sectionShop=region('lab-zone',{x:5770,y:120,w:1680,h:2750},'웹 서비스','업무 처리와 데이터 저장', 'app',.105);
const sectionPhysical=region('physical',{x:150,y:3100,w:7300,h:1900},'실제 배치 · 8노드','kubeadm · stacked etcd · Calico VXLAN · iptables', 'external',.09);
boxes.system={x:0,y:0,w:WW,h:HH};anchor('k8s',boxes.logical);anchor('lab',boxes['lab-zone']);
const external=el('g',{},cardLayer);
for(const [k,y] of [['ops',270],['reg',570],['apilb',870],['extdns',1170],['extlb',1470],['store',1770],['monitor',2070],['backup',2370]]){
 simple(external,k,k,{x:25,y,w:575,h:190},'external',.07);
}
const control=zone(sectionLogical,{x:730,y:325,w:4840,h:790},'Control Plane · 공통 관리 상태','control');
const runtime=zone(sectionLogical,{x:730,y:1170,w:4840,h:760},'Node runtime · 실행 관리','runtime');
const addons=zone(sectionLogical,{x:730,y:1980,w:4840,h:810},'Add-ons · 네트워크·저장소·확장','network');
function embedded(parent,id,k,b,theme,views){
 let g=simple(parent,id,k,b,theme);let base=nodes[nodes.length-1];
 if(!views.length)return;
 // Preserve original graph layout inside the program's bounding box. All descendants live in the same world coordinate space.
 const graphGroup=el('g',{},g);layer(graphGroup,.39);
 const slot={x:b.x+20,y:b.y+122,w:b.w-40,h:b.h-142};
 const itemH=slot.h/views.length;
 for(const [j,vid] of views.entries()){
  let v=V[vid];if(!v||v.typ!=='graph')continue;
  let parsed=new DOMParser().parseFromString(v.svg,'image/svg+xml'),source=parsed.documentElement;
  let child=document.importNode(source,true),prefix='exp-'+id+'-'+vid+'-';
  const idMap=new Map();child.querySelectorAll('[id]').forEach(n=>{let old=n.id;idMap.set(old,prefix+old);n.id=prefix+old;});
  child.querySelectorAll('*').forEach(n=>{for(const a of [...n.attributes]){let val=a.value;for(const [old,next] of idMap){val=val.replaceAll('url(#'+old+')','url(#'+next+')');if(val==='#'+old)val='#'+next;}if(val!==a.value)n.setAttribute(a.name,val);}});
  child.removeAttribute('width');child.removeAttribute('height');child.setAttribute('x',slot.x);child.setAttribute('y',slot.y+j*itemH);child.setAttribute('width',slot.w);child.setAttribute('height',itemH-8);child.setAttribute('preserveAspectRatio','xMidYMid meet');child.setAttribute('overflow','hidden');
  child.querySelectorAll('[data-node]').forEach(n=>{let key=n.dataset.node;n.removeAttribute('data-node');n.setAttribute('data-exp-inner',vid+'|'+key);n.setAttribute('tabindex','0');n.setAttribute('role','button');n.setAttribute('aria-label',name(key));});
  child.querySelectorAll('[data-edge]').forEach(n=>{let i=+n.dataset.edge,r=R[vid][i];n.removeAttribute('data-edge');n.setAttribute('data-exp-relation',vid+'|'+i);n.setAttribute('tabindex','0');n.setAttribute('role','button');n.setAttribute('aria-label',r.labelKo);
   let ts=[...n.querySelectorAll('text')];if(ts.length){ts[0].textContent=r.labelKo;for(let t of ts.slice(1))t.textContent='';}
   for(const p of [...n.querySelectorAll('path,line')]){let clone=p.cloneNode();clone.removeAttribute('id');clone.setAttribute('stroke','transparent');clone.setAttribute('stroke-width','16');clone.setAttribute('fill','none');n.insertBefore(clone,p);}
  });
  graphGroup.append(child);
 }
}
for(const [i,k] of ['cm','sched','api','etcd'].entries())embedded(control,k,k,{x:795+i*1190,y:420,w:1110,h:640},k==='etcd'?'storage':'control',k==='cm'?['C3-03','C3-04','C3-15']:[M.nav[k]]);
for(const [i,k] of ['kl','ct','kernel','proxy','cni','felix'].entries()){
 const b={x:790+i*790,y:1265,w:730,h:610};embedded(runtime,k,k,b,'runtime',M.nav[k]&&k!=='felix'?[M.nav[k]]:[]);
}
for(const [i,k] of ['dns','gwc','gwd','csic','csin','metrics'].entries())embedded(addons,k,k,{x:790+i*790,y:2070,w:730,h:660},k==='csic'||k==='csin'?'storage':'network',M.nav[k]?[M.nav[k]]:[]);
for(const [i,k] of ['browser','web','app','pg','redis'].entries()){
 simple(sectionShop,k,k,{x:5880,y:325+i*475,w:1450,h:350},k==='pg'?'storage':'app');
}
const extras=el('g',{},sectionLogical); // Compact supporting processes, revealed as the map is enlarged.
for(const [i,k] of ['shim','runc','rules','calctrl','prov','attach','registrar','ccm','obs'].entries()){
 const b={x:820+i*520,y:2738,w:480,h:45};anchor(k,b);
 // Anchor strip is below the main component cards; labels open the common explanation.
 let g=hit(el('g',{},extras),'node',k);box(g,b,{fill:'#fff',stroke:'#a5b5c7',rx:8,sw:2});text(g,b.x+15,b.y+31,name(k),24,'#34536e',600);nodes.push({id:k,k,b,g,theme:'external'});
}
for(const [i,k] of ['updns','idp','ci','cloud','extdb','kubectl','user'].entries()){
 const b={x:30+i*1010,y:2910,w:960,h:120};simple(cardLayer,k,k,b,'external',.20);
}
// Explicit logical relations: reuse data identities and meanings; connections cross region boundaries at component scale.
const logicalEdges=el('g',{},edgeLayer);layer(logicalEdges,.105);
const kinds={A:'control',O:'logical',D:'app',S:'storage',C:'runtime',L:'logical',I:'control',N:'network',F:'fault',P:'logical',R:'external'};
const used=new Set();
for(const vid of ['C1-01','C2-01','C2-03','C2-04','C2-05','C2-06','C2-07']){
 for(const [i,[a,b,l]] of V[vid].edges.entries()){
  if(a===b||!anchors.has(a)||!anchors.has(b)||used.has(a+'|'+b))continue;used.add(a+'|'+b);let r=R[vid][i];edge(logicalEdges,vid+'|'+i,a,b,kinds[r.kindCode]||'control',r.labelKo,{vid,i});
 }
}
// The physical zone has eight nodes, with actual instances and a separate representation of selected paths.
const dep=V['DEP-09'];const phyEdges=el('g',{},edgeLayer);layer(phyEdges,.09);
const cpZone=zone(sectionPhysical,{x:260,y:3300,w:7080,h:650},'Control Plane 3대 · stacked etcd','control');
const wkZone=zone(sectionPhysical,{x:260,y:4050,w:7080,h:790},'Worker 5대 · 예시 워크로드 분산','runtime');
const cpKeys=['api','etcd','sched','cm','kl','ct','proxy','felix'];
const wkKeys=[['kl','ct','proxy','felix','dns','web','rules'],['kl','ct','proxy','felix','dns','web','app','rules'],['kl','ct','proxy','felix','csic','app','rules'],['kl','ct','proxy','felix','gwc','gwd','app','rules'],['kl','ct','proxy','felix','csin','pg','rules']];
function physicalNode(parent,label,ks,b,theme){
 anchor(label,b);let node=hit(el('g',{},parent),'region',label);boxes[label]=b;let behind=el('g',{},bg);layer(behind,.09);box(behind,b,{fill:'#fff',stroke:color[theme],sw:5,rx:28});box(node,{x:b.x,y:b.y,w:b.w,h:75},{fill:'#fff',stroke:'none',rx:22});text(node,b.x+24,b.y+55,label+' · Linux 서버',42,color[theme],750);
 const detailGroup=el('g',{},node);layer(detailGroup,.18);
 let col=theme==='control'?4:2,ww=(b.w-50-(col-1)*15)/col,hh=theme==='control'?175:116;
 for(const [i,k] of ks.entries()){
  let loc=k==='rules'?'Linux 커널 데이터 경로':k==='kl'||k==='ct'?'호스트 프로세스':theme==='control'&&['api','etcd','sched','cm'].includes(k)?'kube-system · Static Pod':k==='felix'?'calico-system':k==='gwc'||k==='gwd'?'gateway-system':k==='csic'||k==='csin'?'storage-system':['web','app','pg'].includes(k)?'lab · Pod':'kube-system · Pod';
  let id=label+'/'+k,bb={x:b.x+25+(i%col)*(ww+15),y:b.y+82+Math.floor(i/col)*(hh+16),w:ww,h:hh};
  simple(detailGroup,id,k,bb,k==='pg'||k==='etcd'?'storage':theme,0,label+' · '+loc);
  physicalNodes[id]=k;
 }
 text(node,b.x+26,b.y+b.h-24,theme==='control'?'API·etcd / 제어 프로세스 / 노드 실행':'호스트 실행 / 시스템 Pod / 업무 Pod',30,'#526579',500);
}
for(let i=0;i<3;i++)physicalNode(cpZone,'CP-0'+(i+1),cpKeys,{x:330+i*2330,y:3400,w:2260,h:505},'control');
for(let i=0;i<5;i++)physicalNode(wkZone,'WK-0'+(i+1),wkKeys[i],{x:330+i*1405,y:4150,w:1360,h:640},'runtime');
simple(sectionPhysical,'physical-api-lb','apilb',{x:350,y:3180,w:1500,h:95},'control');
simple(sectionPhysical,'physical-service-lb','extlb',{x:5200,y:3180,w:1700,h:95},'network');
simple(sectionPhysical,'physical-store','store',{x:5600,y:4870,w:1650,h:100},'storage');
const phyRoutes=[
 ['management','physical-api-lb','CP-01/api','control','관리 API 연결 :6443','API LB가 정상 API Server로 TCP 연결을 전달합니다. 이 선은 대표 인스턴스 연결이며 CP 3대 모두 후보가 될 수 있습니다.',['C2-02','DYN-03']],
 ['management-b','physical-api-lb','CP-02/api','control','관리 API 연결 :6443','정상 API Server를 선택하는 예시입니다.',['C2-02','DYN-16']],
 ['management-c','physical-api-lb','CP-03/api','control','관리 API 연결 :6443','정상 API Server를 선택하는 예시입니다.',['C2-02','DYN-16']],
 ['raft-ab','CP-01/etcd','CP-02/etcd','storage','etcd 피어 통신 :2380','etcd 멤버 간 로그 복제 및 합의에 사용하는 피어 연결입니다.',['AUX-11','DYN-16']],
 ['raft-bc','CP-02/etcd','CP-03/etcd','storage','etcd 피어 통신 :2380','과반수가 필요하며 실제 리더는 동적으로 선출됩니다.',['AUX-11','DYN-16']],
 ['ingress','physical-service-lb','WK-04/gwd','network','클라이언트 HTTPS :443','클라이언트 연결은 예시의 Gateway Proxy에 전달됩니다. 관리 API 연결과 별개입니다.',['DYN-10']],
 ['gateway-web','WK-04/gwd','WK-02/web','network','Gateway → Web','Gateway의 HTTP 라우팅이 Web 백엔드로 연결되는 대표 경로입니다.',['DYN-10','C2-06']],
 ['web-api','WK-02/web','WK-03/app','network','Web → API Service','실제 Service VIP를 거쳐 선택된 API Pod로 연결되는 대표 경로입니다. 노드 간 패킷은 구성된 데이터 경로를 사용합니다.',['DYN-09','DYN-11']],
 ['api-db','WK-03/app','WK-05/pg','storage','SQL :5432','Java API가 PostgreSQL로 업무 SQL 연결을 맺는 예시입니다.',['C2-06']],
 ['db-volume','WK-05/pg','physical-store','storage','파일 / 볼륨 I/O','DB가 마운트된 볼륨으로 파일 I/O를 수행합니다. CSI는 볼륨 사용 준비를 담당합니다.',['DYN-12','AUX-07']]
];
for(const [id,a,b,t,l,desc,related] of phyRoutes)edge(phyEdges,id,a,b,t,l,{description:desc,related},0);
// Node and zone cards are above edges; a selectable line and scenario overlay stay available in the open gaps.
const moveLayer=el('g',{},overlay);
let activePath=el('path',{fill:'none',stroke:'#d97706','stroke-width':12,'stroke-dasharray':'25 14','stroke-linecap':'round',display:'none'},moveLayer);
let moving=el('circle',{r:24,fill:'#d97706',stroke:'#fff','stroke-width':5,display:'none'},moveLayer);
let sourceRing=el('rect',{fill:'none',stroke:'#f59e0b','stroke-width':14,rx:28,display:'none'},moveLayer),targetRing=el('rect',{fill:'none',stroke:'#0f9a85','stroke-width':14,rx:28,display:'none'},moveLayer);
function bounds(){return {w:canvas.clientWidth,h:canvas.clientHeight};}
function clamp(z){return Math.max(.012,Math.min(6,z));}
function draw(){
 world.setAttribute('transform','translate('+camera.x+' '+camera.y+') scale('+camera.z+')');
 const f=Math.min(1,Math.max(.3,canvas.clientWidth/900));for(const [g,lim] of layers)g.style.display=camera.z>=lim*f?'':'none';
 for(const q of overviewLabels){let big=camera.z<.15,sz=big?Math.min(q.b.w/6,Math.max(78,13/camera.z)):78;q.t.setAttribute('font-size',sz);q.t.setAttribute('y',q.b.y+Math.max(90,sz+22));q.t.textContent=big?({logical:'Kubernetes','lab-zone':'웹 앱',physical:'8노드 배치'}[q.id]||q.title):q.title;q.subtext.style.display=big?'none':'';}
 $('exp-scale').textContent=Math.round(camera.z*100)+'%';updateMini();
}
function setCamera(next){camera={x:next.x,y:next.y,z:clamp(next.z)};draw();}
function fitRect(b,pad=35,animated=false){
 let {w,h}=bounds();if(!w||!h)return;let z=clamp(Math.min((w-pad*2)/b.w,(h-pad*2)/b.h));
 let next={z,x:(w-b.w*z)/2-b.x*z,y:(h-b.h*z)/2-b.y*z};
 cancelAnimationFrame(focusAnim);
 if(!animated||reduced()){setCamera(next);return;}
 let start={...camera},t=performance.now();
 function tick(now){let f=Math.min(1,(now-t)/300),e=1-Math.pow(1-f,3);setCamera({z:start.z+(next.z-start.z)*e,x:start.x+(next.x-start.x)*e,y:start.y+(next.y-start.y)*e});if(f<1)focusAnim=requestAnimationFrame(tick);}
 focusAnim=requestAnimationFrame(tick);
}
function focus(id,anim=true){let b=boxes[id]||anchors.get(id);if(b)fitRect(b,30,anim);}
function zoomAt(x,y,f){cancelAnimationFrame(focusAnim);let z=clamp(camera.z*f),r=z/camera.z;setCamera({z,x:x-(x-camera.x)*r,y:y-(y-camera.y)*r});}
const mini=el('svg',{viewBox:'0 0 '+WW+' '+HH,'aria-hidden':'true'},$('exp-minimap'));
for(const id of ['logical','lab-zone','physical'])box(mini,boxes[id],{fill:'#dce8f4',stroke:'#8ea9c3',sw:20,rx:30});
const viewportRect=el('rect',{fill:'#235fa420',stroke:'#235fa4','stroke-width':28},mini);
function updateMini(){let {w,h}=bounds();viewportRect.setAttribute('x',-camera.x/camera.z);viewportRect.setAttribute('y',-camera.y/camera.z);viewportRect.setAttribute('width',w/camera.z);viewportRect.setAttribute('height',h/camera.z);}
$('exp-minimap').addEventListener('click',e=>{let b=mini.getBoundingClientRect(),s=Math.min(b.width/WW,b.height/HH),wx=(e.clientX-b.left-(b.width-WW*s)/2)/s,wy=(e.clientY-b.top-(b.height-HH*s)/2)/s,{w,h}=bounds();setCamera({z:camera.z,x:w/2-wx*camera.z,y:h/2-wy*camera.z});});
function coords(e){let b=canvas.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top};}
svg.addEventListener('wheel',e=>{e.preventDefault();let p=coords(e);zoomAt(p.x,p.y,Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.003));},{passive:false});
function pick(target){let t=target.closest('[data-exp-inner],[data-exp-relation],[data-exp-node],[data-exp-edge],[data-exp-region]');if(!t)return null;let key=['inner','relation','node','edge','region'].find(k=>t.hasAttribute('data-exp-'+k));return {type:key,id:t.getAttribute('data-exp-'+key),el:t};}
svg.addEventListener('pointerdown',e=>{cancelAnimationFrame(focusAnim);svg.setPointerCapture(e.pointerId);let p=coords(e);pointer.set(e.pointerId,p);if(pointer.size===1){downPick=pick(e.target);moved=false;gesture={camera:{...camera},p};}else if(pointer.size===2){let [a,b]=pointer.values();gesture={camera:{...camera},p:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},dist:Math.hypot(a.x-b.x,a.y-b.y)};moved=true;}});
svg.addEventListener('pointermove',e=>{if(!pointer.has(e.pointerId))return;pointer.set(e.pointerId,coords(e));if(pointer.size===2){let [a,b]=pointer.values(),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(!gesture.dist)return;let z=clamp(gesture.camera.z*Math.hypot(a.x-b.x,a.y-b.y)/gesture.dist),r=z/gesture.camera.z;setCamera({z,x:mid.x-(gesture.p.x-gesture.camera.x)*r,y:mid.y-(gesture.p.y-gesture.camera.y)*r});}else if(pointer.size===1){let p=pointer.values().next().value,dx=p.x-gesture.p.x,dy=p.y-gesture.p.y;if(Math.hypot(dx,dy)>5)moved=true;if(moved)setCamera({...gesture.camera,x:gesture.camera.x+dx,y:gesture.camera.y+dy});}});
function endPointer(e){if(!pointer.has(e.pointerId))return;pointer.delete(e.pointerId);if(pointer.size===1){gesture={camera:{...camera},p:pointer.values().next().value};moved=true;return;}if(!pointer.size){if(!moved&&e.type==='pointerup'&&downPick)choose(downPick);gesture=null;downPick=null;}}
svg.addEventListener('pointerup',endPointer);svg.addEventListener('pointercancel',endPointer);
svg.addEventListener('dblclick',e=>{let p=pick(e.target);if(p?.type==='region'||p?.type==='node'){e.preventDefault();focus(p.id);}});
svg.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){let p=pick(e.target);if(p){e.preventDefault();choose(p);if(e.shiftKey)focus(p.id);}}});
canvas.addEventListener('keydown',e=>{if(e.target!==canvas)return;let {w,h}=bounds();if(['+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='0')focus('system');else zoomAt(w/2,h/2,e.key==='-'?.77:1.3);}});
$('exp-plus').onclick=()=>{let {w,h}=bounds();zoomAt(w/2,h/2,1.35);};$('exp-minus').onclick=()=>{let {w,h}=bounds();zoomAt(w/2,h/2,1/1.35);};$('exp-fit').onclick=()=>focus('system');
function clearDetail(){detail.replaceChildren();}
function para(s,cls=''){html('p',{text:s,class:cls},detail);}
function heading(s){html('h2',{text:s},detail);}
function linkTo(id,key=null){if(!V[id])return;let btn=html('button',{class:'exp-related',text:V[id].title+' ↗'},detail);btn.onclick=()=>openClassic(id,key);}
function showRelated(ids){let a=[...new Set(ids)].filter(id=>V[id]).slice(0,7);if(!a.length)return;html('h3',{text:'기존 도식에서 비교'},detail);for(const id of a)linkTo(id);}
function elementDetail(k,loc,focusId,vid){
 let c=C[k],e=E[k];if(!c||!e)return;html('span',{class:'exp-pill',text:e.kind},detail);heading(name(k));para(c.explanation,'exp-lead');if(loc||c.location)para('위치 · '+(loc||c.location));if(c.detail?.[3])para('구분할 점 · '+c.detail[3]);
 if(focusId&&anchors.has(focusId)){let b=html('button',{class:'exp-focus',text:'지도에서 확대'},detail);b.onclick=()=>focus(focusId);}
 let rs=links.filter(l=>l.from===focusId||l.to===focusId);if(rs.length){html('h3',{text:'직접 연결'},detail);for(const l of rs.slice(0,12)){let b=html('button',{class:'exp-related',text:l.label+' · '+name(l.from)+' → '+name(l.to)},detail);b.onclick=()=>choose({type:'edge',id:l.id,el:l.g});}}
 showRelated([vid,M.nav[k],...c.related]);
}
function relationDetail(vid,i){
 let r=R[vid]?.[i],v=V[vid];if(!r)return;html('span',{class:'exp-pill',text:r.kind},detail);heading(r.labelKo);let a=v.typ==='sequence'?v.participants[+r.source]:name(r.source),b=v.typ==='sequence'?v.participants[+r.target]:name(r.target);para(a+' → '+b,'exp-route-label');para(r.explanation,'exp-lead');showRelated([vid]);
}
function choose(p){
 if(selection?.el)selection.el.classList.remove('exp-selected');selection=p;if(p.el)p.el.classList.add('exp-selected');clearDetail();root.classList.add('exp-inspector-open');
 if(p.type==='node'){let n=nodes.find(n=>n.id===p.id);if(n)elementDetail(n.k,n.loc,n.id);}
 else if(p.type==='inner'){let [vid,k]=p.id.split('|');elementDetail(k,null,null,vid);}
 else if(p.type==='relation'){let [vid,i]=p.id.split('|');relationDetail(vid,+i);}
 else if(p.type==='edge'){let l=links.find(l=>l.id===p.id);if(l?.meta?.vid)relationDetail(l.meta.vid,l.meta.i);else if(l){heading(l.label);para(l.from+' → '+l.to,'exp-route-label');para(l.meta.description,'exp-lead');showRelated(l.meta.related);}}
 else if(p.type==='region'){heading(p.id==='logical'?'Kubernetes · 논리 구조':p.id==='physical'?'8노드 실제 배치':p.id==='lab-zone'?'웹 서비스':p.id);para(p.id==='logical'?'API Server, Controller, Scheduler, kubelet 등 논리적인 실행 단위를 확대합니다. 물리 인스턴스 수와는 별개입니다.':p.id==='physical'?'3개 Control Plane과 5개 Worker를 펼칩니다. 선택한 노드의 프로그램 인스턴스와 대표 관리·클라이언트·저장 경로를 확인할 수 있습니다.':p.id==='lab-zone'?'브라우저에서 Nginx, Java API, PostgreSQL로 이어지는 업무 요청 경로입니다.':'서버 내부의 호스트 프로세스와 Pod를 구분해서 살펴봅니다.');let b=html('button',{text:'이 영역 확대',class:'exp-focus'},detail);b.onclick=()=>focus(p.id);showRelated([p.id==='logical'?'C2-01':p.id==='lab-zone'?'C2-06':'DEP-09']);}
}
function defaultDetail(){clearDetail();heading('통합 아키텍처');para('논리 구조는 프로그램의 책임과 통신을, 8노드 배치는 실제 실행 인스턴스를 보여줍니다. 두 관점은 같은 지도 좌표에 있으며 확대해도 다른 페이지로 교체되지 않습니다.','exp-lead');para('프로그램 안의 세부 도식은 더 확대하면 나타납니다. 실제 요청·패킷 흐름은 동작 시나리오를 선택해 확인하세요.');showRelated(['C1-01','C2-01','DEP-09']);}
$('exp-close').onclick=()=>root.classList.remove('exp-inspector-open');$('exp-inspect-toggle').onclick=()=>root.classList.toggle('exp-inspector-open');
root.querySelectorAll('[data-exp-focus]').forEach(b=>b.onclick=()=>focus(b.dataset.expFocus));
const seqs=M.views.filter(v=>v.typ==='sequence');for(const v of seqs)html('option',{value:v.id,text:v.id+' · '+v.title},$('exp-scenario-select'));
const aliases={'Nginx':'web','Edge Firewall':'edgefw','WK-04 kernel':'WK-04/rules','Java API':'app',
 'kubectl':'kubectl','kubectl drain':'kubectl','API Server':'api','Admission':'api','etcd':'etcd','Controller':'cm','Deployment ctrl':'cm','ReplicaSet ctrl':'cm','Scheduler':'sched','Filter / Score':'sched','Bind plugins':'sched','kubelet':'kl','containerd':'ct','CNI':'cni','Registry':'reg','shim / runc':'ct','API Pod':'app','EndpointSlice ctrl':'cm','kube-proxy':'proxy','Web Pod':'web','DNS Service path':'rules','CoreDNS':'dns','Upstream DNS':'updns','Kernel netfilter':'rules','Browser':'browser','DNS':'extdns','Service LB':'extlb','Gateway proxy':'gwd','PostgreSQL':'pg','Provisioner':'prov','CSI controller':'csic','Attacher':'attach','CSI node':'csin','Runtime':'ct','kubelet A':'WK-01/kl','Node lifecycle ctrl':'cm','Taint eviction ctrl':'cm','API LB':'physical-api-lb','API Server B':'CP-02/api','etcd B':'CP-02/etcd','etcd C':'CP-03/etcd','Controller B':'CP-02/cm','API Server A':'CP-01/api','Metrics Server':'metrics','HPA ctrl':'cm','Workload ctrl':'cm','App':'app','Operator':'ops','etcd cluster':'etcd','Backup store':'backup','Recovered etcd':'etcd',
 'Pod A':'WK-02/web','Node A veth':'WK-02/rules','VXLAN A':'WK-02/rules','VXLAN B':'WK-03/rules','Node B veth':'WK-03/rules','Pod B':'WK-03/app'
};
function resolveActor(actor,index){
 // The combined Nginx/API participant represents two separate programs, depending on the described operation.
 if(actor==='Nginx / API')return index===4?'web':'app';
 return aliases[actor]||null;
}
const scenarioState={
 'DYN-03':['변경 요청 접수','신원·권한 확인','변경 정책 평가','허용될 때만 저장','객체 기록','저장 결과','API 응답 완료 ≠ 앱 실행','제어 루프 관측'],
 'DYN-04':['목표 replicas=3 · RS 0 · Pod 0','Deployment/RS 관측','RS 목표 3 · Pod 0','ReplicaSet/Pod 관측','Pod 객체 3 · 미배정','미배정 Pod 관측','노드 배정 · 실제 실행 별도'],
 'DYN-05':['Pod 미배정','후보 평가','적격 후보·점수','예약·사전 확인','nodeName 기록','kubelet 실행 준비'],
 'DYN-06':['Sandbox 준비','CNI 설정','Pod IP 준비','이미지 필요 여부','레이어 확보','실행 요청','프로세스 시작','태스크 상태','Pod 상태 보고'],
 'DYN-07':['준비 검사','검사 결과','Ready 조건','Service/Pod 관측','EndpointSlice 갱신','규칙 변경 관측','커널 규칙 반영'],
 'DYN-09':['Service 상태 관측','전달 규칙 설치','목적지 Service VIP','목적지 DNAT','백엔드 Pod 연결','응답','역변환'],
 'DYN-10':["DNS: lab.example.test","A → 203.0.113.10","TCP/TLS → 공인 IP:443","DNAT → 10.10.1.10:443","LB → 10.10.20.14:30443","DNAT → 10.244.4.20:8443","TLS 종료 → Web Service","/api → API Service :8080","SQL 트랜잭션 :5432","DB 커밋 결과","HTTP 201","HTTP 응답","TLS 응답 패킷","NodePort 연결 응답","LB 응답","공인 IP:443 → 클라이언트"],
 'DYN-11':['내부 Pod IP','목적 노드 경로','VXLAN 외부 UDP/IP','터널 해제','목적 Pod 전달','역방향 응답'],
 'DYN-12':['PVC 요청','볼륨 생성','볼륨 식별자','PV/PVC 연결','필요 시 attach','노드 연결','연결 상태','배정 Pod 확인','선택적 staging','대상 경로 게시'],
 'DYN-16':['CP-A 장애','정상 API 연결','etcd 요청','필요 시 선출·복제','과반수 2/3','커밋 결과','리더 Lease','제어 재개']
};
function resetOverlay(){cancelAnimationFrame(raf);activePath.setAttribute('display','none');moving.setAttribute('display','none');sourceRing.setAttribute('display','none');targetRing.setAttribute('display','none');}
function ring(n,b){if(!b)return;n.setAttribute('display','');n.setAttribute('x',b.x-9);n.setAttribute('y',b.y-9);n.setAttribute('width',b.w+18);n.setAttribute('height',b.h+18);}
function animateInteraction(a,b,packet){
 resetOverlay();let A=anchors.get(a),B=anchors.get(b);ring(sourceRing,A);ring(targetRing,B);
 if(!A||!B||a===b)return;
 let d='M'+A.cx+' '+A.cy+' L'+B.cx+' '+B.cy;activePath.setAttribute('d',d);activePath.setAttribute('display','');
 activePath.setAttribute('stroke',packet?'#149983':'#d97706');
 if(packet&&!reduced()){moving.setAttribute('display','');moving.setAttribute('fill','#149983');let start=performance.now();function tick(now){if(mode!=='experimental')return;let f=((now-start)%1700)/1700;moving.setAttribute('cx',A.cx+(B.cx-A.cx)*f);moving.setAttribute('cy',A.cy+(B.cy-A.cy)*f);raf=requestAnimationFrame(tick);}raf=requestAnimationFrame(tick);}
}
function stopPlay(){if(playing)clearInterval(playing);playing=null;$('exp-play').textContent='재생';}
function setScenario(id){stopPlay();scenario=V[id]?.typ==='sequence'?V[id]:null;step=0;if(scenario)root.classList.add('exp-inspector-open');$('exp-scenario-select').value=scenario?.id||'';if(scenario)renderStep(0,true);else{resetOverlay();$('exp-state').hidden=true;updateControls();defaultDetail();}}
function updateControls(){
 let n=scenario?.steps.length||0;$('exp-prev').disabled=!n||step===0;$('exp-next').disabled=!n||step===n-1;$('exp-play').disabled=!n;$('exp-scrub').disabled=!n;$('exp-scrub').max=Math.max(0,n-1);$('exp-scrub').value=step;$('exp-count').textContent=n?(step+1)+' / '+n:'';
}
function renderStep(i,autoFocus=false){
 if(!scenario)return;step=Math.max(0,Math.min(scenario.steps.length-1,i));let [s,t]=scenario.steps[step],a=scenario.participants[+s],b=scenario.participants[+t],r=R[scenario.id][step],from=resolveActor(a,step),to=resolveActor(b,step);
 // Only data exchanges get a moving packet marker. This is a conceptual line, not a claimed packet capture or physical route.
 let packet=['DYN-08','DYN-09','DYN-10','DYN-11'].includes(scenario.id)&&['D','N','R'].includes(r.kindCode)&&from&&to;
 animateInteraction(from,to,packet);updateControls();$('exp-state').hidden=false;$('exp-state').replaceChildren();
 html('strong',{text:scenarioState[scenario.id]?.[step]||r.labelKo},$('exp-state'));
 html('span',{text:(!anchors.has(from)||!anchors.has(to)?'지도에 독립 위치가 없는 참여자 · 해설로 표시':packet?'개념적 데이터 이동 · 물리 패킷 경로 아님':'논리적 상호작용 표시')+' · '+a+' → '+b},$('exp-state'));
 clearDetail();relationDetail(scenario.id,step);if(scenario.id==='DYN-04'){let counts=[['Deployment 목표',3],['ReplicaSet 목표',step>=2?3:0],['Pod 객체',step>=4?3:0],['예시 배정',step>=6?3:0]];let g=html('div',{class:'exp-counts'},detail);for(const [label,n] of counts){let c=html('div',{},g);html('small',{text:label},c);html('b',{text:String(n)},c);}para('이 예시는 복제 수 3의 성공 흐름입니다. API 객체 생성, 노드 배정, 컨테이너 실행은 비동기적으로 진행됩니다.');}if(scenario.id==='DYN-16'){let g=html('div',{class:'exp-counts'},detail);for(const [label,n] of [['CP-01','장애'],['CP-02','정상 가정'],['CP-03','정상 가정'],['etcd 과반수','2 / 3']]){let c=html('div',{},g);html('small',{text:label},c);html('b',{text:n},c);}}
 if(autoFocus&&$('exp-follow').checked){let A=anchors.get(from),B=anchors.get(to);if(A&&B){let x=Math.min(A.x,B.x),y=Math.min(A.y,B.y);fitRect({x,y,w:Math.max(A.x+A.w,B.x+B.w)-x,h:Math.max(A.y+A.h,B.y+B.h)-y},45,true);}else if(A||B)fitRect(A||B,50,true);}
}
$('exp-scenario-select').onchange=e=>setScenario(e.target.value);$('exp-prev').onclick=()=>{stopPlay();renderStep(step-1,true);};$('exp-next').onclick=()=>{stopPlay();renderStep(step+1,true);};$('exp-scrub').oninput=e=>{stopPlay();renderStep(+e.target.value,true);};$('exp-play').onclick=()=>{if(playing){stopPlay();return;}if(!scenario)return;if(step===scenario.steps.length-1)renderStep(0);$('exp-play').textContent='정지';playing=setInterval(()=>{if(step===scenario.steps.length-1){stopPlay();return;}renderStep(step+1,true);},2400);};
function setMode(next,update=true){
 if(!['classic','experimental'].includes(next))next='classic';mode=next;
 baseShell.hidden=mode!=='classic';root.hidden=mode!=='experimental';document.body.dataset.atlasMode=mode;
 for(const b of gnb.querySelectorAll('button')){let active=b.dataset.atlasMode===mode;b.setAttribute('aria-current',active?'page':'false');}
 for(const id of ['menu','search-open','help'])$(id).hidden=mode==='experimental';
 if(mode==='experimental'){
  if(typeof stop==='function')stop();$('modal').close();if(!initialized){initialized=true;requestAnimationFrame(()=>focus('system',false));}else requestAnimationFrame(draw);
  if(scenario)renderStep(step);
 }else {stopPlay();resetOverlay();try{if(window.atlasV3&&typeof stop==='function')stop();}catch{}}
 if(update){try{let u=new URL(location.href);if(mode==='experimental')u.searchParams.set('atlas','experimental');else u.searchParams.delete('atlas');history.replaceState(null,'',u);}catch{}}
}
function openClassic(id,key){setMode('classic');if(typeof go==='function')go(id,key?{selected:{type:'node',key}}:{});}
gnb.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.atlasMode==='experimental'&&typeof stop==='function')stop();setMode(b.dataset.atlasMode);});
new ResizeObserver(()=>{if(mode==='experimental'&&initialized)draw();}).observe(canvas);
if(innerWidth>720)root.classList.add('exp-inspector-open');root.addEventListener('keydown',e=>{if(['+','=','-','0','Escape','/'].includes(e.key))e.stopPropagation();});
defaultDetail();updateControls();setMode(new URLSearchParams(location.search).get('atlas')==='experimental'?'experimental':'classic',false);
window.atlasExperimental={version:1,viewCount:M.views.length,scenarioCount:seqs.length,stepCount:seqs.reduce((n,v)=>n+v.steps.length,0),nodeCount:nodes.length,physicalCount:Object.keys(physicalNodes).length,get mode(){return mode},get camera(){return {...camera}},focus:id=>focus(id,false),zoom:(x,y,f)=>zoomAt(x,y,f),setMode,setScenario,renderStep,choose,anchors:()=>[...anchors.keys()]};
})();

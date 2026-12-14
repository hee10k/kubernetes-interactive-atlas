// Both deployment hashes use one stable, responsive comparison.
const serverLesson=(()=>{
const root=$('server-view');
root.innerHTML=`<div class="server-switch" role="group" aria-label="실행 방식"><button id="direct" data-go="DEP-01">직접 실행</button><button id="container" data-go="DEP-02">컨테이너 실행</button></div>
<div class="tools"><b>배포도　·　HTTP 요청 경로</b><span><strong id="quick"></strong></span></div>

<div class="canvas">
<div class="host">
<div class="hostTitle"><b><svg width="23" height="23" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 7h3m-3 11h3"/></svg>Linux 서버 1대 · lab-01</b><small>프로그램 선택 ↓</small></div>
<div class="line" id="server-flow" role="group" aria-label="프로그램을 선택해 역할과 연결 주소 확인"></div>
<div class="base"><div><b id="manager"></b>공유하는 Linux 커널</div><div><b id="storage"></b>PostgreSQL 앱 데이터</div></div>
</div><p id="network"></p>
</div>
<div class="takeaway"><b>핵심 차이</b><p>직접 실행할 때는 서버에 프로그램과 라이브러리를 설치합니다. 컨테이너는 필요한 파일을 이미지에 묶어 배포합니다. 두 경우 모두 서버 한 대가 멈추면 웹 앱도 중단됩니다.</p></div>
<div class="inline-note" aria-live="polite"></div>
<details class="host-reference"><summary>서버 안의 실행 항목과 저장 위치</summary><div></div></details>
<div class="server-actions"><button data-cka="DEP-01">포트 실습 열기</button><button data-go="DEP-03">다음 장 · Kubernetes 1노드 →</button></div>`;
const apps=[
 ['Nginx','웹 요청 수신',80,'클라이언트의 HTTP 요청을 받아 Java API에 전달합니다.','클라이언트가 접속하는 주소','lab-01:80','lab-01:80','Nginx가 서버의 80번 포트에서 직접 요청을 받습니다.','서버의 80번 포트를 웹 컨테이너의 80번 포트로 연결합니다. 이 예에서는 웹 포트만 외부에 공개합니다.'],
 ['Java API','요청 처리',8080,'웹에서 전달한 요청을 검증하고 PostgreSQL에 저장합니다.','Nginx가 호출하는 주소','127.0.0.1:8080','api:8080','웹과 API가 같은 네트워크 환경을 사용합니다. 웹은 이 서버 자신을 뜻하는 127.0.0.1로 API에 연결합니다.','웹과 API는 네트워크가 분리됩니다. 웹은 공유 브리지에서 api라는 이름으로 백엔드 API의 주소를 찾습니다.'],
 ['PostgreSQL','데이터 저장',5432,'레코드를 디스크에 기록합니다. 프로그램이 교체될 때도 데이터가 남도록 저장 위치를 정합니다.','백엔드 API가 접속하는 주소','127.0.0.1:5432','db:5432','데이터를 서버의 디렉터리에 저장합니다. DB 프로세스를 다시 시작해도 파일은 남습니다.','DB 데이터를 이름 있는 볼륨에 기록합니다. 컨테이너를 교체할 때 같은 볼륨을 연결해야 기존 데이터를 읽을 수 있습니다.']
];
let focus=1,boxed=false;
apps.forEach(([title,role,port],i)=>{
 if(i)$('server-flow').insertAdjacentHTML('beforeend','<div class="wire">'+(i===1?'HTTP 요청':'SQL 실행')+'</div>');
 const b=document.createElement('button');b.title=title+' 연결 주소와 역할 보기';
 b.className='unit';b.innerHTML='<span class="kind"></span><span class="node"><b>'+title+'</b><span>'+role+'</span><code>:'+port+'</code></span>';
 b.onclick=()=>{focus=i;paint();updateNote()};$('server-flow').append(b)
});
function paint(){
 root.classList.toggle('boxed',boxed);
 $('direct').setAttribute('aria-pressed',!boxed);$('container').setAttribute('aria-pressed',boxed);
 root.querySelectorAll('.unit').forEach((b,i)=>{
 b.setAttribute('aria-pressed',i===focus);
 b.querySelector('.kind').textContent=boxed?['웹','API','DB'][i]+' 컨테이너':'프로세스';
 });
 $('manager').textContent=boxed?'Docker 엔진으로 실행':'systemd로 실행';
 $('storage').textContent=boxed?'서버 디스크 · Docker 볼륨':'서버 디스크 · 데이터 디렉터리';
 $('network').textContent=boxed?'Docker 사용자 정의 브리지에서 컨테이너 이름으로 연결합니다.':'같은 서버의 프로그램끼리 127.0.0.1과 포트 번호로 연결합니다.';
 const a=apps[focus],n=+boxed;
 $('quick').textContent=['클라이언트 → 웹','웹 → API','API → DB'][focus]+'　'+a[5+n];
}
function note(){
 const a=apps[focus],n=+boxed;
 return '<h2>'+a[0]+' · '+a[1]+'</h2><p>'+a[3]+'</p><div class="endpoint">'+a[4]+'<br><strong>'+a[5+n]+'</strong></div><p>'+a[7+n]+'</p>';
}
function updateNote(){
 root.querySelector('.inline-note').innerHTML=note();
 if($('server-note'))$('server-note').innerHTML=note();
}
function detail(){
 boxed=view.id==='DEP-02';
 return '<section id="server-note" aria-live="polite">'+note()+'</section>'+ `<details><summary>연결 확인　·　컨테이너로 옮긴 뒤 웹에서 백엔드 API를 찾지 못한다면?</summary><p>웹 설정에 127.0.0.1:8080이 남아 있는지 확인합니다. 이 예에서 웹 컨테이너의 127.0.0.1은 웹 자신입니다. 같은 Docker 사용자 정의 브리지에 연결된 API의 이름 api와 포트 8080을 사용합니다. API가 컨테이너 외부 연결을 받는 주소에서 수신하는지도 확인합니다.</p></details>
<details><summary>용어 구분　·　C4의 컨테이너와 실행 컨테이너</summary><p>C4에서 웹, 백엔드 API, 데이터베이스는 각각 독립 실행 애플리케이션 또는 데이터 저장소입니다. 이 구조는 두 방식에서 같습니다. 여기서 바꾸는 것은 각 프로그램을 Linux 서버에 배치하고 실행하는 방식입니다.</p></details>
<p class="source-note"><a href="https://docs.docker.com/engine/network/drivers/bridge/" target="_blank" rel="noopener">Docker 브리지 네트워크 ↗</a> · <a href="https://docs.docker.com/engine/storage/volumes/" target="_blank" rel="noopener">볼륨 ↗</a></p>`;
}
function mount(){
 const active=serverView(view.id);
 document.body.classList.toggle('server-mode',active);
 root.hidden=!active;
 if(!active)return;
 boxed=view.id==='DEP-02';
 const diagram=root.querySelector('.host-reference div');
 diagram.innerHTML=view.svg;
 diagram.querySelectorAll('[data-deploy]').forEach(g=>{
   const activate=()=>select({type:'deploy',key:g.dataset.deploy});
   g.onclick=activate;
   g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}};
 });
 paint();updateNote();
 root.scrollTop=0;
}
return {mount,detail};
})();

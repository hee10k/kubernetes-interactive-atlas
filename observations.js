// Render a state as a domain-specific instrument. Every value comes from the same row as the table.
const observations=(()=>{
 const tile=(label,value,state='')=>'<div class="obs-tile '+state+'"><small>'+esc(label)+'</small><b>'+esc(String(value))+'</b></div>';
 const bar=(label,n,max,caption,style='')=>'<div class="obs-bar '+style+'"><span>'+esc(label)+'</span><div><i style="width:'+Math.min(100,100*n/max)+'%"></i></div><b>'+esc(String(caption))+'</b></div>';
 const items=(n,alive,prefix)=>'<div class="obs-members">'+Array.from({length:n},(_,j)=>tile(prefix+' '+(j+1),j<alive?'응답':'중단',j<alive?'lit':'off')).join('')+'</div>';
 const arr='<span class="obs-arrow" aria-hidden="true">→</span>';
 const flow=(...nodes)=>'<div class="obs-flow">'+nodes.join(arr)+'</div>';
 const pair=(...nodes)=>'<div class="obs-flow">'+nodes.join('')+'</div>';
 const flag=v=>/거부|실패|미진입|불가|없음|차단|제외|부족|오류|탈락|대기|중단|미준비|거짓/.test(v)?'off':'';
 function visual(id,c,i){
  const [name,a,b,d]=c.states[i],story=M.storyboards[id];
  const cells=c.fields.map((field,j)=>{
   const value=c.states[i][j+1];
   return tile(field,value,flag(value)||(i&&c.states[i-1][j+1]!==value?'lit':''));
  });
  const table=()=>pair(...cells);
  // Shared drawing primitives, separate rules for each lesson's observable.
  const lanes=(...lines)=>'<div class="obs-lanes">'+lines.map(([key,value,status])=>tile(key,value,status)).join('')+'</div>';
  const stepper=(labels,at=i)=>'<div class="obs-progress">'+labels.map((label,j)=>tile((j+1)+'',label,j<at?'done':j===at?'lit':'off')).join('')+'</div>';
  const path=(from,to,ok)=>'<div class="obs-path '+(ok?'connected':'blocked')+'"><b>'+e(from)+'</b><span>'+(ok?'→':'×')+'</span><b>'+e(to)+'</b></div>';
  switch(id){
   case 'C1-01':return '';
   case 'DEP-03':return '<div class="obs-shell">서버 1 · '+e(a)+pair(tile('관리 기능',b,i===2?'off':''),tile('실행 앱',d,i===2?'off':'lit'))+'</div>';
   case 'AUX-01':return bar('선언',+a,3,a)+bar('준비',+b,3,b,'alt');
   case 'AUX-02':return pair(tile('기존',a),tile('생성 시도',b,a===b?'off':'lit'))+path('같은 이름',d,a!==b);
   case 'AUX-15':return tile('선택한 방식',name,'lit')+flow(tile('관리 대상',a),tile('유지 기준',b))+e(d);
   case 'AUX-17':return tile('원본 설정',i?'v2':'v1','lit')+lanes(...c.fields.map((f,j)=>[f,c.states[i][j+1],c.states[i][j+1]==='v2'?'lit':'']));
   case 'AUX-18':return lanes(['배치 · 요청량','250m',i===0?'lit':''],['실행 · CPU 제한','500m',i===1?'lit':''],['실행 · 메모리 제한','256Mi',i===2?'lit':''])+e(d);
   case 'C2-02':return lanes(['API 저장소',a],['구독자의 캐시',b,a===b?'lit':'off'])+path('변경 관측',d,i===2);
   case 'DYN-03':return stepper(['검증','저장과 응답','후속 조정'])+pair(tile('저장',b),tile('준비',d));
   case 'AUX-20':return path('테인트 허용',a,a==='예')+path('필수 라벨',b,b==='일치')+tile('후보',d,i===2?'lit':'off');
   case 'DYN-06':return stepper(['배정','샌드박스·네트워크','앱 시작'])+tile('프로세스',d,i===2?'lit':'off');
   case 'AUX-05':return pair(tile('실행 단계',a),tile('Ready',b,i===1?'lit':'off'))+path('새 요청',d,i===1);
   case 'DYN-07':return lanes(['검사 결과',a],['대상 반영',b,i===1?'off':''],['새 연결',d,i===2?'off':'lit']);
   case 'C2-04':return lanes(['제어 · 설정','API 서버 → kube-proxy → 규칙',!i?'lit':''],['데이터 · 통신','클라이언트 → 커널 → 앱',i?'lit':'']);
   case 'AUX-19':return flow(tile('외부 진입',name),tile('분기 조건',b,'lit'),tile('전달 결과',d));
   case 'DEP-13':return tile('externalTrafficPolicy',a)+path('노드 → 로컬',b,i===2)+path('노드 → 원격',i?'제한':'가능',i===0);
   case 'C3-13':return path('HTTPRoute',a,i>0)+lanes(['ResolvedRefs',b,i?'lit':'off'],['다음 확인',d]);
   case 'AUX-07':return bar('요구',10,20,'10Gi')+bar('후보',parseInt(a),20,a,'alt')+path('클래스 '+b,d,i===2);
   case 'C2-05':return stepper(['클레임 관측','드라이버 호출','PV 기록'])+pair(tile('드라이버',b),tile('PV',d));
   case 'AUX-08':return tile('같은 주체','ServiceAccount · reader')+path(a+' / '+b,d,i===0);
   case 'C3-01':case 'AUX-23':return '<div class="obs-gates">'+cells.map((cell,j)=>'<div>'+(/거부|실패/.test(c.states[i][j+1])?'×':/미진입|생략|진입 전/.test(c.states[i][j+1])?'—':'✓')+cell+'</div>').join('')+'</div>';
   case 'DYN-01':return stepper(['정적 명세','로컬 실행','API 준비'])+lanes(['etcd',b],['API',d]);
   case 'DYN-02':return stepper(['발견','인증서','등록','준비'])+pair(tile('신원',a),tile('Ready',d));
   case 'AUX-26':return path('호환성',a,i>0)+path('대피 용량',b,i===2)+tile('다음 확인',d);
   case 'C2-07':return path('kubelet','표본 · '+b,i===1||i===3)+path('집계 API',d,i!==3);
   case 'AUX-28':return lanes(['HPA','복제본 수',!i?'lit':''],['VPA','Pod별 자원',i===1?'lit':''],['노드 확장기','클러스터 용량',i===2?'lit':'']);
   case 'DYN-19':return lanes(['프로세스',a],['엔드포인트',b],['진행 중 요청',d,i===2?'off':'lit']);
   case 'DYN-15':return stepper(['정상','신호 만료','축출','배치 대기'])+pair(tile('이전',b),tile('대체',d));
   case 'DYN-16':return tile('etcd 과반수',a,i===2?'off':'')+path('관리 요청',b,i===0)+path('기존 앱',d,true);
  }
  switch(story.kind){
   case 'replica':return '';
   case 'rollout':return bar('기존 버전',+a,4,a)+bar('새 버전',+b,4,b,'alt')+bar('가용 합계',+d,4,d+' / 4')+(i===1?'새 버전 1개 준비 대기 · 기존 3개 유지':'최대 4개 · 목표 3개');
   case 'quorum':{
    const n=id==='DEP-09'?3:+a,alive=id==='DEP-09'?+a:+b,min=Math.floor(n/2)+1;
    return items(n,alive,'etcd')+'<p>투표 멤버 '+n+' · 과반수 '+min+' · '+(alive>=min?'과반수 유지':'과반수 상실')+'</p>';
   }
   case 'scale':return bar('계산 후보',+b,6,b)+bar('적용 목표',+d,6,d,'alt')+'CPU 관측 '+a+(b!==d?' · 축소 안정화 구간':'');
   case 'capacity':
    if(id==='DYN-18')return items(3,+a,'Pod')+'<p>준비 '+a+' − 최소 '+b+' = '+(+a- +b)+'개 축출 여유</p>';
    if(id==='AUX-12')return bar('예약',parseInt(b),parseInt(a),b)+bar('남은 용량',parseInt(a)-parseInt(b),parseInt(a),d,'alt');
    return '';
   case 'endpoints':return tile('Service · 고정 주소',d,'lit')+pair(tile('Pod A','준비됨','lit'),tile('Pod B',['준비됨','라벨 불일치 · 제외','포함 · 준비 안 됨'][i],i?'off':'lit'))+'<p>새 연결 후보　'+e(b)+'</p>';
   case 'mount':return flow(tile('PVC','Bound','lit'),tile('노드',b,i===3?'off':''),tile('앱',d,i===2?'lit':'off'))+(i===3?'FailedMount · 노드 이벤트를 확인하세요.':'스테이징을 지원하는 드라이버 예시');
   case 'layers':
    if(id==='DEP-01')return pair(tile('컨테이너 A',a,i===1?'lit':''),tile('컨테이너 B',b))+tile('공유 이미지 · 읽기 전용',d);
    if(id==='AUX-16')return tile('공유 범위','Pod 네트워크 · 함께 마운트한 볼륨')+table();
    return flow(...cells);
   case 'backoff':return i===2?bar('재시도 1',1,4,'짧은 대기')+bar('재시도 2',2,4,'대기 증가')+bar('재시도 3',4,4,'대기 증가')+'상대 시간 예시':flow(...cells);
   case 'address':return tile('같은 Service',d,'lit')+pair(tile('노드 주소',a,i===2?'lit':''),tile('Pod 주소',b,i?'lit':''));
   case 'tunnel':return '<div class="obs-shell">'+(i?'외부 헤더 · 노드 1 → 노드 2':'캡슐화 전')+tile('내부 헤더','Pod A → Pod B','lit')+'</div>';
   case 'nat':return flow(tile('연결',a),tile('목적지 변환',d),tile('백엔드',b,'lit'));
   case 'dns':return flow(tile('질의',a),tile('CoreDNS',b),tile('응답',d,i===2?'off':'lit'));
   case 'policy':return pair(tile('송신',i===2?'차단':'허용',i===2?'off':''),tile('수신',a))+pair(tile('라벨 일치',b,flag(b)),tile('불일치',d,flag(d)));
   case 'ownership':
    if(id==='DYN-04')return flow(tile('Deployment',a),tile('ReplicaSet',b,+b?'lit':'off'),tile('Pod',d,+d?'lit':'off'));
    return '<div class="obs-stack">'+cells.join('<span>↓</span>')+'</div>';
   case 'restore':return pair(tile('관리 상태',a,i===2?'lit':''),tile('외부 데이터',b))+'<p>'+e(d)+'</p>';
   case 'identity':return flow(tile('소유자',a),tile('기존 UID',b,'off'),tile('대체',d));
   case 'lifetime':return '<div class="obs-stack">'+cells.join('')+'</div>';
   case 'diagnose':return flow(tile('관측',a),tile('가설',b),tile('첫 확인',d,'lit'));
   default:throw Error('Missing instrument '+id);
  }
 }
 const e=esc;
 return (id,c,i)=>{
  const html=visual(id,c,i);
  return html?'<div class="obs" data-instrument="'+M.storyboards[id].kind+'">'+html+'</div>':'';
 };
})();

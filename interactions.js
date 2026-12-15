// Both readers use the same spatial model and evidence.
const RelationMap=(()=>{
 const e=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const label=(x,y,str,max,kind='')=>`<text x="${x}" y="${y}" class="rm-${kind}" data-max="${max}"${[...str].reduce((a,c)=>a+(c.charCodeAt(0)>255?1:.58),0)*(kind==='title'?17:13.5)>max?' textLength="'+max+'" lengthAdjust="spacingAndGlyphs"':''}>${e(str)}</text>`
 const roles={
  'Kubernetes':'선언한 상태 유지','API 서버':'객체 검증과 API 제공','etcd':'클러스터 상태 저장','kubectl':'관리 API 호출',
  'kube-controller-manager':'목표와 관측값 조정','kubelet':'노드에서 Pod 관리','노드 에이전트':'노드에서 Pod 관리','kube-scheduler':'실행할 노드 결정',
  'kube-proxy':'서비스 전달 규칙 반영','containerd':'이미지와 실행 관리','CoreDNS':'클러스터 이름 해석','CI/CD':'빌드와 배포 자동화',
  '이미지 저장소':'버전별 이미지 제공','배포된 앱':'사용자 요청 처리','커널':'패킷과 자원 처리','서비스':'고정 접근 주소','Metrics Server':'자원 사용량 집계',
  'kubeadm':'클러스터 구성 관리','etcdutl':'저장 데이터 관리','런타임':'컨테이너 실행','API LB':'API 접점 분산','CNI 플러그인':'Pod 네트워크 구성'
 }
 function medium(g,i,l){
  const [a,v,b]=g.edges[i],names=[g.nodes[a],g.nodes[b]]
  if(!l)return '시스템 간 관계'
  if(/DNS 질의|이름 조회/.test(v))return 'DNS'
  if(/HTTP/.test(v))return v.includes('HTTPS')?'HTTPS':'HTTP'
  if(names.includes('API 서버')&&!names.includes('etcd')&&!names.some(n=>n.includes('Webhook')))return /구독|관찰|감시/.test(v)?'API 관찰':'Kubernetes API'
  if(/CRI 호출|샌드박스 요청/.test(v))return 'CRI'
  if(/Volume/.test(v))return 'CSI'
  return l===2?'처리 관계':'실행 단위 간 연결'
 }
 function make(data,k,l){
  const g=data.maps[k][l],c=data.chapters[k]
  const {nodes,edges,xy,focus}=g
  const paths=[],tags=[]
  edges.forEach(([a,v,b],i)=>{
   const points=g.routes[i], [x,y]=points.at(-1),[u,t]=points.at(-2),angle=Math.atan2(y-t,x-u)*180/Math.PI
   const d='M'+points.map(pair=>pair.join(' ')).join(' L')
   const [cx,cy,w]=g.labels[i],obs=/조회|관찰|구독|감시|확인|검사/.test(v)
   paths.push(`<g class="${obs?'rm-watch':''}" data-rel="${i}" data-key="${g.links[i]}" role="button" tabindex="0" aria-label="${e(nodes[a]+' → '+nodes[b]+' · '+v)}"><path class="rm-line" d="${d}"/><path class="rm-hit" d="${d}"/><path class="rm-head" transform="translate(${x} ${y}) rotate(${angle})" d="M0 0L-10 -5V5Z"/></g>`)
   tags.push(`<g data-badge="${i}"><rect x="${cx-w/2}" y="${cy-12}" width="${w}" height="24" rx="7"/>${label(cx,cy+5,v,w-8,'verb')}</g>`)
  })
  const cards=nodes.map((name,i)=>{
   const [x,y]=xy[i],part=c.parts.indexOf(name),primary=l===2?part>=0:i===focus
   const incoming=edges.filter(([a,,b])=>i===a||i===b)
   const actor=/팀|개발자|운영자|사용자|담당자|관리자|작성자|신고자|소유자|당직자/.test(name)
   const caption=part>=0&&l===2?'내부 기능 '+(part+1):roles[name]||incoming.find(([a])=>a===i)?.[1]||incoming[0][1]+' 수신'
   const body=[l===2&&part>=0?c.responsibilities[part]:i===focus?l===0?data.storyboards[k].service:c.goal:caption,...incoming.map(([a,v,b])=>nodes[a]+' → '+nodes[b]+' · '+v)].join(' / ')
   const cls=primary?'primary':actor?'actor':/저장|etcd|파일|디스크/.test(name)?'store':'peer'
   return {name,body,level:primary?l+1:null,svg:`<g role="button" tabindex="0" aria-label="${e(name+' · '+caption)}" data-rnode="${i}" data-key="${g.ids[i]}" class="rm-${cls}"><rect x="${x-85}" y="${y-33}" width="170" height="66" rx="${actor?31:10}"/>${label(x,y-3,name,primary?139:154,'title')}${label(x,y+19,caption,145,'role')}${primary?label(x+73,y-16,'↗',13,'open'):''}</g>`}
  })
  const band=l===2?[251,218]:l===1?[3,714]:[251,218]
  const boundary=l?`<rect class="rm-boundary" x="${band[0]}" y="6" width="${band[1]}" height="485" rx="19"/>${label(360,29,l===1?'Kubernetes · 실행 경로':c.unit+' 내부',band[1]-22,'scope')}`:''
  const drawing=`<g class="rm" text-anchor="middle">${boundary}${paths.join('')}${tags.join('')}${cards.map(a=>a.svg).join('')}</g>`
  const list=edges.map(([a,v,b],i)=>`<button data-rel="${i}" aria-pressed="false"><span>${e(nodes[a])} → ${e(nodes[b])}<strong>${e(v)}</strong></span></button>`).join('')
  return {drawing,cards,list}
 }
 function delta(trial,i){
  const row=trial.states[i],base=trial.states[trial.compare?0:Math.max(0,i-1)]
  return '<div class="rm-delta">'+trial.fields.map((f,j)=>{
   const old=base[j+1],now=row[j+1],changed=old!==now
   return '<div class="'+(changed?'rm-change':'')+'"><small>'+e(f)+'</small><b>'+(changed?'<s>'+e(old)+'</s> → ':i?'유지 · ':'')+e(now)+'</b></div>'
  }).join('')+'</div>'
 }
 function select(host,g,index,byNode=false,motion=true){
  const ids=g.edges.flatMap(([a,,b],i)=>(byNode?(a===index||b===index):i===index)?[i]:[])
  const both=new Set(ids.flatMap(i=>[g.edges[i][0],g.edges[i][2]]))
  host.querySelectorAll('.rm-token').forEach(t=>t.remove())
  host.querySelectorAll('[data-rel],[data-badge],[data-rnode]').forEach(el=>{
   const d=el.dataset,yes=d.rnode!=null?both.has(+d.rnode):ids.includes(+(d.rel??d.badge))
   el.classList.toggle('rm-dim',!!ids.length&&!yes)
   el.classList.toggle('rm-lit',yes)
   if(el.hasAttribute('aria-pressed'))el.setAttribute('aria-pressed',String(yes))
  })
  const path=host.querySelector('g.rm-lit .rm-line')
  if(!byNode&&path&&motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const dot=document.createElementNS('http://www.w3.org/2000/svg','circle')
   dot.setAttribute('r',5);dot.setAttribute('class','rm-token')
   const m=document.createElementNS(dot.namespaceURI,'animateMotion')
   m.setAttribute('path',path.getAttribute('d'));m.setAttribute('dur','1.5s');m.setAttribute('begin','indefinite')
   dot.append(m);path.parentNode.append(dot);m.addEventListener('endEvent',()=>dot.remove(),{once:true});m.beginElement()
  }
 }
 const repair={fields:['Service 조건','Pod 라벨','준비된 대상','HTTP'],states:[
  ['정상','app=api','app=api','3개','200'],
  ['라벨 변경','app=api','app=backend','0개','연결 실패'],
  ['조건 수정','app=backend','app=backend','3개','미검증'],
  ['응답 검증','app=backend','app=backend','3개','200']],
  notes:['DNS는 10.96.0.10을 반환합니다. 같은 네임스페이스의 Pod 세 개가 모두 준비됐습니다.',
  'ClusterIP와 Pod의 Ready 상태는 유지됩니다. 셀렉터와 일치하는 주소가 없는지 모든 EndpointSlice에서 확인합니다.',
  '의도한 앱만 선택하는지 확인하고 조건을 수정했습니다. 주소가 돌아왔지만 아직 새 연결을 확인하지 않았습니다.',
  '같은 호출 앱에서 새 연결로 HTTP 200과 예상 응답을 확인했습니다.']}
 return {make,select,delta,medium,repair}
})()

// The chapter owns reading order. The map owns its selection and observation.
const architecture=(()=>{
 const e=esc, stages=['context','runtime','inside','experiment']
 const memory=new Map()
 const get=k=>memory.get(k)||{at:-1,picks:{},zoom:{},scroll:{}}
 const visible=()=>document.querySelector('body.chapter-open #chapter-scene .rm-view,body:not(.chapter-open) #platform-map:not([hidden]) .rm-view')
 function trial(k,s){return s.repair?RelationMap.repair:M.maps[k][0].trial}
 function save(k,s){
  memory.set(k,s)
  try{if(history.state?.atlas)history.replaceState({...history.state,reading:{k,s}},'')}catch{/* The file reader can disable history writes. */}
 }
 function render(c,id,l){
  const a=RelationMap.make(M,id,l),g=M.maps[id][l],s=get(id),parent=l?M.maps[id][l-1]:null
  const b=M.storyboards[id]
  const title=[M.course[id].focus,c.unit,c.unit+' 내부'][l]
  const parts=l===2?'<div class="rm-parts">'+c.parts.map((p,i)=>'<button data-part="'+i+'">'+e(p)+' · 조건 보기 ↗</button>').join('')+'</div>':''
  const breadcrumb=parent?'<button data-rup>↑ '+e(parent.nodes[parent.focus])+'</button>':''
  return `<section class="rm-view" data-story="${id}" data-depth="${l}">
   <div class="rm-heading">${breadcrumb}<button data-expand>${e(['Kubernetes 열기',c.unit+' 열기','동작 원리'][l])} ↗</button>
    <button data-clear-map>전체 관계</button><button data-scale="-1" aria-label="지도 축소">−</button><button data-scale="1" aria-label="지도 확대">＋</button></div>
   <div class="rm-origin"></div>
   <div class="rm-canvas" tabindex="0" aria-label="관계 지도"><svg role="group" aria-label="${e(title)}" viewBox="0 0 720 500">${a.drawing}</svg></div>
   <div class="rm-read" aria-live="polite"></div>
   <div class="rm-timeline">${timeline(id,s,l)}</div>
   ${l===0?'<p class="rm-story">'+e(b.actor+' · '+b.action+'　/　'+b.other+' · '+b.interaction)+'<br>'+e(b.service)+'</p>':''}
   ${parts}<div class="rm-list">${a.list}</div></section>`
 }
 function timeline(k,s,l=3){
  const t=trial(k,s)
  const swap=k==='AUX-04'?'<button data-repair>'+(s.repair?'두 Pod 조건 비교':'22장 · 연결 복구')+' ↔</button>':''
  return '<div class="rm-strip"><small>모의 '+(t.compare?'조건 비교':'관찰 순서')+'</small>'+t.states.map(([name],i)=>'<button data-at="'+i+'" aria-pressed="'+(i===s.at)+'">'+e(l===0?name.replace('Pod ','실행 단위 ').replace('etcd','상태 저장소'):name)+'</button>').join('')+swap+'</div><div class="rm-values" aria-live="polite">'+(s.at<0?'':RelationMap.delta(t,s.at))+'</div>'
 }
 function detail(host,item,motion){
  const k=host.dataset.story,l=+host.dataset.depth,c=M.chapters[k],g=M.maps[k][l],s=get(k)
  const node=item?.node,idx=item?.idx??-1
  RelationMap.select(host,g,idx,node,motion&&$('motion').getAttribute('aria-pressed')==='true')
  let title='',body='',note=''
  if(idx>=0&&node){
   const card=RelationMap.make(M,k,l).cards[idx]
   title=card.name;body=card.body
   if(card.level!==null)note='<button data-expand>'+(l===2?'동작 보기':'내부 보기')+' ↗</button>'
  }else if(idx>=0){
   const [a,v,z]=g.edges[idx],part=c.parts.indexOf(g.nodes[a])
   title=g.nodes[a]+' → '+g.nodes[z]+' · '+v
   const next=g.edges.filter(([u,,w],j)=>j!==idx&&u===z&&w!==a)
   const other=g.edges.filter(([u,,w],j)=>j!==idx&&w===z&&u!==a)
   const neighbor=next[0]||other[0]
   const related=neighbor?g.nodes[neighbor[0]]+' → '+g.nodes[neighbor[2]]+' · '+neighbor[1]:''
   body=RelationMap.medium(g,idx,l)+'　'+(part>=0?c.responsibilities[part]:related?'함께 볼 연결　'+related:l===0?M.storyboards[k].service:c.goal)
   if(k==='C1-01'&&l===0)body=['소스 변경을 전달합니다. 이미지 등록과 클러스터 배포는 이후의 별도 작업입니다.','빌드한 이미지를 저장소에 올립니다. 실행할 노드는 이 저장소에서 이미지를 가져옵니다.','배포 도구가 관리 API에 변경을 요청합니다. 변경이 거절되어도 기존 앱은 계속 응답할 수 있습니다.','운영자는 API를 통해 현재 상태를 조회합니다. 실제 사용자 요청의 성공 여부는 별도로 확인합니다.','실행할 노드의 런타임이 필요한 이미지를 내려받습니다. 캐시 사용 여부는 가져오기 정책에 따라 달라집니다.','컨트롤러가 목표 수를 유지하고 각 노드의 에이전트가 실행 상태를 보고합니다.','사용자 요청은 앱으로 전달됩니다. 배포용 API 서버는 이 웹 요청의 경유지가 아닙니다.'][idx]
  }
  const active=s.at>=0,obs=active?trial(k,s):null
  const hint=active&&s.repair?obs.notes[s.at]:M.course[k].proof
  const origin=host.querySelector('.rm-origin')
  const parent=l&&M.maps[k][l-1]
  if(parent){
   const selected=s.picks[l-1]||target(k,l-1,s)
   const edge=selected&&!selected.node?parent.edges[selected.idx]:parent.edges.find(([a,,b])=>a===(selected?.idx??parent.focus)||b===(selected?.idx??parent.focus))
   if(edge)origin.innerHTML='<small>상위 연결</small> '+e(parent.nodes[edge[0]]+' → '+parent.nodes[edge[2]]+' · '+edge[1])
  }
  const command=s.repair?'kubectl -n lab get endpointslices -l kubernetes.io/service-name=api -o yaml':M.course[k].observe
  const proof='<details><summary>무엇으로 확인하나</summary><p>'+e(hint)+'</p><pre>'+e(command)+'</pre></details>'
  const html=title?'<strong>'+e(title)+'</strong><span>'+e(body)+'</span>'+note:''
  host.querySelector('.rm-read').innerHTML=html+(title?proof:'')
  const side=host.closest('#chapter-scene')?$('layer-notes'):$('detail-content')
  if(!side.hidden){
   side.querySelector('.rm-read')?.remove()
   if(title){
    side.insertAdjacentHTML('afterbegin','<div class="rm-read">'+html.replace(note,'')+proof+'</div>')
    side.scrollTop=0
   }
  }
  const panel=host.querySelector('.rm-values')
  host.querySelectorAll('.rm-failure').forEach(el=>el.classList.remove('rm-failure'))
  if(active&&s.repair&&s.at===1){
   const edge=l===0?3:l===1?3:2
   host.querySelectorAll('svg [data-rel="'+edge+'"],[data-badge="'+edge+'"]').forEach(el=>el.classList.add('rm-failure'))
  }
  panel.innerHTML=active?RelationMap.delta(obs,s.at)+(s.repair?'<p>'+e(hint)+'</p>':''):''
  host.querySelectorAll('[data-at]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.at===s.at))
  host.querySelectorAll('[data-rnode]').forEach(g=>g.classList.toggle('rm-selected',!!node&&+g.dataset.rnode===idx))
 }
 function target(k,l,s){
  if(s.at<0)return null
  const g=M.maps[k][l]
  if(s.repair)return {idx:[[2,3,1,2],[0,3,3,5],[0,2,3,3]][l][s.at]}
  return l===2?{node:true,idx:g.nodes.indexOf(M.chapters[k].parts[M.chapters[k].signals[s.at]])}:{idx:g.trace[s.at]}
 }
 function sync(host=visible(),focus=false){
  if(!host)return
  const k=host.dataset.story,l=+host.dataset.depth,s=get(k),item=s.picks[l]||target(k,l,s)
  const frame=host.querySelector('.rm-canvas')
  if(k==='AUX-04'&&host.querySelectorAll('[data-at]').length!==trial(k,s).states.length)host.querySelector('.rm-timeline').innerHTML=timeline(k,s,l)
  frame.style.setProperty('--zoom',s.zoom[l]||1)
  if(s.scroll[l])[frame.scrollLeft,frame.scrollTop]=s.scroll[l]
  detail(host,item,false)
  if(focus&&item)host.querySelector(item.node?'[data-rnode="'+item.idx+'"]':'svg [data-rel="'+item.idx+'"]')?.focus({preventScroll:true})
 }
 function inspect(event){
  const host=event.target.closest('.rm-view')
  if(!host)return
  const el=event.target.closest('[data-rel],[data-badge],[data-rnode],button')
  if(!el)return
  const k=host.dataset.story,l=+host.dataset.depth,s=get(k),d=el.dataset,frame=host.querySelector('.rm-canvas')
  const idx=Number(d.rel??d.badge??d.rnode??-1),node=d.rnode!=null
  if('expand' in d||'rup' in d){
   s.scroll[l]=[frame.scrollLeft,frame.scrollTop];save(k,s)
   if(l===2&&'expand' in d&&s.repair)chapterScenes.experimentView()
   else if(l===2&&'expand' in d&&s.at>=0)chapterScenes.experimentView(s.at)
   else if(l===2&&'expand' in d&&s.picks[l]?.node){
    const part=M.chapters[k].parts.indexOf(M.maps[k][l].nodes[s.picks[l].idx])
    if(part>=0){host.querySelector('[data-part="'+part+'"]').click();return}
    chapterScenes.move('experiment')
   }else chapterScenes.move(stages[l+('rup' in d?-1:1)])
   sync(visible(),true);return
  }
  if(d.scale){
   s.zoom[l]=Math.max(1,Math.min(3,(s.zoom[l]||1)+Number(d.scale)*.5))
   frame.style.setProperty('--zoom',s.zoom[l]);save(k,s);return
  }
  if('repair' in d){
   s.repair=!s.repair;s.at=0;s.picks={}
   host.querySelector('.rm-timeline').innerHTML=timeline(k,s,l)
   host.querySelector('[data-repair]').focus({preventScroll:true})
  }else if(d.at!=null){s.at=+d.at;s.picks={}}
  else if('clearMap' in d){s.at=-1;s.picks={};s.zoom[l]=1;s.scroll[l]=[0,0];frame.style.setProperty('--zoom',1)}
  else if(idx>=0)s.picks[l]={idx,node}
  else return
  save(k,s)
  detail(host,s.picks[l]||target(k,l,s),true)
 }
 document.addEventListener('click',inspect)
 document.addEventListener('keydown',ev=>{
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('.rm-view g[role]')){ev.preventDefault();inspect(ev)}
 })
 document.addEventListener('dblclick',ev=>{
  const el=ev.target.closest('.rm-view .rm-primary')
  if(el)el.closest('.rm-view').querySelector('[data-expand]').click()
 })
 // Wheel zoom is local to the drawing. Plain vertical scrolling still reads the lesson.
 document.addEventListener('wheel',ev=>{
  const frame=ev.target.closest('.rm-canvas')
  if(!frame||!ev.altKey)return
  ev.preventDefault()
  frame.closest('.rm-view').querySelector('[data-scale="'+(ev.deltaY<0?1:-1)+'"]').click()
 },{passive:false})
 function remember(){
  const host=visible()
  if(!host)return
  const k=host.dataset.story,s=get(k),frame=host.querySelector('.rm-canvas')
  s.scroll[host.dataset.depth]=[frame.scrollLeft,frame.scrollTop]
  save(k,s)
 }
 function animateOpen(){
  const host=visible()
  if(!host||$('motion').getAttribute('aria-pressed')!=='true'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const layer=host.querySelector('.rm-boundary')
  if(layer)layer.animate([{opacity:.25,transform:'scale(.86)',transformOrigin:'center'},{opacity:1,transform:'scale(1)',transformOrigin:'center'}],{duration:300,easing:'ease-out'})
 }
 function setCase(k,i){
  const s=get(k);s.at=i;s.picks={};s.repair=false;memory.set(k,s)
 }
 function repairPanel(k){
  const s=get(k)
  if(!s.repair)return ''
  const t=RelationMap.repair
  return '<section class="rm-repair"><small>22장 · 모의 진단</small><h2>Service의 연결 대상 복구</h2>'+timeline(k,s)+'<p>'+e(t.notes[s.at])+'</p><pre>kubectl -n lab get svc api -o yaml\nkubectl -n lab get pods --show-labels\nkubectl -n lab get endpointslices -l kubernetes.io/service-name=api -o yaml</pre>'+sources(k)+'</section>'
 }
 document.addEventListener('click',ev=>{
  const el=ev.target.closest('.rm-repair button')
  if(!el)return
  const s=get('AUX-04')
  if(el.hasAttribute('data-repair')){s.repair=false;s.at=0}
  else s.at=+el.dataset.at
  save('AUX-04',s)
  chapterScenes.experimentView(0)
  if(s.repair)$('chapter-scene').querySelector('[data-at="'+s.at+'"]')?.focus({preventScroll:true})
 })
 function snapshot(){const k=study.anchor;return memory.has(k)?{k,s:get(k)}:null}
 function restore(record,id){
  if(record&&record.k===id)memory.set(id,record.s)
  else memory.delete(id)
 }
 const context=(c,id='C1-01')=>render(c,id,0)
 const runtime=(c,id)=>render(c,id,1)
 const inside=(c,id)=>render(c,id,2)
 function sources(id){
  return '<details class="story-sources"><summary>공식 문서 · '+M.course[id].links.length+'</summary>'+M.course[id].links.map(([name,url])=>{
   const [hash,title]=M.source_sections[url];
   return '<a target="_blank" rel="noopener" href="'+e(url+(hash?'#'+hash:''))+'">'+e(name)+' · '+e(title)+' ↗</a>';
  }).join('')+'</details>';
 }

 return {context,runtime,inside,sources,sync,snapshot,restore,remember,animateOpen,setCase,repairPanel};
})();

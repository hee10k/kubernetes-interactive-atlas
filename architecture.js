// Map relationships drive both the diagram and the reading panel.
const architecture=(()=>{
 const e=esc
 function render(c,id,l){
  const b=M.storyboards[id],a=RelationMap.make(M,id,l)
  const heading=[b.service,c.unit,c.unit+' · 내부 기능과 외부 연결'][l]
  const notes=[b.actor+' · '+b.action+' / '+b.other+' · '+b.interaction,c.goal,c.insideNote||'내부 기능 간 연결은 책임과 정보 의존성을 나타냅니다. 외부 프로그램과의 통신도 함께 표시합니다.'][l]
  const parts=l===2?'<div class="rm-parts">'+c.parts.map((p,i)=>'<button data-part="'+i+'">'+e(p)+' · 조건 보기 ↗</button>').join('')+'</div>':''
  return '<section class="rm-view" data-story="'+id+'" data-depth="'+l+'"><div class="rm-heading"><b>'+e(heading)+'</b><button data-clear-map>전체 관계</button></div>'+
   '<div class="rm-read" aria-live="polite"><strong>'+e(notes)+'</strong><span>선의 번호나 대상을 선택해 연결을 추적하세요.</span></div>'+
   '<svg role="group" aria-label="'+e(heading)+'" viewBox="0 0 720 500">'+a.drawing+'</svg>'+
   '<div class="rm-list">'+a.list+'</div>'+parts+'</section>'
 }
 function inspect(event){
  const el=event.target.closest('[data-rel],[data-badge],[data-rnode],[data-clear-map]'),host=el?.closest('.rm-view')
  if(!host)return
  const k=host.dataset.story,l=+host.dataset.depth,c=M.chapters[k],g=M.maps[k][l],b=M.storyboards[k]
  const idx=Number(el.dataset.rel??el.dataset.badge??el.dataset.rnode??-1),node=el.dataset.rnode!=null
  RelationMap.select(host,g,idx,node,$('motion').getAttribute('aria-pressed')==='true')
  const item=node?RelationMap.make(M,k,l).cards[idx]:null
  let title='전체 관계',body=[b.service,c.goal,c.insideNote||c.goal][l]
  if(idx>=0&&node){
   title=item.name;body=item.body
  }else if(idx>=0){
   const [a,v,z]=g.edges[idx]
   title=g.nodes[a]+' → '+g.nodes[z]+' · '+v
   const part=c.parts.indexOf(g.nodes[a])
   body=l===0?b.service:l===1?c.goal:part>=0?c.responsibilities[part]:c.caller[1]
   body+=' · 확인할 근거　'+M.course[k].proof
  }
  const html='<strong>'+e(title)+'</strong><span>'+e(body)+'</span>'
  host.querySelector('.rm-read').innerHTML=html
  const side=$('layer-notes')
  if(!side.hidden&&host.closest('#chapter-scene')){
   side.querySelector('.rm-read')?.remove()
   side.insertAdjacentHTML('afterbegin','<div class="rm-read">'+html+'</div>');side.scrollTop=0
  }
 }
 document.addEventListener('click',inspect)
 document.addEventListener('keydown',ev=>{
  if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('.rm-view g[role]')){ev.preventDefault();inspect(ev)}
 })
 const context=(c,id='C1-01')=>render(c,id,0)
 const runtime=(c,id)=>render(c,id,1)
 const inside=(c,id)=>render(c,id,2)
 function sources(id){
  return '<details class="story-sources"><summary>공식 문서 · '+M.course[id].links.length+'</summary>'+M.course[id].links.map(([name,url])=>{
   const [hash,title]=M.source_sections[url];
   return '<a target="_blank" rel="noopener" href="'+e(url+(hash?'#'+hash:''))+'">'+e(name)+' · '+e(title)+' ↗</a>';
  }).join('')+'</details>';
 }

 return {context,runtime,inside,sources};
})();

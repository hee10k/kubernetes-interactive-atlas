// Shared structural view. Selecting a link isolates its two endpoints.
const RelationMap=(()=>{
 const e=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const label=(x,y,str,max,kind='')=>`<text x="${x}" y="${y}" class="rm-${kind}" data-max="${max}"${[...str].reduce((a,c)=>a+(c.charCodeAt(0)>255?18:10),0)>max?' textLength="'+max+'" lengthAdjust="spacingAndGlyphs"':''}>${e(str)}</text>`
 function kind(name,k,l,c,focus){
  if(l===0)return name==='Kubernetes'?'관리 플랫폼':/팀|개발자|운영자|사용자|담당자|관리자|작성자|신고자|소유자|당직자/.test(name)?'사람 · 역할':'관련 시스템'
  if(l===2)return c.parts.includes(name)?'내부 기능 '+(c.parts.indexOf(name)+1):'외부 협력 대상'
  if(focus)return '확대할 실행 단위'
  if(/etcd|디스크|저장소|파일/.test(name))return '저장소'
  return '협력 실행 단위'
 }
 function make(data,k,l){
  const g=data.maps[k][l],c=data.chapters[k],s=data.storyboards[k]
  const {nodes,edges,order,focus}=g
  const rows=Math.ceil(nodes.length/2),step=rows===4?114:rows===3?143:190
  const h=rows*step+12,xy=i=>[order[i]%2?535:185,step*(.5+Math.floor(order[i]/2))+6]
  const paths=[],badges=[],lane=[0,0]
  const dist=(x,y)=>Math.min(99,...badges.map(([a,b])=>Math.hypot(a-x,b-y)))
  edges.forEach(([a,v,b],i)=>{
   let [x,y]=xy(a),[u,t]=xy(b),points
   const pair=edges.map(([aa,,bb],j)=>a===aa&&b===bb||a===bb&&b===aa?j:-1).filter(j=>j>=0)
   const offset=(pair.indexOf(i)-(pair.length-1)/2)*25
   if(x===u){
    const sign=x>360?1:-1
    const rail=x+sign*(150+(lane[+!!(x>360)]++%3)*11)
    points=[[x+sign*129,y+offset],[rail,y+offset],[rail,t+offset],[u+sign*129,t+offset]]
   }else{
    const sign=Math.sign(u-x)
    const outgoing=id=>{
     const adjacent=edges.map(([aa,,bb],j)=>aa===id?bb:bb===id?aa:-1).map((n,j)=>[n,j]).filter(([n])=>n>=0&&xy(n)[0]!==xy(id)[0]).sort(([n],[m])=>xy(n)[1]-xy(m)[1])
     return (adjacent.findIndex(([,j])=>i===j)-(adjacent.length-1)/2)*Math.min(25,62/Math.max(1,adjacent.length-1))
    }
    const start=y+outgoing(a),end=t+outgoing(b)
    points=[[x+sign*129,start],[x+sign*144,start],[u-sign*144,end],[u-sign*129,end]]
   }
   const [[sx,sy],[ax,ay],[bx,by],[tx,ty]]=points
   const choices=[.5,.32,.68,.18,.82,.08,.92].map(f=>[ax+(bx-ax)*f,ay+(by-ay)*f])
   const [cx,cy]=choices.sort(([x,y],[u,v])=>Math.min(32,dist(u,v))-Math.min(32,dist(x,y)))[0]
   badges.push([cx,cy])
   const d='M'+points.map(p=>p.join(' ')).join(' L')
   const dir=Math.sign(tx-bx)
   paths.push(`<g data-rel="${i}" role="button" tabindex="0" aria-label="${e(nodes[a]+' → '+nodes[b]+' · '+v)}"><path class="rm-line" d="${d}"/><path class="rm-hit" d="${d}"/><path class="rm-head" d="M${tx} ${ty}l${-dir*10} -5v10Z"/></g>`)
  })
  const circles=badges.map(([x,y],i)=>`<g data-badge="${i}"><circle cx="${x}" cy="${y}" r="11"/>${label(x,y+5,String(i+1),18,'number')}</g>`).join('')
  const cards=nodes.map((name,i)=>{
   const [x,y]=xy(i),type=kind(name,k,l,c,focus===i),part=c.parts.indexOf(name),primary=l===2?part>=0:i===focus
   const incoming=edges.filter(([a,,b])=>i===a||i===b).map(([a,v,b])=>nodes[a]+' → '+nodes[b]+' · '+v)
   const body=[l===2&&part>=0?c.responsibilities[part]:i===focus?l===0?s.service:c.goal:'',...incoming].filter(Boolean).join(' / ')
   return {name,body,level:primary?l+1:null,svg:`<g role="button" tabindex="0" aria-label="${e(name+' · '+type)}" data-rnode="${i}" class="${primary?'rm-primary':''}"><rect x="${x-128}" y="${y-39}" width="256" height="78" rx="10"/>${label(x,y-10,type,230,'role')}${label(x,y+19,name,235,'title')}</g>`}
  })
  const drawing=`<g class="rm" text-anchor="middle" transform="translate(0 ${(500-h)/2})">${paths.join('')}${cards.map(a=>a.svg).join('')}${circles}</g>`
  const list=edges.map(([a,v,b],i)=>`<button data-rel="${i}" aria-pressed="false"><b>${i+1}</b><span>${e(nodes[a])} → ${e(nodes[b])}<strong>${e(v)}</strong></span></button>`).join('')
  return {drawing,cards,list}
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
 return {make,select}
})()

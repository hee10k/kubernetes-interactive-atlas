/* A lesson has one subject. Changing depth never consults navigation history. */
const study=(()=>{
 const topics=M.topics, byRef=new Map(), labels=['큰 그림','원리','구성 요소','구현 과정'];
 const idFor=(t,l)=>'learn-'+t.key+'-'+l;
 const current=()=>view.topic||byRef.get(view.id==='C3-09'?'DYN-11':M.archivedViews?.[view.id]||view.id);
 const icons={
  person:'M12 21v-2a7 7 0 0114 0v2M14 6a5 5 0 1010 0a5 5 0 10-10 0 M6 25h26v11H6z M14 31h10',
  server:'M4 3h30v12H4zM4 22h30v12H4z M9 9h2m5 0h11M9 28h2m5 0h11',
  file:'M7 2h16l8 8v25H7zM22 3v9h8M13 19h12m-12 7h8',
  loop:'M5 17a14 14 0 0126-6l1 3m-9-1 9 1 1-9 M33 21A14 14 0 017 27l-1-3m9 1-9-1-1 9',
  group:'M4 5h13v12H4zM22 5h12v12H22zM4 22h13v12H4zM22 22h12v12H22z',
  box:'M19 2 35 10v17l-16 9-16-9V10zM3 10l16 9 16-9M19 19v17M11 6l16 9',
  route:'M4 19h10q5 0 5-5V8h14m-6-6 6 6-6 6M14 19q5 0 5 5v6h14m-6-6 6 6-6 6',
  disk:'M4 9c0-9 30-9 30 0s-30 9-30 0v20c0 9 30 9 30 0V9M4 19c0 9 30 9 30 0',
  check:'M19 2 33 8v10c0 8-6 14-14 18C11 32 5 26 5 18V8zM12 18l5 5 9-10',
  search:'M27 15a12 12 0 11-24 0 12 12 0 1124 0M24 24l11 11',
  chart:'M4 3v31h31M11 27v-7m9 7V14m9 13V6'
 };
 const symbols={
  platform:'person loop server',control:'file loop box',rollout:'box group box',runtime:'box server chart',
  schedule:'box search server',config:'file route box',dns:'box search file',service:'box route group',
  gateway:'person route box',network:'server route server',storage:'box disk box',access:'person check file',
  ha:'person server disk',scale:'chart loop group',maintenance:'server check server',diagnosis:'search file chart'
 };
 // Implementation traces name the actor, the observed state and its consequence.
 function timeline(t,row,compact){
  const w=compact?440:740;
  let svg='<svg xmlns="http://www.w3.org/2000/svg" class="topic-map trace" viewBox="0 0 '+w+' 452">';
  row.nodes.forEach(([title,sub],i)=>{
   const y=66+i*160, x=compact?165:180;
   svg+='<g class="point p'+i+'" transform="translate(0 '+y+')" data-node="'+idFor(t,4)+'-'+i+'">'+
    '<rect class="event" x="13" y="-58" width="'+(w-26)+'" height="116" rx="16"/>'+
    '<circle cx="51" r="22"/><text x="51" y="8" class="primary">'+(i+1)+'</text>'+
    '<text class="primary" x="'+x+'" y="-7">'+esc(title)+'</text>'+
    '<text class="secondary" x="'+x+'" y="25">'+esc(sub)+'</text>';
   const words=row.evidence[i].split(' ');
   const mid=compact?Math.ceil(words.length/2):words.length;
   const lines=[words.slice(0,mid).join(' '),words.slice(mid).join(' ')].filter(Boolean);
   lines.forEach((line,j)=>svg+='<text class="observation" x="'+(compact?343:505)+'" y="'+(7+26*j-(lines.length-1)*13)+'">'+esc(line)+'</text>');
   svg+='</g>';
   if(i<2)svg+='<path class="guide" d="M51 '+(y+61)+'v34l-6-6m6 6 6-6"/><text class="action" x="'+x+'" y="'+(y+87)+'">'+esc(row.links[i])+'</text>';
  });
  return svg+'</svg>';
 }
 const components={
  platform:'file loop server',control:'file group box',rollout:'file group box',runtime:'loop server box',
  schedule:'file search server',config:'file file box',dns:'box server file',service:'route box file',
  gateway:'route file group',network:'box route box',storage:'box file disk',access:'person file check',
  ha:'route server disk',scale:'chart loop group',maintenance:'server check box',diagnosis:'box server file'
 };
 function diagram(t,l,compact,row=t.levels[l-1]){
  const names=(l===3?components:symbols)[t.key].split(' ');
  if(l===4)return timeline(t,row,compact);
  const coord=i=>compact?[105,65+i*168]:[112+i*296,106];
  const label=(x,y,s,cls)=>'<text class="'+cls+'" x="'+x+'" y="'+y+'">'+esc(s)+'</text>';
  let svg='<svg xmlns="http://www.w3.org/2000/svg" class="topic-map" viewBox="0 0 '+(compact?'440 468':'816 258')+'">';
  row.nodes.forEach(([title,sub],i)=>{
   const [x,y]=coord(i), key=idFor(t,l)+'-'+i;
   const dx=compact?150:0,dy=compact?-7:84;
   svg+='<g data-node="'+key+'" transform="translate('+x+' '+y+')" class="point p'+i+'">'+
    '<rect x="'+(compact?-70:-108)+'" y="-60" width="'+(compact?370:216)+'" height="'+(compact?120:210)+'" rx="24" fill="transparent"/>'+
    (l===3?'<rect class="object" x="-54" y="-54" width="108" height="108" rx="19"/>':'<circle r="55"/>')+'<path class="glyph" d="'+icons[names[i]]+'" transform="scale(1.42) translate(-19 -19)"/>'+
    label(dx,dy,title,'primary')+label(dx,dy+32,sub,'secondary')+'</g>';
   if(i===2)return;
   svg+='<g transform="translate('+x+' '+y+')"><path class="guide" d="'+(compact?'M0 61v45m-7-8 7 8 7-8':'M62 0h170m-10-8 10 8-10 8')+'"/>'+
    label(compact?150:148,compact?91:-18,row.links[i],'action')+'</g>';
  });
  return svg+'</svg>';
 }
 topics.forEach((t,i)=>{
  t.index=i;
  t.refs.forEach(id=>byRef.set(id,t));
  t.levels.forEach((row,k)=>{
   const level=k+1,id=idFor(t,level);
   const nodes=row.nodes.map(([name,ko],j)=>{
    const key=id+'-'+j;
    // Only diagram labels, not additional glossary or search entries.
    Object.defineProperty(E,key,{value:{name,ko,desc:row.summary}});
    return key;
   });
   V[id]={id,topic:t,level,typ:'graph',contextLayout:true,nodes,edges:[],title:row.title,
    summary:row.summary,scope:t.name,part:t.name,svg:diagram(t,level,false),compactSvg:diagram(t,level,true)};
   if(k)parentMap[id]=idFor(t,k);
  });
 });
 function compare(alternate){
  const t=view.topic,row=alternate?t.contrast:t.levels[1];
  view.svg=diagram(t,2,false,row);
  view.compactSvg=diagram(t,2,true,row);
  view.nodes.forEach((key,i)=>[E[key].name,E[key].ko]=row.nodes[i]);
  $('subtitle').textContent=row.summary;
  $('subtitle').setAttribute('aria-live','polite');
  $('scenario-bar').querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===+alternate)));
  view.alternate=alternate;
  renderDiagram();
  if(selected)select(null,false,{replace:true});
  else renderDetail();
 }
 function mount(){
  if(view.level!==2)return;
  $('scenario').hidden=false;
  $('scenario-bar').innerHTML=['기본 상황',view.topic.contrast.label].map((label,i)=>
   '<button type="button" data-compare="'+i+'" aria-pressed="'+(Boolean(i)===!!view.alternate)+'">'+esc(label)+'</button>').join('');
  if(view.alternate)$('subtitle').textContent=view.topic.contrast.summary;
 }
 $('scenario-bar').addEventListener('click',e=>{
  const b=e.target.closest('[data-compare]');
  if(b)compare(Boolean(+b.dataset.compare));
 });
 function nav(){
  const t=current();
  const offset=$('nav').scrollTop;
  $('nav').innerHTML=topics.map((item,i)=>{
   const group=({0:'시스템 이해',2:'앱 운영',6:'연결과 데이터',10:'관리와 진단'})[i];
   return (group?'<h3 class="topic-group">'+group+'</h3>':'')+
    '<button class="topic-item '+(t===item?'active':'')+'" data-go="'+idFor(item,1)+'" '+(t===item?'aria-current="page"':'')+'><small>'+String(i+1).padStart(2,'0')+'</small>'+esc(item.name)+
    (item.levels.every((_,j)=>read.has(idFor(item,j+1)))?' ✓':'')+'</button>';
  }).join('');
  $('nav').scrollTop=offset;
  $('progress').textContent=topics.filter(item=>item.levels.every((_,j)=>read.has(idFor(item,j+1)))).length+' / '+topics.length;
 }
 function header(){
  const {topic:t,level:l,summary}=view;
  $('crumb').textContent=t.name+'  /  '+labels[l-1];
  $('scope').textContent=t.name+'  ·  L'+l+' '+labels[l-1];
  $('stats').textContent='주제 '+(t.index+1)+' / '+topics.length;
  $('subtitle').hidden=false;
  $('subtitle').textContent=summary;
  $('mobile-read-cta').textContent='더 읽기 ↑';
 }
 function detail(){
  const {topic:t,level:l}=view,row=view.alternate?t.contrast:t.levels[l-1],idx=selected?view.nodes.indexOf(selected.key):-1;
  const next=l<4?t:topics[t.index+1];
  const button=(id,label)=>'<button type="button" data-go="'+id+'">'+esc(label)+'</button>';
  const focus=idx<0?'': '<div class="study-focus"><b>'+esc(row.nodes[idx].join(' · '))+'</b><p>'+
   esc(row.evidence?.[idx]||((idx?row.nodes[idx-1][0]+' → ':'')+row.nodes[idx][0]+(idx<2?' → '+row.nodes[idx+1][0]:'')))+'</p></div>';
  $('detail-content').innerHTML='<article class="topic-note">'+focus+
   '<h2>'+['왜 필요할까?','원리 이해하기','구성 읽기','실제 동작 확인'][l-1]+'</h2><p>'+esc(row.detail||t.levels[1].detail)+'</p>'+
   (next?'<div class="next-topic">'+button(idFor(next,l%4+1),(l<4?'L'+(l+1)+' · '+t.levels[l].title:'다음 주제 · '+next.name)+' →')+'</div>':'')+
   '<details class="recall"><summary>'+esc(t.quiz)+'</summary><p>'+esc(t.answer)+'</p></details>'+
   '<details class="topic-refs"><summary>관련 도식과 실습 · '+t.refs.length+'</summary>'+
   t.refs.map(id=>button(id,V[id].title)+(ckaOrder.includes(id)?'<button class="lab-link" data-cka="'+id+'">실습 열기 ↗</button>':'')).join('')+'</details>'+
   '<a href="'+t.doc+'" target="_blank" rel="noopener">Kubernetes 공식 문서 ↗</a></article>';
 }
 document.addEventListener('keydown',e=>{
  if(!view.topic||$('modal').open||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||e.ctrlKey||e.metaKey)return;
  const n=view.level+(e.key==='['?-1:e.key===']'?1:0);
  if(n!==view.level&&n>=1&&n<=4){e.preventDefault();go(idFor(view.topic,n))}
 });
 return {nav,mount,header,detail,current,idFor,labels,start:idFor(topics[0],1)};
})();

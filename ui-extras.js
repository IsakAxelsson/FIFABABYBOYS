/* Egna pixelikoner i stället för emojis, krona till kvällens ledare, målblixt och live-puls.
   Ändrar bara utseendet. Ta bort raden för ui-extras.js och neon.css i index.html för att återställa. */
(()=>{
 'use strict';
 const ICONS={'⚽':'ball','👟':'boot','🟥':'red','🏆':'cup','🎮':'pad','📊':'chart','🎙':'mic','🔇':'mute','✏':'pencil','📝':'pencil','🏁':'flag','🔐':'lock','🔒':'lock','🔓':'unlock','💔':'heart','⚠':'warn','📚':'book','📰':'paper','📅':'cal','⚙':'gear','🗑':'trash','💾':'disk','🟢':'dot','➕':'plus'};
 const FIND=new RegExp('('+Object.keys(ICONS).join('|')+')\\uFE0F?\\s*','u');
 // Text som någon har skrivit själv, och ställen där bilder inte går att visa, lämnas i fred.
 const SKIP='script,style,title,option,textarea,.bb-news-overlay,.holm-quote,.holm-right p';
 function swap(node){
  if(!FIND.test(node.data)||node.parentElement?.closest(SKIP))return;
  const out=document.createDocumentFragment();let text=node.data,hit;
  while((hit=FIND.exec(text))){
   if(hit.index)out.append(text.slice(0,hit.index));
   const img=document.createElement('img');
   img.src='/ikoner/'+ICONS[hit[1]]+'.png';img.className='px-icon';img.alt='';img.draggable=false;
   const emoji=hit[1];img.onerror=()=>img.replaceWith(emoji+' '); // saknas bilden kommer emojin tillbaka
   out.append(img);text=text.slice(hit.index+hit[0].length);
  }
  if(text)out.append(text);
  node.replaceWith(out);
 }
 function scan(root){
  if(root.nodeType===3)return swap(root);
  if(root.nodeType!==1)return;
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  while(walk.nextNode())nodes.push(walk.currentNode);
  nodes.forEach(swap);
 }
 Object.values(ICONS).forEach(n=>{new Image().src='/ikoner/'+n+'.png';});
 scan(document.body);
 new MutationObserver(list=>list.forEach(m=>m.type==='characterData'?swap(m.target):m.addedNodes.forEach(scan)))
  .observe(document.body,{childList:true,subtree:true,characterData:true});

 const cards={1:0,2:1,0:2}; // spelare -> kortets plats (Jonatan, August, Isak)
 const card=i=>document.querySelectorAll('.players-v9 .pcard')[cards[i]];
 function decorate(){
  const live=state.live&&activeM()&&!activeM().finished;
  document.getElementById('holmToggle')?.classList.toggle('is-live',!!live);
  const points=totals().map(p=>p[0]+p[1]),top=Math.max(...points);
  const alone=top>0&&points.filter(p=>p===top).length===1&&!state.hidden;
  points.forEach((p,i)=>card(i)?.classList.toggle('is-leader',alone&&p===top));
 }
 const draw=window.render;
 window.render=function(...a){const r=draw.apply(this,a);try{decorate();}catch(e){console.error(e);}return r;};
 const party=window.celebrate;
 window.celebrate=function(i,...a){
  const r=party.call(this,i,...a);
  setTimeout(()=>{const c=card(i);if(!c)return;c.classList.remove('goal-flash');void c.offsetWidth;c.classList.add('goal-flash');setTimeout(()=>c.classList.remove('goal-flash'),1500);},2100); // när firandet har stängts
  return r;
 };
 try{decorate();}catch(e){console.error(e);}
})();

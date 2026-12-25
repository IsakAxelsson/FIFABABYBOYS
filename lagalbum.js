/* Lagalbumet (Marlin 2026-12-24): en ruta för varje lag, som tänds första gången ni slår laget.
   Räknas fram ur matcherna, sparar inget eget. Utseendet ligger i lagalbum.css. Laddas efter hem.js. */
(function(root){
 'use strict';
 // Första vinsten mot varje lag: namn -> match. Bara matcher med känt resultat (från 23 oktober 2026).
 function firstWins(evenings){
  const wins=new Map();
  for(const x of root.BB_ARENA.games(evenings).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0))if(x.rival&&x.our>x.opp&&!wins.has(x.rival))wins.set(x.rival,x);
  return wins;
 }
 // Albumets sidor. Slagna lag som inte finns i laglistan får en egen sida sist.
 function album(evenings){
  const wins=firstWins(evenings),known=new Set(root.BB_ALBUM_PAGES.flatMap(p=>p.teams.map(t=>t.name)));
  const extra=[...wins.keys()].filter(n=>!known.has(n)).map(name=>({name}));
  const pages=[...root.BB_ALBUM_PAGES,...(extra.length?[{name:'Egna lag',teams:extra}]:[])].map(p=>{
   const teams=p.teams.map(t=>({...t,win:wins.get(t.name)||null}));
   return {name:p.name,teams,done:teams.filter(t=>t.win).length};
  });
  return {pages,done:wins.size,total:known.size+extra.length,latest:[...wins.values()].at(-1)?.rival||null};
 }
 root.BB_ALBUM={album,firstWins};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 const MONTHS=['jan','feb','mars','apr','maj','juni','juli','aug','sep','okt','nov','dec'];
 const day=d=>{const [y,m,n]=String(d).split('-').map(Number);return n+' '+MONTHS[m-1]+' '+y;};

 function sticker(t){
  const x=el('div','bb-sticker'+(t.win?' won':'')),pic=el('div','bb-sticker-pic');
  const top=root.BB_KITS.shirt(t.name,!t.win);top.className='bb-shirt';pic.append(top);if(!t.win)pic.append(el('b','bb-px','?'));
  x.append(pic,el('strong','',t.name));
  if(t.win)x.append(el('b','bb-px',t.win.our+'–'+t.win.opp),el('small','',day(t.win.date)));
  return x;
 }

 /* ---------- Sidan ---------- */
 root.BB_KITS.load().then(()=>{if(document.querySelector('.bb-album'))renderAlbum();}).catch(e=>console.error('Matchställen:',e));
 let page=null; // sidans namn, så att den står kvar när man kommer tillbaka
 function renderAlbum(){
  const a=album(state.evenings),body=document.getElementById('sideBody'),box=el('section','bb-album');
  let at=a.pages.findIndex(p=>p.name===page);
  if(at<0)at=Math.max(0,a.pages.findIndex(p=>p.teams.some(t=>t.name===a.latest)));
  const now=a.pages[at],turn=i=>{page=a.pages[(i+a.pages.length)%a.pages.length].name;renderAlbum();};
  const head=el('div','history-card bb-album-head'),bar=el('div','bb-album-bar'),fill=el('div');
  const count=el('p');count.append(el('b','bb-px',a.done),' av '+a.total+' lag slagna');
  fill.style.width=a.done/a.total*100+'%';bar.append(fill);
  head.append(count,bar,el('p','muted','Första gången ni slår ett lag tänds rutan. Räknat sedan 23 oktober 2026, då sidan började spara motståndarna.'));
  const source=el('p','muted bb-album-source','Tröjorna är förenklade efter lagens hemmaställ på Wikipedia ('),link=el('a','','CC BY-SA');link.href='https://creativecommons.org/licenses/by-sa/4.0/';link.target='_blank';link.rel='noopener';source.append(link,').');
  const tabs=el('nav','bb-album-tabs');tabs.setAttribute('aria-label','Albumets sidor');
  a.pages.forEach((p,i)=>{const b=button('',null,()=>turn(i));b.append(p.name+' ',el('b','',p.done+'/'+p.teams.length));b.classList.toggle('full',p.done===p.teams.length);b.setAttribute('aria-pressed',String(i===at));tabs.append(b);});
  const sheet=el('div','bb-album-page'),title=el('header'),grid=el('div','bb-album-grid');
  const prev=button('btn','◀',()=>turn(at-1)),next=button('btn','▶',()=>turn(at+1));prev.setAttribute('aria-label','Förra sidan');next.setAttribute('aria-label','Nästa sida');
  const name=el('div');name.append(el('h2','bb-px',now.name),el('span','',now.done===now.teams.length?'Hela sidan är full!':now.done+' av '+now.teams.length));
  title.append(prev,name,next);grid.append(...now.teams.map(sticker));sheet.append(title,grid);
  box.append(head,tabs,sheet,source);body.replaceChildren(box);
 }
 const goTo=root.go;
 root.go=function(view,...a){
  const r=goTo.call(this,view,...a);
  if(view==='album'){document.getElementById('sideTitle').textContent='📚 LAGALBUM';renderAlbum();}
  return r;
 };
 const nav=document.querySelector('.arcade-nav'),after=[...nav.children].find(b=>b.textContent.trim()==='Historik');
 (after||nav.lastChild).after(button('','Lagalbum',()=>go('album')));

 /* ---------- Nytt klistermärke: visas på datorn i några sekunder när ett nytt lag är slaget ---------- */
 const bigScreen=matchMedia('(min-width:1000px) and (min-height:560px) and (orientation:landscape)');
 let seen=null;
 function followAlbum(){
  if(!cloudReady)return;
  const a=album(state.evenings),fresh=seen!==null&&a.done===seen.done+1&&a.latest!==seen.latest?a.latest:null;seen={done:a.done,latest:a.latest};
  if(!fresh||!bigScreen.matches)return;
  document.querySelector('.bb-new-sticker')?.remove();
  const box=el('div','bb-new-sticker'),text=el('div');box.setAttribute('role','status');
  text.append(el('b','bb-px','Nytt i albumet!'),el('span','',a.done+' av '+a.total+' lag slagna'));
  box.append(sticker(a.pages.flatMap(p=>p.teams).find(t=>t.name===fresh)),text);
  document.body.append(box);setTimeout(()=>box.remove(),8000);
 }
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);try{followAlbum();}catch(e){console.error('Lagalbumet:',e);}return r;};
})(window);

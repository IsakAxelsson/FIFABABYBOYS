/* Lagalbumet (Marlin 2026-12-24): en ruta för varje lag, som tänds första gången ni slår laget.
   Ett lag ni har mött men inte slagit har egen färg. Klick på ett mött lag visar matcherna och vilket lag ni var, och vilka som gjorde mål och assist.
   Räknas fram ur matcherna, sparar inget eget. Utseendet ligger i lagalbum.css. Laddas efter hem.js. */
(function(root){
 'use strict';
 // Alla matcher mot varje lag, äldsta först: namn -> matcher. Bara matcher med känt resultat (från 23 oktober 2026).
 function meetings(evenings){
  const met=new Map();
  for(const x of root.BB_ARENA.games(evenings).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0))if(x.rival)met.set(x.rival,[...(met.get(x.rival)||[]),x]);
  return met;
 }
 const firstWin=list=>list.find(x=>x.our>x.opp)||null;
 // Albumets sidor. Mötta lag som inte finns i laglistan får en egen sida sist.
 function album(evenings){
  const met=meetings(evenings),known=new Set(root.BB_ALBUM_PAGES.flatMap(p=>p.teams.map(t=>t.name)));
  const extra=[...met.keys()].filter(n=>!known.has(n)).map(name=>({name}));
  const pages=[...root.BB_ALBUM_PAGES,...(extra.length?[{name:'Egna lag',teams:extra}]:[])].map(p=>{
   const teams=p.teams.map(t=>{const games=met.get(t.name)||[];return {...t,games,win:firstWin(games)};});
   return {name:p.name,teams,done:teams.filter(t=>t.win).length};
  });
  const wins=[...met.values()].map(firstWin).filter(Boolean).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0);
  return {pages,done:wins.length,unbeaten:met.size-wins.length,total:known.size+extra.length,latest:wins.at(-1)?.rival||null};
 }
 // Lagen ni själva har spelat som, flest matcher först. Pokalerna räknas även från kvällar då matcherna inte sparades.
 function ownTeams(evenings,cups){
  const teams=new Map(),team=name=>{if(!teams.has(name))teams.set(name,{name,games:[],cups:[]});return teams.get(name);};
  for(const x of root.BB_ARENA.games(evenings).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0))if(x.team)team(x.team).games.push(x);
  for(const c of cups||[])team(c.team).cups.push(c);
  return [...teams.values()].map(t=>({...t,...root.BB_ARENA.record(t.games)})).sort((a,b)=>b.games.length-a.games.length||b.cups.length-a.cups.length||a.name.localeCompare(b.name,'sv'));
 }
 root.BB_ALBUM={album,ownTeams};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 const MONTHS=['jan','feb','mars','apr','maj','juni','juli','aug','sep','okt','nov','dec'];
 const day=d=>{const [y,m,n]=String(d).split('-').map(Number);return n+' '+MONTHS[m-1]+' '+y;};

 // open: vad som händer vid klick. Bara mötta lag går att klicka på.
 function sticker(t,open){
  const met=t.games.length>0,cls='bb-sticker'+(t.win?' won':met?' met':''),x=met&&open?button(cls,null,()=>open(t)):el('div',cls),pic=el('div','bb-sticker-pic');
  const top=root.BB_KITS.shirt(t.name,!met);top.className='bb-shirt';pic.append(top);if(!met)pic.append(el('b','bb-px','?'));
  x.append(pic,el('strong','',t.name));
  if(t.win)x.append(el('b','bb-px',t.win.our+'–'+t.win.opp),el('small','',day(t.win.date)));
  else if(met)x.append(el('b','bb-px','Ej slaget'),el('small','',t.games.length===1?'Mött 1 gång':'Mött '+t.games.length+' gånger'));
  return x;
 }

 /* ---------- Rutan med matcherna mot ett lag ---------- */
 let card=null;
 function closeCard(){if(!card)return;const back=card.back;card.box.remove();card=null;if(back.isConnected)back.focus({preventScroll:true});}
 // own: laget är ert eget, då visas motståndarna i listan.
 function openCard(t,own){
  closeCard();
  const back=document.activeElement,r=root.BB_ARENA.record(t.games),box=el('div','bb-team-card'),sheet=el('section');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',(own?'Matcherna med ':'Matcherna mot ')+t.name);
  const shut=button('bb-team-shut','✕',closeCard);shut.setAttribute('aria-label','Stäng');
  const head=el('header'),shirt=root.BB_KITS.shirt(t.name),text=el('div');shirt.className='bb-shirt';
  text.append(el('h2','bb-px',t.name),el('p','',[r.win+(r.win===1?' vinst':' vinster'),r.draw+(r.draw===1?' oavgjord':' oavgjorda'),r.loss+(r.loss===1?' förlust':' förluster')].join(' · ')));
  head.append(shirt,text);
  const list=el('ol');
  for(const x of [...t.games].reverse()){
   const row=el('li',root.BB_ARENA.outcome(x)),info=el('div');
   info.append(el('strong','',own?'Mot '+(x.rival||'okänt lag'):x.team?'Ni var '+x.team:'Ert lag är inte sparat'),el('small','',[day(x.date),x.phase].filter(Boolean).join(' · ')));
   for(const [label,counts] of [['Mål',x.scored],['Assist',x.assists]]){
    const who=root.BB_ARENA.who(counts);
    if(who){const line=el('span');line.append(el('b','',label+': '),who);info.append(line);}
   }
   if(!own&&x===t.win)info.append(el('em','','★ Första vinsten'));
   row.append(info,el('b','bb-px',x.our+'–'+x.opp));list.append(row);
  }
  sheet.append(shut,head,list);box.append(sheet);
  box.onclick=e=>{if(e.target===box)closeCard();};
  box.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();closeCard();}else if(e.key==='Tab'){e.preventDefault();shut.focus();}};
  document.body.append(box);card={box,back};shut.focus();
 }

 /* ---------- Sidan ---------- */
 root.BB_KITS.load().then(()=>{if(document.querySelector('.bb-album'))renderAlbum();}).catch(e=>console.error('Matchställen:',e));
 // Flikarna högst upp: motståndarna eller era egna lag.
 let view='rivals';
 function viewTabs(){
  const nav=el('nav','bb-album-views');nav.setAttribute('aria-label','Välj del av albumet');
  for(const [key,label] of [['rivals','Motståndare'],['own','Våra lag']]){const b=button('bb-px',label,()=>{view=key;renderAlbum();});b.setAttribute('aria-pressed',String(view===key));nav.append(b);}
  return nav;
 }
 const plural=(n,one,many)=>n+' '+(n===1?one:many);
 function ownCard(t){
  const n=t.games.length,x=n?button('bb-own',null,()=>openCard(t,true)):el('div','bb-own'),shirt=root.BB_KITS.shirt(t.name),text=el('div','bb-own-text');shirt.className='bb-shirt';
  text.append(el('strong','',t.name));
  if(n){
   const bar=el('div','bb-own-bar');bar.setAttribute('aria-hidden','true');
   for(const k of ['win','draw','loss'])if(t[k]){const i=el('i',k);i.style.flexGrow=t[k];bar.append(i);}
   const pct=el('p');pct.append(el('b','bb-px',Math.round(t.win/n*100)+' %'),' vinster');
   text.append(pct,bar,el('small','',[plural(n,'match','matcher'),...[[t.win,'vinst','vinster'],[t.draw,'oavgjord','oavgjorda'],[t.loss,'förlust','förluster']].filter(x=>x[0]).map(x=>plural(...x))].join(' · ')),el('small','','Mål '+t.our+'–'+t.opp));
  }else text.append(el('small','','Matcherna sparades inte på den här tiden.'));
  if(t.cups.length){const c=el('div','bb-own-cups');for(const cup of t.cups){const i=el('img');i.src='/ikoner/pokal-'+cup.cup+'.png';i.alt=cup.cup==='vm'?'VM-pokal':'Champions League-pokal';c.append(i);}text.append(c);}
  x.append(shirt,text);return x;
 }
 function renderOwn(body){
  const list=ownTeams(state.evenings,root.BB_POKALER.trophies(state.evenings,HIST,state.histOverrides)),box=el('section','bb-album'),head=el('div','history-card bb-album-head'),count=el('p'),grid=el('div','bb-own-grid');
  count.append(el('b','bb-px',list.length),' lag har ni spelat som');
  head.append(count,el('p','muted','Tryck på ett lag för att se matcherna. Matcherna är räknade sedan 23 oktober 2026. Pokalerna är med från början, men lag från äldre kvällar syns bara om de vann.'));
  grid.append(...list.map(ownCard));box.append(viewTabs(),head,grid);body.replaceChildren(box);
 }
 let page=null; // sidans namn, så att den står kvar när man kommer tillbaka
 function renderAlbum(){
  const body=document.getElementById('sideBody');if(view==='own')return renderOwn(body);
  const a=album(state.evenings),box=el('section','bb-album');
  let at=a.pages.findIndex(p=>p.name===page);
  if(at<0)at=Math.max(0,a.pages.findIndex(p=>p.teams.some(t=>t.name===a.latest)));
  const now=a.pages[at],turn=i=>{page=a.pages[(i+a.pages.length)%a.pages.length].name;renderAlbum();};
  const head=el('div','history-card bb-album-head'),bar=el('div','bb-album-bar'),fill=el('div');
  const count=el('p');count.append(el('b','bb-px',a.done),' av '+a.total+' lag slagna'+(a.unbeaten?', '+a.unbeaten+' mötta men inte slagna':''));
  fill.style.width=a.done/a.total*100+'%';bar.append(fill);
  head.append(count,bar,el('p','muted','Första gången ni slår ett lag blir rutan guld. Blå ruta betyder att ni har mött laget men inte vunnit än. Tryck på ett lag ni har mött för att se vilket lag ni var och vilka som gjorde mål och assist. Räknat sedan 23 oktober 2026, då sidan började spara motståndarna.'));
  const source=el('p','muted bb-album-source','Tröjorna är förenklade efter lagens hemmaställ på Wikipedia ('),link=el('a','','CC BY-SA');link.href='https://creativecommons.org/licenses/by-sa/4.0/';link.target='_blank';link.rel='noopener';source.append(link,').');
  const tabs=el('nav','bb-album-tabs');tabs.setAttribute('aria-label','Albumets sidor');
  a.pages.forEach((p,i)=>{const b=button('',null,()=>turn(i));b.append(p.name+' ',el('b','',p.done+'/'+p.teams.length));b.classList.toggle('full',p.done===p.teams.length);b.setAttribute('aria-pressed',String(i===at));tabs.append(b);});
  const sheet=el('div','bb-album-page'),title=el('header'),grid=el('div','bb-album-grid');
  const prev=button('btn','◀',()=>turn(at-1)),next=button('btn','▶',()=>turn(at+1));prev.setAttribute('aria-label','Förra sidan');next.setAttribute('aria-label','Nästa sida');
  const name=el('div');name.append(el('h2','bb-px',now.name),el('span','',now.done===now.teams.length?'Hela sidan är full!':now.done+' av '+now.teams.length));
  title.append(prev,name,next);grid.append(...now.teams.map(t=>sticker(t,openCard)));sheet.append(title,grid);
  box.append(viewTabs(),head,tabs,sheet,source);body.replaceChildren(box);
 }
 const goTo=root.go;
 root.go=function(view,...a){
  closeCard();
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

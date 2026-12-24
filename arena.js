/* Storbild på datorn, ny mobilvy, tidigare möten, Ångra och "Vem passar vem" (Marlin 2026-12-24).
   Visar och sorterar bara det som redan finns i statistiken. Utseendet ligger i arena.css.
   Ta bort raderna för arena.js och arena.css i index.html för att återställa. */
(function(root){
 'use strict';
 // Mobilens utseende om man inte har valt själv: 'ny' eller 'gammal'.
 const DEFAULT_LOOK='ny';
 // Gamla felstavningar som inte går att para ihop med laglistan automatiskt.
 const OLD_NAMES={'sporting':'Sporting Lissabon','sporting l':'Sporting Lissabon','man city':'Manchester City','fetenord':'Feyenoord','shaktar donetsk':'Shakhtar Donetsk','athen':'AEK Aten','athens':'AEK Aten','sassulo':'Sassuolo'};
 const SECOND_HALF=/\s*\(andra halvlek\)\s*$/i;
 const goals=m=>m.s.reduce((a,v)=>a+v[0],0);

 function teamName(name){
  const text=String(name??'').replace(SECOND_HALF,'').replace(/\s+/g,' ').trim();
  const known=OLD_NAMES[text.toLowerCase()]||root.BB_OPPONENTS.spelling([],text);
  if(!text||(root.BB_TEAMS||[]).includes(known))return known;
  const hits=root.BB_OPPONENTS.suggest([],text); // förkortning som bara passar ett lag, t.ex. "Bayern"
  return hits.length===1?hits[0]:known;
 }
 // Alla avslutade matcher mot laget, senaste först. En match som sparades i två halvlekar räknas som en.
 function meetings(evenings,opponent,skipId){
  const want=teamName(opponent).toLowerCase();if(!want)return [];
  const found=[];
  for(const e of evenings||[])for(const t of e.tournaments||[]){
   let last=null;
   for(const m of t.matches||[]){
    if(m.id===skipId||!m.finished||!Number.isInteger(m.oppGoals)||teamName(m.opponent).toLowerCase()!==want){last=null;continue;}
    if(last&&SECOND_HALF.test(m.opponent)){last.our+=goals(m);last.opp+=m.oppGoals;continue;}
    last={date:e.date,at:String(m.date||e.date),phase:m.phase,team:teamName(t.team),our:goals(m),opp:m.oppGoals};
    found.push(last);
   }
  }
  return found.sort((a,b)=>a.at<b.at?1:a.at>b.at?-1:0);
 }
 const outcome=x=>x.our>x.opp?'win':x.our<x.opp?'loss':'draw';
 function record(list){
  const r={win:0,draw:0,loss:0,our:0,opp:0};
  for(const x of list){r[outcome(x)]++;r.our+=x.our;r.opp+=x.opp;}
  return r;
 }
 // Antal assist per par: [vem som passade, vem som gjorde mål, antal], flest först.
 function passes(matches){
  const L=root.BB_AI_LINES.linkCounts(matches),out=[];
  for(let from=0;from<3;from++)for(let to=0;to<3;to++)if(from!==to)out.push([from,to,L[from][to]]);
  return out.sort((a,b)=>b[2]-a[2]);
 }
 const matchesOf=e=>(e?.tournaments||[]).flatMap(t=>t.matches||[]);
 const hasGoalLog=e=>matchesOf(e).some(m=>m.goalLog?.length);
 // Pågående kväll, annars den senaste där målen har sparats med passning.
 function passEvening(evenings,activeId){
  return (evenings||[]).find(e=>e.id===activeId&&!e.closed)||[...(evenings||[])].filter(hasGoalLog).sort((a,b)=>a.date<b.date?1:-1)[0]||null;
 }
 // Tar bort det senaste knapptrycket i matchen och berättar vad det var.
 function undoLast(m){
  const act=m.acts?.pop();if(!act)return null;
  const kind=act[0],player=Number(act[1]),slot={g:0,a:1,r:2}[kind];
  if(m.s[player][slot]>0)m.s[player][slot]--;
  let assister=null;
  if(kind==='g'){
   const n=(m.goalLog||[]).lastIndexOf(player);
   if(n>=0){m.goalLog.splice(n,1);assister=m.assistLog?.splice(n,1)[0]??null;}
  }
  return {kind,player,assister};
 }
 root.BB_ARENA={teamName,meetings,outcome,record,passes,passEvening,undoLast};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 const scene=document.getElementById('scene'),bar=scene.querySelector('.v8-utility-bar'),players=scene.querySelector('.players-v9'),actions=scene.querySelector('.action-row');
 const phone=matchMedia('(max-width:700px)');
 const bigScreen=matchMedia('(min-width:1000px) and (min-height:560px) and (orientation:landscape)');
 const MONTHS=['jan','feb','mars','apr','maj','juni','juli','aug','sep','okt','nov','dec'];
 const day=d=>{const [,m,n]=String(d).split('-').map(Number);return n+' '+(MONTHS[m-1]||'');};
 const liveMatch=()=>{const m=activeM();return m&&!m.finished?m:null;};
 const onArena=()=>!document.getElementById('sceneWrap').classList.contains('hide');

 /* ---------- Tidigare möten ---------- */
 const meet=el('section','bb-meet');meet.setAttribute('aria-label','Tidigare möten');
 bar.after(meet);
 function drawMeet(){
  const m=liveMatch(),t=activeT();meet.hidden=!m;if(!m)return;
  const rival=teamName(m.opponent),own=teamName(t?.team)||'Vårt lag';
  const list=rival?meetings(state.evenings,m.opponent,m.id):[],r=record(list);
  const head=el('div','bb-meet-head');
  head.append(el('span','bb-phase',(/^champions/i.test(t?.type||'')?'CL':t?.type||'')+' · '+m.phase));
  const title=el('h2','bb-px');title.append(own+' ',el('i','','mot'),' '+(rival||'okänt lag'));head.append(title);
  const n=(k,one,many)=>k+' '+(k===1?one:many);
  head.append(el('p','',!rival?'Ingen motståndare angiven':!list.length?'Första mötet! Inga sparade matcher mot laget.':
   [n(list.length,'möte','möten'),n(r.win,'vinst','vinster'),...(r.draw?[n(r.draw,'oavgjord','oavgjorda')]:[]),n(r.loss,'förlust','förluster'),`${r.our}–${r.opp} i mål`].join(' · ')));
  const games=el('div','bb-games');
  for(const x of list.slice(0,4)){
   const g=el('div','bb-game '+outcome(x));
   g.append(el('small','',day(x.date)+' · '+x.phase),el('b','bb-px',x.our+'–'+x.opp),el('small','bb-as','Ni var '+(x.team||'okänt lag')));
   games.append(g);
  }
  meet.replaceChildren(head,games);
 }

 /* ---------- Matchens mål ---------- */
 const goalStrip=el('section','bb-goals');players.after(goalStrip);
 function drawGoals(){
  const m=liveMatch(),log=m?.goalLog||[];
  goalStrip.replaceChildren(el('b','','MÅL'));
  if(!log.length)goalStrip.append(el('span','bb-none','Inga mål ännu'));
  log.forEach((p,k)=>{
   const a=m.assistLog?.[k],x=el('span');x.append(el('em','p'+p,PEOPLE[p]),Number.isInteger(a)?' ('+PEOPLE[a]+')':'');goalStrip.append(x);
  });
  goalStrip.scrollLeft=goalStrip.scrollWidth; // vid många mål visas de senaste
 }

 /* ---------- Ångra ---------- */
 const undo=button('bb-undo','',()=>{
  const m=liveMatch();if(!state.admin||!cloudReady||!m||activeE()?.closed)return;
  const x=undoLast(m);if(!x)return;
  delete lock[x.player+x.kind]; // samma knapp går att trycka på direkt igen
  // Ångrat mål: passningen gäller fortfarande, så att rätt målskytt kan tryckas in efteråt.
  if(x.kind==='g'&&x.assister!==null)state.pendingLiveAssist={player:x.assister,matchId:m.id,at:Date.now()};
  if(x.kind==='a')state.pendingLiveAssist=null;
  save();render();notify('Ångrade: '+actText(x.kind+x.player));
 });
 goalStrip.after(undo);
 const actText=act=>PEOPLE[act[1]]+' '+({g:'mål',a:'assist',r:'rött kort'})[act[0]];
 function drawUndo(){
  const last=liveMatch()?.acts?.at(-1);
  undo.textContent=last?'↶ Ångra: '+actText(last):'↶ Inget att ångra';
  undo.disabled=!last||!state.admin||!cloudReady;
 }

 /* ---------- Storbild ---------- */
 const HIDE_KEY='bb-storbild-dold'; // matchens id om någon har valt "Visa knappar"
 let hiddenFor=null;try{hiddenFor=sessionStorage.getItem(HIDE_KEY);}catch{}
 function setHidden(v){hiddenFor=v;try{v?sessionStorage.setItem(HIDE_KEY,v):sessionStorage.removeItem(HIDE_KEY);}catch{}render();}
 const tools=el('div','bb-tools');
 const show=button('btn','Visa knappar',()=>setHidden(liveMatch()?.id||null));
 const full=button('btn','Helskärm',()=>{
  if(document.fullscreenElement)document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(()=>notify('Webbläsaren tillät inte helskärm. Prova F11.'));
 });
 const back=button('btn bb-back','Storbild',()=>setHidden(null));
 full.hidden=!document.documentElement.requestFullscreen;
 document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'Lämna helskärm':'Helskärm';});
 tools.append(show,full);bar.append(back,tools);

 let wake=null,wakeBusy=false;
 async function keepAwake(on){
  if(!on){wake?.release().catch(()=>{});wake=null;return;}
  if(wake||wakeBusy||!navigator.wakeLock||document.hidden)return;
  wakeBusy=true;
  try{wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null;});}catch{/* stöds inte eller nekas: skärmen beter sig som vanligt */}
  wakeBusy=false;
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)layout();});

 /* ---------- Mobilens utseende ---------- */
 const LOOK_KEY='bb-mobil-look';
 const look=()=>{try{return localStorage.getItem(LOOK_KEY)||DEFAULT_LOOK;}catch{return DEFAULT_LOOK;}};
 function setLook(v){try{localStorage.setItem(LOOK_KEY,v);}catch{}closeModal();go('play');scrollTo(0,0);notify(v==='ny'?'Nya mobilvyn är på':'Gamla utseendet är tillbaka');}
 const navButton=label=>[...scene.querySelectorAll('.arcade-nav button')].find(b=>b.textContent.trim()===label);
 const TABS=[['ball','Match','Hem','play'],['book','Historik','Historik','history'],['chart','Statistik','Statistik','stats'],['paper','Nyheter','Nyhetsarkiv',''],['gear','Mer','','']];
 const tabs=el('nav','bb-tabs');tabs.setAttribute('aria-label','Meny');
 for(const [icon,label,target,view] of TABS){
  const b=button('','',()=>{if(!target)return more();closeModal();navButton(target)?.click();scrollTo(0,0);});
  const img=el('img');img.src='/ikoner/'+icon+'.png';img.alt='';b.append(img,label);b.dataset.view=view;tabs.append(b);
 }
 document.body.append(tabs);
 function more(){
  modal('Mer','<div class="bb-more"></div>');
  const box=document.querySelector('.bb-more'),shown=TABS.map(t=>t[2]);
  for(const b of scene.querySelectorAll('.arcade-nav button'))if(!shown.includes(b.textContent.trim()))box.append(button('btn',b.textContent,()=>{closeModal();b.click();scrollTo(0,0);}));
  box.append(button('btn gold','Byt till gamla utseendet',()=>setLook('gammal')));
 }

 /* ---------- Vilken vy som gäller ---------- */
 let view='play',seenMatch;
 function layout(){
  const m=liveMatch(),arena=onArena(),body=document.body.classList;
  const tv=!!m&&arena&&bigScreen.matches&&hiddenFor!==m.id,mobile=phone.matches&&look()==='ny';
  body.toggle('bb-tv',tv);body.toggle('bb-mobil',mobile);body.toggle('bb-live',!!m);body.toggle('bb-admin',!!state.admin);
  back.hidden=!(m&&bigScreen.matches&&hiddenFor===m.id);
  tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',!!b.dataset.view&&b.dataset.view===(arena?'play':view)));
  keepAwake(tv);
 }
 function refresh(){drawMeet();drawGoals();drawUndo();layout();}
 // En match som startar medan sidan är öppen tar fram storbilden, även från till exempel Priser.
 function followMatch(){
  if(!cloudReady)return;
  const now=liveMatch()?.id||null,started=seenMatch!==undefined&&now&&now!==seenMatch;seenMatch=now;
  if(started&&bigScreen.matches&&!onArena()&&view!=='newsroom'&&!document.querySelector('.popup'))go('play');
 }
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);try{followMatch();refresh();}catch(e){console.error('Arenan:',e);}return r;};
 const goTo=root.go;
 root.go=function(v,...a){view=v;const r=goTo.call(this,v,...a);try{layout();}catch(e){console.error('Arenan:',e);}return r;};
 for(const q of [phone,bigScreen])q.addEventListener('change',layout);

 /* ---------- Statistik: Vem passar vem ----------
    Dold som standard. Admin slår på den för alla i Inställningar (state.showPasses, Marlin 2026-12-24). */
 let passScope='evening';
 function passCard(){
  const card=el('section','history-card bb-pass'),e=passEvening(state.evenings,state.activeEvening),all=passScope==='all';
  const live=e&&e.id===state.activeEvening&&!e.closed;
  const list=passes(all?state.evenings.flatMap(matchesOf):matchesOf(e)),max=Math.max(1,list[0][2]);
  card.append(el('h2','','Vem passar vem?'));
  const pick=el('div','bb-pick');
  for(const [id,label] of [['evening',live?'Kvällens':'Senaste kvällen'],['all','All time']]){
   const b=button('btn',label,()=>{passScope=id;card.replaceWith(passCard());});b.setAttribute('aria-pressed',String(passScope===id));pick.append(b);
  }
  card.append(pick);
  if(!list[0][2])card.append(el('p','muted','Inga passningar registrerade ännu.'));
  else for(const [from,to,n] of list){
   const row=el('div','bb-pass-row'),face=i=>{const x=el('img','face-mini');x.src=FACES[i];x.alt=PEOPLE[i];return x;};
   const track=el('div','bb-track'),fill=el('div','p'+from);fill.style.width=n/max*100+'%';track.append(fill);
   row.append(face(from),el('span','','→'),face(to),track,el('b','bb-px',n));card.append(row);
  }
  card.append(el('p','tiny',all?'Sedan 18 december 2026, då sidan började spara vem som passade till varje mål.':e?'Spelkvällen '+e.date:''));
  return card;
 }
 const drawStats=root.renderStats;
 root.renderStats=function(...a){const r=drawStats.apply(this,a);if(state.showPasses)document.querySelector('#sideBody .history-card')?.after(passCard());return r;};

 /* ---------- Inställningar: mobilens utseende och Vem passar vem ---------- */
 const drawSettings=root.renderSettings;
 root.renderSettings=function(...a){
  const r=drawSettings.apply(this,a),card=document.querySelector('#sideBody .history-card');
  if(card&&phone.matches){
   const isNew=look()==='ny',box=el('div');
   box.append(el('h2','','Mobilens utseende'),button('btn',isNew?'Byt till gamla utseendet':'Prova nya utseendet',()=>setLook(isNew?'gammal':'ny')),el('p','muted','Gäller bara den här telefonen.'));
   card.prepend(box);
  }
  if(card&&state.admin){
   const on=!!state.showPasses,box=el('div');
   box.append(el('h2','','Vem passar vem'),button('btn',(on?'Dölj':'Visa')+' Vem passar vem på statistiksidan',()=>{state.showPasses=!on;save();go('settings');}),el('p','muted',on?'Syns för alla på statistiksidan.':'Dold för alla just nu.'));
   card.append(box);
  }
  return r;
 };
 render();
})(window);

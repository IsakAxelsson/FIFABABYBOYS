/* Startsidan mellan spelkvällarna och VS-skärmen före match (Marlin 2026-12-24).
   Visar bara det som redan finns i statistiken. Utseendet ligger i hem.css. Laddas efter pokaler.js. */
(function(root){
 'use strict';
 const {teamName,record,games}=root.BB_ARENA,{nights,trophies}=root.BB_POKALER;
 const dayNumber=d=>Math.round(Date.parse(d+'T12:00:00Z')/864e5);
 // Det startsidan visar: senaste kvällen, dess babyboy och senaste pokalen. today är ÅÅÅÅ-MM-DD.
 function home(evenings,hist,overrides,today){
  const last=nights(evenings,hist,overrides).at(-1);if(!last)return null;
  const same=(evenings||[]).filter(e=>e.date===last.date),list=games(same),all=trophies(evenings,hist,overrides);
  // Samma ordning som under Priser: flest poäng, sedan flest mål. Delat om båda är lika.
  const best=last.s.map(([g,a],p)=>({p,goals:g,assists:a,points:g+a})).sort((a,b)=>b.points-a.points||b.goals-a.goals);
  return {
   date:last.date,days:Math.max(0,dayNumber(today)-dayNumber(last.date)),
   babyboys:best.filter(x=>x.points===best[0].points&&x.goals===best[0].goals).map(x=>x.p),goals:best[0].goals,assists:best[0].assists,points:best[0].points,
   matches:list.length,wins:record(list).win,cups:all.filter(t=>t.date===last.date).length,
   trophy:all.filter(t=>t.date===all[0].date).at(-1)||null, // flera samma kväll: den sista ni vann
  };
 }
 // Det VS-skärmen visar för en match.
 function versus(t,m){
  const cl=/^champions/i.test(t?.type||'');
  return {cup:cl?'cl':'vm',type:cl?'Champions League':'VM',phase:m.phase,own:teamName(t?.team)||'Babyboys',rival:teamName(m.opponent)||'Okänt lag',stars:t?.stars||''};
 }
 // Senaste beslutet om titlarna, så att det går att se efteråt vad kaptenen valde.
 function lastDecision(history){
  const h=(history||[]).at(-1);if(!h)return null;
  return {date:h.date,text:(h.undone?'August ångrade sig om förslaget: ':h.approved?'August godkände: ':'August sa nej till: ')+String(h.text||'').replace(/\.$/,'')};
 }
 root.BB_HEM={home,versus,lastDecision};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const picture=(cls,src,alt='')=>{const i=el('img',cls);i.src=src;i.alt=alt;return i;};
 const MONTHS=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
 const day=d=>{const [y,m,n]=String(d).split('-').map(Number);return n+' '+MONTHS[m-1]+' '+y;};
 const localDay=d=>new Date(d).toLocaleDateString('sv-SE');
 const count=(n,one,many)=>n+' '+(n===1?one:many);
 const scene=document.getElementById('scene'),body=document.body.classList;

 /* ---------- Startsidan ---------- */
 const box=el('section','bb-hem');box.setAttribute('aria-label','Sedan sist');
 scene.querySelector('.v8-utility-bar').after(box);
 let news=null,newsAt=0;
 // Nyheterna kräver inloggning, så själva nyheten visas bara för den som är inloggad. Andra får en länk till arkivet.
 async function loadNews(){
  if(!role){news=null;newsAt=0;return;}
  if(Date.now()-newsAt<300000)return;
  newsAt=Date.now(); // högst var femte minut; bildens länk gäller i tio
  try{
   const get=()=>fetch('/api/news-archive?latest=1',{cache:'no-store',headers:{Authorization:'Bearer '+sessionToken()}});
   let r=await get();if(r.status===401&&await refreshSession())r=await get();
   if(!r.ok)throw Error('HTTP '+r.status);
   news=(await r.json()).articles?.[0]||null;
   if(body.contains('bb-vila'))draw();
  }catch(e){console.warn('Senaste nyheten:',e.message);}
 }
 function card(cls,title,run,...parts){
  const b=el('button','bb-hem-card '+cls);b.type='button';b.onclick=run;
  const text=el('span','bb-hem-text');text.append(...parts.slice(1));
  b.append(el('span','bb-hem-title',title),parts[0],text);return b;
 }
 function draw(){
  const h=home(state.evenings,HIST,state.histOverrides,localDay(Date.now()));if(!h)return false;
  const hero=el('div','bb-hem-hero'),when=el('div','bb-hem-when'),text=el('div');
  if(h.days>1)when.append(el('b','bb-px',h.days),el('span','','dagar sedan ni spelade'));
  else when.append(el('b','bb-px bb-hem-word',h.days?'I går':'I dag'),el('span','','spelade ni senast'));
  text.append(el('strong','',day(h.date)),el('span','',[h.matches&&count(h.matches,'match','matcher'),h.wins&&count(h.wins,'vinst','vinster'),h.cups&&count(h.cups,'pokal','pokaler')].filter(Boolean).join(' · ')));
  hero.append(when,text);
  if(state.admin){const b=el('button','bb-hem-start bb-px','Starta spelkväll');b.type='button';b.onclick=()=>openEvening();hero.append(b);}
  const cards=el('div','bb-hem-cards'),faces=el('span','bb-hem-pic');
  for(const p of h.babyboys)faces.append(picture('',POSES[p][0]));
  const boy=card('p'+h.babyboys[0],'Senaste babyboyen',()=>{go('awards');scrollTo(0,0);},faces,el('b','bb-px',h.babyboys.map(p=>PEOPLE[p]).join(' & ')),el('em','',h.points+' poäng'),el('small','',h.goals+' mål · '+h.assists+' assist'));
  cards.append(boy);
  if(h.trophy){
   const t=h.trophy,pic=el('span','bb-hem-pic cup');pic.append(picture('','/ikoner/pokal-'+t.cup+'.png'));
   cards.append(card('gold','Senaste pokalen',()=>root.BB_POKALER.openTrophy(t),pic,el('b','bb-px',t.team),el('em','',t.cup==='cl'?'Champions League':'VM'),el('small','',day(t.date))));
  }
  if(role&&news){
   const pic=el('span','bb-hem-pic news');if(news.imageUrl)pic.append(picture('',news.imageUrl));
   cards.append(card('red','Senaste nyheten',()=>root.bbShowNews?.(news),pic,el('b','bb-hem-head',news.headline),el('small','',day(localDay(news.publishedAt)))));
  }else{
   const pic=el('span','bb-hem-pic news');pic.append(el('span','bb-px','BREAKING NEWS'));
   cards.append(card('red','Nyhetsarkivet',()=>{location.href='/news-archive.html';},pic,el('b','bb-hem-head','Läs alla nyheter'),el('small','',role?'Öppna arkivet':'Logga in för att läsa')));
  }
  // Marlin 2026-12-29: titlarna syntes bara på matchkorten i datorn, så ingen såg vem som blev assisterande lagkapten.
  const team=el('section','bb-hem-lag'),row=el('div','bb-hem-lagrad'),names=root.BB_TITLAR?.()||[],decision=lastDecision(state.titleHistory);
  team.append(el('h2','bb-px','Vem är vad?'));
  for(const p of [2,0,1]){const x=el('div','p'+p);x.append(picture('',FACES[p]),el('b','bb-px',PEOPLE[p]),el('span','',names[p]||''));row.append(x);}
  team.append(row);if(decision)team.append(el('p','',decision.text+' ('+day(decision.date)+')'));
  box.replaceChildren(hero,...(names.length?[team]:[]),cards);return true;
 }
 // Startsidan syns bara när ingen spelkväll är igång. När en kväll startas är allt som vanligt.
 function follow(){
  const evening=activeE(),idle=cloudReady&&(!evening||evening.closed)&&draw();
  if(cloudReady)body.remove('bb-laddar');
  body.toggle('bb-vila',!!idle);
  if(idle)loadNews();
 }
 // Medan sidan läser databasen visas varken nollor eller startsida.
 body.add('bb-laddar');setTimeout(()=>body.remove('bb-laddar'),4000);

 /* ---------- VS-skärmen, bara på datorn ----------
    Ligger under scenerna. Breaking News väntar tills den är klar. Klick eller Escape stänger direkt. */

 const SHOW_MS=4000,FRESH_MS=180000;
 const bigScreen=matchMedia('(min-width:1000px) and (min-height:560px) and (orientation:landscape)');
 const MATCH_POSES={isak:8,jonatan:8,august:8}; // antal bilder i matchkläder per person, ai/match/<namn>-vs-<nr>.webp
 let vs=null,timer=null,seen;
 function closeVersus(){clearTimeout(timer);vs?.remove();vs=null;}
 async function showVersus(t,m){
  closeVersus();
  const rival=versus(t,m).rival;let rivals;
  try{rivals=await Promise.all(root.BB_KITS.squad(rival).map(i=>root.BB_KITS.player(i,rival)));}catch(e){return console.error('Matchställen:',e);}
  if(seen!==m.id||vs)return; // matchen hann avslutas
  const v=versus(t,m);
  vs=el('div','bb-vs'+(m.phase==='Final'?' final':''));vs.onclick=closeVersus;
  vs.setAttribute('role','img');vs.setAttribute('aria-label',v.own+' mot '+v.rival+', '+v.phase);
  const side=(cls,name,crew,extra)=>{
   const x=el('div','bb-vs-side '+cls),label=el('div','bb-vs-name'),b=el('b','bb-px',name);
   // Långa namn får mindre text: längsta ordet ska rymmas på en rad och hela namnet på två.
   b.style.setProperty('--n',Math.max(8,...name.split(/[\s-]+/).map(w=>w.length),Math.ceil(name.length*.6)));
   // Bakgrunden får lagets färger
   const k=root.BB_KITS.kit(name);x.style.setProperty('--a','rgb('+k.main+')');x.style.setProperty('--b','rgb('+k.second+')');
   label.append(b,...extra);x.append(crew,label);return x;
  };
  const crew=el('div','bb-vs-crew');
  // Slumpad pose var, aldrig samma på två. Den som inte har några poser än får sin vanliga bild.
  const order=[1,2,3,4,5,6,7,8].sort(()=>Math.random()-.5);
  for(const [p,count] of Object.entries(MATCH_POSES)){
   const n=order.find(i=>i<=count);order.splice(order.indexOf(n),n?1:0);
   crew.append(n?picture('pose','/ai/match/'+p+'-vs-'+n+'.webp'):picture('','/ai/'+p+'-hoodie-stangd.webp'));
  }
  const them=el('div','bb-vs-crew');them.append(...rivals);
  const stars=v.stars?[root.BB_POKALER.starTag(v.stars)]:[];
  const head=el('div','bb-vs-head');head.append(picture('','/ikoner/pokal-'+v.cup+'.png'),el('span','bb-px',v.phase),el('small','',v.type));
  // Våra figurer ligger ovanpå kanten mellan sidorna, så att en hand som pekar inte klipps av.
  const front=el('div','bb-vs-front us');front.append(crew);
  vs.append(side('us',v.own,'',stars),side('them',v.rival,them,[]),front,el('div','bb-vs-mark bb-px','VS'),head);
  document.body.append(vs);timer=setTimeout(closeVersus,SHOW_MS);
 }
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closeVersus();});
 bigScreen.addEventListener('change',()=>{if(!bigScreen.matches)closeVersus();});
 function followMatch(){
  if(!cloudReady)return;
  const m=activeM(),now=m&&!m.finished?m.id:null,started=seen!==undefined&&now&&now!==seen;seen=now;
  if(!now)return closeVersus();
  // En dator som varit utan nät länge visar inte en match som redan har pågått ett tag.
  const onArena=!document.getElementById('sceneWrap').classList.contains('hide');
  if(started&&bigScreen.matches&&onArena&&Math.abs(Date.now()-Date.parse(m.date))<FRESH_MS)showVersus(activeT(),m);
 }
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);for(const f of [follow,followMatch])try{f();}catch(e){console.error('Startsidan:',e);}return r;};
 render();
})(window);

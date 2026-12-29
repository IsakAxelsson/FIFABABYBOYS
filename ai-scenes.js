// AI-karaktärernas scener. Steg 1: bilder, bubblor, munrörelser. Steg 2: Claude skriver replikerna live via /api/ai-scene (mallen är reserv).
// Olof Pund efter var 3:e match, presskonferens före slutspelsmatcher (ej final),
// studio före finalen, Curva Babyboys efter turneringen, Ballon d'Baby vid årets första spelkväll,
// ramsor vid ca 15 % av målen och megafonknapp som stänger av allt ljud (röster i steg 3).
// Admin skapar scenen och skickar den via samma kanal som målfiranden (state.lastLiveEvent),
// så att alla skärmar visar exakt samma repliker. Stäng av allt: ta bort ai-*-raderna i index.html.
(function(){
'use strict';
const L=window.BB_AI_LINES;if(!L){console.warn('AI-scener: ai-lines.js saknas');return;}
const IMG='/ai/';const N=L.N;const SLUG=['isak','jonatan','august'];const COLOR=['#2f93fa','#f9c532','#f04458'];
const PLAYOFF=['Sextondelsfinal','Åttondelsfinal','Kvartsfinal','Semifinal'];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const el=(tag,cls,parent)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(parent)parent.appendChild(e);return e};
const isAdmin=()=>{try{return !!(state.admin&&cloudReady)}catch{return false}};
// Testkod (Marlin 2026-12-21): kompisar kan förhandsvisa scener, röster och ramsor utan admin-lösenordet. Inget sparas.
const guestCode=()=>{try{return localStorage.getItem('bb-guest-code')||''}catch{return''}};
try{const q=new URLSearchParams(location.search).get('testkod');if(q){localStorage.setItem('bb-guest-code',q.trim());history.replaceState(null,'',location.pathname);window.__bbOpenTest=true;}}catch{}
function authHeadersAI(){const tok=isAdmin()&&typeof sessionToken==='function'?sessionToken():null;return tok?{Authorization:'Bearer '+tok}:guestCode()?{'x-bb-guest':guestCode()}:null;}
const MUTE_KEY='bb-ai-muted';
// Marlin 2026-12-24: allt ljud (ramsor, Glenn och Holmgren, nyhetsröster) spelas bara på datorn, annars hörs det dubbelt.
const IS_PHONE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600;
window.bbVoicesMuted=()=>IS_PHONE||localStorage.getItem(MUTE_KEY)==='1';
// Mobilen är tyst men måste ändå beställa rösterna när målet trycks in där, så att datorn får något att spela.
const orderVoices=()=>IS_PHONE||!window.bbVoicesMuted();

// ---------- Rollista: bilder och placering (procent av scenens bredd; bottom i procent av höjden) ----------
const STUDIO_SEATS=[{left:57.5,width:17,bottom:34},{left:73.1,width:17,bottom:34}];
const STUDIO_FLIP={andersson:true,olsson:true};
const POD_SEATS=[{left:10,width:27,bottom:20},{left:36,width:27,bottom:20},{left:63.3,width:27,bottom:20}];
const PRESS_ORDER={A:[1,2,0],B:[2,0,1],C:[0,1,2]};
const PRESS_X=[60,74,88.5];

function sprite(name,pos,flip){return{closed:IMG+name+'-stangd.webp',open:IMG+name+'-oppen.webp',...pos,flip:!!flip,anchor:pos.left+pos.width/2};}
function buildCast(sc){
 const c={bg:null,fg:null,actors:{},frames:null,tag:['',''],names:{}};
 if(sc.type==='interview'){
  // Helbilder (Marlin 2026-12-25): spelaren står nära och vänd mot Olof framför glasväggen. Bara den som pratar har öppen mun.
  const p=sc.player,base=IMG+'match/intervju-'+SLUG[p]+'-';c.tag=['● Live · efter matchen',(sc.zero?'Minst dålig: ':'Matchens lirare: ')+N[p]];
  c.frames={closed:base+'stangd.webp',olof:base+'olof.webp',player:base+'spelare.webp'};c.bg=c.frames.closed;
  c.actors.olof={frame:true,anchor:36};c.actors.player={frame:true,anchor:62};
  c.names={olof:'OLOF PUND',player:N[p].toUpperCase()};
 }else if(sc.type==='press'){
  const order=PRESS_ORDER[sc.letter]||PRESS_ORDER.A;const base=IMG+'presskonf-'+sc.letter+'-';
  c.frames={closed:base+'stangd.webp'};c.bg=c.frames.closed;c.tag=['● Presskonferens',sc.phase||'Slutspel'];
  c.frames.kukkasslan=base+'kukkasslan.webp';c.actors.kukkasslan={frame:true,anchor:11};c.names.kukkasslan='PIXEL-KUKKASSLAN';
  order.forEach((pl,seat)=>{c.frames[pl]=base+SLUG[pl]+'.webp';c.actors[pl]={frame:true,anchor:PRESS_X[seat]};c.names[pl]=N[pl].toUpperCase();});
 }else if(sc.type==='meeting'){
  // Befordringsmötet (Marlins bilder 2026-12-21): helbilder där bara den som pratar har öppen mun.
  c.frames={closed:IMG+'motet-stangd.webp'};c.bg=c.frames.closed;c.tag=['● Ledningsgruppen','Befordringsmöte'];
  [[1,28.6],[2,43.8],[0,66.9]].forEach(([pl,x])=>{c.frames[pl]=IMG+'motet-'+SLUG[pl]+'.webp';c.actors[pl]={frame:true,anchor:x};c.names[pl]=N[pl].toUpperCase()+' · '+titles()[pl].toUpperCase();});
 }else if(sc.type==='studio'){
  c.bg=IMG+'bg-studio.webp';c.fg=IMG+'fg-studio.webp';c.tag=['● Studion','Inför finalen'];
  c.actors.wenstrom=sprite('wenstrom',{left:8.9,width:17,bottom:34});c.names.wenstrom='PIXEL-WENSTRÖM';
  sc.experts.forEach((x,i)=>{c.actors[x]=sprite(x,STUDIO_SEATS[i],STUDIO_FLIP[x]);c.names[x]=L.EXPERT_NAMES[x];});
 }else if(sc.type==='podcast'){
  c.bg=IMG+'bg-podcast.webp';c.fg=IMG+'fg-podcast.webp';c.tag=['● Curva Babyboys','Podden'];
  sc.hosts.forEach((h,i)=>{c.actors[h]=sprite(h,POD_SEATS[i]);c.names[h]=L.HOST_NAMES[h];});
  const p=sc.call;c.call={bg:IMG+'fac-bg-'+String(sc.bg+1).padStart(2,'0')+'.webp',closed:IMG+SLUG[p]+'-facetime-stangd.webp',open:IMG+SLUG[p]+'-facetime-oppen.webp'};
  c.actors.caller={call:c.call,anchor:81};c.names.caller=N[p].toUpperCase()+' (FACETIME)';
  // Ibland svarar fel person först (paskagg.js)
  if(sc.lines.some(l=>l.who==='pizza')){const A=IMG+'agg/';c.wrongCall={bg:A+'pizzeria.webp',closed:A+'pizzabagare-stangd.webp',open:A+'pizzabagare-oppen.webp'};c.actors.pizza={call:c.wrongCall,anchor:81};c.names.pizza='OKÄNT NUMMER (FACETIME)';}
 }else if(sc.type==='gala'){
  c.bg=IMG+'bg-gala.webp';c.tag=["● Ballon d'Baby "+sc.year,'Galan'];
  c.gala=true;for(const w of ['zidane',0,1,2]){c.actors[w]={gala:true,anchor:window.BB_GALA_STAGE.anchor(w)};c.names[w]=w==='zidane'?'PIXEL-ZIDANE':N[w].toUpperCase();}
 }
 return c;
}
function imagesOf(c){const s=new Set([c.bg,c.fg]);for(const a of Object.values(c.actors)){if(a.closed)s.add(a.closed);if(a.open)s.add(a.open);}if(c.frames)Object.values(c.frames).forEach(x=>s.add(x));if(c.call)s.add(IMG+'ram-facetime.webp');for(const v of [c.call,c.wrongCall])if(v){s.add(v.bg);s.add(v.closed);s.add(v.open);}if(c.gala)window.BB_GALA_STAGE.images().forEach(x=>s.add(x));s.delete(null);return[...s];}
function preload(urls){return Promise.race([Promise.all(urls.map(u=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r();i.src=u;}))),new Promise(r=>setTimeout(r,5000))]);}

// ---------- Uppspelning ----------
const queue=[];let current=null;
function playScene(sc,opts={}){if(progress.get(opts.eventId)?.end)return;if(current||window.BB_LYFT?.busy()){queue.push([sc,opts]);return;}current={sc,opts,id:opts.eventId||null};run(sc,opts).finally(()=>{current=null;window.BB_INTRO?.stop(sc.type);opts.onEnd?.();if(sc.type==='gala'){if(document.querySelector('.gs'))go('gala');window.BB_ARET?.invite(sc.year);}if(sc.type==='meeting'&&sc.promo)showPromo(state.promo?.id&&state.promo.id===sc.promo.id?state.promo:sc.promo,!!sc.preview);const n=queue.shift();if(n)playScene(...n);});}
window.bbPlayAiScene=playScene;
// Under pokallyftet väntar scenerna i kön.
window.addEventListener('bb-lyft-slut',()=>{if(!current){const n=queue.shift();if(n)playScene(...n);}});
// Nästa och Hoppa över på mobilen gäller också på datorn och tvärtom (samspel.js). done = så många repliker är klara.
const progress=new Map();
const progressOf=id=>{if(!progress.has(id))progress.set(id,{done:0,end:false});return progress.get(id);};
// Tittar någon annan på sin egen mobil bläddrar den bara för sig själv.
const leads=()=>isAdmin()||!IS_PHONE;
function tellScene(id,change){
 if(!id)return;const p=progressOf(id);
 if(change.end?p.end:change.done<=p.done)return;
 Object.assign(p,change);if(leads())window.BB_SYNC.send({kind:'scene',id,...change});
}
window.BB_SYNC.on('scene',msg=>{
 const p=progressOf(msg.id);p.done=Math.max(p.done,Number(msg.done)||0);p.end=p.end||msg.end===true;
 if(current?.id===msg.id){if(p.end)closeCurrent();else current.follow?.();return;}
 if(p.end){const k=queue.findIndex(q=>q[1].eventId===msg.id);if(k>=0)queue.splice(k,1);}
});
// Webbläsare spelar inte ljud förrän någon klickat på sidan. Då visas en knapp en gång.
function askForSound(){
 if(document.querySelector('.ai-sound-unlock'))return;
 const b=el('button','ai-sound-unlock',document.body);b.type='button';b.textContent='🔊 Klicka för att slå på rösterna';
 b.onclick=()=>{try{const a=new Audio();a.play().catch(()=>{});}catch{}b.remove();};
 setTimeout(()=>b.remove(),20000);
}
function closeCurrent(){current?.close?.();}
function duration(t){return Math.min(9500,Math.max(2600,1300+String(t||'').length*60));}

async function run(sc,opts){
 const cast=buildCast(sc);
 await preload(imagesOf(cast));
 const shared=opts.eventId?progressOf(opts.eventId):{done:0,end:false};if(shared.end)return;
 const root=el('div','ai-scene'+(cast.gala?' gala':''),document.body);root.setAttribute('role','dialog');root.setAttribute('aria-label',cast.tag.join(' – '));
 const stage=el('div','ai-stage',root);
 const bg=el('img','ai-bg',stage);bg.src=cast.bg;bg.alt='';
 const dim=el('div','ai-dim',stage);const spot=el('div','ai-spot',stage);
 const nodes={};
 for(const [key,a] of Object.entries(cast.actors)){
  if(a.frame||a.call||a.gala)continue;
  const img=el('img','ai-actor'+(a.flip?' flip':''),stage);img.src=a.closed;img.alt='';
  Object.assign(img.style,{left:a.left+'%',width:a.width+'%',bottom:a.bottom+'%',zIndex:6});
  if(a.hidden)img.style.display='none';
  nodes[key]=img;
 }
 if(cast.fg){const fg=el('img','ai-fg',stage);fg.src=cast.fg;fg.alt='';fg.style.zIndex=8;}
 let call=null;
 if(cast.call){call=el('div','ai-call',stage);const v=el('div','ai-call-video',call);const b=el('img','ai-call-bg',v);b.src=cast.call.bg;const f=el('img','ai-call-face',v);f.src=cast.call.closed;const fr=el('img','ai-call-frame',call);fr.src=IMG+'ram-facetime.webp';nodes.caller=f;call.answer=v=>{b.src=v.bg;f.src=v.closed;};}
 const tag=el('div','ai-tag',stage);tag.innerHTML='<b></b><span></span>';tag.children[0].textContent=cast.tag[0];tag.children[1].textContent=cast.tag[1];
 const bubble=el('div','ai-bubble',stage);
 const reveal=el('div','ai-reveal',stage);
 const controls=el('div','ai-controls',root);
 const prog=el('span','ai-progress',controls);
 const next=el('button','',controls);next.type='button';next.textContent='Nästa ▶';
 const skip=el('button','ai-skip',controls);skip.type='button';skip.textContent='Hoppa över ✕';
 let closed=false,wake=null,mouth=null;
 const sleep=ms=>new Promise(r=>{const t=setTimeout(r,ms);wake=()=>{clearTimeout(t);r();};});
 const gala=cast.gala?window.BB_GALA_STAGE.create({stage,reveal,dim,spot,sleep,isClosed:()=>closed,names:N}):null;
 // Uppläsning: bubblan ligger kvar tills repliken är slut. Går ljudet inte att spela (autoplay) används texttiden.
 const audios={};sc.lines.forEach((l,i)=>{if(l.audio&&!window.bbVoicesMuted()){const au=new Audio(l.audio);au.preload='auto';audios[i]=au;}});
 let playing=null;
 const onMute=()=>{if(playing&&window.bbVoicesMuted()){playing.pause();wake?.();}};window.addEventListener('bb-mute-change',onMute);
 const speak=ln=>new Promise(r=>{
  const au=audios[sc.lines.indexOf(ln)]||new Audio(ln.audio);playing=au;let done=false;
  const fin=()=>{if(done)return;done=true;clearTimeout(t);au.onended=au.onerror=null;playing=null;r();};
  const t=setTimeout(()=>{au.pause();fin();},Math.max(15000,duration(ln.text)*3));
  au.onended=()=>setTimeout(fin,150);au.onerror=()=>{clearTimeout(t);sleep(duration(ln.text)).then(fin);};
  wake=()=>{au.pause();fin();};
  au.play().catch(()=>{askForSound();clearTimeout(t);sleep(duration(ln.text)).then(fin);});
 });
 const close=()=>{if(closed)return;closed=true;clearInterval(mouth);gala?.destroy();wake?.();Object.values(audios).forEach(a=>{try{a.pause()}catch{}});window.removeEventListener('bb-mute-change',onMute);root.remove();document.removeEventListener('keydown',onKey);};
 current&&(current.close=close);
 const onKey=e=>{if(e.key==='Escape')doSkip();else if(e.key==='ArrowRight'||e.key===' ')next.onclick?.();};
 document.addEventListener('keydown',onKey);
 next.onclick=()=>wake?.();
 const doSkip=()=>{close();tellScene(opts.eventId,{end:true});};
 skip.onclick=doSkip;
 const speakable=sc.lines.filter(l=>l.who!==undefined).length;let spoken=0;
 if(current)current.follow=()=>{if(spoken<=shared.done)wake?.();};
 const setFrame=src=>{bg.src=src;};
 const startMouth=(who,a)=>{
  clearInterval(mouth);let open=false;
  const set=o=>{if(a.gala)gala.mouth(who,o);else if(a.frame)setFrame(o?cast.frames[who]:cast.frames.closed);else if(nodes[who])nodes[who].src=o?a.open:a.closed;};
  if(a.call){const f=nodes.caller;mouth=setInterval(()=>{open=!open&&Math.random()>.15;f.src=open?a.call.open:a.call.closed;},140+Math.random()*40);return;}
  mouth=setInterval(()=>{open=!open&&Math.random()>.15;set(open);},140+Math.random()*40);
  return set;
 };
 const stopMouth=(who,a)=>{clearInterval(mouth);if(!a)return;if(a.gala)gala.mouth(who,false);else if(a.frame)setFrame(cast.frames.closed);else if(a.call)nodes.caller.src=a.call.closed;else if(nodes[who])nodes[who].src=a.closed;};
 const placeBubble=(a,kind)=>{
  const phone=innerWidth<=600,w=a.gala?(phone?94:62):phone?60:44; // samma bredd som i ai-scenes.css
  let left=Math.max(1.5,Math.min(98.5-w,a.anchor-w/2));
  if(call&&call.classList.contains('show')&&kind!=='call')left=Math.min(left,64-w);
  if(kind==='call')left=Math.min(19.5,64-w);
  bubble.style.left=left+'%';bubble.style.setProperty('--tail',Math.max(8,Math.min(92,(a.anchor-left)/w*100))+'%');
 };
 for(const ln of sc.lines){
  if(closed)break;
  if(ln.type==='call'){call?.answer(ln.wrong&&cast.wrongCall||cast.call);call?.classList.add('show');await sleep(1300);continue;}
  if(ln.type==='hangup'){call?.classList.remove('show');await sleep(700);continue;}
  if(ln.type){await gala?.step(ln);continue;}
  const who=ln.who;const a=cast.actors[who];if(!a){continue;}
  spoken++;prog.textContent=spoken+' / '+speakable;
  if(spoken<=shared.done){gala?.line(ln);continue;} // redan läst på den andra skärmen
  const pl=typeof who==='number'||who==='player'||a.call;
  bubble.className='ai-bubble'+(a.call?' call':pl?' player':'');
  bubble.innerHTML='<small></small><span></span>';bubble.children[0].textContent=cast.names[who]||'';bubble.children[1].textContent=ln.text.charAt(0).toUpperCase()+ln.text.slice(1);
  placeBubble(a,a.call?'call':'');
  void bubble.offsetWidth;bubble.classList.add('show');
  gala?.line(ln);startMouth(who,a);
  if(ln.audio&&!window.bbVoicesMuted())await speak(ln);
  else{
   // Utan röst (Marlin 2026-12-21): pratbubblan står kvar tills någon trycker Nästa, så att alla hinner läsa.
   let pressed=false;const w0=next.onclick;next.onclick=()=>{pressed=true;tellScene(opts.eventId,{done:spoken});wake?.();};
   await sleep(duration(ln.text));stopMouth(who,a);
   if(!pressed&&!closed&&spoken>shared.done){next.classList.add('ai-next-wait');await new Promise(r=>{wake=r;});next.classList.remove('ai-next-wait');}
   next.onclick=w0;
  }
  stopMouth(who,a);bubble.classList.remove('show');
  await sleep(260);
 }
 if(!closed){prog.textContent='Slut';await sleep(900);}
 close();
}

// ---------- Delning till alla skärmar ----------
function logScene(sc){try{state.aiLog=(state.aiLog||[]).slice(-29);state.aiLog.push({at:Date.now(),type:sc.type,player:sc.player??null,call:sc.call??null,live:!!sc.live,phase:sc.phase||null,lines:sc.lines.filter(l=>l.who!==undefined).map(l=>[String(l.who),l.text])});}catch{}}
// Steg 2: Claude skriver om mallens repliker live (server-funktionen /api/ai-scene).
// Går det inte (ingen inloggning, slut på krediter, timeout) används mallen som den är.
const LIVE_TIMEOUT=35000,GALA_TIMEOUT=58000;
let liveWarned=false,lastLiveReason='';
async function liveLines(sc,facts,timeout=LIVE_TIMEOUT,extra={}){
 if(window.bbTestMode?.()){lastLiveReason='testläge';return null;} // testläget får aldrig kosta något
 try{if(typeof writeQueue!=='undefined')await writeQueue.catch(()=>{});}catch{} // servern läser spelkvällen ur databasen
 const auth=authHeadersAI();if(!auth)return null;const tok=auth.Authorization?sessionToken():null;
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),timeout);
 try{
  const post=t=>fetch('/api/ai-scene',{method:'POST',signal:ctl.signal,cache:'no-store',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:auth)},body:JSON.stringify({scene:sc,facts,...extra})});
  let r=await post(tok);
  if(tok&&r.status===401&&typeof refreshSession==='function'&&await refreshSession())r=await post(sessionToken());
  if(!r.ok){let t='';try{t=(await r.text()).slice(0,160)}catch{}lastLiveReason='HTTP '+r.status+(t?' '+t:'');return null;}
  const d=await r.json();lastLiveReason=d.lines?'':((d.reason||'okänt')+(d.detail?': '+d.detail:''));
  if(!d.lines&&(d.reason==='credits'||d.reason==='key')&&!liveWarned){liveWarned=true;console.warn('AI-scener: Claude svarar inte ('+d.reason+'), mallen används.');notify(d.reason==='credits'?'AI-repliker: krediterna är slut. Fyll på under Billing i Claude Console. Mallen används så länge.':'AI-repliker: API-nyckeln fungerar inte. Mallen används så länge.')}
  return Array.isArray(d.lines)&&d.lines.length===sc.lines.length?d.lines.map(addressee):null;
 }catch(e){lastLiveReason=e?.name==='AbortError'?'timeout':'nätverk';console.warn('AI-scener: live-repliker misslyckades, mallen används.',e?.name||e);return null;}
 finally{clearTimeout(timer);}
}
// Kukkasslans frågor ska alltid börja med namnet på den som får frågan.
function addressee(l){if(!l||l.who!=='kukkasslan'||!Number.isInteger(l.to)||typeof l.text!=='string')return l;const n=N[l.to];if(l.text.trim().startsWith(n))return l;const t=l.text.trim();return{...l,text:n+', '+(/^(Isak|Jonatan|August|Olof|Bojan|Pixel)\b/.test(t)?t:t[0].toLowerCase()+t.slice(1))};}
function notify(text){const b=el('div','ai-loading ai-notice',document.body);b.textContent=text;b.style.userSelect='text';setTimeout(()=>b.remove(),20000);}
// Steg 3: röster. Admin beställer uppläsningen en gång (/api/ai-voice) och skickar länkarna med scenen.
const VOICE_TIMEOUT=45000;let lastVoiceReason='';
// Marlin 2026-12-20: scenkaraktärerna är text igen, bara Glenn och Holmgren har röst (se kommentatorsröster nedan).
const SCENE_VOICES=false;
async function voiceLines(sc){
 try{if(typeof writeQueue!=='undefined')await writeQueue.catch(()=>{});}catch{} // servern läser spelkvällen ur databasen
 if(!SCENE_VOICES){lastVoiceReason='';return false;}
 const tok=typeof sessionToken==='function'?sessionToken():null;if(!tok)return false;
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),VOICE_TIMEOUT);
 try{
  const r=await fetch('/api/ai-voice',{method:'POST',signal:ctl.signal,cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'tts',scene:sc})});
  if(!r.ok){lastVoiceReason='HTTP '+r.status;return false;}
  const d=await r.json();lastVoiceReason=d.error?(d.reason+(d.detail?': '+d.detail:'')):(d.reason||'');
  let n=0;for(const [i,url] of Object.entries(d.audio||{})){if(sc.lines[i]&&typeof url==='string'){sc.lines[i].audio=url;n++;}}
  return n>0;
 }catch(e){lastVoiceReason=e?.name==='AbortError'?'timeout':'nätverk';return false;}
 finally{clearTimeout(timer);}
}
// Galan spelas en enda gång och sparas för alltid, så ett tillfälligt fel hos AI:n får ett försök till.
async function galaLive(sc,facts,extra){
 const lines=await liveLines(sc,facts,GALA_TIMEOUT,extra);
 return lines||(/^(timeout|nätverk|rate|error|parse|shape|HTTP 5)/.test(lastLiveReason)?liveLines(sc,facts,GALA_TIMEOUT,extra):null);
}
// Introlåten medan scenen laddar (introlatar.js). I testläget hörs den bara på den här skärmen.
function introSong(type,tell=true){
 if(!window.BB_INTRO?.has(type))return;
 if(tell&&!window.bbTestMode?.())window.BB_SYNC.send({kind:'intro',id:type});
 window.BB_INTRO.play(type,{blocked:askForSound,
  wait:()=>!!window.BB_LYFT?.busy()||!!window.bbEnoughBusy?.()||!!current&&current.sc.type!==type,
  talking:()=>!!(commentPlaying||chantOn||GS?.playing()||window.bbStopNewsIntro)});
}
window.BB_SYNC.on('intro',({id})=>introSong(id,false));
function loadingCard(sc){
 const box=el('div','ai-loading',document.body);
 const t={interview:'🎤 Olof Pund springer ner till sidlinjen…',press:'🎙️ Presskonferensen börjar strax…',studio:'📺 Studion gör sig redo…',podcast:'🎧 Curva Babyboys startar sändningen…',gala:"🏆 Galan förbereds…",meeting:'📋 Ledningsgruppen samlas i soffan…'}[sc.type]||'…';
 box.textContent=t;return()=>box.remove();
}
// Marlin 2026-12-21: scenerna kan stängas av i Inställningar (state.aiScenesOff). Alla är på som standard.
const SCENE_SWITCHES=[['interview','🎤 Olof Pund-intervjun'],['press','🗞️ Presskonferensen'],['studio','📺 Studion inför finalen'],['podcast','🎧 Podden Curva Babyboys']];
async function broadcast(sc){
 if(sc&&state.aiScenesOff?.[sc.type])return;
 const facts=sc.facts&&[topicPlan(sc),sc.facts].filter(Boolean).join('\n\n');delete sc.facts;
 const picked={sceneTopics:state.sceneTopics,studioAngles:state.studioAngles};
 if(!isAdmin()){playScene(sc);return;}
 introSong(sc.type);
 if(facts&&!sc.noLive){const done=loadingCard(sc);try{const lines=await(sc.type==='gala'?galaLive:liveLines)(sc,facts);if(lines){sc.lines=lines;sc.live=true;}await voiceLines(sc);}finally{done();}}
 delete sc.noLive;
 for(const [k,v] of Object.entries(picked))if(v)state[k]=v; // statistiken kan ha lästs om medan AI:n skrev
 if(sc.type==='gala'&&!saveGala(sc)&&!window.bbTestMode?.())notify('AI:n kunde inte skriva galan ('+(lastLiveReason||'okänt fel')+'). Reservmanuset visas men sparas inte. AI:n försöker igen nästa gång galan spelas upp under en spelkväll.');
 sendScene(sc);
}
function sendScene(sc,opts={}){
 logScene(sc);window.BB_PASKAGG?.maybeWrongNumber(sc,N); // efter AI:n och minnet: fel nummer är ett färdigskrivet skämt
 const ev={id:Date.now()+'-ai-'+Math.random().toString(36).slice(2),at:Date.now(),kind:'aiScene',scene:sc};
 state.lastLiveEvent=ev;lastSeenLiveEventId=ev.id;save();playScene(sc,{...opts,eventId:ev.id});
}

// ---------- Scenbyggare ----------
const allMatches=e=>(e?.tournaments||[]).flatMap(t=>t.matches||[]);
// Marlin 2026-12-27: varje scen får egna ämnen och studion får gamla möten med finalmotståndaren (scen-amnen.js).
function topicPlan(sc){const T=window.BB_AMNEN;if(!T)return '';state.sceneTopics={...(state.sceneTopics||{})};return T.plan(sc,state.sceneTopics,state.aiLog);}
const pastMeetings=(opponent,skipId)=>window.BB_AMNEN?.past(state.evenings,opponent,skipId)||null;
const pastText=(p,finals)=>window.BB_AMNEN?.pastText(p,finals)||'';
// Faktaunderlag till Claude: bara riktig statistik från sidan.
const fmtS=s=>s.map((v,i)=>`${N[i]} ${v[0]||0} mål, ${v[1]||0} assist${v[2]?', '+v[2]+' rött':''}`).join('; ');
function fmtLinks(matches){const K=L.linkCounts(matches);const out=[];for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(K[a][b])out.push(`${N[a]}→${N[b]} ${K[a][b]}`);return out.length?'Assist (från→till): '+out.join(', '):'Inga registrerade assist mellan spelarna.';}
function fmtMatch(m){const our=(m.s||[]).reduce((a,x)=>a+(x[0]||0),0),opp=m.oppGoals??0;
 const seq=(m.goalLog||[]).map((g,k)=>Number.isInteger(g)?N[g]+(Number.isInteger(m.assistLog?.[k])&&m.assistLog[k]!==g?' (assist '+N[m.assistLog[k]]+')':''):null).filter(Boolean);
 const about=`${m.phase||'Match'}${m.opponent?' mot '+m.opponent:''}`;
 const result=m.finished?`${our}–${opp}${our>opp?' vinst':our<opp?' förlust':m.pens==='win'?' oavgjort, VANN på straffar':m.pens==='loss'?' oavgjort, FÖRLORADE på straffar':' oavgjort'}`
  :`pågår. Laget har gjort ${our} mål hittills. MOTSTÅNDARNAS MÅL ÄR OKÄNDA tills matchen är slut: nämn aldrig ställningen och säg aldrig att laget leder, ligger under, kvitterar eller vinner matchen`;
 return `${about}: ${result}. ${fmtS(m.s||[])}.${seq.length?' Målordning: '+seq.join(', ')+'.':''}`;}
function fmtSum(label,matches){const x=L.sum(matches),done=L.sum(matches.filter(m=>m.finished));return `${label}: ${x.played} spelade matcher, ${x.w} V / ${x.d} O / ${x.l} F, målskillnad ${done.our}–${done.opp}. ${fmtS(x.s)}. ${fmtLinks(matches)}`;}
function careerTotals(){const {s,n}=careerArr();return `Karriären totalt (${n} spelkvällar): ${fmtS(s)}.`;}
function careerArr(){const s=[[0,0,0],[0,0,0],[0,0,0]];let n=0;
 try{for(const [hi,h] of HIST.entries()){n++;const o=state.histOverrides?.[hi];(o?.s||h[2]).forEach((v,i)=>{s[i][0]+=v[0];s[i][1]+=v[1];s[i][2]+=(o?.reds||h[3]||[])[i]||0;});}}catch{}
 for(const e of state.evenings||[]){n++;for(const t of e.tournaments||[])for(const m of t.matches||[])(m.s||[]).forEach((v,i)=>v.forEach((x,j)=>s[i][j]+=x||0));}
 return {s,n};}
function tourText(t){if(!t)return '';return `Turnering: ${t.type||'turnering'}${t.team?' med laget '+t.team:''}${t.closed?(t.outcome==='winner'||t.won?' – VANN turneringen':' – åkte ut / vann inte'):' – pågår'}.\n`+(t.matches||[]).filter(m=>m.finished).map(m=>'- '+fmtMatch(m)).join('\n')+'\n'+fmtSum('Turneringen totalt',t.matches||[]);}
const {goalsOf,tieText,firstLeg,pressBefore}=window.BB_SLUTSPEL; // slutspel.js
function factsFor(kind,{m,t,e,extra,first}={}){
 const out=[`Datum: ${e?.date||new Date().toISOString().slice(0,10)}.`];
 if(first)out.push(first); // servern kapar långa underlag i slutet
 if((kind==='interview'||kind==='commentary')&&m)out.push('MATCHEN: '+fmtMatch(m));
 // Kommentatorerna får ett kort underlag: kvällen och milstolparna före den långa matchlistan, som kan kapas.
 const live=kind==='commentary',evening=e?fmtSum('Kvällen hittills',allMatches(e)):'';
 if(live)out.push(...[evening,extra].filter(Boolean));
 if(t&&!live)out.push(tourText(t));
 if(t){const tt=tieText(t,m);if(tt)out.push(tt);}
 out.push(titleFacts(kind));
 if(evening&&!live)out.push(evening);
 out.push(careerTotals());
 if(t&&live)out.push(tourText(t));
 if(extra&&!live)out.push(extra);
 return out.join('\n\n');
}
function makeInterview(m,e){
 const s=m.s.map(v=>(v[0]||0)+(v[1]||0));const best=Math.max(...s);const ev=L.sum(allMatches(e)).s;
 // Gjorde ingen poäng är alla lika, och Olof tar en slumpad som minst dålig (Marlin 2026-12-27).
 const zero=best===0;const p=rnd([0,1,2].filter(i=>s[i]===best));
 return{type:'interview',player:p,zero,lines:L.interview(m,p,ev),facts:factsFor('interview',{m,e,t:(e?.tournaments||[]).find(t=>(t.matches||[]).includes(m)),extra:zero?`INGEN av de tre gjorde mål eller assist i matchen, så det finns ingen matchens lirare. ${N[p]} är slumpad och intervjuas som den minst dåliga. ${(m.oppGoals??0)>0?'Olof kallar det en katastrofal insats från alla tre':'Matchen slutade 0–0, så Olof är mer förundrad än upprörd över att ingen gjorde något framåt'}. Påstå aldrig att ${N[p]} var bra eller hade flest poäng i matchen.`:`Matchens lirare (flest poäng): ${N[p]}.`})};
}
function returnNote(m,t){const prev=firstLeg(t,m);if(!prev)return '';return ` Det är RETURMÖTET i dubbelmötet: första matchen slutade ${goalsOf(prev)}–${prev.oppGoals??0}, så laget ${goalsOf(prev)>(prev.oppGoals??0)?'leder':goalsOf(prev)<(prev.oppGoals??0)?'ligger under':'står lika'} inför returen.`;}
function makePress(m,t,e){const past=pastMeetings(m.opponent,m.id);return{type:'press',phase:m.phase,letter:rnd(['A','B','C']),lines:L.pressConf(m.phase,t?.matches||[],allMatches(e),past),facts:factsFor('press',{t,e,extra:`Nästa match: ${m.phase}${m.opponent?' mot '+m.opponent:''} (inte spelad än).`+returnNote(m,t)+'\n'+pastText(past)})};}
// Marlin 2026-12-25: studion får inte bli likadan varje gång. Varje final får en egen vinkel (aldrig någon av de
// senaste), men avslutningen där experterna tippar vem som steppar upp i finalen är alltid kvar.
const STUDIO_ANGLES=[
 'Två av experterna hamnar i ett ordentligt bråk om en sak i statistiken och vägrar ge sig; Wenström får medla.',
 'Hela studion fastnar på EN enda siffra från vägen hit (välj den mest märkliga i faktan) och vrider och vänder på den.',
 'Vägen till finalen gås igenom match för match som en berättelse: vändpunkten, det jobbigaste dubbelmötet, när det höll på att gå åt skogen.',
 'Historiskt perspektiv: hur står sig de här tre i Babyboys historia (karriärsiffrorna), och vad betyder en final till för var och en?',
 'Gamla finaler: den som har mest historik i panelen (Niva om han är med) gräver i trions tidigare finaler och slutspel i faktan, och de andra tycker att det räcker med historia.',
 'En gammal skandal eller ett internt skämt från spelarnas profiler kommer upp och experterna diskuterar om det påverkar finalen.',
 'Formkurvan: vem är het och vem är kall just nu (kvällens och turneringens siffror)? Experterna är oense om vad som väger tyngst.',
 'Assistkedjorna: vem hittar vem, och vad händer om den kopplingen stängs av i finalen? Experterna ritar upp det.',
 'Motståndaren och matchbilden: vad säger de gamla mötena, vad krävs mot just finalmotståndaren, och vem i trion passar bäst för det?',
 'Wenström utmanar experterna med en obekväm siffra direkt i början, och de får försvara sina förhandstips hela inslaget.'
];
// Hur en siffra får användas i studion den här gången, så att jämförelserna inte låter likadant.
const STAT_WAYS=[
 'Någon överdriver siffran vilt och blir rättad av den andre.','Ingen säger ett enda tal högt: allt sägs i bilder och känslor.','Siffran kommer som en fråga som ingen riktigt kan svara på.',
 'En expert vägrar tro på siffran, och den andre retas med honom för det.','Siffran används för att pika en av spelarna.','Siffran används för att försvara den som har det tungt.',
 'Experterna drar helt olika slutsatser av samma siffra.','Någon jämför siffran med något ur vardagen som inte har med fotboll att göra.'
];
function studioVariety(ex){
 const recent=Array.isArray(state.studioAngles)?state.studioAngles:[];
 const pool=STUDIO_ANGLES.map((_,i)=>i).filter(i=>!recent.includes(i));
 const k=rnd(pool.length?pool:STUDIO_ANGLES.map((_,i)=>i));
 state.studioAngles=[...recent,k].slice(-5);
 const T=window.BB_AMNEN;let way='',who='';if(T){state.sceneTopics={...(state.sceneTopics||{})};way=T.choose(state.sceneTopics,'siffra',STAT_WAYS,1)[0];who=T.traits(ex,state.sceneTopics);}
 const prev=(state.aiLog||[]).filter(x=>x&&x.type==='studio').slice(-3).map(x=>String(x.lines?.[0]?.[1]||'').slice(0,90)).filter(Boolean);
 return `VINKEL DEN HÄR GÅNGEN (bygg inslaget kring den, så att det inte blir likt tidigare studior): ${STUDIO_ANGLES[k]}\n`+(way?`OM EN SIFFRA TAS UPP: ${way}\n`:'')+(who?who+'\n':'')+(T?T.gbg(state.sceneTopics)+'\n':'')+
  'Börja på ett nytt sätt, inte med samma hälsning eller fras som förut'+(prev.length?'. Tidigare studior började så här (gör INTE likadant): '+prev.map(x=>'"'+x+'"').join(' / '):'')+'.\n'+
  'AVSLUTNINGEN ÄR ALLTID DENSAMMA: varje expert tippar vem som steppar upp och avgör finalen, och Wenström lämnar över till finalen. Personligheterna är exakt som i beskrivningarna.';
}
function makeStudio(t,m){const past=pastMeetings(m?.opponent,m?.id);const ex=shuffle(['djordjic','niva','andersson','olsson']).slice(0,2);return{type:'studio',experts:ex,lines:L.studio(ex,t?.matches||[],t?.team,past),facts:factsFor('studio',{t,e:activeE(),extra:pastText(past,true)+'\nFinalen'+(past?' mot '+past.opponent:'')+' har inte spelats än. Prata alltid om de gamla mötena med motståndaren när det finns några: hur det har gått, vem som brukar vara bra mot dem och vad det betyder ikväll. Välj det som är intressant, läs aldrig upp hela listan.\n'+studioVariety(ex)})};}
// Turneringen närmast före, i spelad ordning. Avbrutna turneringar med nästan inga matcher hoppas över.
function previousTour(t){
 const list=(state.evenings||[]).map((e,k)=>({e,k})).sort((a,b)=>String(a.e.date).localeCompare(String(b.e.date))||b.k-a.k).flatMap(x=>x.e.tournaments||[]);
 const at=t?.id?list.findIndex(x=>x.id===t.id):-1;
 return list.slice(0,Math.max(at,0)).filter(x=>(x.matches||[]).filter(m=>m.finished).length>=3).at(-1)||null;
}
function makePodcast(t){const prev=previousTour(t);const hosts=shuffle(['svanemar','arnesson','spangberg','thapper','hanas']).slice(0,3);const p=rnd([0,1,2]);const bg=Math.floor(Math.random()*20);const derby=L.derbyTalk(hosts,window.BB_DERBY?.derbies(state.derbyMatches)[0],state.sceneTopics?.derby);return{type:'podcast',hosts,call:p,bg,...(derby?{derby:derby.id}:{}),lines:L.podcast(hosts,t,p,bg,prev,derby),facts:factsFor('podcast',{t,first:L.podcastFacts(t,prev)+`\nSpelaren som rings upp: ${N[p]}, befinner sig ${L.LOCATIONS[bg%L.LOCATIONS.length]}.`+(derby?'\n'+L.derbyFacts(derby,p):''),e:(state.evenings||[]).find(x=>(x.tournaments||[]).includes(t))})};}
function yearTotals(year){
 const s=[[0,0,0],[0,0,0],[0,0,0]];let n=0;
 try{for(const [hi,h] of HIST.entries()){if(!h[0].startsWith(year))continue;n++;const o=state.histOverrides?.[hi];(o?.s||h[2]).forEach((v,i)=>{s[i][0]+=v[0];s[i][1]+=v[1];s[i][2]+=(o?.reds||h[3]||[])[i]||0;});}}catch{}
 for(const e of state.evenings||[]){if(!String(e.date).startsWith(year))continue;n++;for(const t of e.tournaments||[])for(const m of t.matches||[])m.s.forEach((v,i)=>v.forEach((x,j)=>s[i][j]+=x||0));}
 return n?s:null;
}
// Allt Pixel-Zidane kan berätta om vinnarna: årets siffror, bästa kvällarna, vem som passar vem och vunna turneringar.
function galaFacts(year,s,awards){
 const y=String(year),out=[`Ballon d'Baby ${y}. Årets totala statistik: ${fmtS(s)}.`,'PRISER OCH VINNARE: '+awards.map(a=>`${a.title}: ${a.winners.map(w=>N[w]).join(' och ')} (${a.value})`).join('; ')+'.'];
 const evenings=(state.evenings||[]).filter(e=>String(e.date).startsWith(y));
 try{
  const best=[0,1,2].map(p=>window.BB_POKALER.nights(state.evenings,HIST,state.histOverrides).filter(n=>String(n.date).startsWith(y)).map(n=>({date:n.date,g:n.s[p][0],a:n.s[p][1]})).sort((x,z)=>z.g+z.a-x.g-x.a)[0]);
  out.push('Bästa spelkvällen under året: '+best.map((b,p)=>b?`${N[p]} ${b.date} (${b.g} mål, ${b.a} assist)`:'').filter(Boolean).join('; ')+'.');
  const cups=window.BB_POKALER.trophies(state.evenings,HIST,state.histOverrides).filter(t=>String(t.date).startsWith(y));
  out.push(`Vunna turneringar under året: ${cups.length}${cups.length?' ('+cups.slice(0,12).map(t=>`${t.cup==='vm'?'VM':'Champions League'} med ${t.team} ${t.date}`).join('; ')+')':''}.`);
 }catch(e){console.warn('Galafakta:',e);}
 const matches=evenings.flatMap(allMatches);
 if(matches.some(m=>m.assistLog?.some(Number.isInteger)))out.push('Från de kvällar där det sparats vem som passade vem: '+fmtLinks(matches));
 const last=evenings.filter(e=>allMatches(e).length).sort((a,b)=>a.date<b.date?1:-1)[0];
 if(last)out.push(fmtSum(`Årets sista spelkväll (${last.date})`,allMatches(last)));
 out.push(titleFacts(),careerTotals());
 return out.filter(Boolean).join('\n');
}
function makeGala(year){const s=yearTotals(String(year));if(!s)return null;const awards=L.galaAwards(s);return{type:'gala',year:String(year),totals:s,lines:L.galaLines(year,awards),facts:galaFacts(year,s,awards)};}
// När galan är sparad gäller siffrorna som de var då, så att vinnarna på sidan alltid stämmer med galan.
window.bbAiYearAwards=year=>{const s=savedGala(year)?.totals||yearTotals(String(year));return s?{s,awards:L.galaAwards(s)}:null;};

// ---------- Krokar i befintliga funktioner ----------
function hook(name,after){const orig=window[name];if(typeof orig!=='function'){console.warn('AI-scener: saknar '+name);return;}window[name]=function(...args){const before=after.before?after.before.apply(this,args):undefined;const r=orig.apply(this,args);const done=v=>{try{after(before,v,args)}catch(e){console.error('AI-scener:',e)}return v;};return r&&typeof r.then==='function'?r.then(done):done(r);};}
function install(){
 // Presskonferens (sextondels- till semifinal, en gång per dubbelmöte) eller studio (final) när matchen skapas.
 hook('createMatch',Object.assign(function(){if(!isAdmin())return;const m=activeM(),t=activeT(),e=activeE();if(!m)return;
  if(pressBefore(t,m))broadcast(makePress(m,t,e));else if(m.phase==='Final')broadcast(makeStudio(t,m));},{}));
 // Olof Pund efter var 3:e avslutade match under kvällen.
 hook('saveMatch',Object.assign(function(before){if(!isAdmin()||!before)return;const e=activeE();const m=allMatches(e).find(x=>x.id===before.id);if(!m?.finished)return;
  const n=allMatches(e).filter(x=>x.finished).length;if(n>0&&n%3===0)broadcast(makeInterview(m,e));},{before(){const m=activeM();return m&&!m.finished?{id:m.id}:null;}}));
 // Podden när en turnering avslutas första gången.
 hook('saveTournamentResult',Object.assign(function(before,_r,args){if(!isAdmin()||!before)return;const t=state.evenings.find(x=>x.id===args[0])?.tournaments.find(x=>x.id===args[1]);if(t?.closed)broadcast(makePodcast(t));},{before(eid,tid){const t=state.evenings.find(x=>x.id===eid)?.tournaments.find(x=>x.id===tid);return t&&!t.closed?true:null;}}));
 // Galan vid årets första spelkväll (gäller föregående år).
 hook('createEvening',Object.assign(function(before){if(!isAdmin())return;const e=activeE();if(!e||e.id===before?.prev)return;const y=String(e.date).slice(0,4),prev=String(Number(y)-1);
  const first=!(state.evenings||[]).some(x=>x.id!==e.id&&String(x.date).startsWith(y))&&!state.aiGalaShown?.[prev],g=first?makeGala(prev):null;
  if(g)state.aiGalaShown={...(state.aiGalaShown||{}),[prev]:Date.now()};
  Promise.resolve(g&&broadcast(g)).then(writeMissingGalas).catch(err=>console.warn('AI-scener: galan',err));},{before(){return{prev:state.activeEvening};}}));
 // En kväll till efter att årets gala har visats räknas i statistiken men ändrar inte galan.
 const start=window.createEvening;
 window.createEvening=function(){
  const y=(document.getElementById('eveningDate')?.value||new Date().toISOString()).slice(0,4);
  if(isAdmin()&&!window.bbTestMode?.()&&state.aiGalaShown?.[y]&&!confirm(`Galan för ${y} har redan visats. Kvällen räknas i statistiken, men vinnarna på galan ändras inte. Starta ändå?`))return;
  return start.apply(this,arguments);
 };
 // Mottagande skärmar: scener, hoppa-över och ramsor.
 const show=window.showLiveEvent;
 window.showLiveEvent=function(ev){
  if(ev?.kind==='aiScene'&&ev.scene){if(current?.id!==ev.id)playScene(ev.scene,{eventId:ev.id});return;}
  const r=show.apply(this,arguments);
  if(ev?.kind==='goal'){goalSound(ev);maybeChant(ev);}
  return r;
 };
 // Priser: Ballon d'Baby-arkiv.
 hook('renderAwards',function(){const body=document.getElementById('sideBody');if(!body)return;const box=el('div','history-card',body);const h=el('h2','',box);h.textContent="🏆 Ballon d'Baby";const b=el('button','btn gold',box);b.textContent="Till Ballon d'Baby-galan ▶";b.onclick=()=>go('gala');});
 // Egen sida för galan (ersätter menyknappen Turneringar, som för besökare bara visade Historik).
 const origGo=window.go;
 window.go=function(view){if(view!=='gala')return origGo.apply(this,arguments);origGo.call(this,'awards');const t=document.getElementById('sideTitle');if(t)t.textContent="🏆 BALLON D'BABY";const body=document.getElementById('sideBody');if(body){body.innerHTML='';body.appendChild(galaSection());}};
 // Utan Turneringar-knappen: Ny match öppnar turneringsrutan när förra turneringen är avslutad.
 const origNew=window.newMatch;
 if(typeof origNew==='function')window.newMatch=function(){try{if(state.admin&&activeE()&&!activeE().closed&&activeT()?.closed){openTournament();return;}}catch{}return origNew.apply(this,arguments);};
 swapNavButton();
 hook('renderSettings',function(){if(canTest())settingCard('device',playerRole()?'🧪 Testläge':'🎬 Testa scenerna',settingNote('Färdigskrivna repliker, så det kostar inget. Spelas bara på den här skärmen och sparas inte.'+(playerRole()?'':' Galan har påhittade siffror.')),testScenes());if(isAdmin()){settingCard('ai','🎬 Scener',sceneToggles());settingCard('ai','💬 Glenn och Holmgren',commentaryToggles(),voiceStatus());secretSound();}settingCard('ai','💰 Kostnadsvakt',costGuard());});
 installCommentatorVoices();
 installPromo();
 installFreshBank();
 if(window.__bbOpenTest)setTimeout(()=>{try{go('settings');}catch{}},800);
 addMegaphone();
}

// ---------- Ramsor ----------
// Den som registrerar målet drar ramsan och skickar den med händelsen, så att alla skärmar visar samma.
// state.chantsHeard minns vilka som har spelats (senast sist), så att alla hörs innan någon kommer igen.
const CHANT_CHANCE=.15; // Marlin 2026-12-27
window.bbNextChant=(player,assister)=>{
 if(Math.random()>=CHANT_CHANCE)return null;
 const heard=Array.isArray(state.chantsHeard)?state.chantsHeard:[],key=L.nextChant(player,assister,heard);
 state.chantsHeard=[...heard.filter(k=>k!==key),key].slice(-200);
 return key;
};
// Ordning (Marlin 2026-12-28): eget målljud, ramsa, nyhet. Glenn och Niklas väntar också ut målljudet.
const GS=window.BB_MALLJUD;
function goalSound(ev){
 if(!ev.sound||current)return;
 if(!window.bbVoicesMuted()){window.bbStopNewsIntro?.();commentPlaying?.stop();window.bbVoiceDesk.duckChant();GS.play(ev.sound,askForSound);}
 if(ev.sound.nog&&!IS_PHONE)enough(ev.sound.nog);
}
// Trettionde gången: när ljudet och firandet är klara får de andra två nog.
let enoughWaiting=false;
async function enough(nog){
 enoughWaiting=true;
 try{await new Promise(r=>setTimeout(r,2600));while(GS.playing()||document.querySelector('.celebrate'))await new Promise(r=>setTimeout(r,150));}finally{enoughWaiting=false;}
 if(!current)window.BB_NOG.play(nog);
}
window.bbEnoughBusy=()=>enoughWaiting||!!window.BB_NOG?.busy?.();
let chantsWaiting=0,chantOn=false;
function maybeChant(ev){
 if(!ev.chant||!L.chantText(ev.chant))return;
 chantsWaiting++;
 setTimeout(async()=>{try{while(GS?.playing())await GS.done();showChant(ev.chant);}finally{chantsWaiting--;}},2600);
}
window.addEventListener('bb-mute-change',()=>{if(window.bbVoicesMuted())chantAudio?.pause();});
const CHANT_URL='https://xcdbglfngfcmjsgkwntd.supabase.co/storage/v1/object/public/babyboys-voices/ai-ramsor/';
// Klackversionerna (Marlin 2026-12-28): samma ramsor med trumma, klapp och publikljud, färdigmixade i ljud/ramsor/.
// En nyinspelad ramsa som inte har fått sin klackversion än spelas som den är.
const KLACK=new Set('p0-0 p0-1 p0-2 p0-3 p0-4 p1-0 p1-1 p1-2 p1-3 p1-4 p2-0 p2-1 p2-2 p2-3 p2-4 a0-1 a0-2 a1-0 a1-2 a2-0 a2-1'.split(' '));
const chantSources=key=>[...(KLACK.has(key)?['/ljud/ramsor/'+key+'.mp3']:[]),CHANT_URL+key+'.mp3'];
let chantAudio=null;
// Marlin 2026-12-28: klacken ska höras i alla ramsor. Den sänks bara medan någon annan låter, och höjs mjukt igen efteråt.
const CHANT_DUCK=.45,chantLevel=()=>commentPlaying||GS?.playing()||window.bbStopNewsIntro?CHANT_DUCK:1;
setInterval(()=>{const au=chantAudio;if(!au||au.paused)return;const d=chantLevel()-au.volume;au.volume=Math.max(0,Math.min(1,au.volume+Math.max(-.2,Math.min(.08,d))));},100);
function showChant(key){
 document.querySelector('.ai-chant')?.remove();
 // Den sjungna versionen spelas om den finns. Annars bara texten.
 if(!window.bbVoicesMuted()&&!current){chantAudio?.pause();const src=chantSources(key),au=chantAudio=new Audio(src.shift());au.volume=chantLevel();
  let swap=false;const over=()=>{if(chantAudio===au)chantOn=false;};chantOn=true;au.onended=over;au.onpause=()=>{if(!swap)over();};au.onplaying=()=>{swap=false;};
  // Går klackversionen inte att hämta tas originalet. Bytet ger en egen paus, som inte betyder att ramsan är slut.
  au.onerror=()=>{if(chantAudio===au&&src.length&&!window.bbVoicesMuted()){swap=true;au.src=src.shift();au.play().catch(over);}else over();};
  au.play().catch(e=>{if(e?.name==='NotAllowedError'||!(swap||src.length))over();});}
 const box=el('div','ai-chant',document.body);box.style.setProperty('--accent',COLOR[key[0]==='a'?key[3]:key[1]]); // skyttens färg
 const s=el('small','',box);s.textContent='📣 KLACKEN SJUNGER';const t=el('em','',box);t.textContent='♪ '+L.chantText(key)+' ♪';
 setTimeout(()=>box.remove(),8000); // trumman slår två slag innan sången börjar
}

// ---------- Megafonen ----------
const MEGA_SVG='<svg viewBox="0 0 36 28" aria-hidden="true"><g class="ai-mega-body"><rect x="16" y="5" width="2" height="1" fill="#10151f"/><rect x="25" y="5" width="1" height="1" fill="#10151f"/><rect x="8" y="9" width="2" height="1" fill="#10151f"/><rect x="25" y="9" width="1" height="1" fill="#10151f"/><rect x="9" y="24" width="1" height="1" fill="#10151f"/><rect x="13" y="24" width="1" height="1" fill="#10151f"/><rect x="20" y="24" width="2" height="1" fill="#10151f"/><rect x="25" y="24" width="1" height="1" fill="#10151f"/><rect x="10" y="25" width="3" height="1" fill="#10151f"/><rect x="22" y="25" width="1" height="1" fill="#10151f"/><rect x="25" y="25" width="1" height="1" fill="#10151f"/><rect x="14" y="6" width="2" height="1" fill="#10151f"/><rect x="25" y="6" width="1" height="1" fill="#10151f"/><rect x="3" y="17" width="5" height="1" fill="#10151f"/><rect x="25" y="17" width="1" height="1" fill="#10151f"/><rect x="10" y="8" width="2" height="1" fill="#10151f"/><rect x="25" y="8" width="1" height="1" fill="#10151f"/><rect x="12" y="7" width="2" height="1" fill="#10151f"/><rect x="25" y="7" width="1" height="1" fill="#10151f"/><rect x="9" y="23" width="1" height="1" fill="#10151f"/><rect x="13" y="23" width="1" height="1" fill="#10151f"/><rect x="18" y="23" width="2" height="1" fill="#10151f"/><rect x="25" y="23" width="1" height="1" fill="#10151f"/><rect x="3" y="10" width="5" height="1" fill="#10151f"/><rect x="25" y="10" width="1" height="1" fill="#10151f"/><rect x="9" y="21" width="1" height="1" fill="#10151f"/><rect x="13" y="21" width="3" height="1" fill="#10151f"/><rect x="25" y="21" width="1" height="1" fill="#10151f"/><rect x="8" y="18" width="2" height="1" fill="#10151f"/><rect x="25" y="18" width="1" height="1" fill="#10151f"/><rect x="22" y="26" width="1" height="1" fill="#10151f"/><rect x="25" y="26" width="1" height="1" fill="#10151f"/><rect x="23" y="27" width="2" height="1" fill="#10151f"/><rect x="2" y="14" width="1" height="1" fill="#10151f"/><rect x="25" y="14" width="1" height="1" fill="#10151f"/><rect x="22" y="1" width="1" height="1" fill="#10151f"/><rect x="25" y="1" width="1" height="1" fill="#10151f"/><rect x="23" y="0" width="2" height="1" fill="#10151f"/><rect x="2" y="16" width="1" height="1" fill="#10151f"/><rect x="25" y="16" width="1" height="1" fill="#10151f"/><rect x="18" y="4" width="2" height="1" fill="#10151f"/><rect x="25" y="4" width="1" height="1" fill="#10151f"/><rect x="2" y="11" width="1" height="1" fill="#10151f"/><rect x="25" y="11" width="1" height="1" fill="#10151f"/><rect x="9" y="19" width="1" height="1" fill="#10151f"/><rect x="25" y="19" width="1" height="1" fill="#10151f"/><rect x="2" y="13" width="1" height="1" fill="#10151f"/><rect x="25" y="13" width="1" height="1" fill="#10151f"/><rect x="2" y="15" width="1" height="1" fill="#10151f"/><rect x="25" y="15" width="1" height="1" fill="#10151f"/><rect x="22" y="2" width="1" height="1" fill="#10151f"/><rect x="25" y="2" width="1" height="1" fill="#10151f"/><rect x="9" y="22" width="1" height="1" fill="#10151f"/><rect x="13" y="22" width="1" height="1" fill="#10151f"/><rect x="16" y="22" width="2" height="1" fill="#10151f"/><rect x="25" y="22" width="1" height="1" fill="#10151f"/><rect x="2" y="12" width="1" height="1" fill="#10151f"/><rect x="25" y="12" width="1" height="1" fill="#10151f"/><rect x="9" y="20" width="1" height="1" fill="#10151f"/><rect x="13" y="20" width="1" height="1" fill="#10151f"/><rect x="25" y="20" width="1" height="1" fill="#10151f"/><rect x="20" y="3" width="2" height="1" fill="#10151f"/><rect x="25" y="3" width="1" height="1" fill="#10151f"/><rect x="3" y="11" width="4" height="1" fill="#8a93a3"/><rect x="7" y="11" width="3" height="1" fill="#ff8166"/><rect x="10" y="11" width="3" height="1" fill="#e8332b"/><rect x="13" y="11" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="11" width="8" height="1" fill="#e8332b"/><rect x="23" y="11" width="1" height="1" fill="#d9dde3"/><rect x="24" y="11" width="1" height="1" fill="#ffffff"/><rect x="3" y="12" width="4" height="1" fill="#4b5260"/><rect x="7" y="12" width="1" height="1" fill="#ff8166"/><rect x="8" y="12" width="5" height="1" fill="#e8332b"/><rect x="13" y="12" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="12" width="8" height="1" fill="#e8332b"/><rect x="23" y="12" width="1" height="1" fill="#d9dde3"/><rect x="24" y="12" width="1" height="1" fill="#ffffff"/><rect x="3" y="13" width="4" height="1" fill="#4b5260"/><rect x="7" y="13" width="6" height="1" fill="#e8332b"/><rect x="13" y="13" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="13" width="8" height="1" fill="#e8332b"/><rect x="23" y="13" width="1" height="1" fill="#d9dde3"/><rect x="24" y="13" width="1" height="1" fill="#ffffff"/><rect x="3" y="14" width="4" height="1" fill="#4b5260"/><rect x="7" y="14" width="6" height="1" fill="#e8332b"/><rect x="13" y="14" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="14" width="8" height="1" fill="#e8332b"/><rect x="23" y="14" width="1" height="1" fill="#d9dde3"/><rect x="24" y="14" width="1" height="1" fill="#c3c8d0"/><rect x="3" y="15" width="4" height="1" fill="#4b5260"/><rect x="7" y="15" width="1" height="1" fill="#a3161a"/><rect x="8" y="15" width="5" height="1" fill="#e8332b"/><rect x="13" y="15" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="15" width="8" height="1" fill="#e8332b"/><rect x="23" y="15" width="1" height="1" fill="#d9dde3"/><rect x="24" y="15" width="1" height="1" fill="#c3c8d0"/><rect x="3" y="16" width="4" height="1" fill="#4b5260"/><rect x="7" y="16" width="3" height="1" fill="#a3161a"/><rect x="10" y="16" width="3" height="1" fill="#e8332b"/><rect x="13" y="16" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="16" width="8" height="1" fill="#e8332b"/><rect x="23" y="16" width="1" height="1" fill="#d9dde3"/><rect x="24" y="16" width="1" height="1" fill="#c3c8d0"/><rect x="8" y="10" width="4" height="1" fill="#ff8166"/><rect x="12" y="10" width="1" height="1" fill="#e8332b"/><rect x="13" y="10" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="10" width="8" height="1" fill="#e8332b"/><rect x="23" y="10" width="1" height="1" fill="#d9dde3"/><rect x="24" y="10" width="1" height="1" fill="#ffffff"/><rect x="8" y="17" width="2" height="1" fill="#a3161a"/><rect x="10" y="17" width="1" height="1" fill="#4b5260"/><rect x="11" y="17" width="2" height="1" fill="#2b2f38"/><rect x="13" y="17" width="2" height="1" fill="#f6f6f6"/><rect x="15" y="17" width="8" height="1" fill="#e8332b"/><rect x="23" y="17" width="1" height="1" fill="#d9dde3"/><rect x="24" y="17" width="1" height="1" fill="#c3c8d0"/><rect x="10" y="9" width="3" height="1" fill="#ff8166"/><rect x="13" y="9" width="1" height="1" fill="#ffffff"/><rect x="14" y="9" width="1" height="1" fill="#f6f6f6"/><rect x="15" y="9" width="8" height="1" fill="#e8332b"/><rect x="23" y="9" width="1" height="1" fill="#d9dde3"/><rect x="24" y="9" width="1" height="1" fill="#ffffff"/><rect x="10" y="18" width="1" height="1" fill="#4b5260"/><rect x="11" y="18" width="2" height="1" fill="#2b2f38"/><rect x="13" y="18" width="1" height="1" fill="#ffd93d"/><rect x="14" y="18" width="1" height="1" fill="#f6f6f6"/><rect x="15" y="18" width="8" height="1" fill="#e8332b"/><rect x="23" y="18" width="1" height="1" fill="#d9dde3"/><rect x="24" y="18" width="1" height="1" fill="#c3c8d0"/><rect x="12" y="8" width="1" height="1" fill="#ff8166"/><rect x="13" y="8" width="2" height="1" fill="#ffffff"/><rect x="15" y="8" width="1" height="1" fill="#ff8166"/><rect x="16" y="8" width="7" height="1" fill="#e8332b"/><rect x="23" y="8" width="1" height="1" fill="#d9dde3"/><rect x="24" y="8" width="1" height="1" fill="#ffffff"/><rect x="10" y="19" width="1" height="1" fill="#4b5260"/><rect x="11" y="19" width="2" height="1" fill="#2b2f38"/><rect x="13" y="19" width="1" height="1" fill="#ffd93d"/><rect x="14" y="19" width="1" height="1" fill="#f6f6f6"/><rect x="15" y="19" width="1" height="1" fill="#a3161a"/><rect x="16" y="19" width="7" height="1" fill="#e8332b"/><rect x="23" y="19" width="1" height="1" fill="#d9dde3"/><rect x="24" y="19" width="1" height="1" fill="#c3c8d0"/><rect x="14" y="7" width="1" height="1" fill="#ffffff"/><rect x="15" y="7" width="3" height="1" fill="#ff8166"/><rect x="18" y="7" width="5" height="1" fill="#e8332b"/><rect x="23" y="7" width="1" height="1" fill="#d9dde3"/><rect x="24" y="7" width="1" height="1" fill="#ffffff"/><rect x="10" y="20" width="1" height="1" fill="#4b5260"/><rect x="11" y="20" width="2" height="1" fill="#2b2f38"/><rect x="14" y="20" width="1" height="1" fill="#f6f6f6"/><rect x="15" y="20" width="3" height="1" fill="#a3161a"/><rect x="18" y="20" width="5" height="1" fill="#e8332b"/><rect x="23" y="20" width="1" height="1" fill="#d9dde3"/><rect x="24" y="20" width="1" height="1" fill="#c3c8d0"/><rect x="16" y="6" width="4" height="1" fill="#ff8166"/><rect x="20" y="6" width="3" height="1" fill="#e8332b"/><rect x="23" y="6" width="1" height="1" fill="#d9dde3"/><rect x="24" y="6" width="1" height="1" fill="#ffffff"/><rect x="10" y="21" width="1" height="1" fill="#4b5260"/><rect x="11" y="21" width="2" height="1" fill="#2b2f38"/><rect x="16" y="21" width="4" height="1" fill="#a3161a"/><rect x="20" y="21" width="3" height="1" fill="#e8332b"/><rect x="23" y="21" width="1" height="1" fill="#d9dde3"/><rect x="24" y="21" width="1" height="1" fill="#c3c8d0"/><rect x="18" y="5" width="4" height="1" fill="#ff8166"/><rect x="22" y="5" width="1" height="1" fill="#e8332b"/><rect x="23" y="5" width="1" height="1" fill="#d9dde3"/><rect x="24" y="5" width="1" height="1" fill="#ffffff"/><rect x="10" y="22" width="1" height="1" fill="#4b5260"/><rect x="11" y="22" width="2" height="1" fill="#2b2f38"/><rect x="18" y="22" width="4" height="1" fill="#a3161a"/><rect x="22" y="22" width="1" height="1" fill="#e8332b"/><rect x="23" y="22" width="1" height="1" fill="#d9dde3"/><rect x="24" y="22" width="1" height="1" fill="#c3c8d0"/><rect x="20" y="4" width="3" height="1" fill="#ff8166"/><rect x="23" y="4" width="1" height="1" fill="#d9dde3"/><rect x="24" y="4" width="1" height="1" fill="#ffffff"/><rect x="10" y="23" width="1" height="1" fill="#4b5260"/><rect x="11" y="23" width="2" height="1" fill="#2b2f38"/><rect x="20" y="23" width="3" height="1" fill="#a3161a"/><rect x="23" y="23" width="1" height="1" fill="#d9dde3"/><rect x="24" y="23" width="1" height="1" fill="#c3c8d0"/><rect x="22" y="3" width="1" height="1" fill="#ff8166"/><rect x="23" y="3" width="1" height="1" fill="#d9dde3"/><rect x="24" y="3" width="1" height="1" fill="#ffffff"/><rect x="10" y="24" width="1" height="1" fill="#4b5260"/><rect x="11" y="24" width="2" height="1" fill="#2b2f38"/><rect x="22" y="24" width="1" height="1" fill="#a3161a"/><rect x="23" y="24" width="1" height="1" fill="#d9dde3"/><rect x="24" y="24" width="1" height="1" fill="#c3c8d0"/><rect x="23" y="1" width="1" height="1" fill="#d9dde3"/><rect x="24" y="1" width="1" height="1" fill="#ffffff"/><rect x="23" y="2" width="1" height="1" fill="#d9dde3"/><rect x="24" y="2" width="1" height="1" fill="#ffffff"/><rect x="23" y="25" width="1" height="1" fill="#d9dde3"/><rect x="24" y="25" width="1" height="1" fill="#c3c8d0"/><rect x="23" y="26" width="1" height="1" fill="#d9dde3"/><rect x="24" y="26" width="1" height="1" fill="#c3c8d0"/></g><g class="ai-wave"><rect x="27" y="12" width="2" height="1" fill="#ffd93d"/><rect x="31" y="12" width="1" height="1" fill="#ffd93d"/><rect x="34" y="12" width="1" height="1" fill="#ff8a1f"/><rect x="27" y="16" width="2" height="1" fill="#ffd93d"/><rect x="31" y="16" width="1" height="1" fill="#ffd93d"/><rect x="34" y="16" width="1" height="1" fill="#ff8a1f"/><rect x="28" y="15" width="1" height="1" fill="#ffd93d"/><rect x="31" y="15" width="1" height="1" fill="#ffd93d"/><rect x="34" y="15" width="1" height="1" fill="#ff8a1f"/><rect x="27" y="11" width="1" height="1" fill="#ffd93d"/><rect x="30" y="11" width="2" height="1" fill="#ffd93d"/><rect x="34" y="11" width="1" height="1" fill="#ff8a1f"/><rect x="28" y="14" width="1" height="1" fill="#ffd93d"/><rect x="31" y="14" width="1" height="1" fill="#ffd93d"/><rect x="34" y="14" width="1" height="1" fill="#ff8a1f"/><rect x="27" y="17" width="1" height="1" fill="#ffd93d"/><rect x="30" y="17" width="2" height="1" fill="#ffd93d"/><rect x="34" y="17" width="1" height="1" fill="#ff8a1f"/><rect x="28" y="13" width="1" height="1" fill="#ffd93d"/><rect x="31" y="13" width="1" height="1" fill="#ffd93d"/><rect x="34" y="13" width="1" height="1" fill="#ff8a1f"/><rect x="30" y="18" width="1" height="1" fill="#ffd93d"/><rect x="33" y="18" width="2" height="1" fill="#ff8a1f"/><rect x="28" y="8" width="2" height="1" fill="#ffd93d"/><rect x="32" y="8" width="2" height="1" fill="#ff8a1f"/><rect x="29" y="19" width="2" height="1" fill="#ffd93d"/><rect x="33" y="19" width="1" height="1" fill="#ff8a1f"/><rect x="28" y="20" width="2" height="1" fill="#ffd93d"/><rect x="32" y="20" width="2" height="1" fill="#ff8a1f"/><rect x="29" y="9" width="2" height="1" fill="#ffd93d"/><rect x="33" y="9" width="1" height="1" fill="#ff8a1f"/><rect x="30" y="10" width="1" height="1" fill="#ffd93d"/><rect x="33" y="10" width="2" height="1" fill="#ff8a1f"/><rect x="31" y="6" width="2" height="1" fill="#ff8a1f"/><rect x="32" y="21" width="1" height="1" fill="#ff8a1f"/><rect x="31" y="22" width="2" height="1" fill="#ff8a1f"/><rect x="30" y="5" width="2" height="1" fill="#ff8a1f"/><rect x="30" y="23" width="2" height="1" fill="#ff8a1f"/><rect x="32" y="7" width="1" height="1" fill="#ff8a1f"/></g><g class="ai-x"><rect x="26" y="9" width="2" height="2" fill="#ff3b3b"/><rect x="32" y="9" width="2" height="2" fill="#ff3b3b"/><rect x="27" y="10" width="2" height="2" fill="#ff3b3b"/><rect x="31" y="10" width="2" height="2" fill="#ff3b3b"/><rect x="28" y="11" width="2" height="2" fill="#ff3b3b"/><rect x="30" y="11" width="2" height="2" fill="#ff3b3b"/><rect x="29" y="12" width="2" height="2" fill="#ff3b3b"/><rect x="29" y="12" width="2" height="2" fill="#ff3b3b"/><rect x="30" y="13" width="2" height="2" fill="#ff3b3b"/><rect x="28" y="13" width="2" height="2" fill="#ff3b3b"/><rect x="31" y="14" width="2" height="2" fill="#ff3b3b"/><rect x="27" y="14" width="2" height="2" fill="#ff3b3b"/><rect x="32" y="15" width="2" height="2" fill="#ff3b3b"/><rect x="26" y="15" width="2" height="2" fill="#ff3b3b"/></g></svg>';
function addMegaphone(tries=0){
 if(IS_PHONE)return; // mobilen spelar aldrig ljud
 const bar=document.querySelector('.v8-utility-bar');
 if(!bar){if(tries<40)setTimeout(()=>addMegaphone(tries+1),250);return;}
 if(bar.querySelector('.ai-mega'))return;
 const b=el('button','ai-mega',bar);b.type='button';
 const paint=()=>{const m=window.bbVoicesMuted();b.classList.toggle('muted',m);b.innerHTML='<span class="ai-mega-cap">'+(m?'RÖSTER<br>AV':'RÖSTER<br>PÅ')+'</span>'+MEGA_SVG;b.setAttribute('aria-label',m?'Röster och ramsor av':'Röster och ramsor på');b.title=m?'Röster och ramsor är avstängda. Klicka för att slå på.':'Klicka för att stänga av alla röster och ramsor.';b.setAttribute('aria-pressed',String(m));};
 b.onclick=()=>{localStorage.setItem(MUTE_KEY,window.bbVoicesMuted()?'0':'1');paint();window.dispatchEvent(new CustomEvent('bb-mute-change',{detail:{muted:window.bbVoicesMuted()}}));};
 paint();
}

// ---------- Priser: galan ----------
function swapNavButton(tries=0){
 const b=[...document.querySelectorAll('.arcade-nav button')].find(x=>x.textContent.trim()==='Turneringar');
 if(!b){if(tries<40)setTimeout(()=>swapNavButton(tries+1),250);return;}
 b.textContent="Ballon d'Baby";b.onclick=()=>go('gala');
}
// Marlin 2026-12-25: bara en gala som AI:n har skrivit sparas, och den skrivs sedan aldrig om. Reservmanuset sparas inte.
const savedGala=y=>{const g=state.aiGalaScenes?.[String(y)];return g?.live&&g.lines?.length?g:null;};
function saveGala(sc){
 if(!sc.live||!/^\d{4}$/.test(String(sc.year)))return false;
 if(!savedGala(sc.year))state.aiGalaScenes={...(state.aiGalaScenes||{}),[String(sc.year)]:{at:Date.now(),live:true,totals:sc.totals,lines:sc.lines.map(({audio,...l})=>l)}};
 return true;
}
// AI:n kostar och får bara köras av admin under en pågående spelkväll (servern kontrollerar samma sak).
const galaNight=()=>isAdmin()&&!window.bbTestMode?.()&&!!activeE()&&!activeE().closed;
const galaJobs={};
function writeGala(y){
 return galaJobs[y]=galaJobs[y]||(async()=>{
  const g=makeGala(y);if(!g)return;const facts=g.facts;delete g.facts;
  const lines=await galaLive(g,facts);
  if(lines&&!savedGala(y)){g.lines=lines;g.live=true;saveGala(g);save();}
 })().catch(e=>console.warn('AI-scener: galan '+y,e)).finally(()=>{delete galaJobs[y];});
}
// Avslöjade galor som AI:n inte har skrivit än skrivs i bakgrunden när en spelkväll startar.
async function writeMissingGalas(){
 for(let y=new Date().getFullYear();y>=2025;y--)if(galaNight()&&galaRevealed(y)&&!savedGala(y)&&yearTotals(String(y)))await writeGala(y);
}
async function replayGala(y){
 if(!savedGala(y)&&(galaJobs[y]||galaNight())){const done=loadingCard({type:'gala'});try{await writeGala(y);}finally{done();}}
 const saved=savedGala(y);
 if(saved){playScene({type:'gala',year:String(y),lines:JSON.parse(JSON.stringify(saved.lines))});return;}
 const g=makeGala(y);if(!g)return;delete g.facts;playScene(g);
}
// Marlin 2026-12-25: vet ni att året är färdigspelat kan admin visa galan i förväg. Då stängs året.
// Undantag från regeln att AI bara körs under en spelkväll: servern tillåter det bara för en gala som inte har visats.
const canGoEarly=y=>isAdmin()&&!window.bbTestMode?.()&&!galaRevealed(y);
function askEarlyGala(y){
 if(!canGoEarly(y))return;
 if(activeE())return notify('Avsluta spelkvällen först, så att alla mål kommer med i galan.');
 modal('🏆 Avsluta året och starta galan '+y+'?',`<p><b>Tryck bara om ni är säkra på att ni inte spelar mer ${y}.</b></p><ul class="ai-gala-lista"><li>AI:n skriver galan med årets siffror som de är nu.</li><li>Galan spelas upp på alla skärmar som har sidan öppen.</li><li>Den sparas och går inte att göra om.</li><li>Statistiken för ${y} slutar vara hemlig.</li><li>Galan visas inte igen vid första spelkvällen ${y+1}.</li></ul><div class="row" style="margin-top:16px"><button class="btn gold" id="aiGalaYes">🏆 Ja, starta galan ${y}</button><button class="btn" id="aiGalaNo">Nej, vänta</button></div>`);
 document.getElementById('aiGalaNo').onclick=()=>closeModal();
 document.getElementById('aiGalaYes').onclick=()=>{closeModal();startEarlyGala(y);};
}
let earlyRunning=false;
async function startEarlyGala(y){
 if(earlyRunning||!canGoEarly(y)||activeE())return;
 const g=makeGala(y);if(!g)return;
 earlyRunning=true;const facts=g.facts;delete g.facts;const done=loadingCard(g);let lines=null;
 try{lines=await galaLive(g,facts,{early:true});}finally{done();earlyRunning=false;}
 // Utan AI händer ingenting: inget visas, inget sparas och året är fortfarande hemligt.
 if(!lines)return notify(lastLiveReason.startsWith('early_limit')?'Galan har redan försökt skrivas många gånger. Den visas i stället när nästa spelkväll startar.':'AI:n kunde inte skriva galan ('+(lastLiveReason||'okänt fel')+'). Inget har visats eller sparats, så du kan försöka igen.');
 if(!canGoEarly(y))return;
 g.lines=lines;g.live=true;saveGala(g);
 state.aiGalaShown={...(state.aiGalaShown||{}),[String(y)]:Date.now()};
 sendScene(g);
}
function galaRevealed(y){
 if(state.aiGalaShown?.[String(y)])return true;
 return (state.evenings||[]).some(e=>Number(String(e.date).slice(0,4))>y);
}
window.bbGalaRevealed=galaRevealed; // Statistik döljer året tills galan har visats
// Provgalan i testläget har påhittade siffror så att inga riktiga vinnare avslöjas i förväg.
function makeGalaDemo(){
 const r=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
 const s=[0,1,2].map(()=>[r(60,160),r(60,160),r(0,3)]);
 return{type:'gala',year:'TEST',lines:L.galaLines('TEST',L.galaAwards(s))};
}
const UNIT={fairplay:n=>n===1?'rött kort':'röda kort',assists:()=>'assist',goals:()=>'mål',main:()=>'poäng'};
const PRIZE={fairplay:'Fair Play-pris',assists:'Assistkung',goals:'Målkung',main:"Ballon d'Baby"};
// Scenen med alla tre. Utan awards är de skuggor, och då finns inget om vinnarna på sidan.
function galaStage(awards){
 const stage=el('div','gs-stage'+(awards?'':' hemlig'));
 for(const i of [1,0,2]){
  const mine=awards?[...awards].reverse().filter(a=>a.winners.includes(i)):[];
  const who=el('div','gs-who',stage);who.style.setProperty('--accent',COLOR[i]);
  const pose=!awards?'haller':mine.some(a=>a.key==='main')?'jublar':mine.length?'haller':'tar';
  const art=el('div','gs-art',who),img=el('img','',art);img.src='/ai/gala/'+SLUG[i]+'-'+pose+'.webp';img.alt='';
  // En boll i händerna och resten på golvet, en per pris (Marlin 2026-12-25).
  mine.slice(1).forEach((_,n)=>{const b=el('img','gs-floor',art);b.src='/ai/gala/pris-golv.webp';b.alt='';b.style.setProperty('--n',n);});
  if(!awards)el('b','bb-px',art).textContent='?';
  const text=el('div','gs-text',who);el('h3','bb-px',text).textContent=N[i];
  if(!awards){el('p','gs-none',text).textContent='Hemligt';continue;}
  const list=el('ul','',text);
  for(const a of mine){
   const li=el('li',a.key==='main'?'main':'',list),others=a.winners.filter(w=>w!==i).map(w=>N[w]);
   el('b','',li).textContent=(a.key==='main'?'🏆 ':'')+PRIZE[a.key];
   el('span','',li).textContent=a.value+' '+UNIT[a.key](a.value)+(others.length?', delat med '+others.join(' och '):'');
  }
  if(!mine.length){list.remove();el('p','gs-none',text).textContent='Inget pris i år';}
 }
 return stage;
}
function galaSection(){
 const box=el('div','gs');
 const years=[];for(let y=new Date().getFullYear();y>=2025;y--)if(yearTotals(String(y)))years.push(y);
 for(const y of years){
  const card=el('section','history-card gs-year',box),head=el('header','',card);
  el('h2','bb-px',head).textContent=y;
  const note=t=>{el('p','muted',card).textContent=t;};
  const row=()=>el('div','gs-buttons',card);
  if(!galaRevealed(y)){
   el('span','',head).textContent='🤫 Vinnarna är hemliga till galan';
   card.append(galaStage());
   note(`Galan visas när första spelkvällen ${y+1} startar. Då öppnas också återblicken Året ${y}.`);
   if(canGoEarly(y)){note(`Spelar ni inte mer ${y}? Då kan du avsluta året och starta galan redan nu.`);const b=el('button','btn gold ai-gala-early',row());b.textContent='🏆 Avsluta året och starta galan '+y;b.onclick=()=>askEarlyGala(y);}
   continue;}
  // Efter galan ligger vinnarna bakom en pil, så att den som missade galan kan se den först (Marlin 2026-12-25).
  const ready=savedGala(y),label=el('span','',head),place=el('div','',card);let shown=false;
  const show=el('button','gs-show bb-px',card);show.type='button';show.onclick=()=>{shown=!shown;draw();};
  const draw=()=>{
   place.replaceChildren();show.setAttribute('aria-expanded',String(shown));show.textContent=shown?'▲ Dölj vinnarna':'▼ Visa vinnarna';label.textContent=shown?'Årets pristagare':'Har du inte sett galan? Se den först!';
   if(!shown){place.append(galaStage());return;}
   const a=window.bbAiYearAwards(y);place.append(galaStage(a.awards));
   const more=el('details','gs-more',place);el('summary','',more).textContent='Visa alla siffror';
   const tb=el('table','table',more);tb.innerHTML='<tr><th>Spelare</th><th>Mål</th><th>Assist</th><th>Poäng</th><th>Rött</th></tr>';
   [0,1,2].sort((x,z)=>(a.s[z][0]+a.s[z][1])-(a.s[x][0]+a.s[x][1])).forEach(i=>{const r=el('tr','',tb);[N[i],a.s[i][0],a.s[i][1],a.s[i][0]+a.s[i][1],a.s[i][2]].forEach(v=>{el('td','',r).textContent=v;});});
  };
  draw();
  const r=row(),btn=el('button','btn gold',r);btn.textContent=(ready?'▶ Spela upp galan ':'▶ Se provversionen av galan ')+y;btn.onclick=()=>replayGala(y);
  if(window.BB_ARET?.ready(y)){const b=el('button','btn green',r);b.textContent='▶ Spela upp Året '+y;b.onclick=()=>window.BB_ARET.open(y);}
  if(!ready)note('✍️ Provversion. AI:n skriver den riktiga galan under nästa spelkväll. Sedan är den sparad och alltid likadan.');
 }
 if(!years.length)el('p','',box).textContent='Ingen statistik ännu.';
 return box;
}

// ---------- Testläget: alla scener med färdiga repliker (Marlin 2026-12-25) ----------
// Bara på den här skärmen. Replikerna kommer från ai-lines.js, så AI och röster anropas aldrig.
// Admin når dem i testläget. August och Jonatan når dem när de är inloggade (Marlin 2026-12-27), utan testrad i
// databasen och utan rätt att spara. Galan och den hemliga scenen finns bara för admin.
const playerRole=()=>{try{return role?.player||null}catch{return null}};
const canTest=()=>!!window.bbTestMode?.()||!!playerRole();
// Underlaget är en slumpad gammal match, så att det blir olika varje gång.
function demoMatch(){
 const all=(state.evenings||[]).flatMap(e=>(e.tournaments||[]).flatMap(t=>(t.matches||[]).filter(m=>m.finished).map(m=>({e,m,t}))));
 if(all.length)return rnd(all);
 const fm={id:'demo',phase:'Gruppspel',opponent:'Real Madrid',oppGoals:2,finished:true,s:[[2,1,0],[1,0,0],[1,2,0]],goalLog:[0,2,0,1],assistLog:[2,0,2,null]};
 const t={type:'Champions League',team:'Napoli',matches:[fm,{...fm,id:'demo2',oppGoals:1,s:[[1,0,0],[2,1,0],[0,1,0]],goalLog:[1,0,1],assistLog:[2,1,null]}]};
 return{e:{tournaments:[t]},m:fm,t};
}
const TEST_SCENES=[
 ['🎤 Olof Pund-intervjun',d=>makeInterview(d.m,d.e)],
 ['🗞️ Presskonferensen',d=>makePress({phase:rnd(PLAYOFF)},d.t,d.e)],
 ['📺 Studion inför finalen',d=>makeStudio(d.t,{opponent:d.m.opponent})],
 ['🎧 Podden efter vinst',d=>makePodcast({...d.t,outcome:'winner',won:true})],
 ['🎧 Podden efter förlust',d=>makePodcast({...d.t,outcome:'loser',won:false})]
];
function playTest(make){
 if(!canTest()||current||window.BB_LYFT?.busy())return;
 const sc=make(demoMatch());delete sc.facts;
 document.activeElement?.blur(); // annars trycker mellanslag på knappen igen under scenen
 introSong(sc.type,false);playScene(sc);
}
function testScenes(){
 const grid=el('div','ai-test-grid');
 for(const [label,make] of TEST_SCENES)grid.append(settingButton(label,()=>playTest(make)));
 for(const [label,cup] of [['🏆 Pokallyftet (Champions League)','cl'],['🏆 Pokallyftet (VM)','vm']])grid.append(settingButton(label,()=>{if(!canTest()||current)return;document.activeElement?.blur();window.BB_LYFT.test(cup);}));
 if(isAdmin())grid.append(settingButton("🏆 Ballon d'Baby-galan",()=>playTest(()=>makeGalaDemo())));
 grid.append(settingButton('📣 Ramsa',()=>showChant(rnd(L.chantKeys()))));
 // De sällsynta firandena ska vara en överraskning för August och Jonatan.
 if(isAdmin())grid.append(settingButton('🤐 Nog med målljud',()=>{if(canTest()&&!current)window.BB_NOG.play(window.BB_NOG.script(rnd([0,1,2])).nog);}));
 if(isAdmin())grid.append(settingButton('🤫 Hemliga firanden',()=>{if(!canTest()||current||!confirm('De här firandena är hemliga. Är du ensam vid skärmen?'))return;window.BB_LYFT.test('cl',window.BB_LYFT.EGG_NAMES);}));
 // Befordringsmötet är hemligt för August och Jonatan (Marlin), så knappen avslöjar inget och kräver admin.
 if(isAdmin())grid.append(settingButton('🤫 Hemlig scen',()=>{
  if(!confirm('Den här scenen är hemlig. Är du ensam vid skärmen?'))return;
  playTest(d=>{const pr={proposal:makeProposal(),status:'pending'};pr.text=proposalText(pr.proposal);return{...makeMeeting(pr,d.e),preview:true};});
 }));
 return grid;
}

// Vakternas rop och streakerns fniss (paskagg.js) spelas in en enda gång var. Hemligt för August och Jonatan,
// så kortet säger inget, och det försvinner när båda finns.
let secretSounds=false;
async function secretSound(){
 if(secretSounds||window.bbTestMode?.())return;
 const d=await apiVoice({action:'agg_ljud_status'});if(d.have&&d.fniss)secretSounds=true;
 if(d.error||secretSounds||document.querySelector('.bb-hemligt-ljud'))return;
 const parts=[settingNote('Varje ljud spelas in en gång. Sedan är det gratis.')];
 for(const [ljud,name] of [['rop','ljud 1'],['fniss','ljud 2']]){
  if(ljud==='rop'?d.have:d.fniss)continue;
  const note=settingNote(''),grid=el('div','ai-test-grid');
  const go=settingButton('🤫 Spela in hemligt '+name,async()=>{
   if(!confirm('Ljudet är hemligt. Är du ensam vid skärmen?'))return;
   go.disabled=true;grid.replaceChildren();note.textContent='Gör tre förslag. Det kan ta ett par minuter …';
   const r=ljud==='rop'?await apiVoice({action:'agg_ljud_roster'},60000):{gids:[1,2,3]};
   const takes=[];for(const gid of r.gids||[])takes.push(await apiVoice({action:'agg_ljud_prov',ljud,gid},60000)); // en i taget, så att det bara behövs en ledig röstplats
   const ok=takes.filter(t=>t.audio),bad=[r,...takes].find(t=>t.error);go.disabled=false;
   note.textContent=ok.length?'Lyssna, och välj sedan det du vill ha.':'Det gick inte: '+(bad?.detail||bad?.error||'inget ljud kom')+'. Prova igen.';
   const save=async list=>{let s={};for(const t of list){s=await apiVoice({action:'agg_ljud_spara',ljud,audio:t.audio});if(!s.have&&!s.saved)break;}
    if(s.have){grid.remove();go.remove();note.textContent='Klart! Hemligt '+name+' är sparat.';}else note.textContent=s.saved?s.saved+' av 3 är sparade. Spela in igen för att få fler.':'Det gick inte att spara: '+(s.detail||s.error)+'. Prova igen.';};
   ok.forEach((t,i)=>{let au;grid.append(settingButton('▶ Lyssna på '+(i+1),()=>{au?.pause();au=new Audio(t.audio);au.play().catch(()=>{});}));if(ljud==='rop')grid.append(settingButton('Använd '+(i+1),()=>save([t]),'btn gold'));});
   if(ljud==='fniss'&&ok.length)grid.append(settingButton('Använd alla '+ok.length,()=>save(ok),'btn gold')); // de turas om
  });
  parts.push(go,note,grid);
 }
 settingCard('ai','🤫 Hemliga ljud',...parts)?.classList.add('bb-hemligt-ljud');
}

// ---------- Röster för Glenn och Holmgren ----------
// Admin (den som registrerar målen) beställer uppläsningen av varje kommentar och skickar länkarna
// som en egen händelse. Händelsen bär med sig målet, så en skärm som missat målet visar det först.
const COMMENT_KINDS=['goal','red','quote'];
const voiced=new Set(),shownLive=new Set();
let commentPlaying=null,commentTurn=0;
function commentLines(text){
 return String(text||'').split('\n').map(r=>r.trim()).map(r=>{const m=r.match(/^(HOLMGREN|GLENN):\s*(.+)$/);return m?{who:m[1]==='GLENN'?'glenn':'holmgren',text:m[2]}:null;}).filter(Boolean).slice(0,4);
}
async function apiVoice(body,timeout=45000){
 if(window.bbTestMode?.()&&!/status$/.test(body.action))return{error:true,detail:'testläge'}; // statusfrågor är gratis
 try{if(typeof writeQueue!=='undefined')await writeQueue.catch(()=>{});}catch{} // servern läser spelkvällen ur databasen
 const auth=authHeadersAI();if(!auth)return{error:true,detail:'Logga in som admin eller skriv in testkoden först'};
 const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),timeout);
 try{const r=await fetch('/api/ai-voice',{method:'POST',signal:ctl.signal,cache:'no-store',headers:{'Content-Type':'application/json',...auth},body:JSON.stringify(body)});return r.ok?await r.json():{error:true,detail:'HTTP '+r.status};}
 catch(e){return{error:true,detail:e?.name==='AbortError'?'tog för lång tid':'nätverk'};}
 finally{clearTimeout(t);}
}
// Används av breaking-news-bridge.js, så att nyhetsrösten inte pratar i mun på kommentatorerna eller kören.
window.bbVoiceDesk={
 busy:()=>!window.bbVoicesMuted()&&!!(commentPlaying||held||GS?.playing()||chantsWaiting||chantOn), // nyheten kommer sist
 duckChant:()=>{if(chantAudio&&!chantAudio.paused)chantAudio.volume=CHANT_DUCK;},
 askForSound
};
// Nya repliker före Breaking News (Marlin 2026-12-28) spelas in av sig själva, en gång var, av admin under en spelkväll.
// Servern spelar aldrig in en replik som redan finns. Vid fel görs ett nytt försök senare, högst tre gånger.
let introTries=0,introBusy=false;
async function recordNewsIntros(){
 const lines=window.BB_NEWS_INTRO?.LINES,night=()=>{try{const e=activeE();return isAdmin()&&!window.bbTestMode?.()&&!!e&&!e.closed;}catch{return false;}};
 if(introBusy||introTries>=3||!lines||!night())return;
 introBusy=true;
 try{
  const st=await apiVoice({action:'news_intro_status'});if(!Array.isArray(st.have)){introTries++;return;}
  const left=lines.filter(l=>!st.have.includes(l.key)).sort(()=>Math.random()-.5); // olika ordning om två skärmar är admin
  for(const l of left){
   while(held||commentPlaying)await new Promise(r=>setTimeout(r,1000)); // målkommentaren går före
   if(!night())return;
   const r=await apiVoice({action:'news_intro_make',key:l.key});
   if(!r.ok){introTries++;console.warn('Nyhetsröst:',r.detail||r.reason);return;}
   await new Promise(r=>setTimeout(r,2000));
  }
  introTries=3; // klart
 }finally{introBusy=false;}
}
setInterval(recordNewsIntros,30000);
async function playComment(parts){
 if(window.bbVoicesMuted()||current||!parts?.length)return;
 const turn=++commentTurn;while(GS?.playing())await GS.done(); // målljudet hörs klart först
 if(turn!==commentTurn||window.bbVoicesMuted()||current)return;
 window.bbStopNewsIntro?.(); // en ny målkommentar går före nyhetsrösten, tidningen visas direkt
 commentPlaying?.stop();
 let stopped=false,au=null;const me={stop(){stopped=true;au?.pause();}};commentPlaying=me;
 const onMute=()=>{if(window.bbVoicesMuted())me.stop();};window.addEventListener('bb-mute-change',onMute);
 window.bbVoiceDesk.duckChant(); // kören fortsätter tystare under kommentaren och höjs igen efteråt
 try{for(const p of parts){if(stopped||window.bbVoicesMuted())break;au=new Audio(p.url);window.BB_MUN?.follow(au,p.who);
  await new Promise(res=>{au.onended=au.onerror=res;au.play().catch(()=>{askForSound();res();});});}}
 finally{window.removeEventListener('bb-mute-change',onMute);if(commentPlaying===me)commentPlaying=null;}
}
// Marlin 2026-12-21: Claude skriver Glenns och Holmgrens repliker live. Bankens replik är utkast och reserv.
const COMMENT_AI_TIMEOUT=9000;
const AI_COMMENT_KINDS=['goal','red'];
function commentFacts(ev){
 const m=typeof activeM==='function'?activeM():null,e=typeof activeE==='function'?activeE():null;
 const t=(e?.tournaments||[]).find(x=>(x.matches||[]).includes(m));
 const what=ev.kind==='goal'?`HÄNDELSE: MÅL av ${N[ev.player]}${Number.isInteger(ev.assister)?' efter assist från '+N[ev.assister]:' (ingen assist)'}. Siffrorna nedan är redan uppdaterade med målet.`
  :ev.kind==='red'?`HÄNDELSE: RÖTT KORT till ${N[ev.player]}.`
  :'HÄNDELSE: en kommentar i båset (t.ex. avspark, slutsignal eller hälsning). Utkastet visar vad den gäller.';
 const ms=milestoneFacts(ev);
 return [what,matchAndNight(ev,m,e)].filter(Boolean).join('\n')+'\n\n'+factsFor('commentary',{m,t,e,extra:[m?.phase?'Matchtyp: '+m.phase+(m.opponent?' mot '+m.opponent:'')+'.':'',ms].filter(Boolean).join('\n')});
}
// Marlin 2026-12-28: Niklas sa "två assist i kväll" när det var två i matchen och tre på kvällen. Skriv ut båda för dem det gäller.
// Alltid riktiga siffror: state.hidden döljer bara kvällens totalsiffror på skärmen.
function matchAndNight(ev,m,e){
 if(!m||!e)return '';
 const night=L.sum(allMatches(e)).s,who=[...new Set([ev.player,ev.assister])].filter(p=>N[p]&&Number.isInteger(p));
 const line=v=>`${v?.[0]||0} mål, ${v?.[1]||0} assist`+(v?.[2]?`, ${v[2]} rött`:'');
 return who.map(p=>`${N[p].toUpperCase()}: i den här matchen ${line(m.s?.[p])}. I kväll (alla matcher) ${line(night[p])}.`).join('\n');
}
// Marlin 2026-12-24: Glenn och Niklas ska komma ihåg milstolpar i karriären och nämna dem lagom ofta
// (t.ex. "fyra mål kvar till 700"). Bara karriärsiffror, aldrig årets ställning (galan är hemlig).
function milestoneFacts(ev,rand=Math.random){
 try{
  if(ev?.kind!=='goal')return '';
  const {s}=careerArr();const out=[];
  const check=(label,val,step,left)=>{const next=Math.ceil((val+1)/step)*step;
   if(val>0&&val%step===0)out.push({reached:true,txt:`${label}: nådde just ${val} med det här målet – en jämn milstolpe!`});
   else if(next-val<=left)out.push({txt:`${label}: ${next-val} kvar till ${next}.`});};
  const p=ev.player,a=Number.isInteger(ev.assister)&&ev.assister!==p?ev.assister:null;
  if(Number.isInteger(p))check(N[p]+', mål i karriären',s[p][0]||0,100,5);
  if(a!==null)check(N[a]+', assist i karriären',s[a][1]||0,100,5);
  check('Laget, mål totalt i karriären',s.reduce((x,v)=>x+(v[0]||0),0),250,8);
  if(!out.length)return '';
  // lagom ofta: en milstolpe som nås nu nämns alltid, en som närmar sig ungefär var tredje gång
  if(!out.some(o=>o.reached)&&rand()>.35)return '';
  return 'MILSTOLPAR (karriären; nämn kort och naturligt om det passar, gärna med nedräkning – inte i varje replik): '+out.map(o=>o.txt).join(' ');
 }catch{return '';}
}
window.bbMilestoneFacts=milestoneFacts;window.bbCommentFacts=commentFacts;window.bbCareer=careerTotals;
async function liveComment(ev,lines){
 const sc={type:'commentary',lines:lines.map(l=>({who:l.who,text:l.text}))};
 const out=await liveLines(sc,commentFacts(ev),COMMENT_AI_TIMEOUT);
 return out&&out.every(l=>typeof l?.text==='string'&&l.text.trim())?out.map(l=>l.text.trim()):null;
}
// Marlin 2026-12-21: visa inte bankens replik först. Rutan visar "…" tills den slutliga repliken
// (AI eller bank) är klar och rösten börjar, så att text och röst kommer samtidigt.
const HOLD_MAX=14000;let held=null;
function expectsVoice(ev){
 if(!state.live||!ev?.quote||!COMMENT_KINDS.includes(ev.kind))return false;
 const aiText=AI_COMMENT_KINDS.includes(ev.kind)&&!state.aiCommentaryOff;
 return aiText||!window.bbVoicesMuted();
}
function holdQuote(ev){
 if(!expectsVoice(ev))return;
 const q=document.getElementById('quote');if(!q)return;
 if(held?.id!==ev.id){if(held)clearTimeout(held.timer);held={id:ev.id,fallback:ev.quote,timer:setTimeout(()=>releaseQuote(ev.id,null),HOLD_MAX)};}
 q.textContent='HOLMGREN: …';q.classList.add('bb-quote-wait');
}
function releaseQuote(id,text){
 if(!held||held.id!==id)return;
 clearTimeout(held.timer);const t=text||held.fallback;held=null;
 document.getElementById('quote')?.classList.remove('bb-quote-wait');
 if(t)say(t,true);
}
const quoteOf=lines=>lines.map(l=>(l.who==='glenn'?'GLENN: ':'HOLMGREN: ')+l.text).join('\n');
async function voiceComment(ev){
 if(!ev?.id||voiced.has(ev.id)||!COMMENT_KINDS.includes(ev.kind)||!ev.quote)return;voiced.add(ev.id);
 holdQuote(ev);
 let lines=commentLines(ev.quote);if(!lines.length)return;
 const latest=()=>state.lastLiveEvent?.id===ev.id&&cloudReady;
 let ref=ev;
 // Marlin 2026-12-21: bara mål och röda kort skrivs av AI. Hälsningar, avspark och slutsignal kommer från banken.
 const ai=AI_COMMENT_KINDS.includes(ev.kind)&&!state.aiCommentaryOff?await liveComment(ev,lines).catch(()=>null):null;
 if(ai&&latest()){lines=lines.map((l,i)=>({...l,text:ai[i]}));ref={...ev,quote:quoteOf(lines)};}
 let parts=[];
 if(orderVoices()&&latest()){
  const d=await apiVoice({action:'tts',lines});
  if(d.error)console.warn('Kommentatorsröst:',d.detail||d.reason);
  else parts=lines.map((l,i)=>d.audio?.[i]?{who:l.who,url:d.audio[i]}:null).filter(Boolean);
 }
 // Skicka alltid vidare (även utan röst) så att andra skärmar slutar vänta och visar repliken.
 // Skicka bara vidare om inget nyare har hänt under tiden.
 releaseQuote(ev.id,ref.quote);
 if(latest()){const a={id:Date.now()+'-voice-'+Math.random().toString(36).slice(2),at:Date.now(),kind:'commentAudio',ref,parts};state.lastLiveEvent=a;lastSeenLiveEventId=a.id;origSave?.();}
 if(parts.length)playComment(parts);
}
let origSave=null;
function installCommentatorVoices(){
 if(typeof window.save!=='function')return;
 origSave=window.save;
 window.save=function(){const r=origSave.apply(this,arguments);try{const ev=state.lastLiveEvent;if(isAdmin()&&ev&&ev.id!==foreignEventId/* den andra skärmen beställer rösten */&&COMMENT_KINDS.includes(ev.kind)&&Date.now()-ev.at<5000)voiceComment(ev);}catch(e){console.error('Kommentatorsröst:',e);}return r;};
 const show=window.showLiveEvent;
 window.showLiveEvent=function(ev){
  if(ev?.kind==='commentAudio'){
   if(ev.ref?.id&&!shownLive.has(ev.ref.id)){shownLive.add(ev.ref.id);show.call(this,ev.ref);}
   const fin=typeof ev.ref?.quote==='string'&&ev.ref.quote?ev.ref.quote:null;
   if(held?.id===ev.ref?.id)releaseQuote(ev.ref.id,fin);else if(fin)say(fin,true); // slutliga repliken (AI eller bank)
   playComment(Array.isArray(ev.parts)?ev.parts.filter(p=>typeof p?.url==='string'&&p.url.startsWith('https://')):[]);
   return;
  }
  if(ev?.id)shownLive.add(ev.id);
  const r=show.apply(this,arguments);
  try{if(ev?.id&&!(held===null&&voiced.has(ev.id)))holdQuote(ev);}catch{}
  return r;
 };
}
// Marlin 2026-12-23: testknapparna och möjligheten att lyssna på rösterna är borttagna från Inställningar
// (de kostade varje gång). Kvar: status för de låsta rösterna och av/på-knappar.
// Marlin 2026-12-24: även inspelningen av ramsor och röster före Breaking News är borta. De sparade filerna spelas som vanligt.
function voiceStatus(){
 const status=el('p','muted');status.textContent='Kollar rösterna…';
 apiVoice({action:'status'}).then(d=>{status.textContent=d.error?'Rösterna: kunde inte kollas ('+(d.detail||d.reason)+')':'Röster (låsta): '+d.voices.map(v=>v.name+' '+(v.ready?'✅ '+(v.label||'vald'):'saknas')).join(' · ');});
 return status;
}
function voicePicker(v,refresh){
 const card=el('div','ai-gala-card');const t=el('h4','',card);t.textContent=v.name;
 const row=el('div','ai-test-grid',card);const out=el('div','',card);const msg=el('p','muted',card);
 const b1=el('button','btn',row);b1.textContent='🎲 3 förslag från beskrivningen';
 const b2=el('button','btn',row);b2.textContent='📚 Sök färdiga svenska röster';
 if(!isAdmin()){b1.style.display=b2.style.display='none';}
 // Vald röst är låst (Marlin 2026-12-21). Bytet ligger bakom en egen knapp.
 const unlock=el('button','btn',row);unlock.textContent='🔓 Byt röst';unlock.style.display=isAdmin()&&v.ready?'':'none';
 if(v.ready){b1.style.display=b2.style.display='none';}
 const b3=el('button','btn',row);b3.textContent='▶ Testa vald röst';b3.disabled=!v.ready;
 const extraIn=el('input','',card);extraIn.placeholder='Frivilligt till förslagen: t.ex. "mer hes", "äldre", "gladare"';extraIn.maxLength=200;extraIn.style.cssText='width:100%;margin:6px 0';if(!isAdmin()||v.ready)extraIn.style.display='none';
 const own=el('div','ai-voice-own',card);own.style.display='none';
 const ownIn=el('input','',own);ownIn.placeholder='Klistra in länk eller röst-ID från ElevenLabs';ownIn.style.cssText='width:100%;margin:6px 0';
 const ownB=el('button','btn gold',own);ownB.textContent='✅ Använd den här rösten';
 ownB.onclick=async()=>{ownB.disabled=true;msg.textContent='Kollar rösten…';const r=await apiVoice({action:'use_voice',key:v.key,voice:ownIn.value});ownB.disabled=false;
  if(r.error){msg.textContent='Fel: '+(r.detail||r.reason||r.error);return;}msg.textContent='✅ '+v.name+' använder nu "'+r.name+'". Tryck på ▶ Testa vald röst.';b3.disabled=false;refresh();};
 unlock.onclick=()=>{if(!confirm('Vill du byta röst för '+v.name+'? Den nuvarande rösten tas bort när du väljer en ny.'))return;unlock.style.display='none';b1.style.display=b2.style.display='';extraIn.style.display='';own.style.display='';};
 if(isAdmin()&&!v.ready)own.style.display='';
 const pick=async body=>{msg.textContent='Sparar rösten…';const r=await apiVoice(body,60000);if(r.error){msg.textContent='Fel: '+(r.detail||r.reason);return;}msg.textContent='✅ Sparad!';out.innerHTML='';refresh();};
 const player=(url,label,onPick)=>{const r=el('div','ai-voice-option',out);const a=el('audio','',r);a.controls=true;a.preload='none';a.src=url;const l=el('span','',r);l.textContent=' '+label+' ';const b=el('button','btn gold',r);b.textContent='Välj';b.onclick=()=>{b.disabled=true;onPick();};};
 b1.onclick=async()=>{b1.disabled=true;out.innerHTML='';msg.textContent='Skapar tre förslag (ca 20 sekunder)…';
  const extra=extraIn.value.trim();
  const d=await apiVoice({action:'design_previews',key:v.key,extra},60000);b1.disabled=false;
  if(d.error){msg.textContent='Fel: '+(d.detail||d.reason);return;}msg.textContent='Lyssna och välj den bästa. Gillar du ingen, tryck igen för nya förslag.';
  d.previews.forEach((x,i)=>player(x.audio,'Förslag '+(i+1),()=>pick({action:'design_pick',key:v.key,gid:x.gid,label:'Förslag från beskrivning'})));};
 b2.onclick=async()=>{b2.disabled=true;out.innerHTML='';msg.textContent='Hämtar svenska röster…';
  const search=v.key==='glenn'?'göteborg':'';
  const d=await apiVoice({action:'library',search});b2.disabled=false;
  let list=d.voices||[];if(!d.error&&search&&list.length<3){const all=await apiVoice({action:'library'});if(!all.error)list=[...list,...all.voices];}
  if(d.error){msg.textContent='Fel: '+(d.detail||d.reason);return;}
  if(!list.length){msg.textContent='Hittade inga röster.';return;}
  msg.textContent='Färdiga röster som svenskar lagt upp. Lyssna och välj.';
  list.slice(0,24).forEach(x=>player(x.preview,x.name+(x.accent?' ('+x.accent+')':'')+(x.desc?' – '+x.desc:''),()=>pick({action:'library_pick',key:v.key,owner:x.owner,id:x.id,name:x.name})));};
 b3.onclick=async()=>{b3.disabled=true;msg.textContent='Läser upp…';
  const text=v.key==='glenn'?'Ja du, Holmgren. Det där var ju faktiskt en riktigt fin passning. Grabbarna börjar lära sig.':'MÅÅÅL! Vilket mål! Det här är ju helt fantastiskt, FIFA Babyboys gör det igen!';
  const d=await apiVoice({action:'tts',lines:[{who:v.key,text}]});b3.disabled=false;
  if(d.error||!d.audio?.[0]){msg.textContent='Fel: '+(d.detail||d.reason||'inget ljud');return;}msg.textContent='';const a=new Audio(d.audio[0]);a.play().catch(()=>askForSound());};
 return card;
}
// ---------- Titlar och Jonatans befordran (Marlin 2026-12-21) ----------
// Titlarna står under namnen på startsidan. 1–5 gånger per år, efter en spelkväll där Jonatan haft flest poäng,
// kallar ledningen till möte: Jonatan byter titel med Isak eller får en ny titel. August avgör med sin kaptenskod.
const DEFAULT_TITLES=['Assisterande lagkapten','Materialare','Lagkapten'];
const NEW_TITLES=['Materialchef','Chef för strumpor och skosnören','Senior materialstrateg','Biträdande assisterande lagkapten','Vice materialare med visst inflytande','Kitansvarig (utökat mandat)','Klubbens tröjtvättsambassadör','Materialare emeritus','Chief Equipment Officer','Lagkaptenens högra hand (på prov)','Ansvarig för bollpumpen','Interimistisk vice kapten','Materialare och moralisk ledare','Ledningsgruppens observatör','Kapten över bänken','Assistent till den assisterande lagkaptenen'];
const titles=()=>{const t=state.titles;return Array.isArray(t)&&t.length===3?t:DEFAULT_TITLES;};
window.BB_TITLAR=titles; // startsidan (hem.js) visar dem också
function paintTitles(){
 document.querySelectorAll('.players-v9 .pcard').forEach(card=>{const h=card.querySelector('h2');if(!h)return;const i=N.findIndex(n=>n.toUpperCase()===h.textContent.trim().toUpperCase());if(i<0)return;
  let t=card.querySelector('.pc-title');if(!t){t=el('div','pc-title');h.after(t);}if(t.textContent!==titles()[i])t.textContent=titles()[i];});
}
// Marlin 2026-12-28: befordran togs upp vid vartannat mål, för uppmaningen följde med varje gång. Nu bara på själva mötet.
function titleFacts(kind){
 const t=titles();let s=`TITLAR JUST NU (bara för att det ska bli rätt om en titel nämns; säg annars namnet): ${N.map((n,i)=>n+' – '+t[i]).join(', ')}.`;
 if(kind!=='meeting')return s;
 const h=(state.titleHistory||[]).slice(-3);
 if(h.length)s+='\nSenaste befordringsmöten: '+h.map(x=>`${x.date}: förslag "${x.text}" → ${x.approved?'GODKÄNT av August':'AVSLAGET av August'}`).join('; ')+'.';
 s+='\nBefordringsfrågan: Jonatan vill befordras. Låt det kännas som att det nästan kan hända.';
 return s;
}
async function pinHash(pin){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('bb-captain:'+pin));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function proposalText(pr){return pr.type==='swap'?`Jonatan och Isak byter titel: Jonatan blir ${pr.to[1]}, Isak blir ${pr.to[0]}.`:`Jonatan får den nya titeln "${pr.to[1]}".`;}
// Marlin 2026-12-24: 30 % titelbyte med Isak, 70 % ny titel till Jonatan.
function makeProposal(){
 const t=[...titles()];
 if(t[0]!==t[1]&&Math.random()<.3){const to=[...t];to[0]=t[1];to[1]=t[0];return{type:'swap',to};}
 const to=[...t];to[1]=rnd(NEW_TITLES.filter(x=>!t.includes(x)));return{type:'title',to};
}
function makeMeeting(pr,e){
 const sc=e?L.sum(allMatches(e)).s:[[0,0,0],[0,0,0],[0,0,0]];const pts=i=>(sc[i][0]||0)+(sc[i][1]||0);const t=titles();
 const swap=pr.proposal.type==='swap',nt=pr.proposal.to[1];
 const lines=[
  {who:1,text:swap?`${pts(1)} poäng ikväll. ${pts(1)}! Det är dags. Isak och jag byter titel, det är bara rättvist. Jag har burit tröjorna länge nog.`:`${pts(1)} poäng ikväll och fortfarande ${t[1].toLowerCase()}. Jag kräver titeln "${nt}". Det är det minsta ni kan göra.`},
  {who:0,text:swap?`Jag har fullt förtroende för kaptenen. Men låt oss inte förhasta oss. Jonatan gör ett fantastiskt jobb som ${t[1].toLowerCase()}. Varför förändra något som fungerar?`:`Jag stöttar Jonatans utveckling, så länge det inte påverkar min titel. Därför föreslår jag en utredning. En lång.`},
  {who:2,text:`Det är jag som är kapten. Vi gör en helhetsbedömning. Det här är inte en demokrati, så jag fattar beslutet nu.`}
 ];
 return{type:'meeting',promo:pr,lines,facts:e?factsFor('meeting',{e,extra:`BEFORDRINGSMÖTE efter kvällen. Förslaget: ${pr.text} Jonatan argumenterar för (med kvällens siffror), Isak är diplomatisk men vill skydda sin egen position${swap?' (vid ett byte förlorar han sin titel!)':''}, August avslutar som sträng ordförande och säger att han nu fattar beslutet – men avslöja INTE vad han bestämmer.`}):null};
}
function maybePromotion(e){
 if(!isAdmin()||!e)return;
 const sc=L.sum(allMatches(e)).s.map(v=>(v[0]||0)+(v[1]||0));if(!(sc[1]>sc[0]&&sc[1]>sc[2]))return;
 const year=String(e.date||new Date().toISOString()).slice(0,4);state.promoMeetings=state.promoMeetings||{};const n=state.promoMeetings[year]||0;if(n>=5)return;
 const month=Number(String(e.date||'').slice(5,7))||new Date().getMonth()+1;
 const chance=n===0&&month>=11?1:.5;if(Math.random()>=chance)return;
 state.promoMeetings[year]=n+1;
 const pr={id:Date.now()+'-promo',date:String(e.date||'').slice(0,10),year,proposal:makeProposal(),status:'pending'};pr.text=proposalText(pr.proposal);
 state.promo=pr;
 setTimeout(()=>broadcast(makeMeeting(pr,e)),1200); // scenen först, sedan beslutsrutan
}
function showPromo(pr,preview=false){
 document.querySelector('.ai-promo')?.remove();
 const ov=el('div','ai-promo',document.body);const box=el('div','ai-promo-box',ov);
 const h=el('h2','',box);h.textContent='📋 LEDNINGEN KALLAR TILL KRISMÖTE';
 const p1=el('p','',box);p1.textContent='Efter kvällens insats kräver Jonatan en befordran. Förslaget på bordet:';
 const pp=el('p','ai-promo-prop',box);pp.textContent=pr.text||proposalText(pr.proposal);
 const msg=el('p','ai-promo-msg',box);
 if(pr.status&&pr.status!=='pending'){msg.textContent=pr.status==='approved'?'✅ Kaptenen har GODKÄNT förslaget!':'❌ Kaptenen har AVSLAGIT förslaget. Jonatan går och lägger sig.';const c=el('button','btn',box);c.textContent='Stäng';c.onclick=()=>ov.remove();return;}
 if(!isAdmin()&&!preview){msg.textContent='Väntar på kaptenens beslut…';const c=el('button','btn',box);c.textContent='Stäng';c.onclick=()=>ov.remove();return;}
 const needNew=!preview&&!state.captainPinHash;
 const lab=el('p','',box);lab.textContent=preview?'Test: skriv vilka 4–8 siffror som helst. Inget sparas.':needNew?'August: välj en hemlig kaptenskod (4–8 siffror). Den behövs vid alla framtida möten.':'August: skriv kaptenskoden för att fatta beslut.';
 const pin=el('input','',box);pin.type='password';pin.inputMode='numeric';pin.maxLength=8;pin.placeholder='Kaptenskod';pin.autocomplete='off';
 let pin2=null;if(needNew){pin2=el('input','',box);pin2.type='password';pin2.inputMode='numeric';pin2.maxLength=8;pin2.placeholder='Samma kod igen';pin2.autocomplete='off';}
 const row=el('div','ai-promo-row',box);const yes=el('button','btn gold',row);yes.textContent='✅ Godkänn';const no=el('button','btn',row);no.textContent='❌ Avslå';
 const later=el('button','btn',box);later.textContent='Ta beslutet senare';later.onclick=()=>ov.remove();
 const decide=async ok=>{
  const v=pin.value.trim();if(!/^\d{4,8}$/.test(v)){msg.textContent='Koden ska vara 4–8 siffror.';return;}
  if(needNew&&pin2.value.trim()!==v){msg.textContent='Koderna är inte likadana.';return;}
  const hash=await pinHash(v);
  if(!preview&&!needNew&&hash!==state.captainPinHash){msg.textContent='Fel kaptenskod. Är det verkligen August som trycker?';pin.value='';return;}
  if(preview){msg.textContent='(Test) '+(ok?'Godkänt':'Avslaget')+' – inget sparades.';setTimeout(()=>ov.remove(),2500);return;}
  if(needNew)state.captainPinHash=hash;
  decidePromo(pr,ok);ov.remove();
 };
 yes.onclick=()=>decide(true);no.onclick=()=>decide(false);
}
function decidePromo(pr,ok){
 const before=[...titles()];
 if(ok)state.titles=[...pr.proposal.to];
 pr.status=ok?'approved':'rejected';state.promo=pr;
 state.titleHistory=(state.titleHistory||[]).slice(-19);state.titleHistory.push({date:pr.date,text:pr.text,approved:ok,before,after:ok?[...pr.proposal.to]:before});
 try{state.aiLog=(state.aiLog||[]).slice(-29);state.aiLog.push({at:Date.now(),type:'befordringsmöte',player:1,call:null,live:false,phase:null,lines:[['august',(ok?'GODKÄNT: ':'AVSLAGET: ')+pr.text]]});}catch{}
 const ev={id:Date.now()+'-promo-res',at:Date.now(),kind:'aiPromo',promo:pr};state.lastLiveEvent=ev;lastSeenLiveEventId=ev.id;save();render();showPromo(pr);
}
function installPromo(){
 hook('render',function(){paintTitles();});
 hook('endEvening',Object.assign(function(before){if(before)setTimeout(()=>maybePromotion(before),300);},{before(){return activeE();}}));
 const show=window.showLiveEvent;
 window.showLiveEvent=function(ev){if(ev?.kind==='aiPromo'&&ev.promo){showPromo(ev.promo);return;}return show.apply(this,arguments);};
 paintTitles();
 // Öppet möte när sidan laddas om på admin-skärmen.
 setTimeout(()=>{try{if(isAdmin()&&!current&&!queue.length&&state.promo?.status==='pending'&&!document.querySelector('.ai-promo'))showPromo(state.promo);}catch{}},4000);
}

// ---------- Nya bankrepliker inför varje turnering + AV/PÅ för AI-kommentarer (Marlin 2026-12-21) ----------
// state.aiCommentaryOff: AI skriver inte repliker live vid mål/kort (bara banken).
// state.aiBankAuto: AI skriver nya bankrepliker inför varje turnering (kostar). AV som standard (Marlin 2026-12-21);
// i stället skriver Claude nya repliker gratis i chatten när Marlin ber om det (commentator-bank-claude.js).
// state.freshLines={at,tour,sets:{typ:{H:[],G:[]}}}: senaste omgången, används före de gamla raderna.
const BANK_GROUPS=[['goal','assist','firstOfEvening','hattrick'],['takesLead','red','newEvening','newTournament'],['newMatch','finishMatch','winTournament','loseTournament']];
let bankOrig=null,freshSet=new Set(),freshAt=null,bankBusy=false,claudeExtras=[];
// Spelarrader och dialoger finns bara i Claudes fil (inte i AI:ns påfyllning), så de läggs in en gång.
function addClaudeExtras(B,C){
 const add=(list,x)=>{const a=x||[];list.unshift(...a);claudeExtras.push(...a);};
 Object.entries(C?.players||{}).forEach(([n,v])=>['goal','assist'].forEach(k=>['H','G'].forEach(w=>{if(B.player?.[n]?.[k]?.[w])add(B.player[n][k][w],v?.[k]?.[w]);})));
 if(B.dialog)add(B.dialog,C?.dialog);
}
function applyFresh(){
 const C=window.BB_CLAUDE_LINES,S=state.freshLines;const f=(S?.at||0)>(C?.at||0)?S:C; // nyaste omgången vinner
 const B=window.BB_BANK;if(!B||(f?.at||null)===freshAt)return;
 if(!bankOrig){bankOrig={};[...BANK_GROUPS.flat(),'goalRush'].forEach(k=>{if(B[k])bankOrig[k]={H:[...B[k].H],G:[...B[k].G]};});addClaudeExtras(B,C);}
 freshAt=f?.at||null;freshSet=new Set(claudeExtras);
 Object.keys(bankOrig).forEach(k=>{B[k].H=[...bankOrig[k].H];B[k].G=[...bankOrig[k].G];});
 if(f?.sets)Object.entries(f.sets).forEach(([k,v])=>{if(!bankOrig[k])return;['H','G'].forEach(w=>{const add=(v?.[w]||[]).filter(x=>typeof x==='string'&&x.trim());add.forEach(x=>freshSet.add(x));B[k][w]=[...add,...bankOrig[k][w]];});});
}
async function refreshBank(t,manual){
 if(bankBusy||!isAdmin())return {error:'upptagen'};bankBusy=true;
 try{
  const e=activeE();const facts=factsFor('bank',{t,e,extra:t?`Turneringen som börjar: ${t.type||''}${t.team?' med laget '+t.team:''}${t.stars?' ('+t.stars+' stjärnor)':''}.`:''});
  const auth=authHeadersAI();if(!auth?.Authorization)return {error:'Logga in som admin'};
  const call=async kinds=>{const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),60000);
   try{const r=await fetch('/api/ai-scene',{method:'POST',signal:ctl.signal,cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+sessionToken()},body:JSON.stringify({bank:{kinds,n:12},facts})});return r.ok?(await r.json()).sets||null:null;}
   catch{return null;}finally{clearTimeout(tm);}};
  const parts=await Promise.all(BANK_GROUPS.map(call));
  const sets=Object.assign({},...parts.filter(Boolean));const count=Object.values(sets).reduce((a,v)=>a+(v.H?.length||0)+(v.G?.length||0),0);
  if(!count)return {error:'Claude svarade inte'};
  state.freshLines={at:Date.now(),tour:t?.id||null,sets};applyFresh();save();
  return {ok:true,count};
 }finally{bankBusy=false;}
}
function installFreshBank(){
 window.BB_PICK_LINE=(ctx,pool)=>{const f=pool.filter(l=>freshSet.has(l));return f.length?f[Math.floor(Math.random()*f.length)]:null;};
 hook('render',function(){applyFresh();});
 hook('createTournament',function(){try{if(isAdmin()&&state.aiBankAuto===true&&cloudReady&&!window.bbTestMode?.()){const t=activeT();if(t&&state.freshLines?.tour!==t.id)refreshBank(t);}}catch(e){console.warn('Bankrepliker:',e);}});
 applyFresh();
}
function sceneToggles(){
 const box=el('div');
 SCENE_SWITCHES.forEach(([k,label])=>box.append(settingSwitch(label,!state.aiScenesOff?.[k],on=>{state.aiScenesOff={...(state.aiScenesOff||{}),[k]:!on};save();})));
 return box;
}
function commentaryToggles(){
 const box=el('div');
 box.append(
  settingSwitch('AI skriver repliker vid mål och röda kort',!state.aiCommentaryOff,on=>{state.aiCommentaryOff=!on;save();},'Kostar ca 25 öre per kommentar.'),
  settingSwitch('AI skriver nya bankrepliker inför varje turnering',state.aiBankAuto===true,on=>{state.aiBankAuto=on;save();},'Kostar ca 2–3 kr per turnering. Claude kan också skriva dem gratis i chatten när du ber om det.'));
 const C=window.BB_CLAUDE_LINES,S=state.freshLines,f=(S?.at||0)>(C?.at||0)?S:C;
 if(f?.at)el('p','muted',box).textContent='Senaste nya repliker: '+new Date(f.at).toLocaleDateString('sv-SE')+'.';
 return box;
}
// Kostnadsvakt (Marlin 2026-12-21): vad Claude kostat den här månaden + ElevenLabs-krediter, och en budget
// som kan stoppa nya AI-repliker (sajten använder då färdiga repliker).
function costGuard(){
 const card=el('div');
 const admin=isAdmin();
 const out=el('div','',card);out.textContent='Hämtar…';
 const form=el('div','',card);form.style.marginTop='8px';
 const kl=el('label','',form);kl.style.cssText='display:block;margin:6px 0';kl.append('Budget för Claude per månad (kr): ');const kr=el('input','',kl);kr.type='number';kr.min='0';kr.step='10';kr.style.width='90px';
 const al=el('label','',form);al.style.cssText='display:block;margin:6px 0';const auto=el('input','',al);auto.type='checkbox';al.append(' Stoppa AI-repliker när budgeten är nådd (sajten använder då färdiga repliker från banken)');
 const sb=el('button','btn',form);sb.textContent='💾 Spara budget';const msg=el('p','muted',card);
 if(!admin)form.style.display='none'; // alla ser kostnaden, bara admin ändrar budget och stopp
 const fmt=n=>(Math.round(n*100)/100).toLocaleString('sv-SE',{minimumFractionDigits:2,maximumFractionDigits:2});
 const load=async()=>{
  let d;try{const r=await fetch('/api/ai-voice',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'costs'})});d=r.ok?await r.json():{error:true,detail:'HTTP '+r.status};}catch{d={error:true,detail:'nätverk'};}
  if(d.error){out.textContent='Fel: '+(d.detail||d.reason||'okänt');return;}
  const rate=d.usdSek||10,c=d.claude||{},krNow=Number(c.cost_usd||0)*rate,bud=Number(d.budget?.kr||0);
  kr.value=bud;auto.checked=!!d.budget?.autostop;
  const pct=bud>0?Math.round(krNow/bud*100):null;
  const lines=[];
  lines.push(`🤖 Claude i ${d.month}: ca ${fmt(krNow)} kr (${c.calls||0} anrop)`+(pct!==null?` – ${pct} % av budgeten ${bud} kr`:''));
  if(pct!==null&&pct>=100)lines.push(d.budget?.autostop?'⛔ Budgeten är nådd: AI-replikerna är pausade till nästa månad (eller höj budgeten).':'⚠️ Budgeten är nådd, men stoppet är avstängt så AI fortsätter.');
  else if(pct!==null&&pct>=80)lines.push('⚠️ Över 80 % av budgeten.');
  const e=d.eleven;
  if(e&&!e.error)lines.push(`🔊 ElevenLabs (${e.tier||'abonnemang'}): ${Number(e.used||0).toLocaleString('sv-SE')} av ${Number(e.limit||0).toLocaleString('sv-SE')} krediter använda`+(e.reset?`, fylls på ${new Date(e.reset*1000).toLocaleDateString('sv-SE')}`:'')+'. Fast månadspris, kostar inget extra.');
  else lines.push('🔊 ElevenLabs: kunde inte hämtas'+(e?.error?' ('+e.error+')':''));
  const older=(d.history||[]).filter(h=>h.month!==d.month).slice(0,3);
  if(older.length)lines.push('Tidigare månader: '+older.map(h=>`${h.month} ca ${fmt(Number(h.cost_usd||0)*rate)} kr`).join(', '));
  out.innerHTML='';lines.forEach(x=>{const p=el('p','',out);p.style.margin='4px 0';p.textContent=x;});
  const n=el('p','muted',out);n.textContent='Claude-kostnaden räknas från varje anrop (Opus 5.5: 4 $ per miljon tokens in, 20 $ ut) med 1 $ ≈ 10 kr, så den är ungefärlig. Exakt belopp finns på platform.claude.com under Billing.';
 };
 sb.onclick=async()=>{sb.disabled=true;const d=await apiVoice({action:'budget_set',kr:Number(kr.value)||0,autostop:auto.checked});sb.disabled=false;msg.textContent=d.error?'Fel: '+(d.detail||d.reason):'✅ Budget sparad.';load();};
 load();
 return card;
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else install();
})();

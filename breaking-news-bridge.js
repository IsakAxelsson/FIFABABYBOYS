/* FIFA Babyboys Breaking News UI bridge.
   Safe default: preview only. Real claims remain disabled until end-to-end tests pass.
   Load after the game's inline script: <script src="/breaking-news-bridge.js" defer></script>
*/
(()=>{
 'use strict';
 const LIVE_REVEALS_ENABLED=true;
 const css=`
@import url('https://fonts.googleapis.com/css2?family=Anton&family=Libre+Baskerville:wght@400;700&display=swap');
.bb-news-overlay{position:fixed;inset:0;background:#000c;z-index:99999;display:flex;align-items:center;justify-content:center;padding:54px 18px 24px}
.bb-news-overlay[hidden]{display:none}
.bb-news-paper{background:radial-gradient(circle at 10% 10%,#fff4d9,#e9d0a8);color:#16100e;border:5px solid #e1c39b;outline:3px solid #72523a;box-shadow:8px 12px 0 #b38b61,0 25px 65px #000a;padding:18px;max-height:calc(100vh - 90px);overflow:auto;transform:rotate(-1deg);animation:bbNewsArrive 850ms cubic-bezier(.17,1.4,.35,1) both}
@keyframes bbNewsArrive{0%{opacity:0;transform:perspective(900px) translateZ(-650px) rotate(-390deg) scale(.15)}80%{opacity:1;transform:rotate(3deg) scale(1.04)}100%{transform:rotate(-1deg) scale(1)}}
.bb-news-paper.portrait{width:min(560px,90vw)}.bb-news-paper.landscape{width:min(1050px,94vw)}
.bb-news-mast{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #b71915;padding-bottom:6px;font-family:Anton,Impact,sans-serif;font-size:clamp(18px,3vw,32px)}
.bb-news-extra,.bb-news-banner{background:#b91412;color:white;font-family:Anton,Impact,sans-serif}.bb-news-extra{padding:3px 10px;margin-right:9px;display:inline-block;transform:skew(-12deg) rotate(-3deg)}
.bb-news-banner{text-align:center;font-size:clamp(30px,6vw,70px);margin:9px 0 22px}
.bb-news-ai{margin:-14px auto 16px;width:max-content;max-width:100%;background:#0b2c5e;color:#ffd93d;border:2px solid #ffd93d;padding:4px 12px;font:900 clamp(12px,1.6vw,17px) system-ui,sans-serif;letter-spacing:.08em;transform:rotate(-1deg)}
.bb-news-body{display:grid;gap:15px}.bb-news-paper.landscape .bb-news-body{grid-template-columns:1.4fr 1fr}.bb-news-headline{font:clamp(26px,3.5vw,50px)/1.08 Anton,Impact,sans-serif;text-transform:uppercase;overflow-wrap:anywhere;border-bottom:5px solid #c41b16;padding-bottom:8px;margin:0 0 12px}
.bb-news-story{font:clamp(12px,1.35vw,17px)/1.65 'Libre Baskerville',Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
.bb-news-image{width:100%;height:min(48vh,500px);background:#e2d3b9;border:4px solid #1a1513;display:flex;align-items:center;justify-content:center}
.bb-news-image img{width:100%;height:100%;object-fit:contain;cursor:zoom-in}
.bb-news-footer{font:12px Anton,Impact,sans-serif;color:#aa1c16;border-top:3px solid #c3201b;margin-top:14px;padding-top:5px;letter-spacing:2px}
.bb-news-close{position:fixed;top:12px;right:16px;border:2px solid white;background:#c7211c;color:white;border-radius:50%;font:bold 28px system-ui;width:48px;height:48px;cursor:pointer;z-index:1}
.bb-news-zoom{position:fixed;inset:0;background:#000e;z-index:100000;display:flex;align-items:center;justify-content:center;padding:40px;cursor:zoom-out}.bb-news-zoom img{max-width:100%;max-height:100%;object-fit:contain}
@media(max-width:670px){.bb-news-paper.landscape .bb-news-body{grid-template-columns:1fr}.bb-news-image{height:36vh}.bb-news-paper{padding:12px}.bb-news-banner{font-size:32px}}
@media(prefers-reduced-motion:reduce){.bb-news-paper{animation:none}}
`;
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 const queuedNews=[];
 const seenNewsIds=new Set();
 // Låt målfirandet, domaren, VS-skärmen och pokallyftet visas klart innan tidningen kommer.
 const busyScene=()=>window.bbEnoughBusy?.()||document.querySelector('.celebrate,.v8-red-referee,.ai-scene,.bb-vs,.bb-lyft');
 // Röst före tidningen (Marlin 2026-12-23): en sparad inspelning av Niklas eller Glenn, sedan nyheten.
 // Saknas ljudet, är megafonen av eller blockerar webbläsaren ljud visas tidningen direkt som vanligt.
 const LAST_INTRO='bb-news-intro-last';
 let waitTimer=null,introPlaying=false,voiceWaitSince=0;
 // Servern vet vilka repliker som redan har hörts. Frågan ställs när nyheten köas, så att svaret hinner fram.
 const askIntro=id=>fetch('/api/news-archive?intro='+encodeURIComponent(id),{cache:'no-store',signal:AbortSignal.timeout(4000)}).then(r=>r.ok?r.json():null).then(d=>d?.key||null).catch(()=>null);
 async function playIntro(news){
  const intro=window.BB_NEWS_INTRO;
  if(!intro||!news.id||window.bbVoicesMuted?.()!==false)return;
  const key=await Promise.race([news.introKey||askIntro(news.id),new Promise(r=>setTimeout(r,2500,null))]);
  if(window.bbVoicesMuted?.()!==false||window.bbVoiceDesk?.busy())return; // tystat, eller en ny målkommentar under tiden
  let last=null;try{last=localStorage.getItem(LAST_INTRO)}catch{}
  const line=intro.LINES.find(l=>l.key===key)||intro.pick(news.id,last);
  try{localStorage.setItem(LAST_INTRO,line.key)}catch{}
  return new Promise(resolve=>{
   const au=new Audio(intro.url(line.key));window.BB_MUN?.follow(au,line.who);
   const finish=()=>{clearTimeout(startTimer);clearTimeout(maxTimer);window.removeEventListener('bb-mute-change',onMute);window.bbStopNewsIntro=null;au.onended=au.onerror=au.onplaying=null;au.pause();resolve();};
   const onMute=()=>{if(window.bbVoicesMuted())finish();};
   const startTimer=setTimeout(finish,4000),maxTimer=setTimeout(finish,20000);
   au.onplaying=()=>clearTimeout(startTimer);au.onended=au.onerror=finish;
   window.addEventListener('bb-mute-change',onMute);window.bbStopNewsIntro=finish;
   window.bbVoiceDesk?.duckChant();
   au.play().catch(e=>{if(e?.name==='NotAllowedError')window.bbVoiceDesk?.askForSound();finish();});
  });
 }
 // Vänta in målljud, ramsa och målkommentar, men aldrig mer än 30 sekunder.
 const voiceBusy=()=>{if(!window.bbVoiceDesk?.busy()){voiceWaitSince=0;return false;}voiceWaitSince=voiceWaitSince||Date.now();return Date.now()-voiceWaitSince<30000;};
 const showNext=()=>{
  if(introPlaying||!queuedNews.length||document.querySelector('.bb-news-overlay'))return;
  const next=queuedNews[0];
  if(busyScene()||(!next.introDone&&voiceBusy())){clearTimeout(waitTimer);waitTimer=setTimeout(showNext,300);return;}
  if(next.introDone){show(queuedNews.shift(),true);return;}
  introPlaying=true;
  playIntro(next).finally(()=>{introPlaying=false;voiceWaitSince=0;next.introDone=true;showNext();});
 };
 const enqueueNews=news=>{if(news){if(news.id&&seenNewsIds.has(news.id))return;if(news.id)seenNewsIds.add(news.id);if(news.id&&window.BB_NEWS_INTRO&&window.bbVoicesMuted?.()===false)news.introKey=askIntro(news.id);queuedNews.push(news);showNext();}};
 const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 // Stängs tidningen på mobilen stängs den på datorn också, och tvärtom (Marlin 2026-12-27). Har den inte hunnit visas
 // här än, till exempel för att rösten pratar, visas den ändå och stängs sedan av sig själv.
 const AUTO_CLOSE_MS=15000,closedElsewhere=new Set();let open=null;
 window.BB_SYNC?.on('news',({id})=>{if(open?.id===id)open.dismiss(true);else closedElsewhere.add(id);});
 const leads=()=>state.admin||!matchMedia('(pointer:coarse)').matches;
 function show(news,live=false){
  if(!news||document.querySelector('.bb-news-overlay'))return;
  const overlay=node('div','bb-news-overlay');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');
  const close=node('button','bb-news-close','×');close.setAttribute('aria-label','Stäng tidningen');
  const paper=node('article','bb-news-paper portrait');
  const mast=node('div','bb-news-mast');const left=node('span');left.append(node('span','bb-news-extra','EXTRA!'),node('span','','FIFA BABYBOYS'));mast.append(left,node('span','','🎮'));
  const banner=node('div','bb-news-banner','BREAKING NEWS');
  const body=node('div','bb-news-body');const headline=node('h2','bb-news-headline',news.headline||'EXTRA!');
  const story=node('p','bb-news-story',news.article||'');
  const picture=node('div','bb-news-image');
  const img=node('img');img.alt='Bild till Breaking News';
  if(news.imageUrl){
   img.onload=()=>{paper.className='bb-news-paper '+(img.naturalWidth>=img.naturalHeight?'landscape':'portrait')};
   img.src=new URL(news.imageUrl,location.href).href;
   picture.append(img);
   img.onclick=()=>{const zoom=node('div','bb-news-zoom');const big=node('img');big.src=img.src;big.alt=img.alt;zoom.append(big);document.body.append(zoom);zoom.onclick=()=>zoom.remove()};
  }
  const ai=news.source==='ai';body.append(headline,picture,story);paper.append(mast,banner);if(ai)paper.append(node('div','bb-news-ai','🤖 FRÅN REDAKTIONENS AI'));paper.append(body,node('div','bb-news-footer',ai?'EXTRA • FIFA BABYBOYS • REDAKTIONENS AI':'EXTRA • FIFA BABYBOYS • REDAKTIONEN'));
  let timer=null;
  const dismiss=remote=>{
   clearTimeout(timer);open=null;overlay.remove();document.removeEventListener('keydown',onKey);
   if(live&&news.id&&remote!==true&&leads())window.BB_SYNC?.send({kind:'news',id:news.id});
   showNext();
  };
  if(live&&news.id){open={id:news.id,dismiss};if(closedElsewhere.has(news.id))timer=setTimeout(()=>dismiss(true),AUTO_CLOSE_MS);}
  const onKey=e=>{if(e.key==='Escape')dismiss()};
  close.onclick=()=>dismiss();overlay.append(close,paper);document.body.append(overlay);document.addEventListener('keydown',onKey);close.focus();
 }
 window.bbShowNews=show; // senaste nyheten på startsidan
 window.babyboysBreakingNewsPreview=()=>show({headline:'TEST – NY MATCH!',article:'Det här är en förhandsvisning. Inga riktiga nyheter hämtas eller förbrukas.'});
 if(new URLSearchParams(location.search).get('newsTest')==='1'){
  const button=node('button','','📰 Testa Breaking News');
  button.type='button';button.style.cssText='position:fixed;right:14px;bottom:14px;z-index:99998;background:#b91412;color:white;border:2px solid #fff;border-radius:8px;padding:12px;font:bold 15px system-ui;box-shadow:0 6px 20px #0008';
  button.onclick=window.babyboysBreakingNewsPreview;
  document.body.append(button);
 }
 // Test-only cross-screen synchronization. Baseline excludes earlier events.
 if(new URLSearchParams(location.search).get('newsTest')==='1'){
  let cursor=null;
  let polling=false;
  const poll=async()=>{
   if(polling)return;
   polling=true;
   try{
    const url=cursor===null?'/api/news-test-feed?baseline=1':'/api/news-test-feed?after='+cursor;
    const response=await fetch(url,{cache:'no-store'});
    if(!response.ok)throw Error('Sync HTTP '+response.status);
    const data=await response.json();
    if(cursor!==null&&Array.isArray(data.events))data.events.forEach(enqueueNews);
    cursor=Number(data.latestId)||0;
   }catch(error){console.warn('Breaking News test sync:',error.message)}
   finally{polling=false}
  };
  poll();
  setInterval(poll,2000);
 }
 // Safe match-start simulation: no API calls, no database claims, no secret articles.
 // Only active in the explicit ?newsTest=1 development preview.
 if(new URLSearchParams(location.search).get('newsTest')==='1'){
  const originalCreateMatch=window.createMatch;
  if(typeof originalCreateMatch==='function'){
   window.createMatch=function(...args){
    const result=originalCreateMatch.apply(this,args);
    const token=typeof sessionToken==='function'?sessionToken():null;
    if(!token){console.warn('Breaking News test: admininloggning krävs');return result;}
    fetch('/api/news-test-publish',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'})
     .then(async response=>{const raw=await response.text();let data;try{data=JSON.parse(raw)}catch{throw Error('Servern svarade med text (HTTP '+response.status+'): '+raw.slice(0,180))}if(!response.ok)throw Error(data.error||'HTTP '+response.status);if(data.publishedId)console.info('Breaking News test event published',data.publishedId)})
     .catch(error=>{console.error('Breaking News test:',error);alert('Breaking News-test: '+error.message)});
    return result;
   };
  }else console.warn('Breaking News test: createMatch kunde inte hittas');
 }
 if(!LIVE_REVEALS_ENABLED)return;
 // Public archive is the cross-screen delivery channel. Establish a baseline first,
 // so reconnecting viewers never replay old articles.
 let archiveBaseline=null,archiveBusy=false;
 async function pollArchive(){
  if(archiveBusy)return;
  archiveBusy=true;
  try{
   const response=await fetch('/api/news-archive?live=1',{cache:'no-store'});
   if(!response.ok)throw Error('Archive HTTP '+response.status);
   const data=await response.json();
   const articles=Array.isArray(data.articles)?data.articles:[];
   if(archiveBaseline===null){
    archiveBaseline=new Set(articles.map(a=>a.id));
    articles.forEach(a=>{if(a.id)seenNewsIds.add(a.id)});
   }else{
    const fresh=articles.filter(a=>a.id&&!archiveBaseline.has(a.id));
    fresh.reverse().forEach(enqueueNews);
    articles.forEach(a=>archiveBaseline.add(a.id));
   }
  }catch(err){console.warn('Breaking News archive sync:',err.message)}
  finally{archiveBusy=false}
 }
 if(new URLSearchParams(location.search).get('newsTest')!=='1'){
  pollArchive();
  setInterval(pollArchive,2000);
 }
 // Live events: only after the queued game-state write has completed.
 // Keep the flag disabled until the SQL migration is installed and verified.
 const getToken=()=>typeof sessionToken==='function'?sessionToken():null;
 const persisted=()=>Promise.resolve(typeof writeQueue!=='undefined'?writeQueue:null);
 const claim=async(endpoint,body)=>{
  if(window.bbTestMode?.())return null; // testläge: förbruka inga riktiga nyheter
  if(!getToken())return;
  await persisted();
  // Läs token EFTER sparningen: save() kan ha förnyat en utgången inloggning.
  const post=()=>fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+getToken()},body:JSON.stringify(body),cache:'no-store'});
  let response=await post();
  if(response.status===401&&typeof refreshSession==='function'&&await refreshSession())response=await post();
  else if(response.status>=500){await new Promise(r=>setTimeout(r,1500));response=await post();}
  if(!response.ok)throw Error(endpoint+' HTTP '+response.status);
  const payload=await response.json();
  const items=(Array.isArray(payload.items)?payload.items:[payload.news]).filter(Boolean);
  items.forEach(enqueueNews);
  return items.length;
 };
 const wrap=(name,resolve,endpoint)=>{
  const original=window[name];if(typeof original!=='function'){console.warn('Breaking News: missing '+name);return}
  window[name]=function(...args){
   const context=resolve();
   const result=original.apply(this,args);
   if(context)claim(endpoint,context).catch(e=>console.error('Breaking News:',e));
   return result;
  };
 };
 // Match id is only assigned during createMatch, so handle that one separately.
 const wrappedCreate=window.createMatch;
 if(typeof wrappedCreate==='function')window.createMatch=function(...args){
  const result=wrappedCreate.apply(this,args);
  const e=typeof activeE==='function'?activeE():null,m=typeof activeM==='function'?activeM():null;
  if(e?.id&&m?.id){
   const first=(e.tournaments||[]).flatMap(t=>t.matches||[]).length===1;
   const friday=/^\d{4}-\d{2}-\d{2}$/.test(String(e.date||''))&&new Date(e.date+'T12:00:00Z').getUTCDay()===5;
   // Högst en nyhet per matchstart: final och fredagsmys går före nyheter som passar vilken match som helst.
   const special=m.phase==='Final'||(first&&friday)?claim('/api/news-event',{eveningId:e.id,matchId:m.id,phase:'match_start'}):Promise.resolve(0);
   special.then(shown=>shown||claim('/api/news-reveal',{eveningId:e.id,matchId:m.id})).catch(err=>console.error('Breaking News:',err));
  }
  return result;
 };
 // Anropas av index.html efter mål och rött kort under pågående match.
 window.bbLiveNews=()=>{
  const e=activeE(),m=activeM();
  if(e?.id&&m?.id&&!m.finished)claim('/api/news-event',{eveningId:e.id,matchId:m.id,phase:'live'}).catch(err=>console.error('Breaking News:',err));
 };
 // Bara första gången en turnering avslutas, inte när ett gammalt resultat ändras.
 const saveTournament=window.saveTournamentResult;
 if(typeof saveTournament==='function')window.saveTournamentResult=async function(eid,tid,...rest){
  const find=()=>state.evenings.find(x=>x.id===eid)?.tournaments.find(x=>x.id===tid);
  const wasClosed=!!find()?.closed;
  const result=await saveTournament.call(this,eid,tid,...rest);
  if(!wasClosed&&find()?.closed)claim('/api/news-event',{eveningId:eid,tournamentId:tid,phase:'tournament_end'}).catch(err=>console.error('Breaking News:',err));
  return result;
 };
 const saveDerby=window.addDerby;
 if(typeof saveDerby==='function')window.addDerby=function(...args){
  const before=new Set((state.derbyMatches||[]).map(d=>d.id));
  const result=saveDerby.apply(this,args);
  const added=(state.derbyMatches||[]).find(d=>!before.has(d.id));
  if(added)claim('/api/news-event',{derbyId:added.id,phase:'derby'}).catch(err=>console.error('Breaking News:',err));
  return result;
 };
 wrap('saveMatch',()=>{const e=typeof activeE==='function'?activeE():null,m=typeof activeM==='function'?activeM():null;return e?.id&&m?.id?{eveningId:e.id,matchId:m.id,phase:'match_end'}:null},'/api/news-event');
 wrap('endEvening',()=>{const e=typeof activeE==='function'?activeE():null;return e?.id?{eveningId:e.id,phase:'evening_end'}:null},'/api/news-event');
})();

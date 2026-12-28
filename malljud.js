/* Egna målljud (Marlin 2026-12-28). Var och en lägger in upp till tre ljud på 1–5 sekunder till sin egen figur, under
   Mitt konto > Målljud. Skärmen där målet trycks in lottar ljudet och skickar det med målet, precis som ramsorna.
   Ljudet hörs bara på datorn. Ordningen målljud, ramsa, nyhet styrs i ai-scenes.js. Kostar inget. */
(function(root){
'use strict';
const NAMES=['isak','jonatan','august'],MAX=3,RATE=24000,MIN_S=1,MAX_S=5,MAX_FILE=30*1024*1024;
const FROM='https://xcdbglfngfcmjsgkwntd.supabase.co/storage/v1/object/sign/babyboys-malljud/';

/* ---------- Lottningen ---------- */
// "Slumpmässigt": en hemlig procentsats mellan 10 och 90 som är ny för varje match.
function secret(seed){let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return 10+(h>>>0)%81;}
const percent=(chance,seed)=>chance==='slump'?secret(seed):Number(chance)||0;
const last={};
function pick(mine,player,matchId,random=Math.random){
 if(!mine?.sounds?.length||random()*100>=percent(mine.chance,matchId+':'+player))return null;
 const rest=mine.sounds.length>1?mine.sounds.filter(s=>s.id!==last[player]):mine.sounds; // aldrig samma två gånger i rad
 const s=rest[Math.floor(random()*rest.length)];last[player]=s.id;
 return {id:s.id,url:s.url};
}
let all=null;
// Efter 30 gånger på en spelkväll får de andra två nog (malljud-nog.js), och ljudet är tyst till nästa spelkväll.
// p0–p2 räknar var och ens ljud, alla hans ljud ihop. hot är de hot som har hörts senast.
const LIMIT=30;
function count(tally,evening,player,random=Math.random){
 const t=tally?.evening===evening?{...tally}:{evening,hot:tally?.hot||[]},k='p'+player;
 if((t[k]||0)>=LIMIT)return null;
 t[k]=(t[k]||0)+1;
 if(t[k]<LIMIT)return {tally:t};
 const s=root.BB_NOG.script(player,t.hot,random);t.hot=[...s.used,...t.hot].slice(0,14);
 return {tally:t,nog:s.nog};
}
// Anropas när målet trycks in, innan statistiken sparas.
function next(player,matchId){
 try{
  const evening=activeE()?.id,s=evening&&(state.goalSounds?.evening!==evening||(state.goalSounds['p'+player]||0)<LIMIT)&&pick(all?.[NAMES[player]],player,matchId);
  if(!s)return null;
  const c=count(state.goalSounds,evening,player);state.goalSounds=c.tally;
  return c.nog?{...s,nog:c.nog}:s;
 }catch(e){console.error('Målljud:',e);return null;} // ett fel här får aldrig stoppa målet
}

/* ---------- Uppspelningen ---------- */
const ready=new Map(); // ljud som redan är hämtade, så att de kommer direkt vid målet
let now=null;
function stop(){now?.finish();}
function play(sound,blocked){
 if(typeof sound?.url!=='string'||!sound.url.startsWith(FROM))return;
 stop();
 const au=new Audio(ready.get(sound.id)||sound.url),me={};
 me.done=new Promise(resolve=>{me.finish=()=>{clearTimeout(slow);clearTimeout(max);au.onended=au.onerror=au.onplaying=null;au.pause();if(now===me)now=null;resolve();};});
 // Kommer ljudet inte igång på fyra sekunder hoppas det över, så att resten inte fastnar.
 const slow=setTimeout(me.finish,4000),max=setTimeout(me.finish,10000);
 now=me;au.onplaying=()=>clearTimeout(slow);au.onended=au.onerror=me.finish;
 au.play().catch(e=>{if(e?.name==='NotAllowedError')blocked?.();me.finish();});
}

/* ---------- Hämtning till skärmarna där målen trycks in ---------- */
let fetchedAt=0,busy=false;
async function refresh(){
 busy=true;fetchedAt=Date.now();
 try{
  const d=await BB_KONTO.caller(()=>session)({action:'malljud_alla'});all=d;
  if(root.bbVoicesMuted?.()&&matchMedia('(pointer:coarse)').matches)return; // mobilen spelar inget
  const list=NAMES.flatMap(n=>d[n]?.sounds||[]);
  for(const [id,url] of ready)if(!list.some(s=>s.id===id)){URL.revokeObjectURL(url);ready.delete(id);}
  for(const p of [0,1,2])if((state.goalSounds?.['p'+p]||0)>=LIMIT-8)root.BB_NOG?.load(p);
  for(const s of list)if(!ready.has(s.id)){const r=await fetch(s.url);if(r.ok)ready.set(s.id,URL.createObjectURL(await r.blob()));}
 }catch(e){console.warn('Målljud:',e.message);}finally{busy=false;}
}
if(typeof document!=='undefined'){
 // Under en match hämtas ändringar varje minut, annars var tionde.
 setInterval(()=>{if(busy||document.hidden||!state.admin||!cloudReady)return;if(Date.now()-fetchedAt>(activeM()?60000:600000)||!all&&Date.now()-fetchedAt>15000)refresh();},2000);
 root.addEventListener('bb-mute-change',()=>{if(root.bbVoicesMuted?.())stop();});
}

/* ---------- Ljudet görs om till wav, mono, 24 kHz, så att det går att spela överallt ---------- */
async function decode(blob){
 const ctx=new (root.AudioContext||root.webkitAudioContext)();
 try{return await ctx.decodeAudioData(await blob.arrayBuffer());}
 catch{throw Error('Filen gick inte att läsa. Prova en mp3-, m4a- eller wav-fil.');}
 finally{ctx.close();}
}
// Var i inspelningen det börjar låta, så att tystnaden före ropet klipps bort.
function loudFrom(buf){
 const d=buf.getChannelData(0);let top=0;for(const x of d)top=Math.max(top,Math.abs(x));
 let a=0;while(a<d.length&&Math.abs(d[a])<top*.12)a++;
 let b=d.length-1;while(b>a&&Math.abs(d[b])<top*.06)b--;
 return {start:Math.max(0,a/buf.sampleRate-.05),end:Math.min(buf.duration,b/buf.sampleRate+.2)};
}
async function cut(buf,start,secs){
 const off=new OfflineAudioContext(1,Math.round(secs*RATE),RATE),src=off.createBufferSource();
 src.buffer=buf;src.connect(off.destination);src.start(0,start,secs);
 const d=(await off.startRendering()).getChannelData(0);
 let top=0;for(const x of d)top=Math.max(top,Math.abs(x));
 if(top<.004)throw Error('Det hörs inget i den delen. Prova igen lite närmare mikrofonen.');
 const gain=.9/top,edge=RATE*.01; // lika starkt för alla, och mjuka kanter så att det inte knäpper
 for(let i=0;i<d.length;i++)d[i]*=gain*Math.min(1,i/edge,(d.length-1-i)/(edge*3));
 return wav(d);
}
function wav(d){
 const b=new ArrayBuffer(44+d.length*2),v=new DataView(b),text=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};
 text(0,'RIFF');v.setUint32(4,36+d.length*2,true);text(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,RATE,true);v.setUint32(28,RATE*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,d.length*2,true);
 for(let i=0;i<d.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]))*32767,true);
 return b;
}
function base64(buffer){const u=new Uint8Array(buffer);let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s);}

/* ---------- Rutan Målljud ---------- */
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
const button=(text,run,cls='btn')=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
const sec=n=>n.toFixed(1).replace('.',',')+' s';
const CHOICES=[...[100,90,80,70,60,50,40,30,20,10].map(n=>[String(n),n===100?'Vid alla mina mål (100 %)':'Vid '+n+' % av mina mål']),['slump','Slumpmässigt (ny hemlig chans varje match)'],['0','Aldrig (ljuden sparas men spelas inte)']];
function form(box,getSession){
 const call=root.BB_KONTO.caller(getSession),list=el('div','','Hämtar…'),add=el('div'),msg=el('p','mj-msg');msg.setAttribute('role','alert');
 const often=el('select');often.append(...CHOICES.map(([v,t])=>{const o=el('option','',t);o.value=v;return o;}));often.disabled=true;
 const label=el('label','','Hur ofta ska det spelas?');label.append(often);
 let mine={sounds:[]},listen=null,count=0;
 const hear=url=>{listen?.pause();listen=new Audio(url);listen.play().catch(()=>{msg.textContent='Ljudet gick inte att spela här.';});};
 // Bara en sak i taget, och felet visas i rutan.
 let working=false;
 const run=fn=>async()=>{if(working)return;working=true;msg.textContent='';try{await fn();}catch(e){msg.textContent=e.message;}finally{working=false;}};
 const changed=d=>{mine=d;fetchedAt=0;often.value=d.chance;often.disabled=false;show();};
 function show(){
  list.replaceChildren(...mine.sounds.map((s,i)=>{
   const row=el('div','mj-row');
   row.append(el('b','','Ljud '+(i+1)+' · '+sec(s.secs)),button('▶ Lyssna',()=>hear(s.url)),button('Ta bort',run(async()=>{if(!confirm('Ta bort ljud '+(i+1)+'?'))return;listen?.pause();changed(await call({action:'malljud_bort',id:s.id}));}),'btn red'));
   return row;
  }));
  if(!mine.sounds.length)list.append(el('p','muted','Du har inget målljud än.'));
  start();
 }
 function start(){
  if(mine.sounds.length>=MAX)return add.replaceChildren(el('p','muted','Du har '+MAX+' ljud, fler får inte plats. Ta bort ett om du vill lägga in ett nytt.'));
  const file=el('input');file.type='file';file.accept='audio/*,.mp3,.m4a,.wav,.ogg';file.hidden=true;
  file.onchange=run(async()=>{
   const f=file.files[0];if(!f)return;
   if(f.size>MAX_FILE)throw Error('Filen är för stor. Högst 30 MB.');
   msg.textContent='Läser filen…';const buf=await decode(f);msg.textContent='';edit(buf,0,Math.min(MAX_S,buf.duration));
  });
  const row=el('div','row');row.append(button('🎙️ Spela in',run(record),'btn green'),button('📁 Ladda upp en ljudfil',()=>file.click()),file);
  add.replaceChildren(el('p','',mine.sounds.length?'Lägg in ett ljud till ('+mine.sounds.length+' av '+MAX+' används).':'Lägg in ditt första ljud:'),row);
 }
 async function record(){
  if(!navigator.mediaDevices?.getUserMedia||!root.MediaRecorder)throw Error('Den här webbläsaren kan inte spela in. Ladda upp en ljudfil i stället.');
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false}});}
  catch(e){throw Error(e.name==='NotAllowedError'?'Sidan får inte använda mikrofonen. Tillåt mikrofonen för sidan i webbläsarens inställningar och försök igen.':'Ingen mikrofon hittades.');}
  let blob;
  try{
   blob=await new Promise((resolve,reject)=>{
    const rec=new MediaRecorder(stream),parts=[],began=Date.now(),halt=()=>{if(rec.state!=='inactive')rec.stop();};
    const b=button('',halt,'btn mj-rec'),paint=()=>{b.textContent='⏹ Klar ('+Math.max(0,Math.ceil(MAX_S-(Date.now()-began)/1000))+')';if(!box.isConnected||Date.now()-began>=MAX_S*1000)halt();};
    const tick=setInterval(paint,100);paint();
    add.replaceChildren(el('p','','🔴 Spelar in. Ropa nu!'),b);
    rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
    rec.onstop=()=>{clearInterval(tick);resolve(new Blob(parts,{type:rec.mimeType}));};
    rec.onerror=()=>{clearInterval(tick);reject(Error('Inspelningen avbröts. Försök igen.'));};
    rec.start();
   });
   if(!box.isConnected)return;
   const buf=await decode(blob),p=loudFrom(buf);edit(buf,p.start,p.end-p.start,true);
  }catch(e){start();throw e;}finally{stream.getTracks().forEach(t=>t.stop());}
 }
 // Välj vilken del som ska användas och lyssna innan den sparas.
 function edit(buf,from,length,recorded){
  const wave=el('canvas');wave.width=600;wave.height=72;
  const slider=(max,value,min=0)=>{const i=el('input');i.type='range';i.min=min;i.max=max.toFixed(1);i.step=.1;i.value=value;return i;};
  const a=slider(Math.max(0,buf.duration-.3),from),b=slider(MAX_S,Math.min(MAX_S,Math.max(MIN_S,length)),MIN_S),la=el('label'),lb=el('label'),ta=el('span'),tb=el('span');
  la.append(ta,a);lb.append(tb,b);
  const d=buf.getChannelData(0),step=Math.max(1,Math.floor(d.length/200)),tops=Array.from({length:200},(_,i)=>{let t=0;for(let k=i*step;k<Math.min(d.length,(i+1)*step);k+=Math.max(1,step>>8))t=Math.max(t,Math.abs(d[k]));return t;}),top=Math.max(...tops,.001);
  const paint=()=>{
   ta.textContent='Börjar vid '+sec(+a.value);tb.textContent='Längd: '+sec(+b.value);
   const g=wave.getContext('2d');g.clearRect(0,0,600,72);
   tops.forEach((t,i)=>{const at=i/200*buf.duration,h=Math.max(2,t/top*66);g.fillStyle=at>=+a.value&&at<=+a.value+ +b.value?'#ffdb42':'#3179c6';g.fillRect(i*3,36-h/2,2,h);});
  };
  a.oninput=b.oninput=paint;paint();
  const make=()=>cut(buf,+a.value,+b.value);let link=null;
  const row=el('div','row');row.style.marginTop='12px';
  row.append(button('▶ Lyssna',run(async()=>{const w=await make();if(link)URL.revokeObjectURL(link);link=URL.createObjectURL(new Blob([w],{type:'audio/wav'}));hear(link);})),
   button('✅ Spara ljudet',run(async()=>{const w=await make();listen?.pause();msg.textContent='Sparar…';const d2=await call({action:'malljud_spara',audio:base64(w)});msg.textContent='';changed(d2);root.notify?.('✅ Målljudet är sparat');}),'btn green'),
   button(recorded?'🎙️ Gör om':'Avbryt',()=>{if(working)return;listen?.pause();msg.textContent='';start();if(recorded)run(record)();}));
  add.replaceChildren(el('p','','Dra i reglagen för att välja vilken del som ska höras. Det gula är det som spelas.'),wave,la,lb,row);
 }
 often.onchange=async()=>{
  const n=++count;msg.textContent='';
  try{const d=await call({action:'malljud_val',chance:often.value});if(n!==count)return;mine.chance=d.chance;fetchedAt=0;root.notify?.('✅ Sparat');}
  catch(e){if(n===count){often.value=mine.chance;msg.textContent=e.message;}}
 };
 const wrap=el('div','mj');
 wrap.append(el('p','','Ditt eget ljud när du gör mål, 1–5 sekunder. Du kan ha upp till tre, och då lottas ett av dem fram. Det hörs på datorn, före ramsan och nyheten.'),list,add,msg,label);
 box.replaceChildren(wrap);
 call({action:'malljud'}).then(changed).catch(e=>{list.textContent=e.message;});
}
root.BB_MALLJUD={next,play,stop,form,playing:()=>!!now,done:()=>now?.done,pick,percent,count,LIMIT};
})(typeof window==='undefined'?globalThis:window);

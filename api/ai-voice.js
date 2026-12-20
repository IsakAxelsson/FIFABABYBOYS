'use strict';
// Steg 3: röster via ElevenLabs. Bara admin. Nyckeln (ELEVENLABS_API_KEY) finns bara i Vercel.
// action 'design': skapar en påhittad röst (Voice Design, ingen kloning) för nästa karaktär som saknar röst.
// action 'tts': läser upp en scens repliker, lägger mp3-filerna i Storage (rensas efter 2 timmar,
// ljudet arkiveras aldrig) och svarar med en länk per replik.
const BASE=process.env.SUPABASE_URL||'https://xcdbglfngfcmjsgkwntd.supabase.co';
const PUB='sb_publishable_IOazYDDTUjSxnp08fsJ4EQ_INUvrf2r';
const EL='https://api.elevenlabs.io';
const BUCKET='babyboys-voices';
const TTS_MODEL=process.env.ELEVENLABS_TTS_MODEL||'eleven_multilingual_v2';
const send=(res,status,data)=>res.status(status).setHeader('Cache-Control','no-store').json(data);
function secret(){const k=String(process.env.SUPABASE_SECRET_KEY||'').trim();if(!k)throw Error('SUPABASE_SECRET_KEY saknas');return k;}
async function db(path,opts={}){
 const key=secret();
 const r=await fetch(BASE+path,{...opts,headers:{apikey:key,Authorization:'Bearer '+key,...opts.headers}});
 const data=await r.json().catch(()=>null);
 if(!r.ok)throw Error('Supabase '+r.status+' '+JSON.stringify(data||'').slice(0,120));
 return data;
}
function elKey(){const k=String(process.env.ELEVENLABS_API_KEY||'').trim().replace(/^["']|["']$/g,'');if(!k)throw Object.assign(Error('ELEVENLABS_API_KEY saknas'),{status:503});return k;}
async function el(path,body,raw){
 const r=await fetch(EL+path,{method:'POST',headers:{'xi-api-key':elKey(),'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok){const t=await r.text().catch(()=>'');throw Object.assign(Error('ElevenLabs '+r.status+' '+t.slice(0,200)),{status:r.status});}
 return raw?Buffer.from(await r.arrayBuffer()):r.json();
}

// Röstbeskrivningar (Marlins röstmanual 2026-12-19). Påhittade röster, inga kopior av riktiga personer.
const VOICES={
 olof:['Olof Pund','A Swedish male sports reporter in his fifties. Southern Swedish Skåne accent from Lund, softened by years in Stockholm media. Medium-low, slightly nasal and textured voice. Calm, factual, skeptical, dry deadpan humour, reasoning tempo.'],
 kukkasslan:['Pixel-Kukkasslan','A Swedish male sports journalist in his forties with a modern south Stockholm accent. Clear medium pitch, youthful, warm, curious and charming, medium-fast tempo.'],
 wenstrom:['Pixel-Wenström','A Swedish male TV football host around sixty. Neutral standard Swedish with a subtle west coast touch. Deep, warm, polished broadcast voice, controlled and elegant, measured pauses.'],
 djordjic:['Pixel-Bojan','A Swedish male football pundit in his forties with a Stockholm accent, no foreign accent. Strong medium-low gritty voice, fast, passionate, intense swings in energy.'],
 niva:['Pixel-Niva','A Swedish male football journalist in his late forties from Norrbotten in northern Sweden. Medium pitch, slightly nasal, melodic northern accent, reflective with thoughtful pauses, long sentences.'],
 andersson:['Pixel-Janne','A Swedish male football coach in his sixties from Halland on the west coast. Medium-low deep slightly rough voice, grounded, direct, short sentences.'],
 olsson:['Pixel-Olsson','A Swedish male former football defender in his forties from Skåne in southern Sweden. Deep warm voice with a Skåne accent, calm, slow to medium tempo.'],
 svanemar:['Pixel-Svanemar','A Swedish male football commentator and podcast host in his forties with a Stockholm accent. Resonant medium-low voice, energetic, fast, very dynamic intonation.'],
 arnesson:['Pixel-Arnesson','A Swedish male podcast host in his forties with a Stockholm accent. Medium-low slightly rough voice, relaxed, sarcastic, medium-fast.'],
 spangberg:['Pixel-Spångberg','A young Swedish male football writer and podcaster in his thirties with a clear Stockholm accent. Medium pitch, energetic, sarcastic and analytical, fast casual speech, speeds up when arguing.'],
 thapper:['Pixel-Thapper','A Swedish male stand-up comedian in his late thirties from Norrköping. Strong, clearly audible Östergötland dialect (östgötska) with its typical melody and drawn-out vowels, not standard Stockholm Swedish. Medium to slightly high, slightly nasal voice, deadpan delivery with unexpected pauses.'],
 hanas:['Pixel-Hanäs','A Swedish male football podcaster in his forties from Gothenburg. Medium-dark natural voice with a Gothenburg accent, reasoning tempo, more intense when engaged.'],
 isak:['Isak','A Swedish man around thirty from Gothenburg with a Gothenburg accent. Medium pitch, social and playful, talks fast when engaged, diplomatic and a bit over-professional.'],
 jonatan:['Jonatan','A Swedish man around thirty from Gothenburg with a Gothenburg accent. Medium pitch, high energy when happy, whiny and faster when he feels treated unfairly.'],
 august:['August','A Swedish man around thirty from Gothenburg with a Gothenburg accent. Medium-low, firm, controlled and dry voice, shorter sentences when irritated, a bit over-formal.']
};
const SAMPLE='Välkomna hit ikväll. Det här har varit en helt otrolig kväll, och jag måste säga att jag inte trodde att vi skulle få se något sådant här. Siffrorna talar sitt tydliga språk, men frågan är vad som egentligen händer i nästa match. Det ska bli väldigt spännande att följa.';
const SLUG=['isak','jonatan','august'];
// Starter-planen har bara 10 egna röster (Marlin valde att stanna på Starter, 2026-12-20).
// Poddvärdarna lånar röst från studion/presskonferensen. De möts aldrig i samma scen, och de fem värdarna får fem olika röster.
// Starter-planen rymmer 10 röster. Marlins uppdelning (2026-12-20): Olof+Kukkasslan delar, Spångberg+Arnesson delar (Arnessons röst),
// spelarna delar Isaks röst tills vidare; Thapper har egen östgöta-röst.
const ALIAS={kukkasslan:'olof',spangberg:'arnesson',jonatan:'isak',august:'isak',svanemar:'djordjic',hanas:'andersson'};
const OWN=Object.keys(VOICES).filter(k=>!ALIAS[k]);

async function loadVoices(){const r=await db('/rest/v1/babyboys_ai_profiles?select=content&key=eq.voices');try{return JSON.parse(r?.[0]?.content||'{}')}catch{return{}}}
async function saveVoices(v){await db('/rest/v1/babyboys_ai_profiles?on_conflict=key',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{key:'voices',content:JSON.stringify(v),updated_at:new Date().toISOString()}])});}

async function cleanup(){
 try{
  const list=await db('/storage/v1/object/list/'+BUCKET,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:'',limit:200,sortBy:{column:'created_at',order:'asc'}})});
  const old=(list||[]).filter(o=>o.name&&o.created_at&&Date.now()-Date.parse(o.created_at)>2*3600*1000).map(o=>o.name);
  if(old.length)await db('/storage/v1/object/'+BUCKET,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:old})});
 }catch(e){console.error('ai-voice cleanup',e.message);}
}
function voiceKey(who,scene){
 let k=who==='player'?SLUG[scene.player]:who==='caller'?SLUG[scene.call]:/^[0-2]$/.test(String(who))?SLUG[who]:who;
 if(ALIAS[k])k=ALIAS[k];
 return Object.hasOwn(VOICES,k)?k:null;
}
async function pool(items,n,fn){const out=[];let i=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(i<items.length){const k=i++;out[k]=await fn(items[k]).catch(e=>({error:e}));}}));return out;}

module.exports=async(req,res)=>{
 if(req.method!=='POST')return send(res,405,{error:'Method not allowed'});
 try{
  const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!token||token===req.headers.authorization)return send(res,401,{error:'Admin krävs'});
  const who=await fetch(BASE+'/auth/v1/user',{headers:{apikey:PUB,Authorization:'Bearer '+token}});
  if(!who.ok)return send(res,401,{error:'Ogiltig session'});
  const user=await who.json();
  const admins=await db('/rest/v1/babyboys_admins?select=user_id&user_id=eq.'+encodeURIComponent(user.id));
  if(admins.length!==1)return send(res,403,{error:'Endast admin'});
  const {action,scene}=req.body||{};
  const voices=await loadVoices();

  if(action==='status'){return send(res,200,{done:OWN.filter(k=>voices[k]),missing:OWN.filter(k=>!voices[k])});}

  if(action==='design'){
   // Frigör platser: röster för karaktärer som nu lånar röst tas bort hos ElevenLabs.
   for(const k of Object.keys(ALIAS)){if(!voices[k])continue;
    const r=await fetch(EL+'/v1/voices/'+encodeURIComponent(voices[k]),{method:'DELETE',headers:{'xi-api-key':elKey()}});
    if(!r.ok&&r.status!==404)throw Object.assign(Error('ElevenLabs delete '+r.status+' '+(await r.text().catch(()=>'')).slice(0,150)),{status:r.status});
    delete voices[k];await saveVoices(voices);}
   const key=OWN.find(k=>!voices[k]);
   if(!key)return send(res,200,{done:true,created:null,remaining:0});
   const [name,desc]=VOICES[key];
   const d=await el('/v1/text-to-voice/design',{voice_description:desc,text:SAMPLE});
   const gid=d?.previews?.[0]?.generated_voice_id;if(!gid)throw Error('Ingen röstförhandsvisning från ElevenLabs');
   const v=await el('/v1/text-to-voice',{voice_name:'FIFA Babyboys – '+name,voice_description:desc,generated_voice_id:gid});
   if(!v?.voice_id)throw Error('ElevenLabs gav inget voice_id');
   voices[key]=v.voice_id;await saveVoices(voices);
   return send(res,200,{done:false,created:name,remaining:OWN.filter(k=>!voices[k]).length});
  }

  if(action==='tts'){
   if(!scene||!Array.isArray(scene.lines)||scene.lines.length>40)return send(res,400,{error:'Ogiltig scen'});
   const jobs=[];
   scene.lines.forEach((l,i)=>{if(l&&l.who!==undefined&&typeof l.text==='string'&&l.text.trim()){const k=voiceKey(l.who,scene);if(k&&voices[k])jobs.push({i,voice:voices[k],text:l.text.slice(0,600)});}});
   if(!jobs.length)return send(res,200,{audio:{},reason:'no_voices'});
   cleanup();
   const stamp=Date.now()+'-'+Math.random().toString(36).slice(2,8);
   const results=await pool(jobs,3,async j=>{
    const mp3=await el('/v1/text-to-speech/'+encodeURIComponent(j.voice)+'?output_format=mp3_44100_64',{text:j.text,model_id:TTS_MODEL},true);
    const path=`${stamp}-${j.i}.mp3`;
    const up=await fetch(BASE+'/storage/v1/object/'+BUCKET+'/'+path,{method:'POST',headers:{apikey:secret(),Authorization:'Bearer '+secret(),'Content-Type':'audio/mpeg','x-upsert':'true'},body:mp3});
    if(!up.ok)throw Error('Storage '+up.status);
    return{i:j.i,url:BASE+'/storage/v1/object/public/'+BUCKET+'/'+path};
   });
   const audio={};let firstErr=null;
   results.forEach(r=>{if(r?.url)audio[r.i]=r.url;else if(r?.error&&!firstErr)firstErr=r.error;});
   if(firstErr)console.error('ai-voice tts',firstErr.message);
   return send(res,200,{audio,reason:firstErr?String(firstErr.message).slice(0,200):null});
  }
  return send(res,400,{error:'Okänd action'});
 }catch(e){
  console.error('ai-voice',e?.status||'',e?.message);
  const m=String(e?.message||'');
  return send(res,200,{error:true,reason:(e?.status===401?'key':/quota|credit|limit/i.test(m)?'credits':'error'),detail:m.replace(/sk_[\w-]+/g,'[nyckel]').slice(0,220)});
 }
};

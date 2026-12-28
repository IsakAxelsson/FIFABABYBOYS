'use strict';
// Steg 3: röster via ElevenLabs. Bara admin. Nyckeln (ELEVENLABS_API_KEY) finns bara i Vercel.
// Röster bara för kommentatorerna Glenn och Holmgren. Marlin väljer själv röst: tre förslag från beskrivningen
// (Voice Design, ingen kloning) eller en färdig svensk röst ur ElevenLabs röstbibliotek.
// action 'tts': läser upp repliker, lägger mp3-filerna i Storage (rensas efter 2 timmar,
// ljudet arkiveras aldrig) och svarar med en länk per replik.
const BASE=process.env.SUPABASE_URL||'https://xcdbglfngfcmjsgkwntd.supabase.co';
const PUB='sb_publishable_IOazYDDTUjSxnp08fsJ4EQ_INUvrf2r';
const EL='https://api.elevenlabs.io';
const BUCKET='babyboys-voices';
const {LINES:NEWS_INTROS}=require('../news-intro-lines.js');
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
 hanas:['Pixel-Hanäs','A Swedish male football podcaster in his forties from Gothenburg. Clearly audible Gothenburg dialect (göteborgska) with its west-coast melody, not Stockholm Swedish. Medium-dark natural voice, everyday and personal, reasoning tempo, more intense and blunt when engaged.'],
 isak:['Isak','A Swedish man around thirty from Gothenburg with a Gothenburg accent. Medium pitch, social and playful, talks fast when engaged, diplomatic and a bit over-professional.'],
 jonatan:['Jonatan','A Swedish man around thirty from Gothenburg with a Gothenburg accent. Medium pitch, high energy when happy, whiny and faster when he feels treated unfairly.'],
 august:['August','A Swedish man around thirty from Gothenburg with a Gothenburg accent. Medium-low, firm, controlled and dry voice, shorter sentences when irritated, a bit over-formal.']
};
// Marlin 2026-12-20: röst bara för kommentatorerna Glenn och Holmgren. Scenkaraktärerna ovan är text igen;
// beskrivningarna sparas om rösterna tas tillbaka senare.
VOICES.glenn=['Pixel-Glenn','A Swedish male football commentator in his sixties with a strong, clearly audible Gothenburg dialect (göteborgska). Very deep, warm, gravelly and melodic voice, relaxed and dry, with sudden bursts of enthusiasm.'];
VOICES.holmgren=['Pixel-Holmgren','A Swedish male football commentator in his fifties speaking neutral central Swedish. Clear, resonant medium-low broadcast voice, calm by default but becomes very fast, loud and intense at dramatic moments.'];
const ACTIVE=['holmgren','glenn'];
const SAMPLE={
 holmgren:'Och där kommer han, han är fri, han skjuter... MÅÅÅL! Vilket mål! Det här är ju helt fantastiskt, mina damer och herrar, vilken kväll vi bjuds på här i FIFA Babyboys!',
 glenn:'Ja du, det där var ju faktiskt riktigt snyggt. Jag har sett mycket fotboll i mina dagar, men den passningen, den var ju gjord med kärlek. Nu får grabbarna allt passa sig.'
};
const MODELS=['eleven_multilingual_v2','eleven_v4','eleven_flash_v2_5'];
const vid=v=>typeof v==='string'?v:v?.id;

async function loadVoices(){const r=await db('/rest/v1/babyboys_ai_profiles?select=content&key=eq.voices');try{return JSON.parse(r?.[0]?.content||'{}')}catch{return{}}}
async function saveVoices(v){await db('/rest/v1/babyboys_ai_profiles?on_conflict=key',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{key:'voices',content:JSON.stringify(v),updated_at:new Date().toISOString()}])});}
async function delVoice(id){
 const r=await fetch(EL+'/v1/voices/'+encodeURIComponent(id),{method:'DELETE',headers:{'xi-api-key':elKey()}});
 if(!r.ok&&r.status!==404&&r.status!==400)throw Object.assign(Error('ElevenLabs delete '+r.status+' '+(await r.text().catch(()=>'')).slice(0,150)),{status:r.status});
}
// Tar bort röster som inte används längre (scenkaraktärerna), så att platserna blir lediga.
async function purge(voices){
 for(const k of Object.keys(voices)){if(k.startsWith('_')||ACTIVE.includes(k))continue;await delVoice(vid(voices[k]));delete voices[k];await saveVoices(voices);}
}
async function setVoice(voices,key,id,label,source){const old=vid(voices[key]);voices[key]={id,label,source};await saveVoices(voices);if(old&&old!==id)await delVoice(old).catch(e=>console.error('ai-voice old',e.message));}

async function cleanup(){
 try{
  const list=await db('/storage/v1/object/list/'+BUCKET,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:'',limit:200,sortBy:{column:'created_at',order:'asc'}})});
  const old=(list||[]).filter(o=>o.name&&o.created_at&&Date.now()-Date.parse(o.created_at)>2*3600*1000).map(o=>o.name);
  if(old.length)await db('/storage/v1/object/'+BUCKET,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefixes:old})});
 }catch(e){console.error('ai-voice cleanup',e.message);}
}
async function pool(items,n,fn){const out=[];let i=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(i<items.length){const k=i++;out[k]=await fn(items[k]).catch(e=>({error:e}));}}));return out;}
const okKey=k=>ACTIVE.includes(k);

// Testkod för kompisar (Marlin 2026-12-21): BB_GUEST_CODE i Vercel eller nyckeln guest_code i babyboys_ai_profiles. Ger bara förhandsvisning, inget sparas.
let guestCache=null;
async function guestCodeValue(){if(process.env.BB_GUEST_CODE)return String(process.env.BB_GUEST_CODE).trim();
 if(!guestCache||Date.now()-guestCache.at>300000){const r=await db('/rest/v1/babyboys_ai_profiles?select=content&key=eq.guest_code').catch(()=>[]);guestCache={at:Date.now(),v:String(r?.[0]?.content||'').trim()};}return guestCache.v;}
async function guestOk(req){const c=await guestCodeValue(),g=String(req.headers['x-bb-guest']||'').trim();if(c.length<6||g.length!==c.length)return false;return require('crypto').timingSafeEqual(Buffer.from(g),Buffer.from(c));}
// Kostnadsvakt (Marlin 2026-12-21): månadens Claude-kostnad (loggas av api/ai-scene) + ElevenLabs-krediter.
// Får läsas av alla besökare (Marlin), men bara admin kan ändra budgeten.
async function costsReport(res){

   const month=new Date().toISOString().slice(0,7);
   const [u,b,hist]=await Promise.all([
    db('/rest/v1/babyboys_ai_usage?select=*&month=eq.'+month).catch(()=>[]),
    db('/rest/v1/babyboys_ai_profiles?select=content&key=eq.budget').catch(()=>[]),
    db('/rest/v1/babyboys_ai_usage?select=month,calls,cost_usd&order=month.desc&limit=6').catch(()=>[])
   ]);
   let budget={kr:100,autostop:false};try{budget={...budget,...JSON.parse(b?.[0]?.content||'{}')}}catch{}
   let eleven=null;
   try{const r=await fetch(EL+'/v1/user/subscription',{headers:{'xi-api-key':elKey()}});
    if(r.ok){const d=await r.json();eleven={used:d.character_count,limit:d.character_limit,reset:d.next_character_count_reset_unix,tier:d.tier};}
    else eleven={error:'ElevenLabs '+r.status};}catch(e){eleven={error:String(e?.message||e).slice(0,80)};}
   return send(res,200,{month,claude:u?.[0]||{calls:0,cost_usd:0},history:hist||[],budget,eleven,usdSek:10});
  
}
// Marlin 2026-12-23: bara admin får göra sådant som kostar (röster). Testlänken når bara gratis status.
// Marlin 2026-12-23: sådant som kostar får bara startas av admin under en pågående spelkväll
// (aktiv kväll i databasen, inte avslutad, daterad i dag eller i går).
async function nightActive(){
 try{
  const r=await db('/rest/v1/babyboys_state?id=eq.1&select=ae:data->>activeEvening,ev:data->evenings');
  const row=r?.[0];if(!row?.ae)return false;
  const e=(Array.isArray(row.ev)?row.ev:[]).find(x=>x&&x.id===row.ae);if(!e||e.closed)return false;
  const d=Date.parse(String(e.date||'')+'T12:00:00Z');if(!Number.isFinite(d))return false;
  return Date.now()-d<36*3600*1000&&d-Date.now()<36*3600*1000;
 }catch{return false;}
}
// Åtgärder som kostar och därför kräver pågående spelkväll (ramsinspelning är inställning och undantas).
const NIGHT_ACTIONS=['tts','design_previews','news_intro_make'];
const GUEST_ACTIONS=['status','chant_status'];
module.exports=async(req,res)=>{
 if(req.method!=='POST')return send(res,405,{error:'Method not allowed'});
 try{
  if(req.body?.action==='costs')return await costsReport(res);
  const guest=await guestOk(req);
  if(guest){if(!GUEST_ACTIONS.includes(req.body?.action))return send(res,403,{error:'Testkoden räcker inte för det här'});
}
  else{
  const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!token||token===req.headers.authorization)return send(res,401,{error:'Admin krävs'});
  const who=await fetch(BASE+'/auth/v1/user',{headers:{apikey:PUB,Authorization:'Bearer '+token}});
  if(!who.ok)return send(res,401,{error:'Ogiltig session'});
  const user=await who.json();
  const admins=await db('/rest/v1/babyboys_admins?select=user_id&user_id=eq.'+encodeURIComponent(user.id));
  if(admins.length!==1)return send(res,403,{error:'Endast admin'});
  }
  const body=req.body||{};const {action}=body;
  if(NIGHT_ACTIONS.includes(action)&&!await nightActive())return send(res,200,{error:true,reason:'no_night',detail:'Ingen pågående spelkväll'});
  const voices=await loadVoices();
  const model=MODELS.includes(voices._model)?voices._model:(process.env.ELEVENLABS_TTS_MODEL||MODELS[0]);

  if(action==='status'){
   return send(res,200,{model,models:MODELS,voices:ACTIVE.map(k=>({key:k,name:VOICES[k][0],label:voices[k]?.label||(vid(voices[k])?'vald':null),ready:!!vid(voices[k])})),old:Object.keys(voices).filter(k=>!k.startsWith('_')&&!okKey(k)).length});
  }
  if(action==='budget_set'){
   if(guest)return send(res,403,{error:'Endast admin'});
   const kr=Math.max(0,Math.min(5000,Math.round(Number(body.kr)||0)));
   const v={kr,autostop:!!body.autostop};
   await db('/rest/v1/babyboys_ai_profiles?on_conflict=key',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{key:'budget',content:JSON.stringify(v),updated_at:new Date().toISOString()}])});
   return send(res,200,{budget:v});
  }
  if(action==='model'){if(!MODELS.includes(body.model))return send(res,400,{error:'Okänd modell'});voices._model=body.model;await saveVoices(voices);return send(res,200,{model:body.model});}

  // Tre förslag från beskrivningen. Inget sparas förrän Marlin väljer ett.
  if(action==='design_previews'){
   if(!okKey(body.key))return send(res,400,{error:'Okänd röst'});
   const extra=String(body.extra||'').slice(0,300);
   const d=await el('/v1/text-to-voice/design',{voice_description:(VOICES[body.key][1]+' '+extra).trim().slice(0,1000),text:SAMPLE[body.key]});
   return send(res,200,{previews:(d?.previews||[]).slice(0,3).map(p=>({gid:p.generated_voice_id,audio:'data:'+(p.media_type||'audio/mpeg')+';base64,'+p.audio_base_64}))});
  }
  if(action==='design_pick'){
   if(!okKey(body.key)||typeof body.gid!=='string')return send(res,400,{error:'Ogiltigt val'});
   await purge(voices);
   const [name,desc]=VOICES[body.key];
   const v=await el('/v1/text-to-voice',{voice_name:'FIFA Babyboys – '+name,voice_description:desc,generated_voice_id:body.gid});
   if(!v?.voice_id)throw Error('ElevenLabs gav inget voice_id');
   await setVoice(voices,body.key,v.voice_id,String(body.label||'Eget förslag').slice(0,60),'design');
   return send(res,200,{ok:true});
  }
  // Marlin 2026-12-21: klistra in röst-ID för en röst han själv lagt till under "My Voices" på elevenlabs.io.
  // Marlins egna sparade röster i ElevenLabs (My Voices): hittas på namn ("Glenn…", "Niklas Holmgren…") och kopplas.
  // Egna kloner (category cloned som inte kommer från biblioteket) kopplas inte: kloning av riktiga personers röster är inte tillåten.
  if(action==='assign_saved'){
   const d=await fetch(EL+'/v1/voices',{headers:{'xi-api-key':elKey()}});
   if(!d.ok)return send(res,200,{error:true,reason:'error',detail:'ElevenLabs '+d.status});
   const list=((await d.json()).voices||[]).filter(v=>v.category!=='premade'&&!/^FIFA Babyboys/i.test(v.name||''));
   const want={glenn:/glenn/i,holmgren:/holmgren|niklas/i};const result={};
   for(const key of ACTIVE){
    const hits=list.filter(v=>want[key].test(v.name||''));
    if(!hits.length){result[key]={found:false};continue;}
    const v=hits[0];const fromLib=!!(v.sharing&&(v.sharing.status==='copied'||v.sharing.original_voice_id||v.sharing.public_owner_id));
    if(v.category==='cloned'&&!fromLib){result[key]={found:true,blocked:true,name:v.name};continue;}
    const prev=voices[key]||{};const old=vid(prev);
    voices[key]={id:v.voice_id,label:'Egen: '+String(v.name).slice(0,50),source:'manual'};await saveVoices(voices);
    if(old&&old!==v.voice_id&&prev.source!=='manual')await delVoice(old).catch(e=>console.error('ai-voice old',e.message));
    result[key]={found:true,name:v.name,category:v.category};
   }
   return send(res,200,{ok:true,result});
  }
  if(action==='use_voice'){
   // Tar ett röst-ID eller en länk (t.ex. elevenlabs.io/voices/<id>). Finns rösten inte bland dina röster
   // letas den upp i röstbiblioteket och läggs till automatiskt.
   const ids=String(body.voice||'').match(/[A-Za-z0-9]{20}/g);
   const id=ids&&ids[ids.length-1];
   if(!okKey(body.key)||!id)return send(res,400,{error:'Hittade inget röst-ID. Det ska vara 20 tecken, t.ex. 21m00Tcm4TlvDq8ikWAM.'});
   const H={headers:{'xi-api-key':elKey()}};
   let useId=id,name='',src='manual';
   const r=await fetch(EL+'/v1/voices/'+id,H);
   if(r.ok){name=(await r.json()).name||'';}
   else{
    let hit=null;
    for(const q of ['voice_ids='+id,'search='+id]){
     const s2=await fetch(EL+'/v1/shared-voices?page_size=30&'+q,H);
     if(!s2.ok)continue;
     hit=((await s2.json()).voices||[]).find(v=>v.voice_id===id);
     if(hit)break;
    }
    if(!hit)return send(res,200,{error:true,reason:'error',detail:'Hittade inte rösten. Öppna den på elevenlabs.io, klicka "Add to my voices" och försök igen.'});
    const v=await el('/v1/voices/add/'+encodeURIComponent(hit.public_owner_id)+'/'+encodeURIComponent(id),{new_name:'FIFA Babyboys – '+VOICES[body.key][0]});
    if(!v?.voice_id)throw Error('ElevenLabs gav inget voice_id');
    useId=v.voice_id;name=hit.name||'';src='library';
   }
   const old=vid(voices[body.key]);voices[body.key]={id:useId,label:(src==='library'?'Bibliotek: ':'Egen: ')+String(name).slice(0,50),source:src};await saveVoices(voices);
   return send(res,200,{ok:true,name});
  }
  // Röstbiblioteket: färdiga röster som riktiga svenskar lagt upp.
  if(action==='library'){
   const q=new URLSearchParams({page_size:'24',language:'sv',gender:'male'});
   if(body.search)q.set('search',String(body.search).slice(0,60));
   if(body.accent)q.set('accent',String(body.accent).slice(0,40));
   const r=await fetch(EL+'/v1/shared-voices?'+q,{headers:{'xi-api-key':elKey()}});
   if(!r.ok)throw Object.assign(Error('ElevenLabs '+r.status+' '+(await r.text().catch(()=>'')).slice(0,150)),{status:r.status});
   const d=await r.json();
   return send(res,200,{voices:(d.voices||[]).filter(v=>v.preview_url&&v.public_owner_id&&v.voice_id).map(v=>({owner:v.public_owner_id,id:v.voice_id,name:String(v.name||'').slice(0,60),accent:v.accent||'',age:v.age||'',desc:String(v.description||v.descriptive||'').slice(0,160),preview:v.preview_url}))});
  }
  if(action==='library_pick'){
   if(!okKey(body.key)||!/^[\w-]{4,80}$/.test(String(body.owner))||!/^[\w-]{4,80}$/.test(String(body.id)))return send(res,400,{error:'Ogiltigt val'});
   await purge(voices);
   const v=await el('/v1/voices/add/'+encodeURIComponent(body.owner)+'/'+encodeURIComponent(body.id),{new_name:'FIFA Babyboys – '+VOICES[body.key][0]});
   if(!v?.voice_id)throw Error('ElevenLabs gav inget voice_id');
   await setVoice(voices,body.key,v.voice_id,'Bibliotek: '+String(body.name||'').slice(0,50),'library');
   return send(res,200,{ok:true});
  }

  // Ramsor: en sjungande publikkör (ElevenLabs Music, tar ingen röstplats). Sparas i ai-ramsor/ och återanvänds.
  if(action==='chant_status'){
   const list=await db('/storage/v1/object/list/'+BUCKET,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:'ai-ramsor/',limit:200})});
   return send(res,200,{have:(list||[]).map(o=>String(o.name||'').replace(/\.mp3$/,'')).filter(Boolean)});
  }
  if(action==='chant_make'){
   const key=String(body.key||''),text=String(body.text||'').trim();
   if(!/^(p\d-\d{1,2}|a\d-\d)$/.test(key)||!text||text.length>160)return send(res,400,{error:'Ogiltig ramsa'});
   // Marlin 2026-12-21: första försöket sjöng inte orden. Nu: music_v1 med texten rad för rad,
   // en tydlig försångare som klacken svarar, lugnare tempo och samma rader två gånger.
   const lines=text.split(/(?<=[,!?.])\s+/).map(x=>x.trim()).filter(Boolean).slice(0,6);
   const r=await fetch(EL+'/v1/music?output_format=mp3_44100_128',{method:'POST',headers:{'xi-api-key':elKey(),'Content-Type':'application/json'},body:JSON.stringify({model_id:'music_v1',composition_plan:{
    positive_global_styles:['football terrace chant','Swedish language lyrics sung clearly word for word','one loud male lead singer with clear diction','large male crowd repeating the same words in unison','simple chant melody','95 BPM','stadium reverb','handclaps','bass drum'],
    negative_global_styles:['mumbled vocals','vocalise without words','humming','English lyrics','pop production','instrumental','female vocals','autotune'],
    sections:[{section_name:'Chant',positive_local_styles:['lead singer sings every word clearly','crowd joins in'],negative_local_styles:['improvised lyrics'],duration_ms:7000,lines},
     {section_name:'Chant repeat',positive_local_styles:['whole crowd sings the same words louder'],negative_local_styles:['new lyrics'],duration_ms:7000,lines}]},respect_sections_durations:true})});
   if(!r.ok){const t=await r.text().catch(()=>'');throw Object.assign(Error('ElevenLabs music '+r.status+' '+t.slice(0,200)),{status:r.status});}
   const mp3=Buffer.from(await r.arrayBuffer());
   const up=await fetch(BASE+'/storage/v1/object/'+BUCKET+'/ai-ramsor/'+key+'.mp3',{method:'POST',headers:{apikey:secret(),Authorization:'Bearer '+secret(),'Content-Type':'audio/mpeg','x-upsert':'true','cache-control':'max-age=300'},body:mp3});
   if(!up.ok)throw Error('Storage '+up.status);
   return send(res,200,{ok:true,url:BASE+'/storage/v1/object/public/'+BUCKET+'/ai-ramsor/'+key+'.mp3'});
  }

  // Röster före Breaking News: fasta texter ur news-intro-lines.js, sparas i ai-nyheter/ och återanvänds.
  // En redan inspelad replik spelas aldrig in igen, så varje replik kostar bara en gång.
  if(action==='news_intro_status'||action==='news_intro_make'){
   const list=await db('/storage/v1/object/list/'+BUCKET,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prefix:'ai-nyheter/',limit:200})});
   const have=(list||[]).map(o=>String(o.name||'').replace(/\.mp3$/,'')).filter(Boolean);
   if(action==='news_intro_status')return send(res,200,{have});
   const line=NEWS_INTROS.find(l=>l.key===body.key);
   if(!line)return send(res,400,{error:'Okänd replik'});
   if(have.includes(line.key))return send(res,200,{ok:true,existed:true});
   if(!vid(voices[line.who]))return send(res,200,{error:true,reason:'no_voices',detail:'Rösten för '+VOICES[line.who][0]+' saknas'});
   const mp3=await el('/v1/text-to-speech/'+encodeURIComponent(vid(voices[line.who]))+'?output_format=mp3_44100_128',{text:line.text,model_id:model,...(model==='eleven_flash_v2_5'?{language_code:'sv'}:{})},true);
   const up=await fetch(BASE+'/storage/v1/object/'+BUCKET+'/ai-nyheter/'+line.key+'.mp3',{method:'POST',headers:{apikey:secret(),Authorization:'Bearer '+secret(),'Content-Type':'audio/mpeg','x-upsert':'true','cache-control':'max-age=86400'},body:mp3});
   if(!up.ok)throw Error('Storage '+up.status);
   return send(res,200,{ok:true});
  }

  // Vakternas rop i paskagg.js (Marlin 2026-12-27). Ropet säger ett namn, så texten och ljudet ligger i den privata tabellen
  // och aldrig i Storage, som är öppet. En påhittad röst görs, läser ropet och tas bort igen. Finns ljudet spelas inget mer in.
  if(String(action).startsWith('agg_ljud_')){
   // Fnissen är tre och turas om (Marlin)
   const FNISS=['agg_fniss','agg_fniss2','agg_fniss3'];
   const saved=async k=>(await db('/rest/v1/babyboys_ai_profiles?select=key&key=eq.'+k)).length>0;
   const free=async()=>{for(const k of FNISS)if(!await saved(k))return k;return null;};
   if(action==='agg_ljud_status')return send(res,200,{have:await saved('agg_ljud'),fniss:!await free()});
   const fniss=body.ljud==='fniss',key=fniss?await free():'agg_ljud',have=!key||await saved(key);
   if(have)return send(res,200,{have});
   const about='An elderly Swedish male security guard in his late sixties. Very dark, deep, gravelly and slightly worn voice, out of breath. He shouts angrily at the top of his lungs across a football pitch. Native Swedish speaker.';
   if(action==='agg_ljud_roster'){
    const d=await el('/v1/text-to-voice/design',{model_id:'eleven_ttv_v4',voice_description:about,text:'[shouting] Stanna! Hör du vad jag säger? Stopp! Kom tillbaka hit med detsamma! Jag är alldeles för gammal för att springa så här!'});
    return send(res,200,{gids:(d?.previews||[]).slice(0,3).map(p=>p.generated_voice_id)});
   }
   // Streakerns fniss: en vuxen man, ett ljud utan ord. Kräver ingen röst.
   if(action==='agg_ljud_prov'&&fniss){
    const mp3=await el('/v1/sound-generation?output_format=mp3_44100_64',{text:'A grown man giggling mischievously to himself, high-pitched, silly and breathless, cartoon comedy, close-up, no words, no music, no background noise',duration_seconds:2.5,prompt_influence:.6},true);
    return send(res,200,{audio:'data:audio/mpeg;base64,'+mp3.toString('base64')});
   }
   if(action==='agg_ljud_prov'){
    if(!/^[\w-]{4,80}$/.test(String(body.gid)))return send(res,400,{error:'Ogiltigt val'});
    const text=(await db('/rest/v1/babyboys_ai_profiles?select=content&key=eq.agg_rop'))[0]?.content;if(!text)throw Error('Texten till ropet saknas');
    const v=await el('/v1/text-to-voice',{voice_name:'FIFA Babyboys – Vakten',voice_description:about,generated_voice_id:body.gid});
    if(!v?.voice_id)throw Error('ElevenLabs gav inget voice_id');
    try{const mp3=await el('/v1/text-to-speech/'+encodeURIComponent(v.voice_id)+'?output_format=mp3_44100_64',{text:'[shouting] '+text,model_id:'eleven_v4',language_code:'sv'},true);
     return send(res,200,{audio:'data:audio/mpeg;base64,'+mp3.toString('base64')});}
    finally{await delVoice(v.voice_id).catch(e=>console.error('ai-voice vakten',e.message));}
   }
   if(action==='agg_ljud_spara'){
    if(typeof body.audio!=='string'||body.audio.length>400000||!/^data:audio\/mpeg;base64,[A-Za-z0-9+/]+=*$/.test(body.audio))return send(res,400,{error:'Ogiltigt ljud'});
    const taken=fniss?FNISS.slice(0,FNISS.indexOf(key)):[];
    for(const k of taken)if((await db('/rest/v1/babyboys_ai_profiles?select=content&key=eq.'+k))[0]?.content===body.audio)return send(res,200,{have:false,saved:taken.length,detail:'Det fnisset är redan sparat ('+taken.length+' av 3). Tryck på nästa'});
    await db('/rest/v1/babyboys_ai_profiles',{method:'POST',headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify([{key,content:body.audio,updated_at:new Date().toISOString()}])});
    const n=taken.length+1;if(fniss&&n<FNISS.length)return send(res,200,{have:false,saved:n,detail:'Fniss '+n+' av 3 är sparat. Tryck på nästa'});
    return send(res,200,{have:true,saved:n});
   }
  }

  // Uppläsning: lines=[{who:'holmgren'|'glenn',text}]. Ljudet ligger i Storage i högst 2 timmar.
  if(action==='tts'){
   const lines=body.lines||body.scene?.lines;
   if(!Array.isArray(lines)||lines.length>6)return send(res,400,{error:'Ogiltiga repliker'});
   const jobs=[];
   lines.forEach((l,i)=>{if(l&&okKey(l.who)&&vid(voices[l.who])&&typeof l.text==='string'&&l.text.trim())jobs.push({i,voice:vid(voices[l.who]),text:l.text.slice(0,600)});});
   if(!jobs.length)return send(res,200,{audio:{},reason:'no_voices'});
   cleanup();
   const stamp=Date.now()+'-'+Math.random().toString(36).slice(2,8);
   const results=await pool(jobs,3,async j=>{
    const mp3=await el('/v1/text-to-speech/'+encodeURIComponent(j.voice)+'?output_format=mp3_44100_64',{text:j.text,model_id:model,...(model==='eleven_flash_v2_5'?{language_code:'sv'}:{})},true);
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

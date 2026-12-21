'use strict';
// Steg 2: Claude skriver AI-karaktärernas repliker live, med minne.
// Klienten skickar scenens färdiga mall (vem som pratar i vilken ordning + riktig statistik).
// Här skriver Claude om varje replik i karaktär. Nyckeln finns bara på servern (ANTHROPIC_API_KEY).
// Profilerna ligger i den privata tabellen babyboys_ai_profiles (bara service-nyckeln kan läsa den).
const Anthropic=require('@anthropic-ai/sdk');
const BASE=process.env.SUPABASE_URL||'https://xcdbglfngfcmjsgkwntd.supabase.co';
const PUB='sb_publishable_IOazYDDTUjSxnp08fsJ4EQ_INUvrf2r';
const MODEL='claude-opus-5-5';
const send=(res,status,data)=>res.status(status).setHeader('Cache-Control','no-store').json(data);
async function db(path,opts={}){
 const key=process.env.SUPABASE_SECRET_KEY;
 if(!key)throw Error('Missing secret key (SUPABASE_SECRET_KEY saknas i den här miljön)');
 if(!key.startsWith('sb_secret_'))throw Error('SUPABASE_SECRET_KEY har fel format (ska börja med sb_secret_, börjar med '+key.slice(0,4)+'…)');
 const r=await fetch(BASE+path,{...opts,headers:{apikey:key,Authorization:'Bearer '+key,...opts.headers}});
 const data=await r.json().catch(()=>null);
 if(!r.ok)throw Error('Supabase '+r.status);
 return data;
}

const N=['Isak','Jonatan','August'];
const NAMES={olof:'Olof Pund',kukkasslan:'Pixel-Kukkasslan',wenstrom:'Pixel-Wenström',djordjic:'Pixel-Djordjic (Bojan)',niva:'Pixel-Niva',andersson:'Pixel-Andersson (Janne)',olsson:'Pixel-Olsson (Jonas)',svanemar:'Pixel-Svanemar',arnesson:'Pixel-Arnesson',spangberg:'Pixel-Spångberg',thapper:'Pixel-Thapper',hanas:'Pixel-Hanäs',holmgren:'Pixel-Holmgren',glenn:'Pixel-Glenn'};
const TYPES={
 interview:'Olof Pund intervjuar matchens lirare vid sidlinjen direkt efter matchen.',
 press:'Presskonferens före en slutspelsmatch. Pixel-Kukkasslan frågar, alla tre spelarna sitter vid bordet.',
 studio:'Finalstudion strax före finalen.',
 podcast:'Avsnitt av podden Curva Babyboys direkt efter turneringen, med ett FaceTime-samtal till en spelare.',
 gala:"Ballon d'Baby-galan: pristagarna håller tacktal.",
 commentary:'Live-kommentering i kommentatorsbåset direkt efter en registrerad händelse. Pixel-Holmgren är huvudkommentator och reagerar först; Pixel-Glenn kommer ibland in efter med lugnare analys och humor.',
 meeting:'Ledningsgruppens befordringsmöte i soffan framför TV:n (FC27 på skärmen, handkontroller i händerna). Jonatan, August och Isak säger en replik var om förslaget; sedan fattar kapten August beslutet i en separat ruta.'
};
function speaker(who,sc){
 if(who==='player')return N[sc.player]+' (spelarens AI-jag)';
 if(who==='caller')return N[sc.call]+' (spelarens AI-jag, i FaceTime-samtalet)';
 if(/^[0-2]$/.test(String(who)))return N[who]+' (spelarens AI-jag)';
 return NAMES[who]||null;
}
const PROFILE_ORDER=['rules','isak','jonatan','august','olof','kukkasslan','studio','podcast','gala'];
let profileCache=null;
// Kommenteringen sker vid varje mål: skicka bara de profiler den behöver (billigare och snabbare).
const COMMENTARY_PROFILES=['rules','isak','jonatan','august','commentators'];
async function systemPrompt(type){
 if(!profileCache||Date.now()-profileCache.at>=10*60*1000){const rows=await db('/rest/v1/babyboys_ai_profiles?select=key,content');profileCache={at:Date.now(),map:new Map((rows||[]).map(r=>[r.key,r.content]))};}
 const map=profileCache.map;
 const text=['Du är manusförfattaren bakom AI-figurerna på FIFA Babyboys hemsida. Du skriver repliker som visas i pratbubblor (och senare läses upp). Följ profilerna och reglerna nedan noga.']
  .concat((type==='commentary'?COMMENTARY_PROFILES:PROFILE_ORDER).filter(k=>map.has(k)).map(k=>map.get(k))).join('\n\n');
 return text;
}
function memoryText(log){
 return (log||[]).slice(-12).map(s=>{
  const d=new Date(s.at||0).toISOString().slice(0,10);
  const who=s.player!=null?' ('+N[s.player]+')':'';
  return `[${d} ${s.type}${s.phase?' '+s.phase:''}${who}]\n`+(s.lines||[]).map(([w,t])=>`${/^[0-2]$/.test(w)?N[w]:w==='player'?N[s.player]:w==='caller'?(N[s.call]||'Spelaren'):(NAMES[w]||w)}: ${clip(t,300)}`).join('\n');
 }).join('\n\n')||'(inga tidigare scener)';
}
const clip=(s,n)=>String(s??'').slice(0,n);

// Testkod för kompisar (Marlin 2026-12-21): BB_GUEST_CODE i Vercel. Ger bara förhandsvisning, inget sparas.
let guestCache=null;
async function guestCodeValue(){if(process.env.BB_GUEST_CODE)return String(process.env.BB_GUEST_CODE).trim();
 if(!guestCache||Date.now()-guestCache.at>300000){const r=await db('/rest/v1/babyboys_ai_profiles?select=content&key=eq.guest_code').catch(()=>[]);guestCache={at:Date.now(),v:String(r?.[0]?.content||'').trim()};}return guestCache.v;}
async function guestOk(req){const c=await guestCodeValue(),g=String(req.headers['x-bb-guest']||'').trim();if(c.length<6||g.length!==c.length)return false;return require('crypto').timingSafeEqual(Buffer.from(g),Buffer.from(c));}
module.exports=async(req,res)=>{
 if(req.method!=='POST')return send(res,405,{error:'Method not allowed'});
 try{
  if(!await guestOk(req)){
  const token=String(req.headers.authorization||'').replace(/^Bearer /,'');
  if(!token||token===req.headers.authorization)return send(res,401,{error:'Admin krävs'});
  const who=await fetch(BASE+'/auth/v1/user',{headers:{apikey:PUB,Authorization:'Bearer '+token}});
  if(!who.ok)return send(res,401,{error:'Ogiltig session'});
  const user=await who.json();
  const admins=await db('/rest/v1/babyboys_admins?select=user_id&user_id=eq.'+encodeURIComponent(user.id));
  if(admins.length!==1)return send(res,403,{error:'Endast admin'});
  }
  if(!process.env.ANTHROPIC_API_KEY)return send(res,503,{error:'ANTHROPIC_API_KEY saknas'});

  const {scene,facts}=req.body||{};
  if(!scene||!Object.hasOwn(TYPES,scene.type)||!Array.isArray(scene.lines)||scene.lines.length>40)return send(res,400,{error:'Ogiltig scen'});
  const slots=[];
  scene.lines.forEach((l,i)=>{if(l&&l.who!==undefined&&typeof l.text==='string'){const s=speaker(l.who,scene);if(s)slots.push({i,who:s+(l.who==='kukkasslan'&&/^[0-2]$/.test(String(l.to))?' (frågar '+N[l.to]+')':''),draft:clip(l.text,400)});}});
  if(!slots.length)return send(res,400,{error:'Inga repliker'});

  const short=scene.type==='commentary';
  const [system,state,news]=short?[await systemPrompt(scene.type),{},[]]:await Promise.all([
   systemPrompt(scene.type),
   db('/rest/v1/babyboys_state?id=eq.1&select=data').then(r=>r?.[0]?.data||{}),
   db('/rest/v1/babyboys_news?select=headline,created_at&is_active=eq.true&order=created_at.desc&limit=12').catch(()=>[])
  ]);
  const cast=[...new Set(slots.map(s=>s.who))].join(', ');
  const user_msg=[
   `SCEN: ${TYPES[scene.type]}${scene.phase?' Rond: '+clip(scene.phase,30)+'.':''}`,
   `MEDVERKANDE: ${cast}`,
   `RIKTIG STATISTIK OCH FAKTA (använd bara detta som fotbollsfakta):\n${clip(typeof facts==='string'?facts:JSON.stringify(facts||{}),short?3000:6000)}`,
   // Marlin 2026-12-21: kommenteringen körs med kortare underlag (utan nyheter och minne) för att hålla nere kostnaden.
   ...(short?[]:[`SENASTE NYHETERNA PÅ SIDAN (rubriker, får refereras):\n${(news||[]).map(n=>'- '+clip(n.headline,160)).join('\n')||'(inga)'}`,
   `MINNE – TIDIGARE SCENER (bygg vidare på dem, följ upp gamla svar och running jokes, men upprepa inte samma skämt eller formuleringar):\n${memoryText(state.aiLog)}`]),
   `MALL – exakt ${slots.length} repliker i den här ordningen. Mallens text är bara ett utkast med korrekta siffror; skriv en ny och MYCKET roligare replik för varje plats, i karaktär (komedi först: varje fråga har en pik eller absurd vinkel, varje svar en punchline eller ett oväntat utspel), så att det blir ett sammanhängande samtal där varje replik reagerar på den förra. Behåll samma talare och ungefär samma innehåll/funktion per plats (fråga förblir fråga, uppringning förblir uppringning, sista repliken avslutar). Max 3 meningar per replik.${scene.type==='press'?' På presskonferensen börjar Kukkasslan VARJE fråga med namnet på spelaren han frågar (t.ex. "August, ..."), så att publiken förstår vem frågan gäller.':''}${scene.type==='commentary'?' KOMMENTERING: replikerna läses upp direkt efter händelsen, så håll dem KORTA: 1–2 meningar per replik (Holmgren max ca 20 ord, Glenn max ca 25 ord), ingen inledning. Behåll utkastets intensitet (vanligt mål ≠ hattrick ≠ final). Hitta inte på skott, räddningar, minuter eller detaljer i spelet; använd bara registrerade händelser och siffrorna ovan. Variera utropen.':''}`,
   slots.map((s,k)=>`${k+1}. ${s.who}: ${s.draft}`).join('\n'),
   `Svara med JSON: {"lines": [${slots.length} strängar]} – bara replikens text, utan talarens namn.`
  ].join('\n\n');

  // Tål mellanslag, radbrytningar och citattecken runt nyckeln (vanligt när den klistras in i Vercel).
  const apiKey=String(process.env.ANTHROPIC_API_KEY).trim().replace(/^["']|["']$/g,'').trim();
  if(!apiKey.startsWith('sk-ant-'))return send(res,200,{lines:null,reason:'key',detail:'ANTHROPIC_API_KEY har fel format (ska börja med sk-ant-, börjar med '+apiKey.slice(0,4)+'…, längd '+apiKey.length+')'});
  const client=new Anthropic({apiKey,authToken:null,timeout:50000,maxRetries:1});
  const response=await client.beta.messages.create({
   model:MODEL,
   max_tokens:short?2000:6000,
   betas:['server-side-fallback-2026-07-01'],
   fallbacks:'default',
   output_config:{effort:'low',format:{type:'json_schema',schema:{type:'object',properties:{lines:{type:'array',items:{type:'string'}}},required:['lines'],additionalProperties:false}}},
   system:[{type:'text',text:system,cache_control:{type:'ephemeral'}}],
   messages:[{role:'user',content:user_msg}]
  });
  if(response.stop_reason==='refusal')return send(res,200,{lines:null,reason:'refusal'});
  if(response.stop_reason==='max_tokens')return send(res,200,{lines:null,reason:'max_tokens'});
  const text=response.content.filter(b=>b.type==='text').map(b=>b.text).join('');
  let out;try{out=JSON.parse(text).lines;}catch{return send(res,200,{lines:null,reason:'parse'});}
  if(!Array.isArray(out)||out.length!==slots.length||out.some(t=>typeof t!=='string'||!t.trim()))return send(res,200,{lines:null,reason:'shape'});
  const lines=scene.lines.map(l=>l);
  slots.forEach((s,k)=>{lines[s.i]={...scene.lines[s.i],text:clip(out[k].trim(),500)};});
  console.log('ai-scene',scene.type,JSON.stringify(response.usage||{}));
  return send(res,200,{lines});
 }catch(e){
  const status=e?.status;
  console.error('ai-scene',status||'',e?.message);
  // Slut på krediter/ogiltig nyckel: klienten faller tillbaka på mallen och kan visa en varning för admin.
  const reason=status===401?'key':(status===400&&/credit/i.test(e?.message||''))?'credits':status===429?'rate':'error';
  // Detalj för felsökning (bara admin når hit): statuskod + början av felmeddelandet, aldrig nyckeln.
  const detail=((status?status+' ':'')+String(e?.name||'')+': '+String(e?.message||'')).replace(/sk-ant-[\w-]+/g,'[nyckel]').slice(0,220);
  return send(res,200,{lines:null,reason,detail});
 }
};
module.exports.config={maxDuration:60};

'use strict';
const test=require('node:test'),assert=require('node:assert');
const {LINES,OLD,pick,turn}=require('../news-intro-lines.js');
process.env.SUPABASE_SECRET_KEY='x';process.env.ELEVENLABS_API_KEY='x';
const handler=require('../api/ai-voice.js');
test('fyrtio repliker med unika nycklar och kända röster',()=>{
 assert.equal(LINES.length,40);assert.equal(new Set(LINES.map(l=>l.key)).size,40);
 assert.ok(LINES.every(l=>/^[a-z-]+$/.test(l.key)&&['holmgren','glenn'].includes(l.who)));
});
test('servern: ingen replik kommer igen förrän alla har hörts, och bara inspelade väljs',()=>{
 const all=LINES.map(l=>l.key),seq=Array.from({length:80},(_,i)=>turn(48+i,all).key);
 for(let i=0;i<=40;i++)assert.equal(new Set(seq.slice(i,i+40)).size,40);
 assert.ok(!OLD.some(l=>seq.slice(0,30).includes(l.key)));
 for(let n=1;n<200;n++)assert.ok(['breaking','mackan'].includes(turn(n,['breaking','mackan','okänd']).key));
 assert.equal(turn(50,[]),null);
});
test('reserven: aldrig samma replik två gånger i rad, och alla används',()=>{
 let last=null;const used=new Set();
 for(let i=0;i<500;i++){const k=pick('nyhet-'+i,last).key;assert.notEqual(k,last);used.add(k);last=k;}
 assert.equal(used.size,10);assert.equal(pick('a',null).key,pick('a',null).key);
});
// Låtsad Supabase och ElevenLabs. Räknar inspelningar, eftersom varje sådan kostar.
const nu={ae:'e',ev:[{id:'e',date:new Date().toISOString().slice(0,10)}]};
async function call(body,{admin=true,have=[],night=true}={}){
 const tts=[],uploads=[];const json=(d,ok=true)=>({ok,status:ok?200:401,json:async()=>d,text:async()=>'',arrayBuffer:async()=>new ArrayBuffer(8)});
 global.fetch=async(url,o={})=>{
  if(url.includes('/text-to-speech/')){tts.push({url,...JSON.parse(o.body)});return json({});}
  if(url.includes('/object/list/'))return json(have.map(k=>({name:k+'.mp3'})));
  if(url.includes('/storage/v1/object/')){uploads.push(url);return json({});}
  if(url.includes('/auth/v1/user'))return json({id:'u'},admin);
  if(url.includes('babyboys_admins'))return json([{user_id:'u'}]);
  if(url.includes('babyboys_state'))return json(night?[nu]:[]);
  if(url.includes('key=eq.voices'))return json([{content:JSON.stringify({holmgren:{id:'H'},glenn:{id:'G'}})}]);
  return json([]);
 };
 let out;const res={status(s){out={status:s};return this},setHeader(){return this},json(d){out.data=d;return this}};
 await handler({method:'POST',headers:{authorization:'Bearer t'},body},res);
 return{...out,tts,uploads};
}
test('spelar in serverns egen text med rätt röst och sparar filen',async()=>{
 const r=await call({action:'news_intro_make',key:'plingade',text:'något annat'});
 assert.equal(r.data.ok,true);assert.equal(r.tts.length,1);assert.match(r.tts[0].url,/\/G\?/);
 assert.equal(r.tts[0].text,LINES.find(l=>l.key==='plingade').text);assert.match(r.uploads[0],/ai-nyheter\/plingade\.mp3$/);
});
test('redan inspelad, okänd nyckel eller ej admin kostar ingenting',async()=>{
 for(const r of [await call({action:'news_intro_make',key:'breaking'},{have:['breaking']}),await call({action:'news_intro_make',key:'../x'}),await call({action:'news_intro_make',key:'breaking'},{admin:false}),await call({action:'news_intro_make',key:'breaking'},{night:false})])assert.equal(r.tts.length,0);
});

test('vakternas rop: bara admin, rösten tas bort igen, och ett sparat rop görs aldrig om',async()=>{
 const run=async(body,{have=false,admin=true}={})=>{
  const log=[];const json=(d,ok=true)=>({ok,status:ok?200:401,json:async()=>d,text:async()=>'',arrayBuffer:async()=>new ArrayBuffer(8)});
  global.fetch=async(url,o={})=>{
   log.push((o.method||'GET')+' '+url.replace(/^https:\/\/[^/]+/,'').split('?')[0]+(o.body?' '+o.body:''));
   if(url.includes('/auth/v1/user'))return json({id:'u'},admin);
   if(url.includes('babyboys_admins'))return json([{user_id:'u'}]);
   if(url.includes('key=eq.agg_ljud'))return json(have?[{key:'agg_ljud'}]:[]);
   if(url.includes('key=eq.agg_rop'))return json([{content:'TESTROP!'}]);
   if(url.endsWith('/text-to-voice/design'))return json({previews:[{generated_voice_id:'gid1'},{generated_voice_id:'gid2'}]});
   if(url.endsWith('/text-to-voice'))return json({voice_id:'V1'});
   return json([]);
  };
  let out;const res={status(s){out={status:s};return this},setHeader(){return this},json(d){out.data=d;return this}};
  await handler({method:'POST',headers:{authorization:'Bearer t'},body},res);return{...out,paid:log.filter(l=>/\/v1\/text-to/.test(l)),log};
 };
 assert.equal((await run({action:'agg_ljud_roster'},{admin:false})).status,401);
 assert.deepEqual((await run({action:'agg_ljud_roster'})).data,{gids:['gid1','gid2']});
 const prov=await run({action:'agg_ljud_prov',gid:'gid1'});
 assert.match(prov.data.audio,/^data:audio\/mpeg;base64,/);assert.match(prov.paid[1],/TESTROP!/);assert.ok(prov.log.some(l=>l.startsWith('DELETE /v1/voices/V1')));
 assert.equal((await run({action:'agg_ljud_spara',audio:'data:text/html;base64,AA=='})).status,400);
 const fniss=await run({action:'agg_ljud_prov',ljud:'fniss'});assert.match(fniss.data.audio,/^data:audio/);assert.ok(fniss.log.some(l=>l.startsWith('POST /v1/sound-generation')));assert.equal(fniss.paid.length,0); // ingen röst skapas
 assert.ok((await run({action:'agg_ljud_spara',ljud:'fniss',audio:fniss.data.audio})).log.some(l=>l.startsWith('POST /rest')&&l.includes('"agg_fniss"')));
 assert.deepEqual((await run({action:'agg_ljud_spara',audio:prov.data.audio})).data,{have:true,saved:1});
 for(const action of ['agg_ljud_roster','agg_ljud_prov','agg_ljud_spara']){const r=await run({action,gid:'gid1',audio:prov.data.audio},{have:true});assert.deepEqual([r.data,r.paid.length],[{have:true},0]);assert.ok(!r.log.some(l=>l.startsWith('POST /rest')));}
});

test('tre fniss sparas var för sig, samma sparas inte två gånger, och sedan görs inga fler',async()=>{
 const rows={},json=d=>({ok:true,status:200,json:async()=>d,text:async()=>'',arrayBuffer:async()=>new ArrayBuffer(8)});let paid=0;
 global.fetch=async(url,o={})=>{
  if(url.includes('/v1/sound-generation'))paid++;
  if(url.includes('/auth/v1/user'))return json({id:'u'});if(url.includes('babyboys_admins'))return json([{user_id:'u'}]);
  if(o.method==='POST'&&url.includes('babyboys_ai_profiles')){for(const r of JSON.parse(o.body))rows[r.key]=r.content;return json([]);}
  const k=url.match(/key=eq\.(\w+)/)?.[1];return json(k&&rows[k]?[{key:k,content:rows[k]}]:[]);
 };
 const run=async body=>{let out;const res={status(){return this},setHeader(){return this},json(d){out=d;return this}};await handler({method:'POST',headers:{authorization:'Bearer t'},body},res);return out;};
 const spara=x=>run({action:'agg_ljud_spara',ljud:'fniss',audio:'data:audio/mpeg;base64,'+x});
 assert.deepEqual([(await spara('AAAA')).saved,(await spara('AAAA')).saved,(await spara('BBBB')).saved],[1,1,2]);
 assert.equal((await run({action:'agg_ljud_status'})).fniss,false);
 assert.equal((await spara('CCCC')).have,true);
 assert.deepEqual(rows,{agg_fniss:'data:audio/mpeg;base64,AAAA',agg_fniss2:'data:audio/mpeg;base64,BBBB',agg_fniss3:'data:audio/mpeg;base64,CCCC'});
 assert.equal((await run({action:'agg_ljud_status'})).fniss,true);
 assert.equal((await run({action:'agg_ljud_prov',ljud:'fniss'})).have,true);assert.equal(paid,0);
});

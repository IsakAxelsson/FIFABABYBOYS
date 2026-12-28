// Egna målljud (Marlin 2026-12-28): var och en har upp till tre ljud på 1–5 sekunder, bara till sin egen figur.
// Ljuden ligger i en privat mapp i Supabase. Vilka de är och hur ofta de spelas står i babyboys_ai_profiles
// under malljud:<namn>. Anropas från api/konto.js, eftersom Vercel har ett tak på antalet API-filer.
const crypto=require('node:crypto');
const {BASE,PLAYERS,service,can}=require('./_konto');
const BUCKET='babyboys-malljud',MAX=3,RATE=24000,NAMES=['isak',...PLAYERS.map(p=>p.toLowerCase())];
const CHANCES=['100','90','80','70','60','50','40','30','20','10','slump','0'],DEFAULT='50';
const LINK_S=24*3600;
const fail=(status,message)=>Object.assign(Error(message),{status});

async function db(path,options){
 const r=await service(path,options);
 if(!r.ok)throw Error('Målljud: Supabase HTTP '+r.status);
 return r.status===204?null:r.json().catch(()=>null);
}
function parse(row){
 let d={};try{d=JSON.parse(row?.content||'{}')||{};}catch{}
 return {chance:CHANCES.includes(d.chance)?d.chance:DEFAULT,sounds:Array.isArray(d.sounds)?d.sounds:[]};
}
const load=async name=>parse((await db('/rest/v1/babyboys_ai_profiles?select=key,content&key=eq.malljud:'+name))[0]);
const store=(name,d)=>db('/rest/v1/babyboys_ai_profiles?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({key:'malljud:'+name,content:JSON.stringify(d),updated_at:new Date().toISOString()})});
// Tillfälliga länkar till filerna. Ett ljud vars fil saknas hoppas över.
async function links(list){
 const paths=list.flatMap(([name,d])=>d.sounds.map(s=>name+'/'+s.id+'.wav'));
 if(!paths.length)return new Map();
 const out=await db('/storage/v1/object/sign/'+BUCKET,{method:'POST',body:JSON.stringify({expiresIn:LINK_S,paths})});
 return new Map(out.filter(x=>x.signedURL).map(x=>[x.path,BASE+'/storage/v1'+(x.signedURL.startsWith('/')?'':'/')+x.signedURL]));
}
const withLinks=(name,d,map)=>({chance:d.chance,sounds:d.sounds.map(s=>({...s,url:map.get(name+'/'+s.id+'.wav')})).filter(s=>s.url)});
// Sidan gör alltid om ljudet till samma format: wav, 16 bitar, mono, 24 kHz. Allt annat nekas.
function wav(base64){
 const b=Buffer.from(typeof base64==='string'?base64:'','base64'),bytes=b.length-44;
 const ok=bytes>0&&b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,16)==='WAVEfmt '&&b.readUInt32LE(16)===16&&b.readUInt16LE(20)===1
  &&b.readUInt16LE(22)===1&&b.readUInt32LE(24)===RATE&&b.readUInt16LE(34)===16&&b.toString('latin1',36,40)==='data'&&b.readUInt32LE(40)===bytes;
 if(!ok)throw fail(400,'Ljudet gick inte att läsa. Försök igen.');
 const secs=bytes/2/RATE;
 if(secs<.99||secs>5.01)throw fail(400,'Ljudet ska vara mellan 1 och 5 sekunder.');
 return {b,secs:Math.round(secs*10)/10};
}

module.exports=async function malljud(who,body){
 if(!can(who,'character'))throw fail(403,'Välj ett eget lösenord först');
 const {action,id}=body;
 // Alla tres ljud: för skärmen där målen trycks in.
 if(action==='malljud_alla'){
  if(!who.admin)throw fail(403,'Endast admin');
  const rows=await db('/rest/v1/babyboys_ai_profiles?select=key,content&key=like.'+encodeURIComponent('malljud:*'));
  const list=NAMES.map(n=>[n,parse(rows.find(r=>r.key==='malljud:'+n))]),map=await links(list);
  return Object.fromEntries(list.map(([n,d])=>[n,withLinks(n,d,map)]));
 }
 // Allt annat gäller bara den som är inloggad. Namnet kommer från inloggningen, aldrig från anropet.
 const me=who.admin?'isak':who.player.toLowerCase(),mine=await load(me);
 if(action==='malljud_spara'){
  if(mine.sounds.length>=MAX)throw fail(400,'Du har redan '+MAX+' ljud. Ta bort ett först.');
  const {b,secs}=wav(body.audio),sound={id:crypto.randomUUID(),secs};
  await db('/storage/v1/object/'+BUCKET+'/'+me+'/'+sound.id+'.wav',{method:'POST',headers:{'Content-Type':'audio/wav','cache-control':'max-age=86400'},body:b});
  mine.sounds.push(sound);await store(me,mine);
 }else if(action==='malljud_bort'){
  if(!mine.sounds.some(s=>s.id===id))throw fail(404,'Ljudet finns inte längre.');
  mine.sounds=mine.sounds.filter(s=>s.id!==id);await store(me,mine);
  await db('/storage/v1/object/'+BUCKET,{method:'DELETE',body:JSON.stringify({prefixes:[me+'/'+id+'.wav']})});
 }else if(action==='malljud_val'){
  if(!CHANCES.includes(body.chance))throw fail(400,'Okänt val');
  mine.chance=body.chance;await store(me,mine);
 }else if(action!=='malljud')throw fail(400,'Okänd åtgärd');
 return withLinks(me,mine,await links([[me,mine]]));
};

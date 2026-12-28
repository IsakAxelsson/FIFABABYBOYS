// Inlogg för August och Jonatan (Marlin 2026-12-25). Admin skapar kontot med personens mejl och får ett
// tillfälligt lösenord att lämna över. Vid första inloggningen måste personen välja ett eget.
const crypto=require('node:crypto');
const {PLAYERS,service,whoIs,can}=require('./_konto');
const malljud=require('./_malljud');
const MIN=8;
// "Min karaktär": det var och en berättar om sig själv. En rad per tillägg i den privata tabellen babyboys_ai_profiles,
// med nyckeln eget:<namn>:<tid>. Tillägg kan bara läggas till, och bara läsas av den som skrev dem (och av AI:n).
const ABOUT_MAX=500,ABOUT_TOTAL=3000;
const send=(res,status,data)=>res.status(status).setHeader('Cache-Control','no-store').json(data);
const fail=(status,message)=>Object.assign(Error(message),{status});
const LETTERS='abcdefghjkmnpqrstuvwxyz23456789'; // utan tecken som är lätta att blanda ihop
const word=()=>Array.from({length:4},()=>LETTERS[crypto.randomInt(LETTERS.length)]).join('');
const tempPassword=()=>[word(),word(),word()].join('-');

async function auth(path,options){
 const r=await service('/auth/v1'+path,options),data=await r.json().catch(()=>null);
 if(!r.ok){console.error('konto',path.split('?')[0].replace(/[0-9a-f-]{36}/,'…'),r.status,data?.error_code||'');throw fail(r.status===422?400:502,r.status===422?'Supabase godtog inte mejladressen eller lösenordet.':'Kontot kunde inte sparas. Försök igen.');}
 return data;
}
async function rows(select,prefix){
 const r=await service('/rest/v1/babyboys_ai_profiles?select='+select+'&key=like.'+encodeURIComponent('eget:'+prefix+'*')+'&order=key.asc');
 if(!r.ok)throw Error('Supabase HTTP '+r.status);
 return r.json();
}
const when=key=>key.split(':').slice(2).join(':').slice(0,24);
const users=async()=>(await auth('/admin/users?page=1&per_page=1000')).users||[];

module.exports=async function handler(req,res){
 if(req.method!=='POST')return send(res,405,{error:'Method not allowed'});
 try{
  const who=await whoIs(req),{action,player,password}=req.body||{};
  if(!who)return send(res,401,{error:'Logga in först'});

  // Eget lösenord: vid första inloggningen eller när man vill byta. Gäller bara den som är inloggad.
  if(action==='password'){
   if(!who.player)return send(res,403,{error:'Gäller bara August och Jonatan'});
   if(typeof password!=='string'||password.length<MIN||password.length>72)return send(res,400,{error:'Lösenordet måste ha minst '+MIN+' tecken.'});
   const same=await service('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:who.email,password})});
   if(same.ok)return send(res,400,{error:'Välj ett annat lösenord än det du har nu.'});
   await auth('/admin/users/'+who.id,{method:'PUT',body:JSON.stringify({password,app_metadata:{babyboys_temp:false}})});
   return send(res,200,{ok:true});
  }

  if(action==='about'||action==='about_add'){
   if(!can(who,'character'))return send(res,403,{error:'Välj ett eget lösenord först'});
   const me=who.admin?'isak':who.player.toLowerCase(),mine=await rows('key,content',me+':');
   if(action==='about_add'){
    const text=String(req.body.text||'').replace(/\s+/g,' ').trim(),used=mine.reduce((n,x)=>n+x.content.length,0);
    if(!text)return send(res,400,{error:'Skriv något först.'});
    if(text.length>ABOUT_MAX)return send(res,400,{error:'Högst '+ABOUT_MAX+' tecken åt gången.'});
    if(used+text.length>ABOUT_TOTAL)return send(res,400,{error:'Det får inte plats mer. Säg till Isak så gör han plats.'});
    const row={key:'eget:'+me+':'+new Date().toISOString()+'-'+crypto.randomBytes(3).toString('hex'),content:text};
    const r=await service('/rest/v1/babyboys_ai_profiles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(row)});
    if(!r.ok)throw Error('Supabase HTTP '+r.status);
    mine.push(row);
   }
   return send(res,200,{entries:mine.map(x=>({at:when(x.key),text:x.content})),left:ABOUT_TOTAL-mine.reduce((n,x)=>n+x.content.length,0)});
  }

  if(String(action).startsWith('malljud'))return send(res,200,await malljud(who,req.body));

  // Text med namn till pratbubblor: lyft_name i pokallyftet och agg_rop i paskagg.js. De ligger i den privata tabellen eftersom koden är öppen.
  if(action==='lyft_name'||action==='agg_rop'){
   if(!can(who,'character'))return send(res,403,{error:'Välj ett eget lösenord först'});
   const r=await service('/rest/v1/babyboys_ai_profiles?select=content&key=eq.'+action);
   if(!r.ok)throw Error('Supabase HTTP '+r.status);
   const out={name:(await r.json())[0]?.content||''};
   if(action==='agg_rop'){const sound=async k=>{const l=await service('/rest/v1/babyboys_ai_profiles?select=content&key=eq.agg_'+k);return l.ok&&(await l.json())[0]?.content;};
    const [ljud,...fniss]=await Promise.all(['ljud','fniss','fniss2','fniss3'].map(sound));if(ljud)out.ljud=ljud;if(fniss.some(Boolean))out.fniss=fniss.filter(Boolean);}
   return send(res,200,out);
  }

  if(!who.admin)return send(res,403,{error:'Endast admin'});
  if(action==='list'){
   // Admin ser att något har lagts till, aldrig vad.
   const [all,keys]=await Promise.all([users(),rows('key','')]);
   return send(res,200,{accounts:PLAYERS.map(p=>{const u=all.find(x=>x.app_metadata?.babyboys_player===p);return {player:p,email:u?.email||null,temp:u?.app_metadata.babyboys_temp===true,added:keys.filter(x=>x.key.startsWith('eget:'+p.toLowerCase()+':')).length};})});
  }
  // Skapar kontot, eller ger det ett nytt tillfälligt lösenord (och ny mejl om den har ändrats).
  if(action==='create'){
   const email=String(req.body.email||'').trim().toLowerCase();
   if(!PLAYERS.includes(player))return send(res,400,{error:'Okänd spelare'});
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200)return send(res,400,{error:'Skriv en riktig mejladress.'});
   const all=await users(),mine=all.find(u=>u.app_metadata?.babyboys_player===player);
   // Rör aldrig ett konto som tillhör någon annan, till exempel admins eget.
   if(all.some(u=>u.id!==mine?.id&&String(u.email).toLowerCase()===email))return send(res,409,{error:'Mejladressen används redan av ett annat konto.'});
   const temporary=tempPassword();
   const body=JSON.stringify({email,password:temporary,email_confirm:true,app_metadata:{babyboys_player:player,babyboys_temp:true}});
   await auth('/admin/users'+(mine?'/'+mine.id:''),{method:mine?'PUT':'POST',body});
   return send(res,200,{player,email,temporary});
  }
  return send(res,400,{error:'Okänd åtgärd'});
 }catch(e){
  if(!e.status)console.error('konto:',e.message);
  return send(res,e.status||500,{error:e.status?e.message:'Något gick fel. Försök igen.'});
 }
};

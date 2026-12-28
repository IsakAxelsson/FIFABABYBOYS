// Vem är inloggad? Används av nyhets- och konto-API:erna. Filen börjar med _ och blir därför ingen egen adress.
// Admin står i tabellen babyboys_admins. August och Jonatan har vanliga Supabase-konton där servern har satt
// app_metadata.babyboys_player. app_metadata kan bara ändras med serverns nyckel, aldrig av användaren själv.
const crypto=require('node:crypto');
const BASE=process.env.SUPABASE_URL||'https://xcdbglfngfcmjsgkwntd.supabase.co';
// Vad var och en får göra utöver det alla besökare kan. Admin får allt. Lägg till en rättighet här
// och kontrollera den med can(who,'...') i det API som ska öppnas.
// news: läsa arkivet och skicka in nyheter. character: berätta mer om sin egen AI-figur.
const RIGHTS={August:['news','character'],Jonatan:['news','character']};
const PLAYERS=Object.keys(RIGHTS);

function service(path,options={}){
 const key=process.env.SUPABASE_SECRET_KEY;
 if(!key)throw Error('SUPABASE_SECRET_KEY saknas');
 return fetch(BASE+path,{...options,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',...options.headers}});
}
// {id,admin:true} för admin, {id,email,player,temp} för August och Jonatan, annars null.
// temp är sant tills det tillfälliga lösenordet har bytts.
async function whoIs(req){
 const bearer=String(req.headers.authorization||'').match(/^Bearer (\S+)$/)?.[1];
 if(!bearer)return null;
 const r=await service('/auth/v1/user',{headers:{Authorization:'Bearer '+bearer}});
 const user=r.ok?await r.json():null;
 if(!user?.id)return null;
 const a=await service('/rest/v1/babyboys_admins?select=user_id&user_id=eq.'+encodeURIComponent(user.id));
 if(!a.ok)throw Error('Supabase HTTP '+a.status);
 const admins=await a.json();
 if(Array.isArray(admins)&&admins.length===1)return {id:user.id,email:user.email,admin:true};
 const player=user.app_metadata?.babyboys_player;
 return PLAYERS.includes(player)?{id:user.id,email:user.email,player,temp:user.app_metadata.babyboys_temp===true}:null;
}
const can=(who,right)=>!!who&&(who.admin===true||(!who.temp&&!!RIGHTS[who.player]?.includes(right)));
function samePassword(a,b){
 if(!a||typeof b!=='string')return false;
 const hash=x=>crypto.createHash('sha256').update(x).digest();
 return crypto.timingSafeEqual(hash(a),hash(b));
}
module.exports={BASE,PLAYERS,service,whoIs,can,samePassword};

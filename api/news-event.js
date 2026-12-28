'use strict';
const {snapshot,plan}=require('./news-event-rules');
const BASE=process.env.SUPABASE_URL||'https://xcdbglfngfcmjsgkwntd.supabase.co';
const PUB='sb_publishable_IOazYDDTUjSxnp08fsJ4EQ_INUvrf2r';
const send=(res,status,data)=>res.status(status).setHeader('Cache-Control','no-store').json(data);
async function db(path,opts={}){
 const key=process.env.SUPABASE_SECRET_KEY;
 if(!key||!key.startsWith('sb_secret_'))throw Error('Missing secret key');
 const r=await fetch(BASE+path,{...opts,headers:{apikey:key,Authorization:'Bearer '+key,...opts.headers}});
 const data=await r.json().catch(()=>null);
 if(!r.ok)throw Error('Supabase '+r.status);
 return data;
}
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
  const {eveningId,matchId,tournamentId,derbyId,phase}=req.body||{};
  const okId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,150}$/.test(x);
  const needs={live:[eveningId,matchId],match_end:[eveningId,matchId],match_start:[eveningId,matchId],evening_end:[eveningId],tournament_end:[eveningId,tournamentId],derby:[derbyId]};
  if(!Object.hasOwn(needs,String(phase))||!needs[phase].every(okId))return send(res,400,{error:'Ogiltig händelse'});
  const state=(await db('/rest/v1/babyboys_state?id=eq.1&select=data'))?.[0]?.data;
  const evening=state?.evenings?.find(e=>e.id===eveningId);
  if(phase!=='derby'&&!evening)return send(res,404,{error:'Spelkvällen saknas'});
  let context;
  if(phase==='derby'){
   const derby=(state?.derbyMatches||[]).find(d=>d.id===derbyId);
   context=derby&&{derby};
  }else if(phase==='evening_end'){
   if(!evening.closed)return send(res,409,{error:'Spelkvällen är inte avslutad'});
   context={e:evening};
  }else if(phase==='tournament_end'){
   const t=(evening.tournaments||[]).find(x=>x.id===tournamentId);
   context=t&&{e:evening,t};
  }else if(phase==='match_start'){
   const match=(evening.tournaments||[]).flatMap(t=>t.matches||[]).find(m=>m.id===matchId);
   context=match&&!match.finished&&{e:evening,match};
  }else context=snapshot(state,eveningId,matchId);
  if(!context)return send(res,404,{error:'Händelsen saknas'});
  if(phase==='match_end'&&!context.current.finished)return send(res,409,{error:'Matchen är inte avslutad'});
  if((phase==='live'&&context.current.finished)||(['live','tournament_end'].includes(phase)&&evening.closed))return send(res,200,{news:null,items:[]});
  const [queue,shown]=await Promise.all([
   db('/rest/v1/babyboys_news?select=id,source,trigger_type,trigger_player,trigger_other_player,trigger_threshold&is_active=eq.true&order=created_at.asc'),
   db('/rest/v1/babyboys_news_shown?select=news_id,event_key')
  ]);
  const shownIds=new Set(shown.map(r=>r.news_id));
  const picks=plan(queue.filter(n=>!shownIds.has(n.id)),context,phase,matchId,new Set(shown.map(r=>r.event_key).filter(Boolean)));
  const items=[];
  // AI-bilder ligger på sidan själv (/ai/news/), övriga i Storage.
  const siteImage=p=>/^site:ai\/news\/[a-z0-9-]+\.webp$/.test(String(p||''))?'/'+String(p).slice(5):null;
  for(const pick of picks){
   const result=await db('/rest/v1/rpc/babyboys_claim_news_event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_evening_id:eveningId||'derby',p_event_key:pick.key,p_news_ids:[pick.id]})});
   const item=result?.[0];
   if(!item)continue;
   let imageUrl=siteImage(item.image_path);
   if(item.image_path&&!imageUrl)try{
    const signed=await db('/storage/v1/object/sign/babyboys-news/'+item.image_path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn:600})});
    if(signed.signedURL)imageUrl=new URL('/storage/v1'+(signed.signedURL.startsWith('/')?'':'/')+signed.signedURL,BASE).toString();
   }catch(e){console.error('news-event image',e.message);}
   items.push({id:item.news_id,headline:item.headline,article:item.article,imageUrl});
  }
  if(items.length)try{
   const rows=await db('/rest/v1/babyboys_news?select=id,source&id=in.('+items.map(i=>i.id).join(',')+')');
   const src=new Map((rows||[]).map(r=>[r.id,r.source]));items.forEach(i=>{i.source=src.get(i.id)||'redaktionen'});
  }catch(e){console.error('news-event source',e.message);}
  return send(res,200,{news:items[0]||null,items});
 }catch(e){console.error('news-event',e.message);return send(res,500,{error:'Kunde inte behandla nyhetshändelsen'});}
};

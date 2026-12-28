'use strict';
// Låtsas-Supabase för testerna: konton, admins och nyheter i minnet. Inget riktigt nätverk används.
process.env.SUPABASE_SECRET_KEY='sb_secret_x';process.env.BREAKING_NEWS_PASSWORD='hemligt';process.env.ANTHROPIC_API_KEY='x';process.env.ELEVENLABS_API_KEY='x';
const db={users:[],news:[],profiles:[],files:new Map(),calls:[]};
let n=0;const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
function add(u){const x={id:uuid(),app_metadata:{},...u};db.users.push(x);return x;}
const reply=(d,status=200)=>new Response(JSON.stringify(d),{status});
const open=({password,admin,...u})=>u;
const session=u=>({access_token:'t:'+u.id+':'+u.password,refresh_token:'r:'+u.id,expires_at:Date.now()/1000+3600,user:open(u)});
const byToken=h=>db.users.find(u=>h?.Authorization==='Bearer t:'+u.id+':'+u.password); // byte av lösenord avslutar gamla inloggningar
async function supabase(url,o={}){
 const u=new URL(url),p=u.pathname,h=o.headers||{},m=o.method||'GET',body=typeof o.body==='string'?JSON.parse(o.body):o.body||null,root=h.Authorization==='Bearer sb_secret_x';
 db.calls.push(m+' '+p);
 if(p==='/auth/v1/token'){const x=u.searchParams.get('grant_type')==='password'?db.users.find(x=>x.email===body.email&&x.password===body.password):db.users.find(x=>'r:'+x.id===body.refresh_token);return x?reply(session(x)):reply({error_code:'invalid_credentials'},400);}
 if(p==='/auth/v1/user'){const x=byToken(h);return x?reply(open(x)):reply({},401);}
 if(p==='/auth/v1/logout')return reply({});
 if(p==='/auth/v1/admin/users'&&root)return m==='POST'?reply(open(add(body))):reply({users:db.users.map(open)});
 if(p.startsWith('/auth/v1/admin/users/')&&root){const x=db.users.find(x=>x.id===p.split('/').pop());Object.assign(x,body,{app_metadata:{...x.app_metadata,...body.app_metadata}});return reply(open(x));}
 if(p==='/rest/v1/babyboys_admins'){const id=u.searchParams.get('user_id').slice(3);return reply(db.users.filter(x=>x.id===id&&x.admin&&(root||byToken(h)===x)).map(x=>({user_id:x.id})));}
 if(p==='/rest/v1/babyboys_news_shown')return reply(u.searchParams.has('news_id')?[]:db.news.filter(x=>x.shown_at).map(x=>({news_id:x.id,shown_at:x.shown_at})).reverse());
 if(p==='/rest/v1/babyboys_news'){if(m==='POST'){const x={id:uuid(),...body};db.news.push(x);return reply([x]);}return reply(db.news);}
 if(p==='/rest/v1/babyboys_ai_profiles'){if(!root)return reply([]);if(m==='POST'){if(u.searchParams.get('on_conflict')==='key')db.profiles=db.profiles.filter(x=>x.key!==body.key);db.profiles.push(body);return reply(null,201);}const like=u.searchParams.get('key')||'';return reply(db.profiles.filter(x=>like.startsWith('like.')?x.key.startsWith(like.slice(5,-1)):!like||like==='eq.'+x.key));}
 const B='/storage/v1/object/babyboys-malljud';
 if(p===B&&m==='DELETE'&&root){body.prefixes.forEach(x=>db.files.delete(x));return reply([]);}
 if(p.startsWith(B+'/')&&root){db.files.set(p.slice(B.length+1),body);return reply({});}
 if(p==='/storage/v1/object/sign/babyboys-malljud'&&root)return reply(body.paths.map(x=>db.files.has(x)?{path:x,signedURL:'/object/sign/babyboys-malljud/'+x+'?token=t'}:{path:x,error:'saknas',signedURL:null}));
 if(p.startsWith('/storage/v1/object/upload/sign/'))return reply({url:'/object/upload/x'});
 return reply({error:'okänd '+p},404);
}
async function call(handler,{method='POST',query={},body,token,headers={}}={}){
 const res={setHeader(){return this},status(s){this.code=s;return this},json(d){this.body=d;return this},end(){return this}};
 await handler({method,query,body,headers:{...headers,...(token?{authorization:'Bearer '+token}:{})}},res);return res;
}
const token=u=>'t:'+u.id+':'+u.password;
module.exports={db,add,supabase,call,token};

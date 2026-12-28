'use strict';
const test=require('node:test'),assert=require('node:assert');
process.env.SUPABASE_SECRET_KEY='sb_secret_x';process.env.BREAKING_NEWS_PASSWORD='hemligt';
const id='00000000-0000-4000-8000-000000000001',urls=[];
global.fetch=async u=>{urls.push(String(u));return new Response(JSON.stringify(String(u).includes('news_shown')?[{news_id:id,shown_at:'2026-11-07T12:00:00Z'}]:[{id,headline:'H',article:'A',image_path:null}]))};
const handler=require('../api/news-archive');
async function call(query,headers={}){urls.length=0;const r={setHeader(){},status(s){this.code=s;return this},json(d){this.body=d;return this}};await handler({method:'GET',query,headers},r);return r;}
test('utan eller med fel lösenord lämnas inget ut',async()=>{
 for(const h of [{}, {'x-newsroom-password':'fel'}, {'x-newsroom-password':''}]){const r=await call({page:'0'},h);assert.equal(r.code,401);assert.ok(!r.body.articles);assert.equal(urls.length,0);}
});
test('rätt lösenord ger arkivet',async()=>{const r=await call({page:'0'},{'x-newsroom-password':'hemligt'});assert.equal(r.code,200);assert.equal(r.body.articles.length,1);});
test('live utan lösenord begränsas till de senaste minuterna',async()=>{
 const r=await call({live:'1',page:'3'});assert.equal(r.code,200);
 const t=new Date(decodeURIComponent(urls[0].match(/shown_at=gte\.([^&]+)/)[1]));assert.ok(Math.abs(Date.now()-t-300000)<5000);assert.ok(urls[0].includes('offset=0'));
});
test('senaste nyheten kräver inloggad admin, lösenordet räcker inte',async()=>{
 for(const h of [{}, {authorization:'Bearer '}, {'x-newsroom-password':'hemligt'}]){const r=await call({latest:'1',live:'1'},h);assert.equal(r.code,401);assert.equal(urls.length,0);}
 const old=global.fetch,answer=(user,admins)=>{global.fetch=async(u,o)=>{u=String(u);if(u.includes('/auth/v1/user')){assert.equal(o.headers.Authorization,'Bearer t');return new Response(JSON.stringify(user),{status:user?200:401});}if(u.includes('babyboys_admins'))return new Response(JSON.stringify(admins));return old(u);};};
 try{
  answer(null,[]);assert.equal((await call({latest:'1'},{authorization:'Bearer t'})).code,401);
  answer({id:'u'},[]);assert.equal((await call({latest:'1'},{authorization:'Bearer t'})).code,401);
  answer({id:'u'},[{user_id:'u'}]);const r=await call({latest:'1'},{authorization:'Bearer t'});
  assert.equal(r.code,200);assert.equal(r.body.articles.length,1);assert.ok(urls[0].includes('limit=2'));
 }finally{global.fetch=old;}
});
test('intro: öppet, men lämnar bara ut replikens nyckel',async()=>{
 const old=global.fetch;global.fetch=async u=>new Response(JSON.stringify(String(u).includes('/object/list/')?[{name:'mackan.mp3'}]:[{news_id:id}]));
 try{
  assert.deepEqual((await call({intro:id})).body,{key:'mackan'});
  assert.deepEqual((await call({intro:id.replace('1','2').replace(/.$/,'9')})).body,{key:null});
  assert.equal((await call({intro:'x'})).code,400);
 }finally{global.fetch=old;}
});

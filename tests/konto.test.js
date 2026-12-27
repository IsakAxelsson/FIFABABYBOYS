'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {db,add,supabase,call,token}=require('./fake-supabase');
global.fetch=supabase;
const konto=require('../api/konto'),news=require('../api/news'),archive=require('../api/news-archive');
const admin=add({email:'admin@x.se',password:'adminlosen',admin:true}),stranger=add({email:'okand@x.se',password:'okandlosen',user_metadata:{babyboys_player:'August'}});
const shown=id=>({id,headline:'H',article:'A',image_path:null,shown_at:'2026-11-07T12:00:00Z'});
db.news.push(shown('00000000-0000-4000-8000-0000000000aa'));
const user=p=>db.users.find(u=>u.app_metadata.babyboys_player===p);
const item={headline:'H',article:'',trigger_type:'random',image_path:'site:ai/news/x.webp'};

test('bara admin skapar inlogg',async()=>{
 for(const t of [null,'fel',token(stranger)])assert.equal((await call(konto,{token:t,body:{action:'create',player:'August',email:'a@x.se'}})).code,401);
 assert.equal(user('August'),undefined);
 const r=await call(konto,{token:token(admin),body:{action:'create',player:'August',email:' August@X.se '}});
 assert.equal(r.code,200);assert.equal(r.body.email,'august@x.se');assert.match(r.body.temporary,/^[a-z2-9]{4}(-[a-z2-9]{4}){2}$/);
 assert.equal(user('August').password,r.body.temporary);
});
test('tillfälligt lösenord räcker inte till nyheterna, det egna gör det',async()=>{
 const a=user('August'),temp=a.password;
 assert.equal((await call(archive,{method:'GET',token:token(a)})).code,401);
 assert.equal((await call(news,{method:'GET',token:token(a)})).code,401);
 for(const password of ['kort',temp,undefined])assert.equal((await call(konto,{token:token(a),body:{action:'password',password}})).code,400);
 const old=token(a);
 assert.equal((await call(konto,{token:old,body:{action:'password',password:'mitteget1'}})).code,200);
 assert.equal((await call(archive,{method:'GET',token:old})).code,401);
 const r=await call(archive,{method:'GET',token:token(a)});assert.equal(r.code,200);assert.equal(r.body.articles.length,1);
 assert.equal((await call(archive,{method:'GET',query:{latest:'1'},token:token(a)})).code,200);
});
test('spelare kan skicka in nyheter men inte ändra, ta bort eller se de hemliga',async()=>{
 const t=token(user('August'));
 assert.equal((await call(news,{token:t,body:item})).code,201);
 assert.equal((await call(news,{token:t,body:{action:'upload',mime:'image/png'}})).code,200);
 assert.deepEqual(Object.keys((await call(news,{method:'GET',token:t})).body),['pendingCount']);
 for(const method of ['PATCH','DELETE'])assert.equal((await call(news,{method,token:t,body:{id:db.news.at(-1).id,...item}})).code,403);
});
test('spelare når varken konton, AI, röster eller avslöjande av nyheter',async()=>{
 const t=token(user('August'));
 for(const action of ['list','create'])assert.equal((await call(konto,{token:t,body:{action,player:'Jonatan',email:'j@x.se'}})).code,403);
 db.calls.length=0;
 for(const [file,body] of [['ai-scene',{type:'press'}],['ai-voice',{action:'tts'}],['ai-voice',{action:'budget_set',kr:9}],['news-reveal',{eveningId:'e',matchId:'m'}],['news-event',{eveningId:'e',phase:'live'}]])
  assert.equal((await call(require('../api/'+file),{token:t,body})).code,403,file);
 assert.ok(db.calls.every(c=>/^GET \/(auth\/v1\/user|rest\/v1\/babyboys_(admins|ai_profiles))$/.test(c)),db.calls.join());
});
test('Min karaktär: var och en lägger till och ser bara sitt eget',async()=>{
 const jonatan=add({email:'jonatan@x.se',password:'jonatanlosen',app_metadata:{babyboys_player:'Jonatan'}}),about=(u,body)=>call(konto,{token:token(u),body:{action:'about',...body}});
 db.profiles.push({key:'rules',content:'HEMLIG REGEL'},{key:'august',content:'PROFIL'});
 const a=user('August');
 assert.equal((await about(a,{action:'about_add',text:' Hatar \n regn ',player:'Jonatan'})).code,200);
 assert.equal((await about(a,{action:'about_add',text:'Det stämmer inte längre'})).code,200);
 assert.equal((await about(jonatan,{action:'about_add',text:'Tvättar'})).code,200);
 assert.deepEqual((await about(a)).body.entries.map(x=>x.text),['Hatar regn','Det stämmer inte längre']);
 assert.deepEqual((await about(jonatan)).body.entries.map(x=>x.text),['Tvättar']);
 assert.deepEqual((await about(admin)).body.entries,[]);
 for(const text of ['','  ','x'.repeat(501)])assert.equal((await about(a,{action:'about_add',text})).code,400);
 const list=JSON.stringify((await call(konto,{token:token(admin),body:{action:'list'}})).body);
 assert.ok(!/regn|Tvättar|HEMLIG/.test(list));
 for(let i=0;i<6;i++)await about(jonatan,{action:'about_add',text:'y'.repeat(500)});
 assert.equal(db.profiles.filter(x=>x.key.startsWith('eget:jonatan')).length,6); // taket på 3000 tecken
 db.profiles=db.profiles.filter(x=>!x.content.startsWith('yyy'));
 db.users.splice(db.users.indexOf(jonatan),1);
});
test('tilläggen når AI:n som citat, nyast sist och inom gränsen',()=>{
 const {ownFacts}=require('../api/ai-scene');
 assert.equal(ownFacts(new Map([['august','x']]),3000),'');
 const m=new Map([['eget:august:2026-12-26','ny "regel"'],['eget:august:2026-12-25','gammal']]);
 const t=ownFacts(m,3000);assert.ok(t.indexOf('"gammal"')<t.indexOf('"ny \\"regel\\""'));assert.ok(!t.includes('JONATAN OM'));
 assert.ok(!ownFacts(m,13).includes('gammal'));
});
test('admins eget konto och andras mejl går inte att ta över',async()=>{
 const before=JSON.stringify([admin,stranger]);
 for(const email of ['admin@x.se','OKAND@x.se','august@x.se'])assert.equal((await call(konto,{token:token(admin),body:{action:'create',player:'Jonatan',email}})).code,409);
 for(const b of [{player:'Isak',email:'i@x.se'},{player:'Jonatan',email:'inte mejl'}])assert.equal((await call(konto,{token:token(admin),body:{action:'create',...b}})).code,400);
 assert.equal((await call(konto,{token:token(admin),body:{action:'password',password:'nyttlosen1'}})).code,403);
 assert.equal(JSON.stringify([admin,stranger]),before);
});
test('nytt tillfälligt lösenord stänger det gamla och kräver byte igen',async()=>{
 const old=token(user('August')),count=db.users.length;
 const r=await call(konto,{token:token(admin),body:{action:'create',player:'August',email:'ny@x.se'}});
 assert.equal(r.code,200);assert.equal(db.users.length,count);assert.equal(user('August').email,'ny@x.se');
 assert.equal((await call(news,{method:'GET',token:old})).code,401);
 assert.deepEqual((await call(konto,{token:token(admin),body:{action:'list'}})).body.accounts,[{player:'August',email:'ny@x.se',temp:true,added:2},{player:'Jonatan',email:null,temp:false,added:1}]);
});
test('admin och det gamla lösenordet fungerar, okända konton gör det inte',async()=>{
 for(const h of [archive,news]){
  assert.equal((await call(h,{method:'GET',token:token(admin)})).code,200);
  assert.equal((await call(h,{method:'GET',headers:{'x-newsroom-password':'hemligt'}})).code,200);
  for(const o of [{},{token:token(stranger)},{headers:{'x-newsroom-password':'fel'}}])assert.equal((await call(h,{method:'GET',...o})).code,401);
 }
});
test('namnet till pokallyftets bubbla lämnas bara till inloggade',async()=>{
 db.profiles.push({key:'lyft_name',content:'Testnamn'});
 for(const t of [null,'fel',token(stranger)])assert.equal((await call(konto,{token:t,body:{action:'lyft_name'}})).code,401);
 for(const u of [admin,add({email:'j2@x.se',password:'egetlosen',app_metadata:{babyboys_player:'Jonatan'}})]){const r=await call(konto,{token:token(u),body:{action:'lyft_name'}});assert.equal(r.code,200);assert.deepEqual(r.body,{name:'Testnamn'});}
 db.profiles.push({key:'agg_rop',content:'TESTROP!'});
 assert.equal((await call(konto,{body:{action:'agg_rop'}})).code,401);
 assert.deepEqual((await call(konto,{token:token(admin),body:{action:'agg_rop'}})).body,{name:'TESTROP!'});
 db.profiles.push({key:'agg_ljud',content:'data:audio/mpeg;base64,AA=='});
 assert.deepEqual((await call(konto,{token:token(admin),body:{action:'agg_rop'}})).body,{name:'TESTROP!',ljud:'data:audio/mpeg;base64,AA=='});
 assert.equal((await call(konto,{body:{action:'agg_rop'}})).code,401);
 const temp=add({email:'j3@x.se',password:'tillfalligt',app_metadata:{babyboys_player:'Jonatan',babyboys_temp:true}});
 assert.equal((await call(konto,{token:token(temp),body:{action:'lyft_name'}})).code,403);
});

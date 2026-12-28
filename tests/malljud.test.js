'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {db,add,supabase,call,token}=require('./fake-supabase');
global.fetch=supabase;require('../malljud-effekter.js');require('../malljud-nog.js');require('../malljud.js');
const konto=require('../api/konto'),{pick,percent}=globalThis.BB_MALLJUD;
const admin=add({email:'admin@x.se',password:'a',admin:true}),august=add({email:'a@x.se',password:'b',app_metadata:{babyboys_player:'August'}}),jonatan=add({email:'j@x.se',password:'c',app_metadata:{babyboys_player:'Jonatan'}});
const temp=add({email:'t@x.se',password:'d',app_metadata:{babyboys_player:'Jonatan',babyboys_temp:true}});
const ask=(u,action,more)=>call(konto,{token:u&&token(u),body:{action,...more}});
function wav(secs,rate=24000){
 const n=Math.round(secs*rate)*2,b=Buffer.alloc(44+n);b.write('RIFF',0);b.writeUInt32LE(36+n,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n,40);return b.toString('base64');
}
test('upp till tre ljud, bara till den egna figuren',async()=>{
 for(let i=1;i<=3;i++){const r=await ask(august,'malljud_spara',{audio:wav(i),player:'Jonatan',name:'isak'});assert.equal(r.code,200);assert.equal(r.body.sounds.length,i);assert.equal(r.body.sounds.at(-1).secs,i);}
 assert.equal((await ask(august,'malljud_spara',{audio:wav(2)})).code,400);
 assert.equal(db.files.size,3);assert.ok([...db.files.keys()].every(k=>k.startsWith('august/')));
 for(const u of [jonatan,admin])assert.deepEqual((await ask(u,'malljud')).body.sounds,[]);
 const id=(await ask(august,'malljud')).body.sounds[0].id;
 for(const u of [jonatan,admin])assert.equal((await ask(u,'malljud_bort',{id})).code,404);
 assert.equal((await ask(august,'malljud_bort',{id})).body.sounds.length,2);assert.equal(db.files.size,2);
});
test('bara wav på 1 till 5 sekunder godtas',async()=>{
 for(const audio of [undefined,'','abc',wav(.5),wav(5.5),wav(2,44100),Buffer.from('<script>').toString('base64')])assert.equal((await ask(jonatan,'malljud_spara',{audio})).code,400);
 assert.equal(db.files.size,2);
});
test('hur ofta sparas per person, och bara admins skärm får allas ljud',async()=>{
 assert.equal((await ask(august,'malljud_val',{chance:'70'})).body.chance,'70');
 assert.equal((await ask(admin,'malljud_val',{chance:'slump'})).body.chance,'slump');
 assert.equal((await ask(august,'malljud_val',{chance:'71'})).code,400);
 const all=(await ask(admin,'malljud_alla')).body;
 assert.deepEqual(Object.keys(all),['isak','august','jonatan']);assert.equal(all.august.chance,'70');assert.equal(all.august.sounds.length,2);
 assert.match(all.august.sounds[0].url,/\/storage\/v1\/object\/sign\/babyboys-malljud\/august\//);
 assert.equal((await ask(august,'malljud_alla')).code,403);assert.equal((await ask(temp,'malljud')).code,403);assert.equal((await ask(null,'malljud')).code,401);
});
test('chansen stämmer och samma ljud kommer aldrig två gånger i rad',()=>{
 const sounds=['a','b','c'].map(id=>({id,url:id}));
 for(const [chance,want] of [['100',1],['70',.7],['10',.1],['0',0]]){let n=0,last;for(let i=0;i<20000;i++){const s=pick({chance,sounds},0,'m');if(s){n++;assert.notEqual(s.id,last);last=s.id;}}assert.ok(Math.abs(n/20000-want)<.015,chance+' '+n);}
 assert.equal(pick({chance:'100',sounds:[]},0,'m'),null);assert.equal(pick(undefined,0,'m'),null);
 const seen=new Set(Array.from({length:300},(_,i)=>percent('slump','m'+i+':1')));
 assert.ok(Math.min(...seen)>=10&&Math.max(...seen)<=90&&seen.size>50);assert.equal(percent('slump','x'),percent('slump','x'));
});
test('ordningen: målljud, sedan ramsa och röst, sist nyheten',()=>{
 const s=fs.readFileSync(__dirname+'/../ai-scenes.js','utf8');
 assert.match(s,/goalSound\(ev\);maybeChant\(ev\)/);assert.match(s,/while\(GS\?\.playing\(\)\)await GS\.done\(\);showChant/);
 assert.match(s,/busy:.*GS\?\.playing\(\)\|\|chantsWaiting\|\|chantOn/);
 assert.match(fs.readFileSync(__dirname+'/../index.html','utf8'),/kind:'goal'.*sound,quote/);
});
test('efter 30 målljud får de andra nog, och ljudet är tyst till nästa kväll',()=>{
 const {count,LIMIT}=globalThis.BB_MALLJUD;let tally;
 for(let i=1;i<LIMIT;i++){const c=count(tally,'e1',2);assert.equal(c.nog,undefined);tally=c.tally;}
 tally=count(tally,'e1',0).tally; // de andras ljud räknas för sig
 const c=count(tally,'e1',2);assert.equal(c.nog.player,2);assert.equal(c.tally.p2,30);assert.equal(c.tally.p0,1);
 assert.equal(count(c.tally,'e1',2),null);assert.ok(count(c.tally,'e1',0));
 const ny=count(c.tally,'e2',2);assert.equal(ny.tally.p2,1);assert.equal(ny.tally.p0,undefined);assert.deepEqual(ny.tally.hot,c.tally.hot);
});
test('20 hot som inte kommer igen direkt, och svaret är absolut och självklart',()=>{
 const {HOT,script,film}=globalThis.BB_NOG,{AT,NAMES}=globalThis.BB_NOG_LJUD;
 assert.equal(HOT.length,20);assert.equal(new Set(HOT).size,20);
 let recent=[];for(let i=0;i<200;i++){
  const s=script(i%3,recent);assert.ok(s.used.every(x=>!recent.includes(x))&&s.used[0]!==s.used[1]);recent=[...s.used,...recent].slice(0,14);
  assert.match(s.nog.ja.join(' '),/absolut/i);assert.match(s.nog.ja.join(' '),/självklart/i);assert.doesNotMatch(JSON.stringify(s.nog),/[{}]n|undefined/);
  const f=film(s.nog),ms=f.reduce((n,x)=>n+x[2],0);assert.ok(ms>15000&&ms<34000,String(ms));
  for(const [scene,k,,who,text,own] of f){assert.ok(fs.existsSync(__dirname+'/../ai/nog/isak-'+scene+'-'+k+'.webp'));assert.equal(!!who,!!text);if(own)assert.ok(NAMES.includes(own));}
 }
 for(const n of Object.values(AT))assert.ok(NAMES.includes(n));
});

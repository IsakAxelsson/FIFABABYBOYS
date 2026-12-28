const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;require('../ai-lines.js');
const L=window.BB_AI_LINES,read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const hear=(heard,k)=>[...heard.filter(x=>x!==k),k];
test('alla egna ramsor hörs innan någon kommer igen',()=>{
 for(const p of [0,1,2]){let heard=[];const all=L.chantKeys().filter(k=>k.startsWith('p'+p)),got=[];
  for(let n=0;n<all.length*2;n++){const k=L.nextChant(p,null,heard);got.push(k);heard=hear(heard,k);}
  assert.deepEqual(got.slice(0,all.length).sort(),[...all].sort());
  assert.deepEqual(got.slice(all.length),got.slice(0,all.length)); // sedan den som var längst sedan
 }
});
test('ramsan om passningen går först när den är ohörd, och bara för rätt par',()=>{
 assert.equal(L.nextChant(1,2,[]),'a2-1');
 assert.match(L.nextChant(1,2,['a2-1']),/^p1-/);
 assert.match(L.nextChant(1,1,[]),/^p1-/);
 for(const k of L.chantKeys())assert.ok(L.chantText(k),k);
});
test('15 procent av målen ger en ramsa, som skickas med målet och sparas',()=>{
 const src=read('ai-scenes.js'),a=src.indexOf('const CHANT_CHANCE'),b=src.indexOf('function maybeChant');
 const N=2000;let n=0,first=true;const M=Object.create(Math);M.random=()=>first?(first=false,(n+.5)/N):.5;
 const box={window:{},state:{},L,Math:M,Array};vm.runInNewContext(src.slice(a,b),box);
 let hits=0;for(;n<N;n++){first=true;if(box.window.bbNextChant(n%3,null))hits++;}
 assert.equal(hits,N*.15);assert.equal(box.state.chantsHeard.length,15);
 assert.match(read('index.html'),/kind:'goal'.*chant:window\.bbNextChant/);
});
test('varje ramsa har en klackversion, och nya ramsor spelas från originalet',()=>{
 const src=read('ai-scenes.js'),a=src.indexOf('const CHANT_URL'),b=src.indexOf('let chantAudio');
 const box={Set};vm.runInNewContext(src.slice(a,b)+';out={KLACK,chantSources}',box);
 assert.deepEqual([...box.out.KLACK].sort(),L.chantKeys().sort());
 for(const k of box.out.KLACK){assert.ok(fs.statSync(__dirname+'/../ljud/ramsor/'+k+'.mp3').size>1e5,k);assert.equal(box.out.chantSources(k).length,2);}
 assert.deepEqual([...box.out.chantSources('p0-9')],['https://xcdbglfngfcmjsgkwntd.supabase.co/storage/v1/object/public/babyboys-voices/ai-ramsor/p0-9.mp3']);
});

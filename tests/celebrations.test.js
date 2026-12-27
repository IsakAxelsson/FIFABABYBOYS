const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
global.window=global;global.document={readyState:'loading'};global.addEventListener=()=>{};
global.PEOPLE=['Isak','Jonatan','August'];global.POSES=[['a'],['b'],['c']];
require('../celebrations.js');
const file=src=>__dirname+'/..'+src;
test('tio egna firanden var, och alla bilder finns',()=>{
 for(const list of bbGoalPoses){assert.equal(new Set(list).size,10);for(const src of list)assert.ok(fs.existsSync(file(src)),src);}
 assert.deepEqual(POSES,[['a'],['b'],['c']]); // luvtröjorna rörs inte
});
test('alla tio egna visas innan någon kommer igen',()=>{
 for(const i of [0,1,2])assert.equal(new Set(Array.from({length:10},()=>bbNextPose(i))).size,10);
});
test('tio duobilder per par, rätt personer och alla bilder finns',()=>{
 const slug=['isak','jonatan','august'],pairs={};
 for(let i=0;i<3;i++)for(let a=0;a<3;a++)for(let n=0;n<400;n++){
  const d=bbNextDuo(i,a);if(i===a){assert.ok(!d||d.startsWith('film-'));continue;}if(!d||d.startsWith('film-'))continue;
  assert.ok(d.includes(slug[i])&&d.includes(slug[a]),d);
  if(d.includes('-mal-'))assert.ok(d.startsWith(`duo-${slug[i]}-mal-${slug[a]}-assist-`),d);
  assert.ok(fs.existsSync(file(bbDuoSrc(d))),d);(pairs[[i,a].sort()]??=new Set()).add(d);
 }
 assert.deepEqual(Object.values(pairs).map(s=>s.size),[10,10,10]);
 assert.equal(fs.readdirSync(file('/firanden/match')).length,60);
});
// Vilka som syns på varje filmgest. Alla som syns måste ha gjort mål eller assist.
const ON_FILM={'film-matrix-isak':[0],'film-matrix-jonatan':[1],'film-matrix-august':[2],'film-hajen':[2],
 'film-svanbaten':[1,2],'film-lejonet':[1,2],'film-cykeln':[0,1],'film-danslyftet':[0,2]};
test('filmgester visas bara för dem som gjorde mål eller assist, 0,5 procent var',()=>{
 const real=Math.random,N=4000,seen=new Set();
 try{
  for(const i of [0,1,2])for(const a of [null,0,1,2]){
   const count={};
   for(let n=0;n<N;n++){
    let first=true;Math.random=()=>first?(first=false,(n+.5)/N):real(); // första talet avgör filmgesten
    const d=bbNextDuo(i,a);if(d?.startsWith('film-'))count[d]=(count[d]||0)+1;
   }
   const want=Object.keys(ON_FILM).filter(f=>ON_FILM[f].length===1?ON_FILM[f][0]===i:a!==null&&a!==i&&ON_FILM[f].includes(i)&&ON_FILM[f].includes(a));
   assert.deepEqual(Object.keys(count).sort(),want.sort(),`mål ${i}, assist ${a}`);
   for(const f of want){assert.equal(count[f],N*.005,f);seen.add(f);}
  }
 }finally{Math.random=real;}
 assert.deepEqual([...seen].sort(),Object.keys(ON_FILM).sort());assert.equal(BB_FILMS.length,seen.size);
});
test('alla filmgesternas rörelsebilder finns, och varje film använder alla fyra',()=>{
 for(const f of BB_FILMS){
  assert.deepEqual([...new Set(f.takt.map(t=>t[0]))].sort(),[1,2,3,4],f.film);
  for(const n of [1,2,3,4])assert.ok(fs.existsSync(file('/firanden/film/'+f.film+'-'+n+'.webp')),f.film+'-'+n);
 }
});

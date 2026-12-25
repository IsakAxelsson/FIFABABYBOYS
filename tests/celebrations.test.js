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
  const d=bbNextDuo(i,a);if(i===a){assert.equal(d,null);continue;}if(!d)continue;
  assert.ok(d.includes(slug[i])&&d.includes(slug[a]),d);
  if(d.includes('-mal-'))assert.ok(d.startsWith(`duo-${slug[i]}-mal-${slug[a]}-assist-`),d);
  assert.ok(fs.existsSync(file(bbDuoSrc(d))),d);(pairs[[i,a].sort()]??=new Set()).add(d);
 }
 assert.deepEqual(Object.values(pairs).map(s=>s.size),[10,10,10]);
 assert.equal(fs.readdirSync(file('/firanden/match')).length,60);
});

const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;require('../slutspel.js');require('../pokallyft.js');
const {finalWon,wonFinals,order,NAMES}=window.BB_LYFT;
const m=(phase,our,opp,x={})=>({id:phase+our+opp,phase,oppGoals:opp,finished:true,s:[[our,0,0],[0,0,0],[0,0,0]],...x});

test('bara en vunnen och avslutad final firas',()=>{
 assert.equal(finalWon(m('Final',2,1)),true);
 assert.equal(finalWon(m('Final',1,2)),false);
 assert.equal(finalWon(m('Semifinal',3,0)),false);
 assert.equal(finalWon(m('Final',2,null,{finished:false})),false);
 assert.equal(finalWon(undefined),false);
});
test('straffar avgör en oavgjord final',()=>{
 assert.equal(finalWon(m('Final',1,1)),false);
 assert.equal(finalWon(m('Final',1,1,{pens:'win'})),true);
 assert.equal(finalWon(m('Final',1,1,{pens:'loss'})),false);
});
test('vunna finaler hittas i alla turneringar',()=>{
 assert.deepEqual(wonFinals([{tournaments:[{matches:[m('Semifinal',2,0),m('Final',2,0)]},{matches:[m('Final',0,1)]}]},{}]),['Final20']);
});
test('lyftet kommer först, alla firanden visas och aldrig samma två gånger i rad',()=>{
 for(let i=0;i<200;i++){
  const o=order('match'+i,40);assert.equal(o.length,40);assert.equal(o[0],'lyft');
  assert.deepEqual([...o.slice(0,NAMES.length)].sort(),[...NAMES].sort());
  for(let k=1;k<o.length;k++)assert.notEqual(o[k],o[k-1]);
 }
});
test('samma match ger samma ordning på alla skärmar, olika matcher ger olika',()=>{
 assert.deepEqual(order('abc',30),order('abc',30));
 assert.ok(new Set(Array.from({length:30},(_,i)=>order('m'+i,9).join())).size>25);
});

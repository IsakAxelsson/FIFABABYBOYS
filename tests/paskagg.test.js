const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;require('../slutspel.js');require('../pokallyft.js');require('../paskagg.js');
const {wrongNumber,maybeWrongNumber,isStreakerMatch,gooseMayCome,PIZZA}=window.BB_PASKAGG;
const N=['Isak','Jonatan','August'];
const pod=()=>({type:'podcast',hosts:['svanemar','arnesson','hanas'],call:1,lines:[{who:'svanemar',text:'Hej'},{who:'hanas',text:'Vi ringer'},{type:'call',player:1},{who:'caller',text:'Hallå'},{type:'hangup'},{who:'svanemar',text:'Tack'}]});

test('pizzabagaren svarar före spelaren, och resten av podden är orörd',()=>{
 for(let k=0;k<PIZZA.length;k++){
  const sc=wrongNumber(pod(),N,k),at=sc.lines.findIndex(l=>l.type==='call'&&!l.wrong),extra=sc.lines.filter(l=>l.wrong);
  assert.deepEqual(sc.lines.filter(l=>!l.wrong),pod().lines);
  assert.equal(sc.lines[2].type,'call');assert.equal(sc.lines[3].who,'pizza');
  assert.equal(sc.lines[at-2].type,'hangup');assert.equal(sc.lines[at-1].who,'svanemar');
  assert.ok(extra.some(l=>l.text?.includes('Jonatan')));
  assert.doesNotMatch(extra.map(l=>l.text||'').join(' '),/undefined|null/);
  for(let i=1;i<sc.lines.length;i++)if(sc.lines[i].who)assert.notEqual(sc.lines[i].who,sc.lines[i-1].who);
 }
});
test('bara podden, bara en gång och bara 1 av 25',()=>{
 const press={type:'press',lines:[{who:'kukkasslan',text:'x'}]};assert.equal(wrongNumber(press,N).lines.length,1);
 const sc=wrongNumber(pod(),N,0),n=sc.lines.length;assert.equal(wrongNumber(sc,N,1).lines.length,n);
 assert.equal(maybeWrongNumber(pod(),N,()=>.041).lines.length,6);
 assert.ok(maybeWrongNumber(pod(),N,()=>.039).lines.length>6);
});
test('streakern: ungefär 1 match av 100, samma svar på alla skärmar',()=>{
 let n=0;for(let i=0;i<20000;i++){const id=String(1797643345000+i*977)+'ab3f';assert.equal(isStreakerMatch(id),isStreakerMatch(id));if(isStreakerMatch(id))n++;}
 assert.ok(n>140&&n<260,String(n));
});
test('gåsen: 1 av 100 och högst varannan månad',()=>{
 const day=864e5,now=1e12;
 assert.equal(gooseMayCome(now,0,()=>.009),true);assert.equal(gooseMayCome(now,0,()=>.011),false);
 assert.equal(gooseMayCome(now,now-59*day,()=>0),false);assert.equal(gooseMayCome(now,now-61*day,()=>0),true);
 assert.equal(gooseMayCome(now,Infinity,()=>0),false);
});

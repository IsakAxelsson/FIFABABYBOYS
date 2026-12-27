const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;require('../kommentatorer.js');
const {plan,readTime,follow}=window.BB_MUN;
test('Holmgren pratar före Glenn, och bara den som har en replik',()=>{
 assert.deepEqual(plan('Mål!','Snyggt.').map(x=>x.who),['holmgren','glenn']);
 assert.deepEqual(plan('','Snyggt.').map(x=>x.who),['glenn']);
});
test('munnen är stängd medan repliken inte är klar',()=>assert.deepEqual(plan('…',''),[]));
test('längre replik tar längre tid, men aldrig orimligt länge',()=>{
 assert.equal(readTime(''),0);assert.ok(readTime('a'.repeat(80))>readTime('a'.repeat(30)));
 assert.equal(readTime('a'.repeat(900)),7000);
});
test('munnen följer ljudet och stängs när ljudet pausas',()=>{
 const cls=new Set(),f={classList:{add:c=>cls.add(c),remove:c=>cls.delete(c),toggle(c,on){on?cls.add(c):cls.delete(c);}}};
 global.document={querySelector:s=>s.includes('glenn')?f:null};
 const au=new EventTarget();follow(au,'glenn');
 au.dispatchEvent(new Event('playing'));assert.ok(cls.has('bb-pratar'));
 au.dispatchEvent(new Event('pause'));assert.ok(!cls.has('bb-pratar'));
 delete global.document;
});

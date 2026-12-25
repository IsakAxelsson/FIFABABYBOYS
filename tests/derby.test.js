const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;require('../derby.js');
const {derbies,winner,standing}=window.BB_DERBY;
const d=(id,date,ifk,hacken)=>({id,date,ifk,hacken});

test('första derbyt finns alltid med, en gång, och senaste ligger först',()=>{
 assert.deepEqual(derbies(undefined).map(m=>m.id),['derby-2026-10-23']);
 assert.deepEqual(derbies([d('derby-1','2026-12-18',1,1),d('derby-2026-10-23','2026-10-23',9,9),null,d('derby-2','2026-12-18',0,3)]).map(m=>[m.id,m.ifk]),[['derby-2',0],['derby-1',1],['derby-2026-10-23',2]]);
});
test('ställning, mål och skryträtt',()=>{
 const s=standing(derbies([d('derby-1','2026-11-07',1,4),d('derby-2','2026-12-18',2,2),d('derby-3','2026-12-20',0,1)]));
 assert.deepEqual([s.ifk,s.draws,s.hacken,s.goals],[1,1,2,{ifk:5,hacken:8}]);
 // Oavgjort och nya segrar räknas som försvar, och dagarna räknas från när rätten togs.
 assert.deepEqual([s.holder,s.since,s.defended],['hacken','2026-11-07',2]);
 assert.equal(s.biggest.id,'derby-1');
});
test('bara första derbyt',()=>{
 const g=derbies([]),s=standing(g);
 assert.deepEqual([winner(g[0]),s.holder,s.since,s.defended],['ifk','ifk','2026-10-23',0]);
});

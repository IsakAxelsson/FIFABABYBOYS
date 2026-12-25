const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['opponent-teams','opponent-suggest','ai-lines','arena','pokaler','derby','aret'])require('../'+f+'.js');
const {recap,playerTypes}=window.BB_ARET;
let k=0;
const m=(s,opp,opponent='Roma',extra={})=>({id:'m'+ ++k,phase:'Gruppspel',opponent,oppGoals:opp,finished:true,s,...extra});
const night=(date,matches,t={})=>({date,closed:true,tournaments:[{type:'Champions League',team:'Celtic',matches,...t}]});
const hist=[['2025-12-06','CL 4',[[5,5],[5,5],[5,5]],[1,0,0]],['2026-02-07','VM 3 – Sverige 🏆',[[10,1],[5,2],[3,3]],[0,2,0]]];
const evenings=[night('2027-01-03',[m([[9,9,9],[0,0,0],[0,0,0]],0)]),
 night('2026-12-18',[m([[2,0,1],[0,2,0],[0,0,0]],1),m([[0,0,0],[1,0,0],[0,1,0]],5,'Juventus',{goalLog:[1],assistLog:[2]}),m([[1,0,0],[0,0,0],[0,0,0]],3,'Juventus')]),
 night('2026-11-07',[m([[0,0,0],[4,0,0],[0,4,0]],0,'Roma',{phase:'Final'})],{won:true})];
const data={evenings,hist,overrides:{},derbies:[]};

test('bara det valda året räknas, med gamla och nya kvällar',()=>{
 const r=recap(data,2026);
 assert.deepEqual([r.nights.length,r.goals,r.gap],[3,26,273]);
 assert.deepEqual(r.players.map(p=>[p.goals,p.assists,p.points,p.reds,p.tops]),[[13,1,14,1,2],[10,4,14,2,2],[3,8,11,0,1]]);
 assert.deepEqual([r.months[1],r.months[10],r.months[11],r.months[0]],[1,1,1,0]);
 assert.deepEqual(r.before,{goals:15,nights:1});
 assert.deepEqual([r.night.p,r.night.points,r.night.date],[0,11,'2026-02-07']);
});
test('matcher, motståndare, pokaler, passningar och derbyn',()=>{
 const r=recap(data,2026);
 assert.deepEqual([r.matches,r.since,r.longest.date,r.longest.n],[4,'2026-11-07','2026-12-18',3]);
 assert.deepEqual([r.win.our,r.win.opp,r.loss.our,r.loss.opp,r.loss.rival],[4,0,1,5,'Juventus']);
 assert.deepEqual([r.foe.name,r.foe.loss,r.victim],['Juventus',2,{name:'Roma',wins:2}]);
 assert.deepEqual(r.cups.map(c=>c.team),['Sverige','Celtic']);
 assert.deepEqual(r.pairs,[[2,1,1]]);
 assert.deepEqual([r.derby.ifk,r.derby.hacken],[1,0]); // det första derbyt, 23 oktober 2026
});
test('visas galan i förväg räknas inget efter den, precis som på galan',()=>{
 const r=recap(data,2026,'2026-12-01');
 assert.deepEqual([r.nights.length,r.players[0].points],[2,11]);
});
test('ett år utan sparade matcher går också, och ett tomt år ger inget',()=>{
 const r=recap(data,2025);
 assert.deepEqual([r.nights.length,r.matches,r.since,r.longest,r.win,r.loss,r.foe,r.victim,r.derby,r.before,r.pairs.length],[1,0,null,null,null,null,null,null,null,null,0]);
 assert.equal(recap(data,2024),null);
});
test('spelartyperna är olika, och ingen utan rött kort kallas slaktare',()=>{
 const p=(goals,assists,reds=0,tops=1)=>({goals,assists,points:goals+assists,reds,tops,curve:[goals,assists],best:{points:Math.max(goals,assists)}});
 const t=playerTypes([p(90,10),p(10,90),p(50,50,3)]);
 assert.deepEqual([t[0],t[1]],['malspruta','budfirma']);assert.equal(new Set(t).size,3);
 assert.ok(!playerTypes([p(5,5),p(5,5),p(5,5)]).includes('slaktare'));
 assert.equal(new Set(playerTypes([p(0,0),p(0,0),p(0,0)])).size,3);
});

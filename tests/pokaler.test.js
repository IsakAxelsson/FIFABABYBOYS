const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['opponent-teams','opponent-suggest','ai-lines','arena','pokaler'])require('../'+f+'.js');
const {kings,matchList,rounds,road,trophies,nights,playerCard,form,formCurve,cupUnits,matchUnits,isOpenNight}=window.BB_POKALER;
const m=(phase,opponent,our,opp)=>({phase,opponent,oppGoals:opp??null,finished:opp!=null,s:[[our,0,0],[0,1,0],[0,0,0]]});
const cl=(matches,x={})=>({type:'Champions League',team:'SPORTING Lissabon',matches,...x}),vm=(matches,x={})=>({type:'VM',team:'Sverige',matches,...x});
const status=t=>rounds(t).map(r=>r.status);

test('halvlekar blir en match, pågående match saknar resultat',()=>{
 assert.deepEqual(matchList(cl([m('Gruppspel','Barcelona',2,0),m('Gruppspel','Barcelona (andra halvlek)',1,1),m('Final','Roma',1)])).map(x=>[x.rival,x.our,x.opp]),[['Barcelona',3,1],['Roma',1,null]]);
});
test('dubbelmöten räknas ihop, och returen kan återstå',()=>{
 const t=cl([m('Gruppspel','Roma',1,0),m('Kvartsfinal','Psg',1,1),m('Kvartsfinal','PSG',3,1),m('Semifinal','Arsenal',3,1)]);
 assert.deepEqual(rounds(t).map(r=>[r.phase,r.rival,r.our,r.opp,r.legs,r.status]),[['Kvartsfinal','PSG',4,2,2,'won'],['Semifinal','Arsenal',3,1,1,'half']]);
});
test('förlust, oavgjort och straffar',()=>{
 assert.deepEqual(status(vm([m('Kvartsfinal','Italien',0,1)])),['lost']);
 assert.deepEqual(status(vm([m('Kvartsfinal','Italien',1,1)])),['even']);
 assert.deepEqual(status(vm([m('Kvartsfinal','Italien',1,1),m('Semifinal','Spanien',1)])),['won','live']); // vidare på straffar
 assert.deepEqual(status(cl([m('Semifinal','Roma',0,2),m('Semifinal','Roma',1,1)])),['lost']);
 assert.deepEqual(status(vm([m('Final','Italien',1,1)],{won:true,closed:true})),['won']);
});
test('banan börjar vid första slutspelsmatchen och visar var ni står',()=>{
 assert.equal(road(vm([m('Gruppspel','Italien',1,0)])),null);
 const a=road(vm([m('Kvartsfinal','Italien',2,0)]));
 assert.deepEqual([a.steps.map(s=>s.status),a.at],[['won','next','todo'],1]);
 const b=road(cl([m('Semifinal','Roma',2,0)]));assert.deepEqual([b.steps.map(s=>s.status),b.at],[['half','todo'],0]);
 const c=road(vm([m('Semifinal','Italien',2,0),m('Final','Spanien',3,1)]));assert.deepEqual([c.champions,c.at],[true,1]);
 assert.equal(road(vm([m('Semifinal','Italien',0,2)])).lost,true);
});
test('prisskåpet: nya och gamla vinster, senaste först',()=>{
 const E=[{date:'2026-12-18',tournaments:[cl([m('Semifinal','Arsenal',3,1),m('Final','Barcelona',3,1)],{won:true,closed:true}),vm([],{closed:true})]},{date:'2026-10-23',tournaments:[cl([m('Gruppspel','Real Madrid',3,2)],{won:true,closed:true})]}];
 const H=[['2025-08-15','CL 3,5 – Nantes 🏆',[]],['2025-12-06','CL 4 / VM 3,5 – Brighton & Ungern 🏆',[]],['2026-01-10','CL 3,5',[]]];
 const T=trophies(E,H);
 assert.deepEqual(T.map(t=>[t.cup,t.team,t.date]),[['cl','Sporting Lissabon','2026-12-18'],['cl','Sporting Lissabon','2026-10-23'],['cl','Brighton','2025-12-06'],['vm','Ungern','2025-12-06'],['cl','Nantes','2025-08-15']]);
 assert.equal(T[0].final.rival,'Barcelona');assert.equal(T[0].way[0].rival,'Arsenal');
 assert.equal(T[1].final.rival,'Real Madrid'); // ingen final sparad: sista matchen räknas
});
test('prisskåpet: stjärnor och kungar, delat vid lika och hela kvällen för gamla vinster',()=>{
 const H=[['2025-12-06','CL 4 / VM 3,5 – Brighton & Ungern 🏆',[[9,1],[2,8],[0,0]]]];
 const T=trophies([{date:'2026-12-18',tournaments:[cl([m('Semifinal','Roma',2,0),m('Final','Roma',1,0)],{won:true,stars:'4,5'})]}],H,{0:{s:[[1,1],[5,8],[0,0]]}});
 assert.deepEqual(T.map(t=>t.stars),[4.5,4,3.5]);
 assert.deepEqual(T[0].kings,{goals:{n:3,players:[0]},assists:{n:2,players:[1]},points:{n:3,players:[0]}});
 assert.deepEqual(T[1].kings.goals,{n:5,players:[1]}); // rättad kväll
 assert.deepEqual(kings([[2,0],[2,0],[0,0]]),{goals:{n:2,players:[0,1]},assists:{n:0,players:[]},points:{n:2,players:[0,1]}});
});
test('spelarkort: rättade kvällar, samma datum ihop, delad bästa kväll',()=>{
 const H=[['2025-04-25','CL',[[7,5],[1,1],[0,0]]],['2025-04-25','VM',[[1,0],[9,3],[0,0]]],['2025-05-09','CL',[[1,1],[1,1],[1,1]]]];
 const N=nights([{date:'2026-12-18',tournaments:[cl([m('Final','Roma',4,1)])]},{date:'2026-12-20',tournaments:[]}],H,{2:{s:[[2,2],[2,2],[1,1]]}});
 assert.deepEqual(N.map(n=>n.date),['2025-04-25','2025-05-09','2026-12-18']);
 const p=playerCard(N,0);assert.deepEqual([p.total,p.night.n,p.night.date,p.goals.n,p.assists.n,p.tops],[21,13,'2025-04-25',8,5,2]);
 assert.equal(playerCard(N,1).tops,2);
});
test('bara de fem senaste spelkvällarna får rättas',()=>{
 const H=['2026-07-19','2026-08-29','2026-08-29','2026-09-12'].map(d=>[d]),E=['2026-12-18','2026-11-07','2026-10-23'].map(date=>({date}));
 const open=e=>['2026-07-19','2026-08-29','2026-09-12','2026-10-23','2026-11-07','2026-12-18'].filter(d=>isOpenNight(d,e,H));
 assert.deepEqual(open(E),['2026-08-29','2026-09-12','2026-10-23','2026-11-07','2026-12-18']);
 assert.deepEqual(open([{date:'2026-12-30'},...E]),['2026-09-12','2026-10-23','2026-11-07','2026-12-18']); // en ny kväll låser den äldsta
});
test('form: andelen de fem senaste kvällarna mot de fem före, oberoende av antal matcher',()=>{
 const n=(k,s)=>({s:s.map(v=>v.map(x=>x*k))}),a=[[1,2],[1,1],[2,1]],b=[[2,1],[1,1],[1,2]];
 const list=[...[1,9,2,1,1].map(k=>n(k,a)),...[1,1,7,1,3].map(k=>n(k,b))];
 assert.deepEqual([0,1,2].map(p=>form(list,p)),[[100,-50,0],[0,0,0],[-50,100,0]]);
 assert.equal(form(list.slice(1),0),null);
 const grow=[[2,1],[2,1],[2,1]],more=[...list,n(1,grow)];
 assert.deepEqual([formCurve(list.slice(1),0),formCurve(list,0),formCurve(more,0).length],[[],[0],2]);
 assert.deepEqual(form(list.map(()=>n(1,[[0,1],[1,0],[0,0]])),0),[null,0,0]);
});
test('statistik per turnering och match: äldst först, pågående räknas inte',()=>{
 const E=[{date:'2026-12-18',tournaments:[cl([m('Final','Roma',2,1),m('Final','Roma (andra halvlek)',1,0)],{id:'a'}),vm([m('Gruppspel','Norge',4,0)],{id:'b'}),cl([m('Gruppspel','PSG',5)],{id:'c'})]},
  {date:'2026-10-23',tournaments:[cl([m('Gruppspel','Lens',1,0)],{id:'d'}),cl([{...m('Gruppspel','Porto',0,0),s:[[0,0],[0,0],[0,0]]}],{id:'e'})]}];
 assert.deepEqual(cupUnits(E,'cl','c').map(u=>[u.date,u.s[0][0],u.s[1][1]]),[['2026-10-23',1,1],['2026-12-18',3,2]]); // turnering utan poäng räknas inte
 assert.deepEqual(cupUnits(E,'vm','c').map(u=>[u.name,u.s[0][0]]),[['Sverige',4]]);
 const M=matchUnits(E);assert.deepEqual(M.map(u=>[u.name,u.s[0][0]]),[['mot Lens',1],['mot Porto',0],['mot Roma',3],['mot Norge',4]]);
 assert.deepEqual([0,1,2].map(p=>playerCard(M,p).tops),[3,1,0]); // en mållös match har ingen bäst
 assert.equal(playerCard(M,0).night.name,'mot Norge');assert.deepEqual([form(M,0,3),form(M,0,2)[0]],[null,0]);
});
test('straffar avgör omgången',()=>{
 const p=pens=>[{...m('Kvartsfinal','Italien',1,1),pens}];
 assert.deepEqual([status(vm(p('win'))),status(vm(p('loss')))],[['won'],['lost']]);
});

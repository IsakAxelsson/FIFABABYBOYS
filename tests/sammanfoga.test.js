'use strict';
const test=require('node:test'),assert=require('node:assert');
const {merge,same,clone}=require('../sammanfoga.js');
const newMatch=(id,x={})=>({id,s:[[0,0,0],[0,0,0],[0,0,0]],oppGoals:null,finished:false,...x});
const start=(...matches)=>({evenings:[{id:'k',date:'2026-12-28',closed:false,tournaments:[{id:'t',closed:false,matches}]},{id:'gammal',tournaments:[{id:'g',closed:true,matches:[newMatch('g1',{finished:true})]}]}],
 activeEvening:'k',activeTournament:'t',activeMatch:matches.at(-1)?.id??null,lastLiveEvent:null,rev:'r0',revs:['r0']});
const live=d=>d.evenings.find(e=>e.id==='k').tournaments[0].matches;
function goal(d,p,a=null,m=live(d).find(x=>x.id===d.activeMatch)){
 if(a!==null){m.s[a][1]++;(m.acts??=[]).push('a'+a);}
 m.s[p][0]++;(m.acts??=[]).push('g'+p);(m.goalLog??=[]).push(p);(m.assistLog??=[]).push(a);
 d.lastLiveEvent={id:'e'+Math.random(),kind:'goal',player:p};
}
function consistent(m){
 for(let p=0;p<3;p++){
  assert.equal(m.s[p][0],(m.goalLog||[]).filter(x=>x===p).length);
  assert.equal(m.s[p][0],(m.acts||[]).filter(x=>x==='g'+p).length);
  assert.equal(m.s[p][1],(m.acts||[]).filter(x=>x==='a'+p).length);
 }
 assert.equal(m.goalLog?.length||0,m.assistLog?.length||0);
}
test('mål på båda skärmarna samtidigt räknas båda, även av samma spelare',()=>{
 const b=start(newMatch('m'));goal(b,0);const a=clone(b),c=clone(b);
 goal(a,1,2);goal(c,1);goal(c,0,1);
 const m=live(merge(b,a,c))[0];
 assert.deepEqual(m.s,[[2,0,0],[2,1,0],[0,1,0]]);assert.deepEqual(m.goalLog,[0,1,0,1]);assert.deepEqual(m.assistLog,[null,null,1,2]);consistent(m);
});
test('ångra på den ena och mål på den andra',()=>{
 const b=start(newMatch('m'));goal(b,0);goal(b,2);const a=clone(b),c=clone(b),m=live(a)[0];
 m.s[2][0]--;m.acts.pop();m.goalLog.pop();m.assistLog.pop();goal(c,1);
 const out=live(merge(b,a,c))[0];assert.deepEqual(out.goalLog,[0,1]);consistent(out);
});
test('utan ändring på den ena sidan gäller den andra, och nyckelordningen spelar ingen roll',()=>{
 const b=start(newMatch('m')),c=clone(b);goal(c,0);
 assert.ok(same(merge(b,clone(b),c),c));assert.ok(same(merge(b,c,clone(b)),c));
 assert.ok(same({a:1,b:[{c:1,d:2}]},{b:[{d:2,c:1}],a:1}));
});
test('avslutad match på datorn och ett sent mål från mobilen',()=>{
 const b=start(newMatch('m')),a=clone(b),c=clone(b);goal(a,0);
 Object.assign(live(c)[0],{finished:true,oppGoals:2});
 const m=live(merge(b,a,c))[0];assert.ok(m.finished);assert.equal(m.oppGoals,2);assert.equal(m.s[0][0],1);
});
test('samma match startad på båda blir en match, med alla mål',()=>{
 const b=start(newMatch('m',{finished:true})),a=clone(b),c=clone(b);
 for(const [d,id] of [[a,'mob'],[c,'dat']]){live(d).push(newMatch(id));d.activeMatch=id;goal(d,0);}
 const out=merge(b,a,c);assert.equal(out.activeMatch,'dat');assert.deepEqual(live(out).map(x=>x.id),['m','dat']);assert.equal(live(out)[1].s[0][0],2);consistent(live(out)[1]);
 const e=clone(b);live(e).push(newMatch('tom'));e.activeMatch='tom';
 assert.deepEqual(live(merge(b,e,c)).map(x=>x.id),['m','dat']);
});
test('en oavslutad match göms aldrig',()=>{
 const b=start(newMatch('m',{finished:true})),a=clone(b),c=clone(b);
 live(a).push(newMatch('mob'));a.activeMatch='mob';goal(a,0);
 live(c).push(newMatch('dat',{finished:true}));c.activeMatch='dat';
 assert.equal(merge(b,a,c).activeMatch,'mob');
});
test('borttagen kväll kommer inte tillbaka, och ny kväll ligger först',()=>{
 const b=start(newMatch('m')),a=clone(b),c=clone(b);a.evenings=a.evenings.filter(e=>e.id!=='gammal');goal(c,0);
 assert.deepEqual(merge(b,a,c).evenings.map(e=>e.id),['k']);
 const d=clone(b);d.evenings.unshift({id:'ny',tournaments:[{id:'x',matches:[newMatch('y')]}]});Object.assign(d,{activeEvening:'ny',activeTournament:'x',activeMatch:'y'});
 const out=merge(b,d,c);assert.deepEqual(out.evenings.map(e=>e.id),['ny','k','gammal']);assert.equal(out.activeMatch,'y');
});
test('ett mål får inte försvinna bakom en ljudfil',()=>{
 const b=start(newMatch('m')),a=clone(b),c=clone(b);a.lastLiveEvent={id:'v',kind:'commentAudio'};goal(c,0);
 assert.equal(merge(b,a,c).lastLiveEvent.kind,'goal');assert.equal(merge(b,c,a).lastLiveEvent.kind,'goal');
});
test('slumpade mål på två skärmar: inget mål tappas',()=>{
 for(let round=0;round<300;round++){
  let db=start(newMatch('m')),n=0;const screens=[0,1].map(()=>({base:clone(db),d:clone(db)}));
  for(let k=0;k<30;k++){
   const s=screens[Math.random()<.5?0:1];
   if(Math.random()<.6){const p=Math.floor(Math.random()*3);goal(s.d,p,Math.random()<.5?(p+1)%3:null);n++;}
   else{db=merge(s.base,s.d,db);s.base=clone(db);s.d=clone(db);}
  }
  for(const s of screens)db=merge(s.base,s.d,db);
  const m=live(db)[0];assert.equal(m.s.reduce((x,v)=>x+v[0],0),n);consistent(m);
 }
});

const press=(d,p,at,a=null)=>{const m=live(d)[0];if(a!==null)(m.times??=[]).push({k:'a'+a,at});goal(d,p,a);(m.times??=[]).push({k:'g'+p,at});};
test('samma mål intryckt på båda skärmarna inom fem sekunder räknas en gång',()=>{
 const b=start(newMatch('m'));press(b,0,1000);const a=clone(b),c=clone(b);
 press(a,0,20000,2);press(c,0,22000);press(a,1,23000);press(a,0,60000);
 const m=live(merge(b,a,c))[0];
 assert.deepEqual(m.s,[[3,0,0],[1,0,0],[0,1,0]]);assert.deepEqual(m.goalLog,[0,0,1,0]);assert.deepEqual(m.assistLog,[null,2,null,null]);assert.equal(m.times.length,5);consistent(m);
});
test('samma assist på båda räknas en gång, men mål med mer än fem sekunder emellan räknas båda',()=>{
 const b=start(newMatch('m')),a=clone(b),c=clone(b);press(a,0,20000,2);press(c,0,20500,2);
 const m=live(merge(b,a,c))[0];assert.deepEqual(m.s,[[1,0,0],[0,0,0],[0,1,0]]);consistent(m);
 const d=clone(b),e=clone(b);press(d,0,20000);press(e,0,25000);assert.equal(live(merge(b,d,e))[0].s[0][0],2);
});

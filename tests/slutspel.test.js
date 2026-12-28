const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;require('../slutspel.js');
const {ties,tieText,needsPens,firstLeg,pressBefore}=window.BB_SLUTSPEL;
let n=0;const m=(phase,opponent,our,opp,x={})=>({id:'m'+ ++n,phase,opponent,oppGoals:opp??null,finished:opp!=null,s:[[our,0,0],[0,0,0],[0,0,0]],...x});
const cl=(matches,x={})=>({type:'Champions League',matches,...x}),vm=(matches,x={})=>({type:'VM',matches,...x});
const res=t=>ties(t).map(x=>x.res);

test('första mötet i Champions League avgör inget',()=>{
 const t=cl([m('Kvartsfinal','PSG',1,2)]);
 assert.match(res(t)[0],/^INTE AVGJORT, returen återstår \(laget ligger under/);
 assert.match(tieText(t,t.matches[0]),/varken vidare eller utslaget/);assert.doesNotMatch(tieText(t),/UTSLAGNA|VIDARE/);
});
test('returen avgörs sammanlagt',()=>{
 const t=cl([m('Kvartsfinal','PSG',1,2),m('Kvartsfinal','psg ',3,0)]);
 assert.deepEqual(res(t),['VIDARE']);assert.match(tieText(t,t.matches[1]),/RETURMÖTET.*4–2, VIDARE/);assert.equal(firstLeg(t,t.matches[1]),t.matches[0]);assert.equal(firstLeg(t,t.matches[0]),null);
 assert.deepEqual(res(cl([m('Semifinal','Roma',0,2),m('Semifinal','Roma',1,1)])),['UTSLAGNA']);
});
test('VM har inga returer',()=>{
 const t=vm([m('Åttondelsfinal','Polen',1,0),m('Kvartsfinal','Brasilien',2,1)]);
 assert.deepEqual(res(t),['VIDARE','VIDARE']);assert.match(tieText(t,t.matches[1]),/inga returer/);assert.doesNotMatch(tieText(t,t.matches[1]),/returen återstår|RETURMÖTET/);
});
test('oavgjord final påstås aldrig vara förlorad förrän det är känt',()=>{
 assert.match(res(vm([m('Final','Italien',1,1)]))[0],/inte registrerat/);
 assert.deepEqual(res(vm([m('Final','Italien',1,1,{pens:'win'})])),['VANN FINALEN på straffar']);
 assert.deepEqual(res(vm([m('Final','Italien',1,1,{pens:'loss'})])),['FÖRLORADE FINALEN på straffar']);
 assert.match(res(vm([m('Final','Italien',1,1)],{closed:true,won:true}))[0],/^VANN FINALEN/);
});
test('straffar frågas bara när en slutspelsmatch måste avgöras',()=>{
 const live=(phase,opp='Roma')=>m(phase,opp,1),ask=(t,our,opp)=>needsPens(t,t.matches.at(-1),our,opp);
 assert.equal(ask(vm([live('Gruppspel')]),1,1),false);assert.equal(ask(vm([live('Annat')]),1,1),false);
 assert.equal(ask(vm([live('Kvartsfinal')]),1,1),true);assert.equal(ask(vm([live('Kvartsfinal')]),2,1),false);
 assert.equal(ask(cl([live('Kvartsfinal')]),1,1),false); // första mötet
 const leg2=()=>cl([m('Kvartsfinal','Roma',2,1),live('Kvartsfinal')]);
 assert.equal(ask(leg2(),1,1),false);assert.equal(ask(leg2(),0,1),true); // lika sammanlagt
 assert.equal(ask(cl([live('Final')]),0,0),true);
});
test('presskonferensen kommer exakt en gång per dubbelmöte, ibland före första matchen och ibland före returen',()=>{
 let first=0;const runs=400;
 for(let i=0;i<runs;i++){
  const t=cl([],{id:'t'+(1766900000000+i*7919)}),shown=[];
  for(const [phase,opp] of [['Kvartsfinal','Roma'],['Kvartsfinal','Rmoa'],['Semifinal','PSG'],['Semifinal','PSG']]){
   const x=m(phase,opp);t.matches.push(x);shown.push(pressBefore(t,x));x.finished=true;
  }
  assert.equal(shown[0]+shown[1],1);assert.equal(shown[2]+shown[3],1);first+=shown[0]+shown[2];
 }
 assert.ok(first>runs*.8&&first<runs*1.2,'ungefär hälften före första matchen: '+first+' av '+runs*2);
});
test('VM har presskonferens före varje slutspelsmatch, och aldrig före gruppspel eller final',()=>{
 for(const phase of ['Sextondelsfinal','Åttondelsfinal','Kvartsfinal','Semifinal']){const t=vm([m(phase,'Polen')]);assert.equal(pressBefore(t,t.matches[0]),true);}
 for(const phase of ['Gruppspel','Annat','Final'])for(const make of [vm,cl]){const t=make([m(phase,'Polen')]);assert.equal(pressBefore(t,t.matches[0]),false);}
});

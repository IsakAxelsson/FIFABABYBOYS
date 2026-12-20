// Kontrollerar att AI-scenernas exempelrepliker alltid blir hela meningar med riktig statistik.
const test=require('node:test');const assert=require('node:assert');
const fs=require('fs');const vm=require('vm');const path=require('path');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','ai-lines.js'),'utf8'),ctx);
const L=ctx.window.BB_AI_LINES;
const m={finished:true,oppGoals:1,s:[[2,1,0],[0,0,1],[1,2,0]],goalLog:[0,2,0],assistLog:[2,0,2]};
const t={type:'CL',team:'Napoli',outcome:'winner',matches:[m,{...m,oppGoals:4}]};
const ok=lines=>{for(const l of lines){if(l.type)continue;assert.ok(l.text&&!/undefined|NaN|null/.test(l.text),'trasig replik: '+l.text);}};
test('alla scener ger hela repliker',()=>{
 for(let k=0;k<200;k++){
  for(const p of [0,1,2])ok(L.interview(m,p,m.s));
  for(const ph of ['Sextondelsfinal','Åttondelsfinal','Kvartsfinal','Semifinal'])ok(L.pressConf(ph,t.matches,t.matches));
  const ex=['djordjic','niva','andersson','olsson'].sort(()=>Math.random()-.5).slice(0,2);ok(L.studio(ex,t.matches,'Napoli'));
  const hosts=['svanemar','arnesson','spangberg','thapper','hanas'].sort(()=>Math.random()-.5).slice(0,3);
  ok(L.podcast(hosts,{...t,outcome:k%2?'winner':'loser'},k%3,k%20));
  ok(L.galaLines(2026,L.galaAwards(m.s)));
 }
});
test('Olof intervjuar exakt tre frågor',()=>{const l=L.interview(m,0,m.s);assert.strictEqual(l.filter(x=>x.who==='olof').length,3);assert.strictEqual(l.length,6);});
test('delat pris vid lika',()=>{const a=L.galaAwards([[1,1,0],[1,1,0],[0,0,2]]);assert.deepStrictEqual([...a.find(x=>x.key==='main').winners],[0,1]);assert.deepStrictEqual([...a.find(x=>x.key==='fairplay').winners],[0,1]);});
test('assistlänkar räknas från målordningen',()=>{const c=L.linkCounts([m]);assert.strictEqual(c[2][0],2);assert.strictEqual(c[0][2],1);});

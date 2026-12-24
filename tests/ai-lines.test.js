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
test('galan: Pixel-Zidane avslöjar inte vinnaren före trumvirveln',()=>{
 const names=['Isak','Jonatan','August'];
 for(const s of [[[90,40,1],[80,70,0],[60,90,2]],[[5,5,1],[5,5,1],[5,5,1]],[[1,2,0],[2,1,0],[0,0,3]]]){
  const lines=L.galaLines(2026,L.galaAwards(s));
  assert.strictEqual(lines[0].cue,'welcome');assert.strictEqual(lines.at(-1).cue,'bye');
  assert.deepStrictEqual(lines.filter(l=>l.cue==='intro').length,4);
  for(const l of lines.filter(x=>x.cue==='intro'))assert.ok(!names.some(n=>l.text.includes(n)),l.text);
  for(const l of lines.filter(x=>x.cue==='name'))for(const w of l.winners)assert.ok(l.text.includes(names[w]),l.text);
 }
});
test('galan: samma år och siffror ger alltid samma reservmanus',()=>{const a=L.galaAwards([[90,40,1],[80,70,0],[60,90,2]]);assert.strictEqual(JSON.stringify(L.galaLines(2026,a)),JSON.stringify(L.galaLines(2026,a)));});
test('galan: AI-replik som avslöjar vinnaren byts mot reservmanuset',()=>{
 const Module=require('module'),load=Module._load;Module._load=(r,...a)=>r==='@anthropic-ai/sdk'?class{}:load(r,...a);
 const {galaText}=require('../api/ai-scene.js');Module._load=load;
 assert.strictEqual(galaText({cue:'intro',winners:[1],text:'reserv'},"Jonatan's year was good."),'reserv');
 assert.strictEqual(galaText({cue:'intro',winners:[1],text:'reserv'},'He carries the shirts.'),'He carries the shirts.');
 assert.strictEqual(galaText({cue:'intro',winners:[2],text:'reserv'},'In august he slept.'),'reserv');
 assert.strictEqual(galaText({cue:'name',winners:[0,2],text:'reserv'},'Isak!'),'reserv');
 assert.strictEqual(galaText({cue:'name',winners:[0,2],text:'reserv'},'Isak and August!'),'Isak and August!');
});
test('galan: varje vinnare går upp, håller tal och går ner, även vid delat pris',()=>{
 const seq=L.galaLines(2026,L.galaAwards([[5,5,0],[5,5,0],[1,1,2]])).filter(l=>['enter','exit'].includes(l.type)||l.cue==='speech');
 assert.strictEqual(seq.length,8*3);
 for(let i=0;i<seq.length;i+=3){assert.deepStrictEqual([seq[i].type,seq[i+1].cue,seq[i+2].type],['enter','speech','exit']);assert.strictEqual(seq[i].winners[0],seq[i+1].who);assert.strictEqual(seq[i+2].winners[0],seq[i+1].who);}
});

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
  ok(L.podcast(hosts,{type:'VM',matches:[{finished:true,oppGoals:1,s:[[0,0,0],[0,0,0],[0,0,0]]}]},k%3,k%20,t));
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
let api;
test('galan: AI-replik som avslöjar vinnaren byts mot reservmanuset',()=>{
 const Module=require('module'),load=Module._load;Module._load=(r,...a)=>r==='@anthropic-ai/sdk'?class{}:load(r,...a);
 const {galaText,galaRepeats,cueText,earlyYear,earlyOpen}=require('../api/ai-scene.js');Module._load=load;api={galaRepeats,cueText,earlyYear,earlyOpen};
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
test('galan: reservmanuset upprepar aldrig en beskrivning eller ett tal, vem som än vinner',()=>{
 for(const year of [2025,2026])for(let w=1;w<8;w++){
  const winners=[0,1,2].filter(i=>w>>i&1),awards=['fairplay','assists','goals','main'].map(key=>({key,title:key,value:12,winners}));
  const lines=L.galaLines(year,awards);
  assert.deepStrictEqual(api.galaRepeats(lines),[],JSON.stringify(api.galaRepeats(lines).map(i=>lines[i].text)));
  for(const l of lines)if(l.text)assert.ok(l.text.length<=260&&!/undefined|NaN/.test(l.text),l.text);
 }
});
test('galan: jämna och udda år har olika presentationer och tal',()=>{
 const a=L.galaAwards([[90,40,1],[95,70,0],[60,30,2]]),pick=y=>L.galaLines(y,a).filter(l=>l.cue==='intro'||l.cue==='speech').map(l=>l.text);
 const x=pick(2025),y=pick(2026);x.forEach((t,i)=>assert.notStrictEqual(t,y[i]));
});
test('galan: upprepningar från AI:n hittas, även från tidigare galor',()=>{
 const l=(who,text)=>({who,text});
 assert.deepStrictEqual(api.galaRepeats([l('zidane','He takes care of the shirts. Good.'),l(1,'Tack allihop.'),l('zidane','Goals. He takes care of the shirts!')]),[2]);
 assert.deepStrictEqual(api.galaRepeats([l(1,'Jag vill tacka mig själv.'),l(2,'Jag vill tacka mig själv.')]),[]);
 assert.deepStrictEqual(api.galaRepeats([l(1,'Ni kommer sakna mig när jag slutar.')],[l(1,'Ni kommer sakna mig när jag slutar.')]),[0]);
});
test('galan: AI:n får veta vilket pris det gäller och att vinnaren redan har vunnit',()=>{
 const lines=L.galaLines(2026,L.galaAwards([[1,1,1],[9,9,0],[2,2,1]])),sp=lines.filter(l=>l.cue==='speech');
 assert.match(api.cueText(sp[0],lines),/Fair Play/);assert.doesNotMatch(api.cueText(sp[0],lines),/ANDRA/);
 assert.match(api.cueText(sp[1],lines),/flest assist.*ANDRA/);assert.match(api.cueText(sp[3],lines),/FJÄRDE/);
});
test('gala i förväg: servern släpper bara igenom en ovisad gala för i år eller förra året',()=>{
 const now=new Date('2026-12-28T12:00:00Z'),ok=(scene,extra={})=>api.earlyYear({early:true,scene,...extra},now);
 assert.strictEqual(ok({type:'gala',year:'2026'}),'2026');assert.strictEqual(ok({type:'gala',year:'2025'}),'2025');
 assert.strictEqual(ok({type:'gala',year:'2027'}),null);assert.strictEqual(ok({type:'gala',year:'TEST'}),null);
 assert.strictEqual(ok({type:'podcast',year:'2026'}),null);assert.strictEqual(ok({type:'gala',year:'2026'},{early:'ja'}),null);assert.strictEqual(ok({type:'gala',year:'2026'},{bank:{}}),null);
 assert.strictEqual(api.earlyOpen('2026',{shown:null,saved:null}),true);assert.strictEqual(api.earlyOpen('2026',null),false);
 assert.strictEqual(api.earlyOpen('2026',{shown:{2026:1}}),false);assert.strictEqual(api.earlyOpen('2026',{saved:{2026:{live:true}}}),false);
});
const tour=(team,...s)=>({type:'VM',team,matches:[0,1,2,3].map(()=>({finished:true,oppGoals:0,s}))});
const poddText=(t,prev)=>L.podcast(['svanemar','arnesson','hanas'],t,0,0,prev).slice(0,6).map(l=>l.text||'').join(' ');
test('podden: flest mål, flest assist och turneringens spelare, även delat',()=>{
 const a=L.tourAwards(tour('Sverige',[2,0,0],[1,3,0],[2,1,0]).matches);
 assert.deepStrictEqual([[...a.goals.who],a.goals.value],[[0,2],8]);assert.deepStrictEqual([[...a.assists.who],a.assists.value],[[1],12]);assert.deepStrictEqual([[...a.best.who],a.best.value],[[1],16]);
 assert.match(L.podcastFacts(tour('Sverige',[2,0,0],[1,3,0],[2,1,0])),/flest mål Isak och August \(8 var\); flest assist Jonatan \(12\).*spelare, flest poäng: Jonatan \(16\)/);
});
test('podden tar oftast, men inte alltid, upp alla tre',()=>{
 let n=0;for(let k=0;k<2000;k++)if(/urneringens spelare/.test(poddText(tour('Sverige',[2,0,0],[1,3,0],[2,1,0]))))n++;
 assert.ok(n>1450&&n<1750,String(n));
});
test('podden: formen jämför andelen med förra turneringen',()=>{
 const before=tour('Italien',[2,2,0],[2,2,0],[1,1,0]),after=tour('Sverige',[1,2,0],[2,1,0],[2,2,0]);
 assert.deepStrictEqual({...L.formUp(before,after)},{p:2,what:'poängen',from:20,to:40});
 assert.match(L.podcastFacts(after,before),/August stod för 40 % av poängen i den här turneringen, mot 20 % i VM med Italien/);
 let n=0;for(let k=0;k<400;k++)if(/August.*40|40 procent/.test(poddText(after,before)))n++;assert.ok(n>240&&n<360,String(n));
 assert.strictEqual(L.formUp(before,before),null);assert.strictEqual(L.formUp(null,after),null);
 assert.strictEqual(L.formUp({matches:before.matches.slice(0,2)},after),null);
});
test('Olof: ingen kallas bäst när alla har 0 poäng, och straffar märks',()=>{
 const zero=[[0,0,0],[0,0,0],[0,0,0]];
 for(let k=0;k<300;k++)for(const p of [0,1,2])for(const [opp,x] of [[3,{}],[0,{}],[0,{pens:'win'}],[0,{pens:'loss'}]]){
  const l=L.interview({finished:true,oppGoals:opp,s:zero,...x},p,m.s);ok(l);assert.strictEqual(l.length,6);
  assert.ok(!/bäst i laget|flest poäng|är matchens lirare/.test(l.map(y=>y.text).join(' ')),l.map(y=>y.text).join(' '));
  if(x.pens)assert.match(l[0].text,/straffar/);
 }
});

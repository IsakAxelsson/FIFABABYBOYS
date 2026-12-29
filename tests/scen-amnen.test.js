'use strict';
// Ämnen och gamla möten i AI-scenerna (Marlin 2026-12-27).
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('fs'),vm=require('vm'),path=require('path');
const ctx={window:{}};ctx.window.window=ctx.window;vm.createContext(ctx);
for(const f of ['ai-lines','opponent-teams','opponent-suggest','arena','scen-amnen'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8'),ctx);
const T=ctx.window.BB_AMNEN,L=ctx.window.BB_AI_LINES;
const m=(id,opponent,phase,oppGoals,...s)=>({id,opponent,phase,oppGoals,finished:true,s});
const evenings=[
 {date:'2026-12-18',tournaments:[{team:'Sverige',type:'VM',won:true,matches:[m('c','Portugal','Final',1,[3,2,0],[1,1,0],[1,2,0])]}]},
 {date:'2026-11-07',tournaments:[{team:'Chelsea',type:'Champions League',matches:[m('a','Psg','Gruppspel',2,[2,1,0],[1,1,0],[1,1,0]),m('b','PSG','Final',1,[0,3,0],[2,2,0],[3,0,0])]}]}
];
const EX=['djordjic','niva','andersson','olsson'];
test('gamla möten: resultat, mål, assist och poäng per spelare, oavsett stavning',()=>{
 const t=T.pastText(T.past(evenings,'Paris Saint-Germain'),true);
 assert.match(t,/PSG.*2 matcher, 2 V \/ 0 O \/ 0 F, målskillnad 9–3/);
 assert.match(t,/7 november 2026, Final med Chelsea mot PSG: 5–1\. Mål: August 3, Jonatan 2\. Assist: Isak 3, Jonatan 2\./);
 assert.match(t,/i alla 2 mötena: Isak 2 mål, 4 assist, 6 poäng; Jonatan 3 mål, 3 assist, 6 poäng; August 4 mål, 1 assist, 5 poäng/);
 assert.match(t,/TIDIGARE SPARADE FINALER[\s\S]*Portugal: 5–1/);
});
test('utan gamla möten får AI:n veta det, och matchen som ska spelas räknas inte',()=>{
 assert.match(T.pastText(T.past(evenings,'Arsenal'),true),/inga sparade/);
 assert.equal(T.past(evenings,'PSG','b').list.length,1);
 assert.equal(T.past(evenings,''),null);assert.equal(T.pastText(null),'');
});
test('studion: går igenom mötena, är längre än förut och slutar med tips och överlämning',()=>{
 for(const opp of ['PSG','Portugal','Arsenal'])for(const x1 of EX)for(const x2 of EX)if(x1!==x2)for(let k=0;k<20;k++){
  const l=L.studio([x1,x2],evenings[1].tournaments[0].matches,'Chelsea',T.past(evenings,opp)),all=l.map(x=>x.text).join(' ');
  assert.ok(l.length>=12&&l.length<=13,String(l.length));
  assert.doesNotMatch(all,/undefined|NaN|null|\[object/);assert.ok(all.includes(opp));
  for(let i=1;i<l.length;i++)assert.notEqual(l[i].who,l[i-1].who==='wenstrom'?'':l[i-1].who,all);
  assert.equal(l[0].who,'wenstrom');assert.match(l.at(-1).text,/finalen\.$/);
  assert.deepEqual([...l.slice(-3,-1).map(x=>x.who)],[x1,x2]);
  if(opp==='Portugal')assert.match(all,/5–1/);
  assert.doesNotMatch(all,/(Isak|Jonatan|August) \d|\d+ [VOF]\b|Mål:|Assist:/,'uppläsning: '+all);
 }
});
test('studion klarar 0–0, en ensam poängplockare och helt lika',()=>{
 for(const s of [[[0,0,0],[0,0,0],[0,0,0]],[[2,0,0],[0,0,0],[0,0,0]],[[1,1,0],[1,1,0],[1,1,0]]])for(let k=0;k<60;k++){
  const p=T.past([{date:'2026-12-18',tournaments:[{team:'Celtic',matches:[m('x','Genk','Gruppspel',0,...s)]}]}],'Genk');
  for(const l of L.studio(EX.slice(k%3,k%3+2),[],'',p))assert.ok(l.text&&!/undefined|NaN|null|inga assist mot|: \./.test(l.text),l.text);
  for(const l of L.pressConf('Semifinal',[],[],p))assert.ok(l.text&&!/undefined|NaN|null/.test(l.text),l.text);
 }
});
test('Jonatans missnöje med rollen är undantaget, inte regeln',()=>{
 const sour=/befordr|materialare|passar mig|passningar|möte med ledningen|lägga mig|Isaks säng/i;let n=0;
 const mm=evenings[1].tournaments[0].matches[0],N=600;
 for(let k=0;k<N;k++){const hits=L.interview(mm,1,mm.s).filter(l=>l.who==='player'&&sour.test(l.text)).length;assert.ok(hits<2);if(hits)n++;}
 assert.ok(n/N<.3,String(n/N));
});
test('Isaks filmskämt dyker bara upp ibland',()=>{
 const film=/dokument|film|kamera|klipp|regiss|redigera/i,mm=evenings[1].tournaments[0].matches[0],N=600;let n=0;
 for(let k=0;k<N;k++)if(L.interview(mm,0,mm.s).some(l=>l.who==='player'&&film.test(l.text)))n++;
 assert.ok(n/N<.3,String(n/N));
 const mem={},sc={type:'interview',player:0,lines:[]};let yes=0,last=false;
 for(let k=0;k<600;k++){const p=T.plan(sc,mem,[]),ok=/dokumentärerna får nämnas i högst EN/.test(p);assert.ok(ok||/dokumentärerna nämns INTE/.test(p));assert.ok(!(ok&&last));last=ok;if(ok)yes++;}
 assert.ok(yes>50&&yes<160,String(yes));
 assert.doesNotMatch(T.plan({type:'interview',player:2,lines:[]},{},[]),/dokumentärerna/);
});
test('samma replik slumpas inte två gånger i rad',()=>{
 let prev='';for(let k=0;k<200;k++){const t=L.interview(evenings[1].tournaments[0].matches[0],1,null)[5].text;assert.notEqual(t,prev);prev=t;}
});
test('samtalsplanen byter ämnen och minns tidigare frågor',()=>{
 const mem={},sc=type=>({type,player:1,call:1,lines:[{who:'kukkasslan',to:1},{who:'kukkasslan',to:0},{who:'kukkasslan',to:2}]});
 const pick=p=>p.match(/Fråga [23].*?: (.*)\./g)||[];let prev=[],habit=0,last=false;
 for(let k=0;k<400;k++){const p=T.plan(sc('interview'),mem,[]),a=pick(p);assert.equal(a.length,2);assert.ok(!a.some(x=>prev.some(y=>y.slice(9)===x.slice(9))));prev=a;
  const ok=/får vara med i högst EN/.test(p);assert.ok(!(ok&&last));last=ok;if(ok)habit++;}
 assert.ok(habit>12&&habit<80,String(habit)); // Marlin 2026-12-28: ungefär en gång per spelkväll
 assert.match(T.plan(sc('press'),mem,[{type:'press',lines:[['kukkasslan','Isak, vad åt du?'],['0','Korv.']]}]),/"Isak, vad åt du\?"/);
 assert.equal(T.plan(sc('gala'),mem,[]),'');assert.equal(T.plan(sc('studio'),mem,[]),'');assert.equal(T.plan(sc('meeting'),mem,[]),'');
 assert.match(T.plan(sc('podcast'),mem),/Värdarnas snack/);assert.ok(JSON.parse(JSON.stringify(mem)).p1.length<=5);
});
test('bara intressant statistik tas upp: mycket mer, helt utan eller väldigt jämnt',()=>{
 const k=(...s)=>{const x=L.notable(s);return x&&[x.kind,x.what,x.p];};
 assert.deepEqual(k([1,0],[6,0],[1,0]),['big','mål',1]);assert.equal(L.notable([[1,0],[6,0],[1,0]]).n,'sex mål');
 assert.deepEqual(k([3,1],[3,1],[0,1]).slice(0,2),['zero','mål']);
 assert.equal(k([3,2],[3,3],[3,2])[0],'even');
 assert.equal(k([1,0],[0,1],[0,0]),null);assert.equal(k([4,2],[3,3],[2,1]),null);
 assert.match(T.pastText(T.past(evenings,'Portugal'),true),/VÄRT ATT TA UPP: Isak sticker ut i mål \(3, de andra 1 och 1\)/);
});

// Marlin 2026-12-27: "jag vill ha variationer i alla scener så de inte alltid låter likadant".
const NAMES=/(?<!\p{L})(Isak|Jonatan|August)s?(?!\p{L})/gu;
test('ingen formulering återkommer i mer än 40 % av scenerna, och jämförelsen "tillsammans" är borta ur studion',()=>{
 const t=evenings[1].tournaments[0],K=240,ex=[['djordjic','niva'],['andersson','olsson'],['niva','olsson'],['djordjic','andersson']],h=['svanemar','arnesson','spangberg','thapper','hanas'];
 const gen={
  studio:i=>L.studio(ex[i%4],t.matches,t.team,T.past(evenings,['PSG','Portugal','Arsenal'][i%3])),
  press:i=>L.pressConf(['Åttondelsfinal','Kvartsfinal','Semifinal'][i%3],t.matches,t.matches,T.past(evenings,['PSG','Portugal','Arsenal'][i%3])),
  interview:i=>L.interview(t.matches[i%t.matches.length],i%3,t.matches[i%t.matches.length].s),
  podcast:i=>L.podcast([h[i%5],h[(i+1)%5],h[(i+3)%5]],t,i%3,i%20)
 };
 for(const [type,g] of Object.entries(gen)){
  const c=new Map();
  for(let i=0;i<K;i++){
   const seen=new Set();
   for(const l of g(i).slice(0,type==='podcast'?-5:undefined)){ // poddens tack och hejdå får låta vanligt
    if(!l.text)continue;
    assert.doesNotMatch(l.text,/undefined|NaN|\[object|=>/,l.text);
    if(type==='studio')assert.doesNotMatch(l.text,/tillsammans/,l.text);
    const w=l.text.replace(NAMES,'NAMN').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
    for(let j=0;j+5<=w.length;j++)if(!w.slice(j,j+5).some(x=>/\d|curva/.test(x)))seen.add(w.slice(j,j+5).join(' ')); // resultaten själva och poddens namn får återkomma
   }
   for(const x of seen)c.set(x,(c.get(x)||0)+1);
  }
  const [run,n]=[...c].sort((a,b)=>b[1]-a[1])[0];
  assert.ok(n/K<.4,`${type}: "${run}" i ${Math.round(100*n/K)} % av scenerna`);
 }
});
test('utslitna fraser hittas i minnet även när namnen är utbytta',()=>{
 const {wornPhrases}=require('../api/ai-scene.js'),sc=t=>({type:'studio',lines:[['niva',t]]});
 const w=wornPhrases([sc('Det är mer än Jonatan och August tillsammans.'),sc('Sex mål! Det är mer än Isak och August tillsammans!'),sc('Något helt annat den här gången, faktiskt.')]);
 assert.ok(w.some(x=>/mer än NAMN/.test(x)),w.join());assert.ok(!w.some(x=>/helt annat/.test(x)));
 assert.deepEqual(wornPhrases([sc('Bara en gång sagt, bara en gång sagt.')]),[]);assert.deepEqual(wornPhrases(null),[]);
});

test('podden: farväl till spelaren, tack till lyssnarna, och varje värd har sin egen röst',()=>{
 const t=evenings[1].tournaments[0],h=['svanemar','arnesson','spangberg','thapper','hanas'],own={svanemar:/Neapel|Napoli|Mamma mia|Grande|Bellissimo|AIK|Ciao|Forza|Vesuvius|Maradona/i,arnesson:/AIK|djurgår|blårand|läktar|kram|jävla|hjärta|Hammarby|halsduk/i,spangberg:/AIK|årsmöte|princip|signaler|Mentalità|ansvar|protokoll|problematik|krav|punkter|kritisk|resonemang|granskat/i,thapper:/Norrköping|Östergötland|Ljungsbro|ståupp|scen|smeknamn|misär|fint i det|macka|respektera|Kranen|Gekås|krogen|byxor|tandläkare|golvet|trappuppgång|Ikea/i,hanas:/Blåvit|Göteborg|Häcken|gött|Ullevi|spårvagn|Kamrat/i},hit={},all={};
 for(let i=0;i<300;i++){
  const won=i%2,hosts=[h[i%5],h[(i+1)%5],h[(i+3)%5]],l=L.podcast(hosts,{...t,outcome:won?'winner':'loser'},i%3,i%20),end=l.findIndex(x=>x.type==='hangup');
  assert.equal(l[end-1].who,'caller');assert.match(l[end-1].text,/hejdå|vi hörs/i);
  assert.match(l.at(-1).text,/lyssna/);assert.match(l.at(-1).text,/nästa turnering/);
  for(const x of l)if(x.text)assert.doesNotMatch(x.text,/undefined|NaN|=>/,x.text);
  for(const x of hosts){const said=l.filter(y=>y.who===x).map(y=>y.text).join(' ');all[x]=(all[x]||0)+1;if(own[x].test(said))hit[x]=(hit[x]||0)+1;}
 }
 for(const x of h)assert.ok(hit[x]/all[x]>.85,`${x}: ${hit[x]}/${all[x]}`);
});
test('planen ger varje värd och expert något eget, och studion säger inte "oss" om laget',()=>{
 const mem={},p=T.plan({type:'podcast',call:1,hosts:['thapper','hanas','svanemar'],lines:[]},mem,[]);
 assert.match(p,/Thapper visar/);assert.match(p,/Hanäs visar/);assert.doesNotMatch(p,/undefined/);
 for(let i=0;i<12;i++)assert.doesNotMatch(T.traits(['niva','andersson'],mem),/undefined/);
 for(let i=0;i<300;i++)for(const l of L.studio([EX[i%4],EX[(i+1)%4]],[],'',T.past(evenings,'Arsenal')))assert.doesNotMatch(l.text,/för oss|om oss|möter vi/,l.text);
});

test('figurernas egna uttryck förbjuds inte efter två scener, men andra fraser gör det',()=>{
 const {wornPhrases}=require('../api/ai-scene.js'),log=n=>Array.from({length:n},()=>({type:'podcast',lines:[['svanemar','Nu måste vi faktiskt prata om det här.'],['thapper','Han sprang som en trött älg.']]})),prof='Fraser: "Nu måste vi faktiskt prata om det här".';
 const two=wornPhrases(log(2),prof).join();assert.doesNotMatch(two,/måste vi faktiskt/);assert.match(two,/trött älg|som en trött/);
 assert.match(wornPhrases(log(4),prof).join(),/måste vi faktiskt/);
});
test('alla scentyper får instruktionen om personlighet, även kommentering, gala och befordringsmöte',()=>{
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../api/ai-scene.js'),'utf8');
 assert.match(src,/avslutar\)\. \$\{PERSON\}\$\{short\?..:\(scene\.type===.meeting.\?..:BEFORDRAN\)\+GOTEBORG\}\$\{BREDD\[scene\.type\]/); // utanför villkoret på scentyp
});
test('en gammal final som avgjordes på straffar kallas inte kryss',()=>{
 for(const [pens,word] of [['win','vinst'],['loss','förlust']]){
  const p=T.past([{date:'2026-12-18',tournaments:[{team:'Celtic',type:'VM',matches:[{...m('x','Genk','Final',2,[1,0,0],[1,1,0],[0,1,0]),pens}]}]}],'Genk');
  assert.match(T.pastText(p,true),new RegExp('2–2, '+word+' på STRAFFAR'));
  for(let i=0;i<100;i++)assert.doesNotMatch(L.studio(['niva','olsson'],[],'',p)[1].text,/kryss|ingen blev riktigt glad/);
 }
});

// Marlin 2026-12-27: "det blir roligast om det bara är han som tar upp det".
test('derbyt: bara Hanäs tar upp det, med rätt resultat, och bara den uppringde svarar',()=>{
 const t=evenings[1].tournaments[0],h=['svanemar','arnesson','spangberg','thapper'],about=/senaste derbyt|derbyt slutade|derbyt med|Derbyt, |prata om derbyt|säga derbyt|nämna derbyt|i derbyt/i;
 for(const [ifk,hacken,won,score] of [[1,3,'hacken','3–1'],[2,1,'ifk','2–1'],[2,2,'even','2–2'],[0,0,'even','0–0']])for(let i=0;i<240;i++){
  const hosts=['hanas',h[i%4],h[(i+1)%4]].sort(()=>Math.random()-.5),d=L.derbyTalk(hosts,{id:'d1',date:'2026-12-20',ifk,hacken},null);
  assert.equal(d.won,won);assert.equal(d.score,score);
  const l=L.podcast(hosts,t,i%3,i%20,null,d),at=l.map((x,k)=>x.text&&about.test(x.text)?k:-1).filter(k=>k>=0);
  assert.equal(at.length,1,JSON.stringify(l));const k=at[0];
  assert.equal(l[k].who,'hanas');assert.ok(l[k].text.includes(score),l[k].text);assert.equal(l[k+1].who,'caller');
  for(let j=1;j<l.length;j++)if(l[j].who)assert.notEqual(l[j].who,l[j-1].who,JSON.stringify(l));
  for(const x of l)if(x.text)assert.doesNotMatch(x.text,/undefined|NaN|=>/);
  for(const x of hosts)assert.ok(l.slice(l.findIndex(y=>y.type==='call')).some(y=>y.who===x));
 }
 for(let i=0;i<100;i++)for(const x of L.podcast(['hanas','thapper','svanemar'],t,i%3,i%20))if(x.text)assert.doesNotMatch(x.text,about);
});
test('derbyt: nytt resultat tas alltid upp en gång, sedan ibland, och aldrig utan Hanäs',()=>{
 const g={id:'d1',date:'2026-12-20',ifk:1,hacken:0},hs=['hanas','thapper','svanemar'];let n=0;
 for(let i=0;i<1000;i++){assert.ok(L.derbyTalk(hs,g,'d0'));if(L.derbyTalk(hs,g,'d1'))n++;assert.equal(L.derbyTalk(['arnesson','thapper','svanemar'],g,null),null);}
 assert.ok(n>180&&n<320,String(n));assert.equal(L.derbyTalk(hs,undefined,null),null);
 const mem={};T.plan({type:'podcast',call:1,hosts:hs,derby:'d1',lines:[]},mem,[]);assert.equal(mem.derby,'d1');
 assert.match(L.derbyFacts(L.derbyTalk(hs,g,null),1),/IFK Göteborg vann med 1–0.*bara Jonatan svarar/);assert.equal(L.derbyFacts(null,1),'');
});

// Marlin 2026-12-28: "alla måste tjöta mindre om befordran" och "mer göteborgshumor än stockholmsrelaterade skämt".
test('befordran förbjuds i planen när den inte är vald, även när Jonatan inte är med, och Göteborg växlar',()=>{
 const mem={},places=new Set(),N=400;let free=0,last='';
 for(let k=0;k<N;k++){const p=T.plan({type:'interview',player:k%3,lines:[]},mem,[]),ban=/materialarjobbet nämns INTE/.test(p),ok=/missnöjet.*får vara med i högst EN/.test(p);
  assert.equal(ban,!ok,p);if(ok)free++;
  const g=p.match(/GÖTEBORG: .*med det här: (.*)\. Hitta/)[1];assert.notEqual(g,last);last=g;places.add(g);}
 assert.ok(free/N<.1,String(free/N));assert.ok(places.size>15);
});
test('uppmaningen om befordran skickas bara till själva mötet, och regeln gäller alla andra scener',()=>{
 const read=f=>require('node:fs').readFileSync(require('node:path').join(__dirname,'..',f),'utf8'),a=read('ai-scenes.js'),b=read('api/ai-scene.js');
 assert.ok(a.indexOf("if(kind!=='meeting')return s;")>0&&a.indexOf("if(kind!=='meeting')return s;")<a.indexOf('Befordringsfrågan: Jonatan vill'));
 assert.match(b,/short\?'':\(scene\.type==='meeting'\?'':BEFORDRAN\)\+GOTEBORG/); // Glenn och Niklas har egna regler i api/_kommentar.js
});

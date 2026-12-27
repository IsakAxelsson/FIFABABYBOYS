// AI-karaktärernas repliker, steg 1: förskrivna mallar som fylls med riktig statistik.
// I steg 2 ersätts detta av Claude API (live-repliker med minne). Alla figurer är påhittade
// hyllningar, inga riktiga citat. Spelarindex: 0 Isak, 1 Jonatan, 2 August.
(function(){
'use strict';
const N=['Isak','Jonatan','August'];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const pick=(a,...x)=>{const v=rnd(a);return typeof v==='function'?v(...x):v};
const pts=v=>v[0]+v[1];
const goals=n=>n===1?'ett mål':n+' mål';
const assists=n=>n===1?'en assist':n+' assist';
const line=(g,a)=>g&&a?`${goals(g)} och ${assists(a)}`:g?goals(g):a?assists(a):'inga poäng';
const res=(c)=>`${c.our}–${c.opp}`;

// ---------- Hjälp: statistik ----------
function linkCounts(matches){const L=[[0,0,0],[0,0,0],[0,0,0]];for(const m of matches||[]){const g=m.goalLog||[],a=m.assistLog||[];g.forEach((sc,k)=>{const as=a[k];if(Number.isInteger(as)&&Number.isInteger(sc)&&as!==sc)L[as][sc]++;});}return L;}
function sum(matches){const s=[[0,0,0],[0,0,0],[0,0,0]];let our=0,opp=0,w=0,d=0,l=0,played=0;for(const m of matches||[]){(m.s||[]).forEach((v,i)=>v.forEach((n,j)=>s[i][j]+=n||0));const o=(m.s||[]).reduce((a,x)=>a+(x[0]||0),0);our+=o;if(m.finished){played++;const og=m.oppGoals??0;opp+=og;if(o>og)w++;else if(o<og)l++;else d++;}}return{s,our,opp,w,d,l,played};}
function topBy(s,f){let best=-1,who=[];s.forEach((v,i)=>{const x=f(v);if(x>best){best=x;who=[i]}else if(x===best)who.push(i)});return{value:best,who};}
function topLink(L){let b={from:null,to:null,n:0};for(let a=0;a<3;a++)for(let c=0;c<3;c++)if(L[a][c]>b.n)b={from:a,to:c,n:L[a][c]};return b;}
function matchCtx(m){const s=m.s.map(x=>[x[0]||0,x[1]||0,x[2]||0]);const our=s.reduce((a,x)=>a+x[0],0),opp=m.oppGoals??0;return{s,our,opp,result:our>opp?'win':our<opp?'loss':m.pens||'draw',pens:our===opp&&!!m.pens,L:linkCounts([m]),phase:m.phase,opponent:m.opponent||''};}

// ---------- Olof Pund: intervju efter var 3:e match ----------
const OLOF_Q1={
 win:[c=>`${res(c)}${c.opponent?' mot '+c.opponent:''}, och ${line(c.g,c.a)} för din del. Vad var det som fungerade?`,
      c=>`${res(c)} och du är matchens lirare. Var det verkligen så enkelt som det såg ut?`,
      c=>`${line(c.g,c.a)}. Det är ju lätt att vara glad när man har vunnit. Men vad tar du med dig?`],
 loss:[c=>`${res(c)}. Du var ändå bäst i laget med ${c.p2} poäng. Är det någon tröst?`,
       c=>`Förlust, ${res(c)}. Var gick det fel, enligt dig?`,
       c=>`${line(c.g,c.a)}, men ändå förlust. Hur förklarar du det?`],
 draw:[c=>`${res(c)}. Ett kryss. Är du nöjd eller irriterad?`,
       c=>`Oavgjort, men ${line(c.g,c.a)} för din del. Vad säger egentligen siffrorna?`]
};
// Avgjort på straffar, och matcher där ingen av de tre gjorde poäng (Marlin 2026-12-27).
const OLOF_PENS={win:[c=>`${res(c)} och sedan vinst på straffar. Är det skicklighet, eller bara tur med snygg frisyr?`],loss:[c=>`${res(c)} och sedan förlust på straffar. Vem får sova i hallen i natt?`]};
const OLOF_ZERO={
 loss:[c=>`${res(c)}. Noll mål, noll assist, från alla tre. Det var en katastrofal insats. Du var möjligen minst dålig. Hur känns den titeln?`,c=>`${res(c)}. Jag letade efter matchens lirare och hittade ingen. Så jag tog dig. Vad hände?`],
 draw:[c=>`0–0. Ingen av er gjorde någonting framåt, men ni släppte inte in något heller. Var det en plan?`]
};
const OLOF_ZERO_Q2=['Ingen av er tre gjorde en enda poäng. Vem var egentligen sämst?','Tre man, noll poäng. Var kontrollerna ens på?'];
const ANS1={
 0:{win:['Det här är ytterligare ett kapitel i FIFA Babyboys historia. Det måste vi dokumentera.','Organisationen fungerade. August och jag har byggt något här, det syns.','Siffrorna ljuger inte. Det var en historisk insats, och jag har den på film.'],
    loss:['Vi ska inte fatta några förhastade beslut. Jag vill se siffrorna först.','Det här blir ett starkt avsnitt i dokumentären om motgångar. Vi tar det internt.'],
    draw:['Individuellt ser siffrorna bra ut. Det tar jag med mig.','Ett kryss är inte en förlust. Det noteras i protokollet.']},
 1:{win:[c=>`${goals(c.g)} och fortfarande materialare. Jag säger inget mer.`,'Det här är en ny era. Jag förväntar mig ett samtal från ledningen.',c=>`${c.p2} poäng. Jag förtjänar en befordran, det vet alla här.`],
    loss:['Det är svårt att göra mål när man inte får passningar. Men passa mig då!','Ni gör ju det med flit. Jag kan lika gärna gå och lägga mig.'],
    draw:['Vi hade vunnit om jag fått mer förtroende. Fortfarande inte befordrad, noterar jag.','Ett kryss. Och vem fick inte bollen i slutet? Exakt.']},
 2:{win:['En kapten måste visa vägen. Organisationen fungerade.','Det finns en anledning till att jag är kapten. Ikväll såg ni den.','Vi gör en helhetsbedömning, och den är godkänd.'],
    loss:['Inte godkänt. Vi kommer se över vissa befattningar.','Jag tar mitt ansvar. Men det gör inte alla, och det får vi ta i ledningen.'],
    draw:['Inte godkänt, men det fanns positiva delar.','Ett kryss. Det får vi ta i ledningen.']}
};
function olofQ2(c){
 const helpers=[0,1,2].filter(x=>x!==c.p&&c.L[x][c.p]>0).sort((a,b)=>c.L[b][c.p]-c.L[a][c.p]);
 const fed=[0,1,2].filter(x=>x!==c.p&&c.L[c.p][x]>0).sort((a,b)=>c.L[c.p][b]-c.L[c.p][a]);
 if(helpers.length){const x=helpers[0],k=c.L[x][c.p];c.q2={kind:'helped',x,k};
  return pick([`Fast riktigt så enkelt är det väl inte? ${N[x]} låg bakom ${k===1?'ett':k} av dina mål. Hur stor del av äran ska han ha?`,`${N[x]} har spelat fram dig ${k} ${k===1?'gång':'gånger'} ikväll. Är du matchens lirare eller hans bästa kund?`]);}
 if(fed.length){const x=fed[0],k=c.L[c.p][x];c.q2={kind:'fed',x,k};
  return pick([`Du spelade fram ${N[x]} ${k} ${k===1?'gång':'gånger'}. Vem ska egentligen tacka vem?`,`${k===1?'En assist':k+' assist'} till ${N[x]}. Driver du en prenumerationstjänst nu?`]);}
 c.q2={kind:'solo'};
 if(c.g>0)return pick(['Ingen av dina mål kom på passning från lagkamraterna. Spelar du ensam nu?','Inga assist från de andra på dina mål. Jag misstänker att August har en annan version.']);
 return pick(['Inga mål, men flest poäng ändå. Det var ju inte så man trodde att det skulle sluta?','Det var en jämn match på poängen. Varför ska just du stå här?']);
}
function ansQ2(c){const x=c.q2.x,X=N[x];
 if(c.q2.kind==='helped')return({
  0:[x===2?'Jag har fullt förtroende för kaptenen. Han ska ha sin del, absolut.':`${X} gjorde ett fantastiskt jobb som materialare ikväll. Varför förändra något som fungerar?`,'Det noteras i protokollet. Ett utmärkt samarbete.'],
  1:[x===2?'Äntligen fick jag bollen. Kom ihåg det nästa gång också, August.':'Han gjorde sitt jobb. Det är jag som sätter dit dem.','Kul att någon till slut passade mig. Det borde hända oftare.'],
  2:['Det är enkelt att göra mål med sådana framspelningar. Men någon måste avsluta också.',x===0?'Isak förstår åtminstone hur det fungerar.':'Jonatan levererade. Det ska han ha. Men han är fortfarande materialare.']
 })[c.p];
 if(c.q2.kind==='fed')return({
  0:['Siffrorna ljuger inte. Jag håller i dokumentationen, så det finns på film också.',x===2?'Jag håller med August. Han behövde bollen, jag gav honom den.':'Jag passar Jonatan mer än han tror. Det står i statistiken.'],
  1:[x===2?'Jag spelar fram kaptenen och vad får jag? Ingen befordran. Noterat.':'Ser ni? Jag passar. Kom ihåg det nästa gång jag vill ha bollen.'],
  2:['En kapten serverar. Det är ledarskap.','Det är inte en demokrati. Men jag är generös.']
 })[c.p];
 return({0:['Det finns förmildrande omständigheter.','Vi får ta det internt.'],1:['Någon måste ju ta ansvar när ingen passar mig.','Jag kräver ett möte med ledningen om just det.'],2:['Det är jag som är kapten. Någon måste visa vägen.','Vi gör en helhetsbedömning.']})[c.p];
}
const OLOF_Q3={
 0:[c=>`Har du redan klippt ihop dokumentären om kvällen, Isak?`,c=>`Jag måste fråga. Några straffar orsakade ikväll?`,c=>`${c.ev} poäng under kvällen. Är du på väg att bli kvällens Babyboy?`],
 1:[c=>`Du är matchens lirare. Räcker det till en befordran?`,c=>`Sängen hemma hos Isak står tom ikväll, antar jag?`,c=>`${c.ev} poäng under kvällen. Vad säger ledningen om det?`],
 2:[c=>`Jag har hört att skottknappen var försvunnen ett tag. Är den återfunnen?`,c=>`Du har ${c.ev} poäng under kvällen. Är det kaptenens privilegium att vara bäst?`,c=>`Vad säger kaninerna hemma om din insats ikväll?`]
};
const ANS3={
 0:['Den är redan klar. Premiär nästa spelkväll, med alkoholfri bubbel.','Det finns förmildrande omständigheter. Jag vill inte kommentera domarinsatsen.','Det är inte upp till mig. Jag har fullt förtroende för kaptenens bedömning.'],
 1:['Jag kräver ett möte med ledningen. Ikväll.','Det var en principiell protest. Men ja, ikväll sover jag hemma.','Ni kommer sakna mig när jag slutar. Skriv det.'],
 2:['Det var ett taktiskt beslut. Det är jag som är kapten.','Det finns en anledning till att jag är kapten. Nästa fråga.','De är nöjda. Jag har pratat med dem. Det är inte en demokrati.']
};
function interview(m,p,eveningTotals){
 const c=matchCtx(m);c.p=p;c.g=c.s[p][0];c.a=c.s[p][1];c.p2=pts(c.s[p]);c.ev=eveningTotals?pts(eveningTotals[p]):c.p2;
 const r=c.result,zero=c.s.every(v=>pts(v)===0),q2=pick(OLOF_ZERO_Q2);if(zero)c.q2={kind:'solo'};
 // Frågan om matchens lirare passar inte när ingen gjorde poäng.
 const qi=zero&&p===1?1:Math.floor(Math.random()*OLOF_Q3[p].length);
 return[
  {who:'olof',text:pick((c.pens?OLOF_PENS:zero?OLOF_ZERO:OLOF_Q1)[r],c)},{who:'player',text:pick(ANS1[p][r],c)},
  {who:'olof',text:zero?q2:olofQ2(c)},{who:'player',text:rnd(ansQ2(c))},
  {who:'olof',text:OLOF_Q3[p][qi](c)},{who:'player',text:ANS3[p][Math.min(qi,ANS3[p].length-1)]}
 ];
}

// ---------- Pixel-Kukkasslan: presskonferens före slutspelsmatch (ej final) ----------
function pressConf(phase,tourMatches,eveningMatches){
 const t=sum(tourMatches),e=sum(eveningMatches),L=linkCounts(eveningMatches),tl=topLink(L);
 const order=[0,1,2].sort(()=>Math.random()-.5);const q=[order[0],order[1],order[Math.random()<.5?0:2]];
 const lines=[];
 const tone={Sextondelsfinal:'Det är sextondelsfinal, vi tar det lugnt.',Åttondelsfinal:'Åttondelsfinal nu.',Kvartsfinal:'Kvartsfinal. Nu börjar det på riktigt.',Semifinal:'Semifinal. Det här är inget skämt längre.'}[phase]||'';
 // Fråga 1: form
 let p=q[0],v=t.s[p];
 lines.push({who:'kukkasslan',to:p,text:`${N[p]}! ${tone} Du har ${line(v[0],v[1])} i turneringen hittills. Hur känns formen?`});
 lines.push({who:p,text:pick({0:['Formen är historisk. Jag har det dokumenterat.','Jag har fullt förtroende för kaptenen och för mig själv. I den ordningen.'],1:[v[0]>=2?'Formen är bra. Det är befordran som saknas.':'Formen är bra. Det är passningarna som saknas.','Ge mig bollen så ska ni få se form.'],2:['En kapten har alltid form. Det är därför jag är kapten.','Vi gör en helhetsbedömning efter matchen. Inte före.']}[p])});
 // Fråga 2: assistlänkar
 p=q[1];
 if(tl.n>0&&(tl.to===p||tl.from===p)){
  const other=tl.to===p?tl.from:tl.to;
  lines.push({who:'kukkasslan',to:p,text:tl.to===p?`${N[p]}, jag har suttit och tittat lite på dina siffror. ${N[tl.from]} har lagt ${assists(tl.n)} till dig ikväll. Vad skulle ${N[3-p-tl.from]} säga om det?`:`${N[p]}, det finns en ganska intressant detalj här. Du har spelat fram ${N[tl.to]} ${tl.n} ${tl.n===1?'gång':'gånger'} ikväll. Är det vänskap eller taktik?`});
  lines.push({who:p,text:pick({0:['Det är taktik. Och vänskap. Mest taktik.','Det noteras i protokollet. Mer än så kommenterar jag inte.'],1:[other===2?'Det är det enda August gör rätt. Och jag är fortfarande materialare.':'Isak passar mig bara när August tittar.','Den som passar mig blir aldrig besviken. Skriv det.'],2:['Det får vi ta i ledningen.','Det är inte en demokrati. Bollen går dit kaptenen bestämmer.']}[p])});
 }else{
  const w=e.s[p];
  lines.push({who:'kukkasslan',to:p,text:`${N[p]}, nu har jag faktiskt hittat en ganska rolig siffra: ${line(w[0],w[1])} under kvällen. Du får hjälpa mig att förstå det här.`});
  lines.push({who:p,text:pick({0:['Siffrorna ljuger inte. Men de berättar inte heller allt.','Det finns förmildrande omständigheter.'],1:['Det är enkelt. Ingen passar mig.','Jag kan lika gärna gå och lägga mig. Nej, jag skojar. Kanske.'],2:['Jag har förklarat det förut. Det finns en anledning till att jag är kapten.','Siffror är en sak. Ledarskap är en annan.']}[p])});
 }
 // Fråga 3: minnesvärd
 p=q[2];
 const q3={0:['Du ses som lagets politiker. Vem håller du med ikväll, August eller Jonatan?','Om det blir straff ikväll, vem i laget orsakar den?'],1:['Om ni vinner ikväll, kräver du en befordran redan på presskonferensen efter?','Jag hörde att du tog med täcke och kudde ikväll. Stämmer det?'],2:['Den stora frågan: har du skottknappen med dig ikväll?','Som kapten, vem i laget skulle du sälja först om du var tvungen?']}[p];
 const a3={0:['Jag håller med August. Det gör jag alltid. Nästan.','Det finns förmildrande omständigheter redan nu.'],1:['Jag kräver ett möte med ledningen. Före avspark.','Det var en principiell protest. Täcket är bara en säkerhetsåtgärd.'],2:['Den har jag. Men den används när kaptenen bestämmer.','Materialaren. Men det säger jag inte högt.']}[p];
 const k=Math.floor(Math.random()*q3.length);
 lines.push({who:'kukkasslan',to:p,text:`${N[p]}, ${q3[k][0].toLowerCase()}${q3[k].slice(1)}`});lines.push({who:p,text:a3[k]});
 return lines;
}

// ---------- Studion före finalen ----------
const EXPERT_NAMES={djordjic:'PIXEL-DJORDJIC',niva:'PIXEL-NIVA',andersson:'PIXEL-ANDERSSON',olsson:'PIXEL-OLSSON'};
function studio(experts,tourMatches,team){
 const t=sum(tourMatches),L=linkCounts(tourMatches),tl=topLink(L);
 const tg=topBy(t.s,v=>v[0]),ta=topBy(t.s,v=>v[1]),tp=topBy(t.s,pts);
 const nm=w=>w.map(i=>N[i]).join(' och ');
 const lines=[];const [x1,x2]=experts;
 lines.push({who:'wenstrom',text:pick([`God kväll och välkommen till finalstudion. ${team||'Babyboys'} har ${t.w} ${t.w===1?'seger':'segrar'} på vägen hit. Låt oss stanna upp vid de där siffrorna.`,`Finalen. ${t.our} gjorda mål i turneringen, och ${nm(tg.who)} leder skytteligan med ${tg.value}. Hur mycket ska vi egentligen läsa in i det?`])});
 const say={
  djordjic:()=>`Men kom igen nu! ${nm(tg.who)}, ${goals(tg.value)}. Någon måste sätta dit bollen också, och det är ${tg.who.length>1?'de':N[tg.who[0]]}!`,
  niva:()=>tl.n>0?`Det finns ju någonting ganska fascinerande i det där. ${N[tl.from]} har spelat fram ${N[tl.to]} ${tl.n} ${tl.n===1?'gång':'gånger'} i turneringen. Det är ett samarbete som förtjänar sitt eftermäle.`:`Om vi tillåter oss att backa bandet lite grann så har den här trion aldrig varit så jämn som nu. Det är anmärkningsvärt.`,
  andersson:()=>`För mig är det ganska enkelt. ${t.our} mål, och ingen har gjort dem själv. Det är ju faktiskt en lagsport.`,
  olsson:()=>`Jag köper delar av det resonemanget. Men ${nm(ta.who)} har ${assists(ta.value)}. Någon måste ju göra det mindre glamorösa jobbet också.`
 };
 lines.push({who:x1,text:say[x1]()});lines.push({who:x2,text:say[x2]()});
 const pair=[x1,x2].sort().join('+');
 const banter={
  'andersson+djordjic':[{who:'djordjic',text:'Janne, du går väl inte härifrån nu bara för att jag har rätt?'},{who:'andersson',text:'Inte ikväll, Bojan. Det är nästa match som gäller.'}],
  'djordjic+niva':[{who:'djordjic',text:'Erik, vi behöver inte gå tillbaka till 1800-talet. Det är en final vi pratar om!'},{who:'niva',text:'Jag ska försöka fatta mig kort, Bojan. Men historien brukar ha en poäng.'}],
  'djordjic+olsson':[{who:'djordjic',text:'Jonas, du har ägnat en karriär åt att förstöra livet för sådana som mig.'},{who:'olsson',text:'Och jag ångrar ingenting. Siffrorna berättar ju inte hela historien.'}],
  'andersson+niva':[{who:'niva',text:'Janne, jag misstänker att du vill sammanfatta det jag nyss sa på en rad.'},{who:'andersson',text:'Gör fler mål än motståndarna.'}],
  'andersson+olsson':[{who:'olsson',text:'Där är Janne och jag överens. Det är ganska mänskligt, egentligen.'},{who:'andersson',text:'Jag tycker inte att vi behöver krångla till det.'}],
  'niva+olsson':[{who:'olsson',text:'Erik, man kan inte vinna en final på historia.'},{who:'niva',text:'Nej, men man kan förlora den på att glömma den.'}]
 }[pair]||[];
 lines.push(...banter);
 lines.push({who:'wenstrom',text:pick(['Vi närmar oss avspark. Jag vill ha ett namn från er båda. Vem avgör finalen?','Ett namn var. Vem blir finalens hjälte?'])});
 const pickName={
  djordjic:()=>`${N[tg.who[0]]}. Visa mig siffrorna då! Det står där.`,
  niva:()=>{const u=[0,1,2].sort((a,b)=>pts(t.s[a])-pts(t.s[b]))[0];return `Jag säger ${N[u]}. Finaler älskar en upprättelse.`;},
  andersson:()=>'Alla tre. Det är ingen som vinner en fotbollsmatch själv.',
  olsson:()=>`${N[ta.who[0]]}. Den som serverar avgör oftare än man tror.`
 };
 lines.push({who:x1,text:pickName[x1]()});lines.push({who:x2,text:pickName[x2]()});
 lines.push({who:'wenstrom',text:pick(['Där har vi det. Nu lämnar vi över till finalen.','Det är upplagt för drama. Vi lämnar över till finalen.'])});
 return lines;
}

// ---------- Curva Babyboys: podden efter turneringen ----------
const HOST_NAMES={svanemar:'PIXEL-SVANEMAR',arnesson:'PIXEL-ARNESSON',spangberg:'PIXEL-SPÅNGBERG',thapper:'PIXEL-THAPPER',hanas:'PIXEL-HANÄS'};
const LOCATIONS=['framför FIFA i vardagsrummet','i köket','i gaminghörnan','i sängen','på toa','på balkongen, det snöar','i bilen, det öser ner','på spårvagnen','vid busshållplatsen i ösregnet','på en fotbollsmatch','på nöjesparken','i mataffären','på hamburgerhaket','på gymmet','i replokalen','i filmstudion','i jobbilen','på fritids','ute i skärgården','i bastun'];
// Marlin 2026-12-27: podden tar oftast upp flest mål, flest assist och turneringens spelare (flest poäng), och
// gärna den som ökat sin andel av lagets poäng, mål eller assist sedan förra turneringen.
const names=who=>who.length<2?N[who[0]]:who.slice(0,-1).map(i=>N[i]).join(', ')+' och '+N[who.at(-1)];
const each=who=>who.length>1?' var':'';
const ALL_THREE=.8,FORM_CHANCE=.75;
const FORM_MIN={matches:3,total:8,up:15}; // färre matcher eller mål än så säger inget om formen; up = procentenheter
const METRICS=[['poängen',pts],['målen',v=>v[0]],['assisten',v=>v[1]]];
function tourAwards(matches){const {s}=sum(matches);return{goals:topBy(s,v=>v[0]),assists:topBy(s,v=>v[1]),best:topBy(s,pts),s};}
// Störst ökning av andelen, eller null när ingen ökat tydligt eller underlaget är för litet.
function formUp(prev,tour){
 const a=sum(prev?.matches),b=sum(tour?.matches);if(a.played<FORM_MIN.matches||b.played<FORM_MIN.matches)return null;
 let top=null;
 for(const [what,f] of METRICS){
  const ta=a.s.reduce((x,v)=>x+f(v),0),tb=b.s.reduce((x,v)=>x+f(v),0);if(ta<FORM_MIN.total||tb<FORM_MIN.total)continue;
  for(const p of [0,1,2]){const from=Math.round(100*f(a.s[p])/ta),to=Math.round(100*f(b.s[p])/tb);
   if(to-from>=FORM_MIN.up&&(!top||to-from>top.to-top.from))top={p,what,from,to};}
 }
 return top;
}
const cupName=t=>`${t?.type||'turneringen'}${t?.team?' med '+t.team:''}`;
// Underlaget till AI:n, så att namnen och siffrorna alltid stämmer.
function podcastFacts(tour,prev){
 const a=tourAwards(tour.matches),f=formUp(prev,tour);if(!a.best.value)return '';
 return `TURNERINGENS PRISER: flest mål ${names(a.goals.who)} (${a.goals.value}${each(a.goals.who)}); flest assist ${names(a.assists.who)} (${a.assists.value}${each(a.assists.who)}); turneringens spelare, flest poäng: ${names(a.best.who)} (${a.best.value}${each(a.best.who)}).`+
  (f?` FORM: ${N[f.p]} stod för ${f.to} % av ${f.what} i den här turneringen, mot ${f.from} % i ${cupName(prev)}.`:'')+
  ' När mallen tar upp ett pris eller formen: behåll namn och siffror, men blanda in det personliga som vanligt. Jämför aldrig med hela året.';
}
function podcast(hosts,tour,callPlayer,bgIndex,prev){
 const ms=tour.matches||[];const t=sum(ms),L=linkCounts(ms),tl=topLink(L);
 const won=tour.outcome==='winner'||tour.won;const {goals:tg,assists:ta,best}=tourAwards(ms);
 const lead=hosts.includes('svanemar')?'svanemar':hosts[0];const others=hosts.filter(h=>h!==lead);
 const team=tour.team||'laget',type=tour.type||'turneringen';
 const scorer=names(tg.who),nGoals=goals(tg.value)+each(tg.who);const lines=[];
 lines.push({who:lead,text:won?pick([`Välkomna till Curva Babyboys! ${type} med ${team} är avgjord, och Babyboys VANN. Vad är det vi bevittnar?`,`Curva Babyboys, vi sänder direkt. Turneringsseger med ${team}! Mamma mia!`]):pick([`Välkomna till Curva Babyboys. ${type} med ${team} är över, och det slutade inte bra. Vi måste sätta det här i perspektiv.`,`Curva Babyboys. Ingen pokal ikväll. ${t.w} vinster och ${t.l} förluster. Nu måste vi faktiskt prata om det här.`])});
 const hostLine={
  svanemar:()=>`${scorer} med ${nGoals}. Det är Maradona-nivå. Nästan.`,
  arnesson:()=>won?`Så jävla vackert. ${scorer} med ${nGoals}, det är otroligt fint.`:`Fullständigt haveri. Men ${scorer} gjorde ${nGoals}, det ska sägas.`,
  spangberg:()=>won?`Det här var ett kollektiv. ${names(ta.who)} med ${assists(ta.value)}${each(ta.who)}. Mentalità!`:`Vad är det vi håller på med? Någon måste faktiskt ta ansvar, och jag tittar på ledningen.`,
  thapper:()=>won?`${scorer} har gjort ${nGoals}. Det är ändå något fint i det. Jag ger ${tg.who.length>1?'dem':'honom'} smeknamnet "Kranen".`:`${t.l} förluster. Det är en otrolig nivå av misär. Man får ju ändå respektera det.`,
  hanas:()=>tl.n>0?`Vi ska inte glömma vem som serverar. ${N[tl.from]} till ${N[tl.to]}, ${tl.n} ${tl.n===1?'gång':'gånger'}. Det är Blåvitt-fotboll.`:(won?'Nu ska vi inte bli historielösa här. Det här var stort.':'Så jävla typiskt Babyboys. Vad har ni egentligen vunnit?')
 };
 const form=Math.random()<FORM_CHANCE?formUp(prev,tour):null,third=others[1]||lead;
 if(best.value>0&&Math.random()<ALL_THREE){
  const gw=names(tg.who),aw=names(ta.who),bw=names(best.who),nA=assists(ta.value)+each(ta.who),nP=best.value+' poäng'+each(best.who);
  lines.push({who:others[0],text:tg.value?pick([`Flest mål i turneringen: ${gw}, ${nGoals}. ${won?'Det är ju otroligt fint.':'Någon försökte i alla fall.'}`,`Vi börjar med skytteligan. ${gw} vann den på ${nGoals}. Vad skickar det för signaler till de andra?`]):'Skytteligan står tom. Alla mål saknas. Det är nästan imponerande.'});
  lines.push({who:third,text:ta.value?pick([`Och flest assist: ${aw}, ${nA}. Vi ska inte glömma vem som serverar.`,`Assistligan då? ${aw} med ${nA}. Någon måste ju göra jobbet också.`]):'Och assistligan? Noll. Ingen har passat någon. Det finns en större problematik här.'});
  lines.push({who:lead,text:best.who.length>1?`Då utser vi turneringens spelare. Det blir delat! ${bw}, ${nP}. Mamma mia, nu blir det bråk om vem som får hålla i priset.`:pick([`Då är det klart. Turneringens spelare: ${bw}, med ${nP}! Det är bara att kapitulera.`,`Och turneringens spelare, med ${nP}, är ${bw}! Grande!`])});
 }else others.forEach(h=>lines.push({who:h,text:hostLine[h]()}));
 if(form)lines.push({who:third===lines.at(-1).who?others[0]:third,text:pick([`Titta på formen också. ${N[form.p]} har gått från ${form.from} till ${form.to} procent av ${form.what} sedan ${cupName(prev)}. Vad har han börjat äta?`,`Nu måste vi prata om ${N[form.p]}. ${form.to} procent av ${form.what}, mot ${form.from} i ${cupName(prev)}. Det kallar jag att öka produktionen.`])});
 lines.push({who:lead,text:`Vi ringer upp ${N[callPlayer]} direkt. Han vet inte om det.`});
 lines.push({type:'call',player:callPlayer});
 const loc=LOCATIONS[bgIndex%LOCATIONS.length];
 lines.push({who:'caller',text:pick([`Hallå? Jag är ${loc}, kan vi ta det snabbt?`,`Vad fan, ringer ni nu? Jag är ${loc}.`,`Ja? Jag är ${loc}, och nej, jag har inte tid. Kör.`,`Hallå, hallå! Hör ni mig? Jag är ${loc}.`,`Om det här handlar om förra matchen så lägger jag på. Jag är ${loc}.`,`Ni har tur, jag är ${loc} och har inget bättre för mig.`])});
 const v=t.s[callPlayer];
 lines.push({who:others[0],text:`${N[callPlayer]}, ${line(v[0],v[1])} i turneringen. ${won?'Hur firar du?':'Hur mår du?'}`});
 lines.push({who:'caller',text:pick({0:won?['Med alkoholfri bubbel och kameran igång. Det här måste dokumenteras.']:['Vi tar det internt. Jag har fullt förtroende för kaptenen.'],1:won?['Jag väntar på ett samtal från ledningen om min befordran. Det här är inte det samtalet.']:['Ingen passade mig. Jag har redan bokat Isaks säng.'],2:won?['En kapten firar inte. En kapten planerar nästa turnering.']:['Inte godkänt. Vi kommer se över vissa befattningar.']}[callPlayer])});
 // Fler frågor till den som rings upp (Marlin: "lite fler frågor").
 const cp=callPlayer;
 const fedBy=[0,1,2].filter(x=>x!==cp&&L[x][cp]>0).sort((a,b)=>L[b][cp]-L[a][cp])[0];
 const fedTo=[0,1,2].filter(x=>x!==cp&&L[cp][x]>0).sort((a,b)=>L[cp][b]-L[cp][a])[0];
 if(fedBy!==undefined){const k=L[fedBy][cp];
  lines.push({who:lead,text:`${N[fedBy]} har spelat fram dig ${k} ${k===1?'gång':'gånger'} i turneringen. Har du tackat honom än?`});
  lines.push({who:'caller',text:pick({0:[fedBy===2?'Jag har fullt förtroende för kaptenen. Tacket är dokumenterat på film.':'Det noteras i protokollet. Jonatan gör ett fantastiskt jobb, som materialare.'],1:[fedBy===2?'August passade mig. Det borde stå i tidningen. Och i mitt kontrakt.':'Isak passar bara när August tittar. Men tack, antar jag.'],2:['Det är enkelt att göra mål med sådana framspelningar. Men någon måste avsluta.']}[cp])});
 }else if(fedTo!==undefined){const k=L[cp][fedTo];
  lines.push({who:lead,text:`Du har lagt ${assists(k)} till ${N[fedTo]}. Vem är egentligen den riktiga stjärnan?`});
  lines.push({who:'caller',text:pick({0:['Siffrorna ljuger inte. Men jag är för ödmjuk för att säga det.'],1:['Jag! Men det kommer ingen i ledningen erkänna.'],2:['Den som organiserar. Alltså kaptenen.']}[cp])});
 }else{
  lines.push({who:lead,text:`Ingen har spelat fram dig och du har inte spelat fram någon i hela turneringen. Pratar ni ens med varandra?`});
  lines.push({who:'caller',text:pick({0:['Vi har en öppen dialog. Internt.'],1:['Ingen pratar med mig. Det är hela problemet.'],2:['Det behövs inte. Alla vet vad kaptenen tycker.']}[cp])});
 }
 const mate=[0,1,2].filter(x=>x!==cp)[Math.random()<.5?0:1];
 lines.push({who:third,text:pick([`Sista frågan: vad vill du säga till ${N[mate]} inför nästa turnering?`,`Om du fick byta ut ${N[mate]} mot en valfri spelare, vem skulle det bli?`])});
 lines.push({who:'caller',text:pick({0:['Att vi tar det internt. Och att jag har kameran redo.','Ingen. Jag har fullt förtroende för laget. Nästan.'],1:['Passa mig då! Det är allt jag har att säga.','Jag kräver ett möte med ledningen innan jag svarar på det.'],2:['Det är inte en demokrati. Men han får vara kvar. Tills vidare.','Vi gör en helhetsbedömning. Den är inte klar.']}[cp])});
 lines.push({type:'hangup'});
 lines.push({who:others[1]||lead,text:pick(['Han lade på. Det är ändå något fint i det.','Där har ni det. Tack för att ni lyssnat på Curva Babyboys!'])});
 return lines;
}

// ---------- Ballon d'Baby: galan ----------
function galaAwards(s){
 const out=[];
 const add=(key,title,f,low)=>{const vals=s.map(f);const best=low?Math.min(...vals):Math.max(...vals);out.push({key,title,value:best,winners:[0,1,2].filter(i=>vals[i]===best)});};
 add('fairplay','Årets Fair Play-pris (minst röda kort)',v=>v[2],true);
 add('assists','Årets assistkung',v=>v[1]);
 add('goals','Årets målkung',v=>v[0]);
 add('main',"Årets Ballon d'Baby",pts);
 return out;
}
// Reservtalen: ett eget tal per spelare och pris, i två årgångar (jämna och udda år). Samma tal kan därför
// aldrig komma två gånger på en gala, även om någon vinner allt (Marlin 2026-12-25).
const SPEECH={
 0:{
  fairplay:[a=>`Jag vill tacka domarna, som inte ser allt. ${cards(a)} på ett helt år. Det är inte snällhet, det är teknik.`,a=>`${cards(a)}. Som vice kapten går man före med gott exempel, och gör resten bakom ryggen på domaren.`],
  assists:[a=>`${a.value} assist. Jag har alltså gjort halva jobbet åt de andra, och hela jobbet åt Jonatan. Varsågod.`,a=>`${a.value} gånger har jag gett bort bollen med flit. Jag vill att det förs till protokollet.`],
  goals:[a=>`${a.value} mål. Jag vill tacka kaptenen, ledningen och Bamse korv. Mest korven.`,a=>`${a.value} mål. Kepsen har varit på vid varenda ett. Den ska in på museum, men inte tvättas.`],
  main:[a=>`Det här är historiskt. ${a.value} poäng. Kapten, jag har fullt förtroende för dig, men titta gärna en gång till på vem som håller i bollen.`,a=>`${a.value} poäng. Jag beställer härmed en dokumentär om mig själv. Jag har redan skrivit manus och valt musik.`]
 },
 1:{
  fairplay:[a=>`${cards(a)}. Ni ser. Jag blir inte arg, jag blir besviken. Sen går jag och lägger mig.`,a=>`Renast i laget, och det är ändå jag som tvättar era tröjor. ${cards(a)}. Skriv upp det.`],
  assists:[a=>`${a.value} assist. Jag passar er, ni passar inte mig. Nu finns det statistik på det. Jag kräver ett möte.`,a=>`Jag vill tacka mig själv, för det är jag som har passat. ${a.value} gånger. Och ändå fick jag inte sitta fram i bilen.`],
  goals:[a=>`${a.value} mål, och fortfarande måste jag be om bollen. Tänk vad det blir när ni passar mig med flit.`,a=>`${a.value} mål av materialaren. Det är som om vaktmästaren skulle vinna skolans matteprov. Varje år.`],
  main:[a=>`${a.value} poäng. Bäst av alla. Om inte det här räcker till en befordran vet jag inte vad ni vill ha. Pengar?`,a=>`Årets bästa. Jag tar med mig bollen hem, och den får sova på min sida av sängen. ${a.value} poäng, gubbar.`]
 },
 2:{
  fairplay:[a=>`${cards(a)}. En kapten höjer inte rösten. Han höjer ett ögonbryn, och sen får Isak springa.`,a=>`Disciplin. Jag har pratat med mig själv i enrum hela året, och det har gett resultat. ${cards(a)}.`],
  assists:[a=>`${a.value} assist. En ledare gör andra bättre. Det har varit ett jävla slit, men titta på dem nu.`,a=>`Jag gav bort ${a.value} mål i år. Ni är välkomna. Fakturan kommer i januari.`],
  goals:[a=>`${a.value} mål. Jag hittade skottknappen, och sen vägrade jag lämna tillbaka den.`,a=>`${a.value} mål. Jag beslutade att göra mål, och ledningsgruppen höll med. Ledningsgruppen är jag.`],
  main:[a=>`Det finns en anledning till att jag är kapten. Den väger fyra kilo och är av guld. ${a.value} poäng.`,a=>`${a.value} poäng. Vi hade en öppen omröstning om vem som var bäst. Jag räknade rösterna själv.`]
 }
};
const cards=a=>a.value===0?'Noll röda kort':a.value===1?'Ett rött kort':a.value+' röda kort';
// Pixel-Zidane leder galan på engelska (Marlin 2026-12-24). Det här är reservmanuset om AI:n inte svarar.
// Presentationen (intro) avslöjar aldrig vinnaren: namnet kommer först efter trumvirveln.
const and=(list,w)=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' '+w+' '+list.at(-1);
const EN_UNITS={fairplay:['red card','red cards'],assists:['assist','assists'],goals:['goal','goals'],main:['point','points']};
const enCount=a=>(a.value||'zero')+' '+EN_UNITS[a.key][a.value===1?0:1];
// Zidanes beskrivning av vinnaren: en egen per spelare och pris, i två årgångar, så att han aldrig säger samma sak två gånger.
const HINTS={
 0:{
  fairplay:['He is polite with the referee. Too polite. I was a player. I know this trick.','He wears his cap also in the evening. I respect this. My head is cold too.'],
  assists:['He gives the ball to the captain. Always the captain. This is not tactics. This is a career plan.','He makes the pass, and then he looks at the captain. Like a small dog with a stick.'],
  goals:['After the goal he celebrates a long time. A very long time. I had to sit down.','I asked him the secret. He said: sausages. I did not ask more.'],
  main:['He is number two in the hierarchy. Tonight, nobody told the ball.','He already has a speech in the pocket. I saw it. It is four pages.']
 },
 1:{
  fairplay:['When he is angry, he does not kick people. He goes to bed. This is discipline.','He says life is not fair. But he is fair. It is beautiful, and a little sad.'],
  assists:['He passes the ball. Then he waits for it to come back. Sometimes he waits until spring.','He gives, and he remembers. Every pass. He has a list. I have seen the list.'],
  goals:['He takes care of the shirts. This year, he also took care of the goalkeepers.','He asks for the ball with the arms, the voice and the eyes. When he gets it, I understand why.'],
  main:['He would like a promotion. I looked at the numbers. Me, I would call him tomorrow.','On paper he washes the clothes. On the pitch, the others need the washing.']
 },
 2:{
  fairplay:['He never screams. He only looks at you. I had a coach like this. I still dream about him.','He says he is a democratic man. The other two did not vote. But no violence. Good.'],
  assists:['He finds the pass. Then he explains the pass. For a long time.','He sees everything on the pitch. At home he does not find the remote control.'],
  goals:['Somebody showed him the button to shoot. This was a big day for football.','He has hair for three persons, and he shoots for three persons. For me, it is too much hair.'],
  main:['He gives orders all year. Tonight I give him something back, and he must be quiet for one minute.','I had great captains. This is also a captain.']
 }
};
const SHARED={fairplay:'And this time, more than one man was nice.',assists:'They gave so much that I must share it.',goals:'I counted two times. It is equal. So, no fighting.',main:'I have only one envelope, but more than one name.'};
const ZIDANE={
 welcome:[y=>`Good evening. Welcome to the Ballon d'Baby ${y}. I don't speak a lot. The football speaks. Tonight, unfortunately, also these three.`,y=>`Good evening, everybody. This is the Ballon d'Baby ${y}. I won one like this in 1998. That one was a little bigger. But this one is beautiful.`],
 intro:{
  fairplay:[a=>`The Fair Play award. Me, I had fourteen red cards. So I am the expert. The winner has ${enCount(a)}.`,a=>`Fair Play. For me, this one was always difficult to win. This man took ${enCount(a)} in one year. Incredible.`],
  assists:[a=>`The best passer of the year. ${enCount(a)}. To give the ball, it is a beautiful thing.`,a=>`${enCount(a)}. For me, the pass is more beautiful than the goal. The goal is only the end.`],
  goals:[a=>`The top scorer. ${enCount(a)}. I was a number ten. I like goals. Simple as that.`,a=>`Now, the goals. ${enCount(a)}. You can talk a lot about football. Or you can do this.`],
  main:[a=>`And now, the big one. Goals and assists together, ${enCount(a)}. When you have it, you have it.`,a=>`The Ballon d'Baby. ${enCount(a)}. A whole year of work, on one small sofa.`]
 },
 name:[n=>`The winner is... ${n}!`,n=>`I open the envelope. Voilà. ${n}!`,n=>`I already knew this. I said nothing. ${n}!`,n=>`It is... ${n}. Come, come.`],
 bye:[()=>`Thank you. It was beautiful. Now you go and work. That's it. Good night.`,()=>`Voilà. Finished. Enjoy tonight, because tomorrow it is zero goals for everybody. Good night.`]
};
// rng: samma år ger alltid samma reservmanus, så att även en gala utan AI-repliker är likadan varje gång.
function seeded(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return()=>{h=Math.imul(h^h>>>15,h|1);h^=h+Math.imul(h^h>>>7,h|61);return((h^h>>>14)>>>0)/4294967296;};}
function galaLines(year,awards){
 const rng=seeded('gala '+year+' '+awards.map(a=>a.key+a.value+a.winners.join('')).join(' ')),one=list=>list[Math.floor(rng()*list.length)],turn=list=>list[(Number(year)||0)%list.length];
 const units={fairplay:'röda kort',assists:'assist',goals:'mål',main:'poäng'};
 const lines=[{who:'zidane',cue:'welcome',text:one(ZIDANE.welcome)(year)}];
 awards.forEach((a,i)=>{
  const base={key:a.key,title:a.title,winners:a.winners};
  lines.push({type:'award',...base,value:a.value,unit:units[a.key]});
  const shared=a.winners.length>1;
  lines.push({who:'zidane',cue:'intro',winners:a.winners,award:a.key,text:turn(ZIDANE.intro[a.key])(a)+' '+(shared?SHARED[a.key]:turn(HINTS[a.winners[0]][a.key]))});
  lines.push({type:'drum',...base});
  lines.push({who:'zidane',cue:'name',winners:a.winners,text:ZIDANE.name[i%ZIDANE.name.length](and(a.winners.map(w=>N[w]),'and'))});
  // Delat pris: vinnarna går upp en i taget.
  for(const w of a.winners)lines.push({type:'enter',...base,winners:[w]},{who:w,cue:'speech',award:a.key,text:turn(SPEECH[w][a.key])(a)},{type:'exit',...base,winners:[w]});
 });
 lines.push({who:'zidane',cue:'bye',text:one(ZIDANE.bye)()});
 return lines;
}

// ---------- Ramsor (text, ca 25 % av målen) ----------
const CHANTS={
 0:['Han har en blå keps, han har en blå keps! ISAK! ISAK!','Vice, vice, vice-kaptenen! Vice, vice, vice-kaptenen!','Bamse-korv på bänken och Isak i nätet!','Ingen straff den här gången, Isak, Isak, Isak!','Dokumentera det, dokumentera det, Isak har gjort mål igen!'],
 1:['Materialaren, materialaren, ge honom en befordran!','PASSA JONATAN! PASSA JONATAN!','Han sålde våra tröjor, men vi älskar honom ändå!','Sängen står tom ikväll, Jonatan har gjort mål!','Brun keps, gult blod, Jonatan på tå!'],
 2:['Kaptenen, kaptenen, han hittade skottknappen!','Hockeyfrillan fladdrar, August gör mål!','Det är inte en demokrati, det är AUGUST!','Trumvirvel, trumvirvel, August på kanonen!','En kapten visar vägen, oh-oh-oh!']
};
// Nyckeln pekar på den sjungna versionen (ai-ramsor/<nyckel>.mp3 i Storage).
function chantKey(scorer,assister,h){
 if(Number.isInteger(assister)&&assister!==scorer&&h%3===0)return 'a'+assister+'-'+scorer;
 return 'p'+scorer+'-'+(h%CHANTS[scorer].length);
}
function chantText(key){
 const m=/^a(\d)-(\d)$/.exec(key);if(m)return `${N[m[1]]} till ${N[m[2]]}, ${N[m[1]]} till ${N[m[2]]}, la-la-la-la-la!`;
 const q=/^p(\d)-(\d+)$/.exec(key);return q?CHANTS[q[1]]?.[q[2]]||'':'';
}
function chant(scorer,assister,h){return chantText(chantKey(scorer,assister,h));}
function chantKeys(){const k=[];for(const p of [0,1,2])CHANTS[p].forEach((_,i)=>k.push('p'+p+'-'+i));for(const a of [0,1,2])for(const s of [0,1,2])if(a!==s)k.push('a'+a+'-'+s);return k;}

window.BB_AI_LINES={N,interview,pressConf,studio,podcast,podcastFacts,tourAwards,formUp,galaAwards,galaLines,chant,chantKey,chantText,chantKeys,sum,linkCounts,EXPERT_NAMES,HOST_NAMES,LOCATIONS};
})();

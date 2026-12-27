// AI-karaktärernas repliker, steg 1: förskrivna mallar som fylls med riktig statistik.
// I steg 2 ersätts detta av Claude API (live-repliker med minne). Alla figurer är påhittade
// hyllningar, inga riktiga citat. Spelarindex: 0 Isak, 1 Jonatan, 2 August.
(function(){
'use strict';
const N=['Isak','Jonatan','August'];
// Slumpar, men tar aldrig om det som nyss valts ur samma lista (Marlin 2026-12-27: scenerna ska inte bli likadana).
const used=new Map();
function rnd(a){
 const k=a.map(String).join('|'),old=used.get(k)||[],free=a.map((_,i)=>i).filter(i=>!old.includes(i));
 const i=free[Math.floor(Math.random()*free.length)];used.set(k,a.length<2?[]:[...old,i].slice(-Math.floor(a.length/2)));return a[i];
}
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
function matchCtx(m){const s=m.s.map(x=>[x[0]||0,x[1]||0,x[2]||0]);const our=s.reduce((a,x)=>a+x[0],0),opp=m.oppGoals??0;return{s,our,opp,result:our>opp?'win':our<opp?'loss':'draw',L:linkCounts([m]),phase:m.phase,opponent:m.opponent||''};}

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
const ANS1={
 0:{win:['Det här är ytterligare ett kapitel i FIFA Babyboys historia. Det måste vi dokumentera.','Jag såg hela matchen som en film. Tyvärr klippte jag bort motståndarna.','Siffrorna ljuger inte. Det var en historisk insats, och jag har den på film.',c=>`${line(c.g,c.a)}. Jag åt en Bamse-korv i paus. Forskarna får dra sina egna slutsatser.`,'Jag vill lyfta de andra två. Inte högt, men jag vill lyfta dem.'],
    loss:['Vi ska inte fatta några förhastade beslut. Jag vill se siffrorna först.','Det här blir ett starkt avsnitt i dokumentären om motgångar. Sorglig pianomusik, slowmotion på mig.','Jag gjorde fel. Där, jag sa det. Klipp bort det.','Vi vann den moraliska halvleken. Den visades inte på skärmen.'],
    draw:['Individuellt ser siffrorna bra ut. Det tar jag med mig.','Ett kryss är som alkoholfritt bubbel. Det ser ut som en fest, men ingen dansar.','Det är en match som växer när man klipper om den.']},
 1:{win:[c=>`${goals(c.g)} och fortfarande materialare. Jag säger inget mer.`,'Det där var fotboll som man egentligen ska betala inträde för. Titta på repriserna, gärna på storbild.',c=>`${c.p2} poäng. Barnen på fritids kommer få höra om det här hela veckan, vare sig de vill eller inte.`,'Jag såg en lucka, och luckan såg mig. Resten är historia.','Vet du vad som är vackrast? Att de två andra log. På riktigt. Jag blev nästan rörd.'],
    loss:['Vi förlorade med stil. Stilen var min, förlusten var gemensam.','Jag tänkte igenom allt på vägen hit. Åtta meter. Det var motståndarnas fel.','Det är svårt att göra mål när man inte får passningar. Men passa mig då!','Jag säger som vi säger på fritids: alla får vara ledsna en stund, sedan är det fruktstund.'],
    draw:['Ett kryss. Halva jag är nöjd, och det är den snygga halvan.','Vi var bättre. Det syns inte på resultattavlan, men det syntes på min mustasch.','Rättvist resultat, om man bara tittade på andra halvan av skärmen.']},
 2:{win:['En kapten måste visa vägen. Ikväll visade jag den, och sedan sprang jag den själv.','Som trummis hör man när en match svänger. Den här svängde.',c=>`${line(c.g,c.a)}. Kaninerna kommer sova gott inatt.`,'Vi gör en helhetsbedömning, och den är godkänd.','Jag ska inte överdriva, men killarna var bra. Skriv inte vem som sa det.'],
    loss:['Inte godkänt. Vi kommer se över vissa befattningar.','Vi tappade takten efter fem minuter och hittade den i omklädningsrummet.','Jag tar mitt ansvar. Det väger ungefär tre kilo, och Isak får bära det till bilen.','Hockeyfrillan satt. Resten får vi titta på.'],
    draw:['Inte godkänt, men det fanns positiva delar.','Ett kryss är en trumfill som aldrig landar.','Vi släppte in mål, vi gjorde mål. I min värld är det dubbelarbete.']}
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
  0:[x===2?'Jag har fullt förtroende för kaptenen. Han ska ha sin del, absolut.':`${X} såg mig innan jag såg mig själv. Det är nästan obehagligt.`,'Det noteras i protokollet. Ett utmärkt samarbete.','Fyrtio procent. Resten är teknik, keps och god sömn.'],
  1:[`${X} slog passningen, men jag gav den en mening.`,'Han ska ha en stor del. Jag bjuder på en öl. En liten.',x===2?'Äntligen fick jag bollen. Kom ihåg det nästa gång också, August.':'Vi har en kemi, Isak och jag. Lite som salt och ännu mera salt.'],
  2:['Det är enkelt att göra mål med sådana framspelningar. Men någon måste avsluta också.',x===0?'Isak förstår åtminstone hur det fungerar.':'Jonatan levererade. Det ska han ha, och det säger jag inte ofta när det är mikrofoner i närheten.','Han slog an takten, jag spelade solot. Så fungerar ett band.']
 })[c.p];
 if(c.q2.kind==='fed')return({
  0:[`${X} ska tacka mig, jag ska tacka kameran, och kameran ska tacka Bamse.`,x===2?'Jag håller med August. Han behövde bollen, jag gav honom den.':'Jag passar Jonatan mer än han tror. Det står i statistiken.','Assisten är regissörens cut. Målet är bara eftertexterna.'],
  1:['Jag la den på foten åt honom. Jag la nästan in foten också.',`${X} behövde bara stå där. Det är inte kritik, han stod väldigt bra.`,'Ser ni? Jag passar. Rama in statistiken och häng den över soffan.'],
  2:['En kapten serverar. Det är ledarskap.',`Jag la bollen på en silverbricka åt ${X}. Disken får han ta själv.`,'Det är som att trumma. Ingen tittar på dig, men utan dig är det bara tre killar som skriker.']
 })[c.p];
 return({0:['Det finns förmildrande omständigheter.','Ibland måste huvudrollen skriva sitt eget manus.','Vi får ta det internt.'],1:['Kolla repriserna. Det var inte ensamt, det var exklusivt.','Jag var inne i en zon. Det fanns bara plats för en där.','Jag frågade de andra om lov med blicken. De blinkade. Det räknas.'],2:['Jag letade efter en passning, men jag hittade mig själv.','Vi gör en helhetsbedömning.','Ett trumsolo är inte egoism. Det är en paus för de andra.']})[c.p];
}
// Tredje frågan och svaret hör ihop. Högst en per spelare handlar om hans vanligaste käpphäst.
const OLOF_Q3={
 0:[['Har du redan klippt ihop dokumentären om kvällen, Isak?','Den är redan klar. Premiär nästa spelkväll, med alkoholfritt bubbel.'],['Jag måste fråga. Hur ställer du dig till straffar just nu?','Det finns förmildrande omständigheter. Jag vill inte kommentera domarinsatsen.'],[c=>`${c.ev} poäng under kvällen. Är du på väg att bli kvällens Babyboy?`,'Det är inte upp till mig. Jag har bara råkat förbereda ett tal på fyra sidor.'],['Hur skulle affischen till filmen om matchen se ut?','Mitt ansikte. Sedan en boll. Sedan mitt ansikte igen, fast mer allvarligt.'],['Om du fick göra om en sak från matchen, vad skulle det vara?','Ljussättningen. Vi såg bleka ut alla tre.'],['Vem av de andra två skulle du ringa om bilen gick sönder mitt i natten?','August. Han skulle inte kunna laga den, men han skulle ha en åsikt om den.']],
 1:[['Du är matchens lirare. Räcker det till en befordran?','Jag kräver ett möte med ledningen. Ikväll.'],['Vad har du lärt dig som fritidspedagog som du har nytta av på planen?','Att alltid räkna in alla innan man går hem. Vi har glömt August två gånger.'],['Häcken eller Babyboys, om du bara fick rädda ett av lagen?','Det är en ond fråga. Jag räddar Häcken, och sedan springer jag jättefort.'],[c=>`${c.ev} poäng under kvällen. Vad tänker du när du ser den siffran?`,'Att den är för låg, men väldigt vacker. Som jag i motljus.'],['Vad var det finaste någon av de andra gjorde ikväll?','Isak tröstade mig utan att filma det. Det har aldrig hänt förut.'],['Du ser oförskämt lugn ut. Vad är hemligheten?','Jag har två lägen: helt lugn och helt fel. Du hade tur ikväll.']],
 2:[['Jag har hört att skottknappen var försvunnen ett tag. Är den återfunnen?','Det var ett taktiskt beslut. Man springer inte in bollen i mål av misstag.'],[c=>`Du har ${c.ev} poäng under kvällen. Är det kaptenens privilegium att vara bäst?`,'Nej, det är kaptenens plikt. Privilegiet är att få sitta i mitten av soffan.'],['Vad säger kaninerna hemma om din insats ikväll?','De är nöjda. Den ena hade synpunkter på presspelet.'],['Finns det något trummandet har lärt dig om fotboll?','Att den som slår hårdast sällan håller takten. Jag försöker göra båda.'],['När sa du senast förlåt till de andra två?','Jag gjorde ett utkast i höstas. Det ligger hos juristerna.'],['Vem av Isak och Jonatan har överraskat dig mest?','Båda. Den ena positivt. Jag säger inte vilken, då slutar de anstränga sig.']]
};
function interview(m,p,eveningTotals){
 const c=matchCtx(m);c.p=p;c.g=c.s[p][0];c.a=c.s[p][1];c.p2=pts(c.s[p]);c.ev=eveningTotals?pts(eveningTotals[p]):c.p2;
 const r=c.result,first=pick(ANS1[p][r],c),grumpy=p===1&&/materialare|passningar/.test(first); // rollen högst en gång per intervju
 let last=rnd(OLOF_Q3[p]);if(grumpy&&last===OLOF_Q3[p][0])last=rnd(OLOF_Q3[p]);
 const [q3,a3]=last;
 return[
  {who:'olof',text:pick(OLOF_Q1[r],c)},{who:'player',text:first},
  {who:'olof',text:olofQ2(c)},{who:'player',text:rnd(ansQ2(c))},
  {who:'olof',text:typeof q3==='function'?q3(c):q3},{who:'player',text:a3}
 ];
}

// ---------- Pixel-Kukkasslan: presskonferens före slutspelsmatch (ej final) ----------
const PRESS_Q1={
 0:[['Hur känns formen?','Den är historisk. Jag har den dokumenterad från tre vinklar.'],['Vad har varit svårast på vägen hit?','Att välja bild till omslaget.'],['Vem spelar du för ikväll?','För laget, för Göteborg och för en korv som väntar hemma.'],['Vad säger du till den som tycker att det räcker så?','Att filmen är två timmar lång och vi är bara på förtexterna.']],
 1:[['Hur känns formen?','Bra. Kroppen är varm, hjärnan är avstängd. Det är så jag är som farligast.'],['Vad har varit svårast på vägen hit?','Att vara tyst när de andra gör mål. Jag klarar ungefär en sekund.'],['Vem spelar du för ikväll?','För Hisingen, för barnen på fritids och för den där tjejen i kiosken som sa "lycka till" utan att titta upp.'],['Vad fattas dig just nu?','En boll. Gärna från höger. Gärna från August, med ett litet kort.']],
 2:[['Hur känns formen?','Rytmen sitter. När den gör det behöver jag bara nicka.'],['Vad har varit svårast på vägen hit?','Parkeringen.'],['Vem spelar du för ikväll?','För de två bredvid mig. Titta inte på dem nu, då blir de olidliga.'],['Vad har du ändrat sedan första matchen?','Ingenting. Jag har bara sagt samma sak högre.']]
};
const PRESS_Q3={
 0:[['Du ses som lagets politiker. Vem håller du med ikväll, August eller Jonatan?','Jag håller med August. Det gör jag alltid. Nästan.'],['Om det blir straff ikväll, vem i laget orsakar den?','Det finns förmildrande omständigheter redan nu.'],['Vad har du i fickan som de andra inte vet om?','En reservnyckel, ett minneskort och en halv korv. Jag är förberedd på allt.'],['Vilken scen från ikväll klipper du bort oavsett resultat?','Den här. Du sitter i mitt ljus.'],['Vad lovar du att göra om ni åker ut?','Lägga ut filmen utan musik. Det är det värsta jag kan göra mot någon.'],['Vad beundrar du hos Jonatan, på riktigt?','Att han aldrig tvivlar. Han kan gå in i fel hus och ändå fråga varför ni är där.']],
 1:[['Om ni vinner ikväll, kräver du en befordran redan på presskonferensen efter?','Jag kräver ett möte med ledningen. Före avspark.'],['Vad äter man inför en sån här match?','Det som finns kvar när Isak har varit i kylen. Alltså senap.'],['Vad säger du till barnen på fritids när de frågar vad du gör på helgerna?','Att jag är proffs. De frågar mig vilken division. Jag säger att rasten är slut.'],['Vad lovar du göra om du avgör matchen?','Jag springer ett ärevarv runt soffan. Tröjan åker av redan vid soffbordet.'],['Vad är du egentligen rädd för ikväll?','Ingenting. Och höga staket.'],['Vad beundrar du hos August, på riktigt?','Hans lugn. Och håret bak. Jag tänker ofta på håret bak.']],
 2:[['Den stora frågan: har du skottknappen med dig ikväll?','Den har jag. Men den används när kaptenen bestämmer.'],['Som kapten, vem i laget skulle du sälja först om du var tvungen?','Isak. Han skulle göra en dokumentär om flytten, och då får vi in pengar två gånger.'],['Vad gör du de sista fem minuterna före avspark?','Trummar på soffbordet tills någon ber mig sluta. Sedan är vi redo.'],['Vad lovar du laget om ni går vidare?','Beröm. Ett per person, kontant.'],['Vem ringer du först om ni vinner?','Kaninerna. De svarar aldrig, men de förstår.'],['Vad beundrar du hos de andra två, på riktigt?','Isak ger aldrig upp en idé. Jonatan ger aldrig upp en diskussion. Jag är den som ger upp, vid midnatt.']]
};
function pressConf(phase,tourMatches,eveningMatches,past){
 const t=sum(tourMatches),e=sum(eveningMatches),L=linkCounts(eveningMatches),tl=topLink(L);
 const order=[0,1,2].sort(()=>Math.random()-.5);const q=[order[0],order[1],order[Math.random()<.5?0:2]];
 const lines=[];
 const tone={Sextondelsfinal:'Det är sextondelsfinal, vi tar det lugnt.',Åttondelsfinal:'Åttondelsfinal nu.',Kvartsfinal:'Kvartsfinal. Nu börjar det på riktigt.',Semifinal:'Semifinal. Det här är inget skämt längre.'}[phase]||'';
 // Fråga 1: form
 let p=q[0],v=t.s[p];
 const [formAsk,formAnswer]=rnd(PRESS_Q1[p]);
 lines.push({who:'kukkasslan',to:p,text:`${N[p]}! ${tone} Du har ${line(v[0],v[1])} i turneringen hittills. ${formAsk}`});
 lines.push({who:p,text:formAnswer});
 // Fråga 2: assistlänkar
 p=q[1];
 const old=past?.list?.length?past.total[p]:null,n=old&&past.list.length;
 if(old&&Math.random()<.5){
  lines.push({who:'kukkasslan',to:p,text:`${N[p]}, jag har grävt i arkivet. ${n===1?'Ett möte':n+' möten'} med ${past.opponent}, och du har ${line(old[0],old[1])}. ${pts(old)?'Tror du att de minns dig?':'Vad hände där, egentligen?'}`});
  lines.push({who:p,text:pick((pts(old)?{0:['Jag hoppas det. Jag skickade dem filmen.','Siffrorna ljuger inte, men jag lovar att låta förvånad om det händer igen.'],1:['Minns mig? De har min affisch i omklädningsrummet. Uppochner.','De minns mustaschen. Ansiktet kommer tillbaka senare, i drömmarna.'],2:['De minns frisyren. Sedan kom resten av mig.','Jag hoppas inte det. Överraskning är halva taktiken.']}:{0:['Det var en förberedande insats. Vi bygger en berättelse här.','Jag stod för ljuset den kvällen.'],1:['Jag studerade dem. Ingen har studerat ett lag så länge utan att röra bollen.','Jag lät de andra få lite uppmärksamhet. Sådan är jag.'],2:['Jag ledde. Det syns inte i siffrorna, men det hördes.','Jag höll takten. Det finns ingen kolumn för det.']})[p])});
 }else if(tl.n>0&&(tl.to===p||tl.from===p)){
  const other=tl.to===p?tl.from:tl.to;
  lines.push({who:'kukkasslan',to:p,text:tl.to===p?`${N[p]}, jag har suttit och tittat lite på dina siffror. ${N[tl.from]} har lagt ${assists(tl.n)} till dig ikväll. Vad skulle ${N[3-p-tl.from]} säga om det?`:`${N[p]}, det finns en ganska intressant detalj här. Du har spelat fram ${N[tl.to]} ${tl.n} ${tl.n===1?'gång':'gånger'} ikväll. Är det vänskap eller taktik?`});
  lines.push({who:p,text:pick({0:['Det är taktik. Och vänskap. Mest taktik.','Det noteras i protokollet. Mer än så kommenterar jag inte.'],1:[other===2?'August och jag förstår varandra utan ord. Med ord går det sämre.':'Isak och jag är som jordnötssmör och sylt. Han är sylten.','Den som passar mig blir aldrig besviken. Skriv det.','Det är kärlek. Men skriv taktik, annars blir det konstig stämning i bilen hem.'],2:['Det får vi ta i ledningen.','Det är inte en demokrati. Bollen går dit kaptenen bestämmer.']}[p])});
 }else{
  const w=e.s[p];
  lines.push({who:'kukkasslan',to:p,text:`${N[p]}, nu har jag faktiskt hittat en ganska rolig siffra: ${line(w[0],w[1])} under kvällen. Du får hjälpa mig att förstå det här.`});
  lines.push({who:p,text:pick({0:['Siffrorna ljuger inte. Men de berättar inte heller allt.','Det finns förmildrande omständigheter.'],1:['Du ska inte förstå det. Du ska njuta av det.','Siffran är tagen ur sitt sammanhang. Sammanhanget är att jag är fantastisk.','Det är enkelt. Ingen passar mig.'],2:['Jag har förklarat det förut. Det finns en anledning till att jag är kapten.','Siffror är en sak. Ledarskap är en annan.']}[p])});
 }
 // Fråga 3: minnesvärd
 p=q[2];
 const [ask,answer]=rnd(PRESS_Q3[p]);
 lines.push({who:'kukkasslan',to:p,text:`${N[p]}, ${/^(Isak|Jonatan|August|Häcken)/.test(ask)?ask:ask[0].toLowerCase()+ask.slice(1)}`});lines.push({who:p,text:answer});
 return lines;
}

// ---------- Studion före finalen ----------
const EXPERT_NAMES={djordjic:'PIXEL-DJORDJIC',niva:'PIXEL-NIVA',andersson:'PIXEL-ANDERSSON',olsson:'PIXEL-OLSSON'};
const DATE=d=>{const [,m,n]=String(d).slice(0,10).split('-').map(Number);return n?n+' '+['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'][m-1]:'';};
const PHASE={Final:'finalen',Semifinal:'semifinalen',Kvartsfinal:'kvartsfinalen',Åttondelsfinal:'åttondelsfinalen',Sextondelsfinal:'sextondelsfinalen',Gruppspel:'gruppspelet'};
const join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' och '+a.at(-1);
const word=n=>['noll','ett','två','tre','fyra','fem','sex','sju','åtta','nio','tio','elva','tolv'][n]??String(n);
const cap=s=>s[0].toUpperCase()+s.slice(1);
// Marlin 2026-12-27: experterna ska prata, inte läsa upp ett papper. En siffra tas bara upp när den är intressant:
// någon har betydligt mer än de andra, någon står helt utan, eller så är det väldigt jämnt. Annars null.
const STATS=[['mål',v=>v[0],n=>'gjort '+(n===1?'ett':word(n))+' mål'],['assist',v=>v[1],n=>'slagit '+(n===1?'en':word(n))+' assist'],['poäng',pts,n=>'gjort '+word(n)+' poäng']];
function notable(s){
 let best=null;const add=(score,x)=>{if(!best||score>best.score)best={score,...x};};
 for(const [what,f,did] of STATS){
  const o=[0,1,2].map(i=>[i,f(s[i])]).sort((a,b)=>b[1]-a[1]),[[p,a],[q,b],[r,c]]=o,all=a+b+c,base={what,did,p,q,r,a,b,c};
  if(a>=3&&a>b+c)add(300+10*a/(b+c+1),{kind:'big',...base,than:b+c?`fler än ${join([N[q],N[r]].sort())} har tillsammans`:'och de andra två har inte ett enda'});
  else if(a-b>=3&&a>=2*b)add(200+a-b,{kind:'big',...base,than:`${a>2*b?'mer än ':''}dubbelt så många som ${b===c?'någon av de andra':N[q]}`});
  else if(b>=2&&c===0)add(100+b,{kind:'zero',...base});
  else if(all>=8&&a-c<=1)add(50+all/100,{kind:'even',...base});
 }
 return best;
}
const FIRST={djordjic:'Bojan',niva:'Erik',andersson:'Janne',olsson:'Jonas'};
// Första experten om en siffra som sticker ut. w = "mot Barcelona" eller "i turneringen".
const TELL={
 djordjic:{
  big:[(x,w)=>`Men alltså, ${N[x.p]}! Han har ${x.did(x.a)} ${w}. Det är ${x.than}! Hur kan man ens diskutera vem som ska ha bollen?`,(x,w)=>`Jag säger en sak. ${N[x.p]} har ${x.did(x.a)} ${w}, ${x.than}. En sån kille ber du inte om hjälp hemåt, du ger honom bollen och håller käften!`],
  zero:[(x,w)=>`Vad gör ${N[x.r]} då? Han har inte ${x.did(1)} ${w}. Inte ${x.what==='mål'||x.what==='poäng'?'ett':'en'}! Jag älskar killen, men kom igen nu, det är final!`],
  even:[(x,w)=>`Vet du vad jag gillar? Ingen av dem gömmer sig. De har typ lika många ${x.what} ${w}, alla tre. Det är tre killar som vill vara kung, och jag älskar det!`]
 },
 niva:{
  big:[(x,w)=>`Jag fastnar för ${N[x.p]}, jag gör faktiskt det. Han har ${x.did(x.a)} ${w}, vilket alltså är ${x.than}. Någonstans där slutar det vara form och börjar bli en berättelse.`,(x,w)=>`Det finns ju spelare som har sitt lag, eller sin motståndare. Att ${N[x.p]} har ${x.did(x.a)} ${w}, ${x.than}, det är ganska anmärkningsvärt när man smakar på det.`],
  zero:[(x,w)=>`Den jag tänker på är ${N[x.r]}. Han har fortfarande inte ${x.did(1)} ${w}, och det är nästan alltid de som ingen frågar om som finalerna till slut handlar om.`],
  even:[(x,w)=>`Det som fascinerar mig är hur jämnt det är. De har i princip lika många ${x.what} ${w}, alla tre. Tänk på hur få band som har hållit ihop med tre sångare.`]
 },
 andersson:{
  big:[(x,w)=>`Ja, ${N[x.p]} har ju ${x.did(x.a)} ${w}. Det är ${x.than}. Då behöver man ingen taktiktavla, då ger man honom bollen.`,(x,w)=>`${N[x.p]} är bra ${w}. Han har ${x.did(x.a)}, ${x.than}. Men någon har ju hämtat bollen åt honom också, glöm inte det.`],
  zero:[(x,w)=>`${N[x.r]} har inte ${x.did(1)} ${w}. Jag hade inte sagt ett ord om det till honom. Jag hade gett honom en kaffe och en klapp på axeln.`],
  even:[(x,w)=>`Det är jämnt ${w}, alla tre har ungefär lika många ${x.what}. Så ska det se ut. Då har ingen något att vara sur för i bilen hem.`]
 },
 olsson:{
  big:[(x,w)=>`Hade jag mött dem ikväll hade jag bara frågat en sak: var är ${N[x.p]}? Han har ${x.did(x.a)} ${w}, ${x.than}. Honom vill man inte upptäcka för sent.`,(x,w)=>`Ska man vara ärlig är det ${N[x.p]} som gör ont. ${cap(x.did(x.a).replace('gjort ','').replace('slagit ',''))} ${w}, ${x.than}. Som back börjar man må lite illa redan i tunneln.`],
  zero:[(x,w)=>`Alla kommer prata om att ${N[x.r]} inte har ${x.did(1)} ${w}. Jag hade varit försiktig med det. Han kan mycket väl vara den som gör det tråkiga jobbet.`],
  even:[(x,w)=>`Det värsta som finns för en försvarare är när hotet är jämnt fördelat, och här har alla tre ungefär lika många ${x.what} ${w}. Du vet aldrig vem du ska vara elak mot.`]
 }
};
// Wenström följer upp, och den andra experten svarar honom.
const ASK={
 big:x=>[`Men är det inte farligt att hänga upp en hel final på ${N[x.p]}?`,`Fast det vet ju motståndarna också. Vad händer om de stänger av ${N[x.p]}?`],
 zero:x=>[`Är det orättvist att lägga det på ${N[x.r]}, precis före en final?`,`Hur går man in i en final med det i ryggen, som ${N[x.r]}?`],
 even:()=>['Men behöver inte ett lag någon som kliver fram när det gäller?','Är det en styrka eller ett sätt att slippa ta ansvar?']
};
const REPLY={
 djordjic:{big:['Farligt? Det är final! Ska du förlora, förlora med din bästa spelare på bollen. Allt annat är fegt.','Då får de väl försöka! Tre gubbar på honom, och bakom dem är det helt tomt. Tack så mycket, säger jag då!'],zero:['Nej, det är underbart! Ett mål ikväll så minns ingen någonting annat. Det är därför man spelar final!','Han ska vara förbannad! Inte ledsen, förbannad. Det är en jäkla skillnad.'],even:['Jo! Någon måste vilja ha bollen när benen skakar. Det kan man inte rösta om i en gruppchatt.','Snälla, säg inte ansvar, jag får utslag. Gå ut och vinn matchen!']},
 niva:{big:['Jo, men de vackraste finalerna har ju ofta en huvudperson. De tragiska också, tyvärr. Fråga en Tottenham-supporter.','Då öppnar sig utrymmet för någon annan, och det är oftast där legenden börjar. Jag ska försöka låta bli att berätta om alla gånger.'],zero:['Kanske lite. Men fotbollen har en förmåga att betala tillbaka sent, och med ränta.','Med en sorts lätthet, tror jag. Den som inte har ett rykte att försvara kan ju faktiskt skapa ett.'],even:['Jag tänker att det är tvärtom. De som litar på varandra behöver inte bestämma i förväg vem det blir.','Det är en gammal fråga, och jag har ett långt svar. Olas blick säger att jag ska spara det.']},
 andersson:{big:['Nej. Är någon bra så använder man honom. Det är inte konstigare än så.','Då får de andra två göra det. Det är ju därför man är tre.'],zero:['Vi behöver inte prata om det. Han vet det själv. Ut och spela.','Man knyter skorna och går ut. Det är nästa match som gäller.'],even:['Någon kliver fram. Det brukar vara den som inte pratade i omklädningsrummet.','Det är en lagsport. Jag vet att det låter tråkigt, men det är ju faktiskt det.']},
 olsson:{big:['Jag köper oron, delvis. Men stänger man en dörr så drar det från en annan. Man blir ganska kall om fötterna som mittback.','Det går att stänga av en spelare. Problemet är att man samtidigt glömmer den som står och ser ofarlig ut.'],zero:['Lite orättvist, ja. Alla gör inte sitt jobb framför kameran.','Det är ganska mänskligt att känna av det. Fast ibland är det skönt att ingen förväntar sig något.'],even:['Till slut är det alltid någon som tar det. Oftast den som är för trött för att tänka.','En styrka. Jag hade i alla fall inte sovit gott kvällen innan, som motståndare.']}
};
// När ingen spelarsiffra sticker ut pratar de om resultaten i stället: good, bad eller mixed.
const MOOD={
 djordjic:{good:['De äger ju dem! Då går man in med bröstet före och låter dem känna det redan i tunneln.'],bad:['Och? Jag bryr mig inte! Det finns inget skönare än att slå ett lag som tror att de har dig.'],mixed:['Den där historien kan ni slänga. Det är final! Den som är modigast ikväll vinner.']},
 niva:{good:['Det finns en trygghet i att ha slagit någon förut. Men också en fälla, för man börjar gärna spela mot minnet i stället för mot laget.'],bad:['Där har ni ju en spökmotståndare. Alla lag har en. Och ikväll finns chansen att bli av med den för gott.'],mixed:['Det är som en långfilm där ingen riktigt vet vem som är hjälten än. Jag tycker om att vi får se slutet ikväll.']},
 andersson:{good:['Då vet de att det går. Mer än så behöver man inte säga i omklädningsrummet.'],bad:['Det är bara att göra fler mål än dem. Det har fungerat förr, för andra.'],mixed:['Det säger ingenting om ikväll. Ät ordentligt, gå ut och spela.']},
 olsson:{good:['Jag hade varit lite vaksam. Det är när man känner sig hemma som man glömmer att låsa dörren.'],bad:['Sådant sitter i huvudet, det går inte att låtsas annat. Men det kan sitta kvar på ett bra sätt också, som irritation.'],mixed:['Det är två lag som känner varandra lite för väl. Sådana matcher brukar avgöras av något dumt.']}
};
const YES={
 djordjic:['Spelar roll? Fråga dem i tunneln! Man ser direkt vem som minns.'],niva:['Mer än spelarna vill erkänna, tror jag. Men mindre än vad jag skulle vilja.'],
 andersson:['Nej.'],olsson:['I tio minuter, ungefär. Sedan har man fullt upp med att andas.']
};
const BLANK={
 djordjic:['Skönt! Ingen historia, inga ursäkter. Ut och kör över dem!','Vad ska jag med ett arkiv till? De har ju ögon! Titta på dem i tunneln och avgör vem som är rädd.'],
 niva:['Ett tomt blad är ju också en sorts historia, det är bara att ingen har skrivit den än. Jag blir lite rörd, faktiskt.','Jag ska erkänna att jag har letat längre än vad som är sunt.'],
 andersson:['Då vet inte de något om oss heller. Bra.','Man hälsar, och sedan vinner man. Det är inte svårare än så.'],
 olsson:['Jag har aldrig sovit bättre för att jag visste mer om en anfallare. Det är nog en fördel.','Då får man lära känna dem på gammalt vis. Med axeln, i första duellen.']
};
// Gamla möten med finalmotståndaren (Marlin 2026-12-27): Wenström berättar kort, sedan pratar experterna.
function studioPast(past,x1,x2){
 if(!past)return [];
 const opp=past.opponent,n=past.list.length,last=past.list[0],r=past.record,f=past.finals[0];
 if(!n)return [{who:'wenstrom',text:rnd([`Babyboys har aldrig mött ${opp}, i alla fall inte så länge någon har antecknat. ${FIRST[x1]}, vad gör man då?`,`Vi har letat, men det finns inget sparat möte med ${opp}. ${FIRST[x1]}, är det en fördel?`])},{who:x1,text:rnd(BLANK[x1])},
  ...(f&&f.our!==f.opp?[{who:'wenstrom',text:`Finalvana har de i alla fall. Senast blev det ${f.our>f.opp?'vinst':'förlust'} mot ${f.rival||'ett lag som vi inte har namnet på'}. ${FIRST[x2]}, sitter det kvar i kroppen?`},{who:x2,text:rnd(f.our>f.opp?MOOD[x2].good:MOOD[x2].bad)}]:[])];
 const won=last.our>last.opp,lost=last.our<last.opp,where=PHASE[last.phase]?'i '+PHASE[last.phase]:'',score=`${last.our}–${last.opp}`;
 const story=n===1?`Babyboys har mött ${opp} en gång förut, ${where?where+' ':''}den ${DATE(last.date)}. Då ${won?'vann de med '+score:lost?'förlorade de med '+last.opp+'–'+last.our:'blev det '+score}.`
  :(r.win===n?`Babyboys har mött ${opp} ${word(n)} gånger och vunnit varenda gång.`:r.loss===n?`${cap(word(n))} möten med ${opp}, ${word(n)} förluster. Det är ingen rolig läsning.`:!r.loss?`Babyboys har mött ${opp} ${word(n)} gånger och har faktiskt aldrig förlorat.`:!r.win?`Det här är ett lag som Babyboys aldrig har lyckats slå, trots ${word(n)} försök.`:`Babyboys och ${opp} har setts ${word(n)} gånger, och det har gått lite upp och ner.`)
  +` Senast${where?', '+where+',':''} ${won?'blev det vinst med '+score:lost?'blev det förlust med '+last.opp+'–'+last.our:'slutade det '+score}.`;
 const x=notable(past.total),mood=!r.loss&&r.win?'good':!r.win&&r.loss?'bad':'mixed';
 const out=[{who:'wenstrom',text:story+` ${FIRST[x1]}, ${rnd(['vad tänker du?','vad tar du med dig av det?','hur läser du det?'])}`}];
 if(x)out.push({who:x1,text:rnd(TELL[x1][x.kind])(x,'mot '+opp)},{who:'wenstrom',text:rnd(ASK[x.kind](x))},{who:x2,text:rnd(REPLY[x2][x.kind])});
 else out.push({who:x1,text:rnd(MOOD[x1][mood])},{who:'wenstrom',text:`${FIRST[x2]}, spelar gamla möten någon roll en kväll som den här?`},{who:x2,text:rnd(YES[x2])});
 return out;
}
// Turneringen hittills. Bara det som sticker ut, annars pratar de om känslan.
function studioForm(t,tl,x){
 const s=notable(t.s),many=tl.n>=4;
 const ask=s?`Och den här turneringen då, ${FIRST[x]}? Vad har du sett?`:many?`${FIRST[x]}, har du lagt märke till hur ofta ${N[tl.from]} hittar ${N[tl.to]}?`:`Vilka är de här tre just ikväll, ${FIRST[x]}?`;
 return[{who:'wenstrom',text:ask},{who:x,text:s?rnd(TELL[x][s.kind])(s,'i den här turneringen'):many?rnd(PAIR[x])(N[tl.from],N[tl.to]):rnd(FEEL[x])}];
}
const PAIR={
 djordjic:[(a,b)=>`Det är ju kärlek! ${a} letar efter ${b} hela tiden. Sånt kan man inte träna in, det bara finns där.`],
 niva:[(a,b)=>`Jag har tänkt mycket på det. ${a} spelar bollen dit ${b} ska vara, inte dit han är. Det är ganska vackert, och lite obehagligt.`],
 andersson:[(a,b)=>`${a} passar, ${b} skjuter. Ändra inget. Rör det inte ens.`],
 olsson:[(a,b)=>`Ja, och hade jag varit back hade jag struntat i ${b} och ställt mig i vägen för ${a}. Det är där det börjar.`]
};
const FEEL={
 djordjic:['De är hungriga! Man ser det på hur de går. Och på att ingen av dem har bytt tröja sedan i morse.'],
 niva:['Tre vänner som har hållit på så länge att de inte längre vet vem som började. Det är en underskattad form av storhet.'],
 andersson:['Tre killar som vill vinna. Och äta efteråt. Det är en bra grund.'],
 olsson:['Jag tycker de ser lugna ut. Antingen är de trygga eller så har de inte förstått att det är final. Båda brukar fungera.']
};
// Sidospår: något annat än statistiken. Ett per studio, ibland i stället för experternas vanliga gnabb.
const SIDE=[
 ['Vi får uppgifter om att August har trummat på bussen hela vägen hit. Är det ledarskap?',{djordjic:'Det är energi! Jag hade hellre haft trummor än en sån där peppspellista med pianomusik.',niva:'Det finns en lång tradition av rytm och fotboll. Den brukar sluta med att någon tar ifrån kaptenen pinnarna.',andersson:'Jag hade låtit honom trumma. Då vet man var han är.',olsson:'Som försvarare gillar jag folk som håller takten. Det är solona som oroar mig.'}],
 ['Isak lär ha med sig en egen filmkamera till finalen. Behövs den?',{djordjic:'Ja! Någon måste filma när han gör det avgörande målet och låtsas bli förvånad.',niva:'Det är källmaterial. Om femtio år kommer någon att tacka honom.',andersson:'Bara han lägger den på bänken när vi har hörna emot oss.',olsson:'Som försvarare gillade jag aldrig repriser. De tog alltid fram min sämsta sida, och den är stor.'}],
 ['Jonatan kom till finalen i Häcken-halsduk, trots att det är ett helt annat lag som spelar. Rätt uppladdning?',{djordjic:'Jag älskar det! Han vet vem han är. Han vet inte vilken match det är, men han vet vem han är.',niva:'Halsduken är ju en berättelse i sig. Fel berättelse, men en berättelse.',andersson:'Den får han hänga på kroken. Sedan är det nästa match som gäller.',olsson:'Det är ganska mänskligt, egentligen. Man tar med sig något hemifrån när man är nervös.'}],
 ['Vi måste tala om håret. En hockeyfrilla, en keps och en mustasch. Vad säger det om laget?',{djordjic:'Att de har personlighet! Hellre det än tre likadana killar med samma frisör.',niva:'Det är tre helt olika decennier på samma soffa. Kulturhistoriskt är det ovärderligt.',andersson:'Att ingen hemma har sagt ifrån.',olsson:'Hockeyfrillan är en lagfrisyr. Affär fram, försvarslinje bak.'}],
 ['Vad säger man till tre bästa vänner som ska spela final ihop och som inte har pratat med varandra sedan lunch?',{djordjic:'Säg förlåt efteråt! Nu är det final. Bråka med bollen!',niva:'Tystnaden före en final är ofta det vackraste samtalet ett lag har.',andersson:'Maten är serverad. Det har löst det mesta jag har varit med om.',olsson:'Ingenting. Man behöver inte vara sams för att stå rätt. Det räcker att vara överens om offside.'}],
 ['Champagnen är alkoholfri och redan lagd på kylning. Är det att utmana ödet?',{djordjic:'Nej, det är vinnarmentalitet! Fast alkoholfri… okej, vi tar en sak i taget.',niva:'Ödet har en tendens att läsa etiketten. Men jag är supporter till ett lag som knappt behövt en korkskruv.',andersson:'Ställ in den bakom mjölken och säg inget till någon.',olsson:'Jag köper delar av det. Kylen är okej. Att redan ha glasen framme är oprofessionellt.'}]
];
function studio(experts,tourMatches,team,past){
 const t=sum(tourMatches),tl=topLink(linkCounts(tourMatches));
 const tg=topBy(t.s,v=>v[0]),ta=topBy(t.s,v=>v[1]),us=team||'Babyboys';
 const [x1,x2]=experts,where=past?' mot '+past.opponent:'';
 const lines=[{who:'wenstrom',text:pick([`God kväll och välkommen till finalstudion. Det är dags för ${us}${where}, och jag har ${FIRST[x1]} och ${FIRST[x2]} med mig. Ingen av dem har suttit still sedan sminket.`,`Finalkväll. ${us}${where}. Man skulle kunna tro att det bara är en match, men då har man inte träffat de här tre.`,`Det är final${where}. Tre män, en soffa och ${x1==='andersson'||x2==='andersson'?'en Janne som redan har tittat på klockan':'två experter som redan är osams'}. Välkomna.`,`Man säger att finaler inte ska spelas utan vinnas. Ikväll försöker ${us}${where} göra båda. God kväll.`,`Kostymen är struken, kaffet är urdrucket och panelen har redan börjat käbbla. Då är det final${where}.`])}];
 const pair=[x1,x2].sort().join('+');
 const banter={
  'andersson+djordjic':[{who:'djordjic',text:'Janne, du går väl inte härifrån nu bara för att jag har rätt?'},{who:'andersson',text:'Inte ikväll, Bojan. Det är nästa match som gäller.'}],
  'djordjic+niva':[{who:'djordjic',text:'Erik, vi behöver inte gå tillbaka till 1800-talet. Det är en final vi pratar om!'},{who:'niva',text:'Jag ska försöka fatta mig kort, Bojan. Men historien brukar ha en poäng.'}],
  'djordjic+olsson':[{who:'djordjic',text:'Jonas, du har ägnat en karriär åt att förstöra livet för sådana som mig.'},{who:'olsson',text:'Och jag ångrar ingenting. Siffrorna berättar ju inte hela historien.'}],
  'andersson+niva':[{who:'niva',text:'Janne, jag misstänker att du vill sammanfatta det jag nyss sa på en rad.'},{who:'andersson',text:'Gör fler mål än motståndarna.'}],
  'andersson+olsson':[{who:'olsson',text:'Där är Janne och jag överens. Det är ganska mänskligt, egentligen.'},{who:'andersson',text:'Jag tycker inte att vi behöver krångla till det.'}],
  'niva+olsson':[{who:'olsson',text:'Erik, man kan inte vinna en final på historia.'},{who:'niva',text:'Nej, men man kan förlora den på att glömma den.'}]
 }[pair]||[];
 // Blocken byter plats, så att inslaget inte alltid är upplagt likadant.
 const meet=studioPast(past,x1,x2),form=studioForm(t,tl,x2),[ask,replies]=rnd(SIDE),first=rnd([x1,x2]);
 const side=[{who:'wenstrom',text:ask},{who:first,text:replies[first]}],order=Math.floor(Math.random()*3);
 const before=order===0?form.at(-1):order===1?meet.at(-1)||form.at(-1):lines[0];
 const talk=Math.random()<.35&&before.who!==banter[0].who?banter:side;
 lines.push(...[[meet,form,talk],[form,meet,talk],[talk,meet,form]][order].flat());
 lines.push({who:'wenstrom',text:pick(['Vi närmar oss avspark. Jag vill ha ett namn från er båda. Vem avgör finalen?','Ett namn var. Vem blir finalens hjälte?','Inga utläggningar nu. Vem kliver fram ikväll?'])});
 const pickName={
  djordjic:()=>pick([`${N[tg.who[0]]}. Han är hetast just nu, och i en final går man på det som är hett!`,`${N[tg.who[0]]}! Och om jag har fel får ni ringa mig. Jag svarar inte, men ni får ringa.`]),
  niva:()=>{const u=[0,1,2].sort((a,b)=>pts(t.s[a])-pts(t.s[b]))[0];return pick([`Jag säger ${N[u]}. Finaler älskar en upprättelse.`,`${N[u]}. Jag har ingen statistik för det, bara en känsla, och det är nästan pinsamt att säga i den här kostymen.`]);},
  andersson:()=>pick(['Alla tre. Det är ingen som vinner en fotbollsmatch själv.','Jag tar alla tre. Du får sura om du vill.']),
  olsson:()=>pick([`${N[ta.who[0]]}. Den som serverar avgör oftare än man tror.`,`${N[ta.who[0]]}. Och han kommer inte få beröm för det förrän på måndag.`])
 };
 lines.push({who:x1,text:pickName[x1]()});lines.push({who:x2,text:pickName[x2]()});
 lines.push({who:'wenstrom',text:pick(['Där har vi det. Nu lämnar vi över till finalen.','Det är upplagt för drama. Vi lämnar över till finalen.','Det är noterat, och det kommer användas mot er efteråt. Över till finalen.'])});
 return lines;
}

// Poddens sista fråga och svaren på den.
const POD_LAST=[
 [m=>`Sista frågan: vad vill du säga till ${m} inför nästa turnering?`,{0:['Att vi tar det internt. Och att jag har kameran redo.'],1:['Att jag tycker om honom. Säg inte att jag sa det. Vänta, spelar ni in?','Passa mig då! Det är allt jag har att säga.'],2:['Att han är bra. Skriftligt, med två vittnen.']}],
 [m=>`Om du fick byta ut ${m} mot en valfri spelare, vem skulle det bli?`,{0:['Ingen. Jag har fullt förtroende för laget. Nästan.'],1:['Vem som helst i Häcken. Till och med vaktmästaren. Särskilt vaktmästaren.'],2:['Det är inte en demokrati. Men han får vara kvar. Tills vidare.']}],
 [m=>`Du får välja: en vecka i stuga med ${m}, eller aldrig mer spela FIFA?`,{0:['Stugan. Jag filmar. Det blir sex avsnitt och ett åtal.'],1:['Stugan! Vi grillar, jag väljer musiken, och på tisdag är någon av oss försvunnen.'],2:['Stugan, om jag får egen ingång och trumsetet får plats.']}],
 [()=>'Vad är det första du gör i morgon bitti?',{0:['Kollar statistiken. Sedan kollar jag den igen, fast i lurar med dramatisk musik.'],1:['Tittar på mina egna mål i sängen. Frukosten får vänta, publiken vill ha mer.'],2:['Informerar kaninerna. De har rätt att få veta först.']}],
 [m=>`Ärligt nu, vad är ${m} bättre på än du?`,{0:['Att inte tänka på vinklar. Jag avundas det. Det ser vilsamt ut.'],1:['Att vara tyst. Jag har provat. Det var de värsta elva sekunderna i mitt liv.'],2:['Jag återkommer. Det behöver utredas. Det blir en kort utredning.']}],
 [()=>'Vad ska det stå på statyn när ni får en?',{0:['"Siffrorna ljuger inte." Och under: filmad av mig.'],1:['"Han bad om bollen." I guld. Med utsträckta armar, så att duvorna får plats.'],2:['Bara "Kaptenen". De andra kan få stå på en skylt bredvid, om det finns budget.']}]
];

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
 lines.push({who:'caller',text:pick({0:won?['Med alkoholfritt bubbel och kameran igång. Det här måste dokumenteras.','Jag sitter redan och klipper. Jag är med i varje bild, det blev bara så.']:['Vi tar det internt. Jag har fullt förtroende för kaptenen.','Jag har tittat på siffrorna, och de tittade tillbaka. Det var obehagligt.'],1:won?['Jag kollar på mina egna mål i repris och är lika förvånad varje gång.','Jag har ringt mamma, Häcken och grannen. I den ordningen. Grannen la på.','Jag väntar på ett samtal från ledningen om min befordran. Det här är inte det samtalet.']:['Jag mår bra. Jag har pratat med en vägg i en timme, och den höll med om allt.','Vi förlorade inte, vi fick tid över. Jag tänker använda den till att skylla ifrån mig.','Ingen passade mig. Jag har redan bokat Isaks säng.'],2:won?['En kapten firar inte. En kapten planerar nästa turnering.','Jag spelade ett trumsolo på köksbordet. Kaninerna applåderade, tror jag.']:['Inte godkänt. Vi kommer se över vissa befattningar.','Jag har stängt av telefonen. Hur kom ni fram?']}[callPlayer])});
 // Fler frågor till den som rings upp (Marlin: "lite fler frågor").
 const cp=callPlayer;
 const fedBy=[0,1,2].filter(x=>x!==cp&&L[x][cp]>0).sort((a,b)=>L[b][cp]-L[a][cp])[0];
 const fedTo=[0,1,2].filter(x=>x!==cp&&L[cp][x]>0).sort((a,b)=>L[cp][b]-L[cp][a])[0];
 if(fedBy!==undefined){const k=L[fedBy][cp];
  lines.push({who:lead,text:`${N[fedBy]} har spelat fram dig ${k} ${k===1?'gång':'gånger'} i turneringen. Har du tackat honom än?`});
  lines.push({who:'caller',text:pick({0:[fedBy===2?'Jag har fullt förtroende för kaptenen. Tacket är dokumenterat på film.':'Det noteras i protokollet. Jonatan gör ett fantastiskt jobb, som materialare.'],1:[`Jag tackade ${N[fedBy]} genom att göra mål. Det är det finaste man kan ge en vän.`,`Jag köpte en öl till ${N[fedBy]}. Sedan drack jag den. Men tanken räknas.`,fedBy===2?'August passade mig. Det borde stå i tidningen. Och i mitt kontrakt.':'Isak passar bara när August tittar. Men tack, antar jag.'],2:['Det är enkelt att göra mål med sådana framspelningar. Men någon måste avsluta.']}[cp])});
 }else if(fedTo!==undefined){const k=L[cp][fedTo];
  lines.push({who:lead,text:`Du har lagt ${assists(k)} till ${N[fedTo]}. Vem är egentligen den riktiga stjärnan?`});
  lines.push({who:'caller',text:pick({0:['Siffrorna ljuger inte. Men jag är för ödmjuk för att säga det.'],1:['Jag! Och jag säger det bara så ofta som någon frågar, plus nio gånger till.','Vi är båda stjärnor. Jag är bara den som lyser på dagen också.'],2:['Den som organiserar. Alltså kaptenen.']}[cp])});
 }else{
  lines.push({who:lead,text:`Ingen har spelat fram dig och du har inte spelat fram någon i hela turneringen. Pratar ni ens med varandra?`});
  lines.push({who:'caller',text:pick({0:['Vi har en öppen dialog. Internt.'],1:['Vi pratar jättemycket. Mest jag. Det kanske är där skon klämmer.','Vi kommunicerar med blickar. Mina är väldigt tydliga.'],2:['Det behövs inte. Alla vet vad kaptenen tycker.']}[cp])});
 }
 const mate=[0,1,2].filter(x=>x!==cp)[Math.random()<.5?0:1];
 const [ask,answers]=rnd(POD_LAST);
 lines.push({who:third,text:ask(N[mate])});
 lines.push({who:'caller',text:rnd(answers[cp])});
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

window.BB_AI_LINES={N,notable,interview,pressConf,studio,podcast,podcastFacts,tourAwards,formUp,galaAwards,galaLines,chant,chantKey,chantText,chantKeys,sum,linkCounts,EXPERT_NAMES,HOST_NAMES,LOCATIONS};
})();

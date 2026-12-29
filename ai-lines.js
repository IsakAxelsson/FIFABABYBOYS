// AI-karaktärernas repliker, steg 1: förskrivna mallar som fylls med riktig statistik.
// I steg 2 ersätts detta av Claude API (live-repliker med minne). Alla figurer är påhittade
// hyllningar, inga riktiga citat. Spelarindex: 0 Isak, 1 Jonatan, 2 August.
(function(){
'use strict';
const N=['Isak','Jonatan','August'];
// Slumpar, men tar aldrig om det som nyss valts ur samma lista (Marlin 2026-12-27: scenerna ska inte bli likadana).
// Minnet ligger i webbläsaren, så att det överlever att sidan laddas om.
const MEM='bb-repliker';
const used=new Map((()=>{try{return JSON.parse(localStorage.getItem(MEM))||[];}catch{return [];}})());
const keyOf=a=>{let h=5381;for(const c of a.map(String).join('|').replace(/\d+/g,'#').replace(/Isak|Jonatan|August/g,'@'))h=Math.imul(h,33)^c.charCodeAt(0);return a.length+'.'+(h>>>0).toString(36);};
function rnd(a){
 if(a.length<2)return a[0];
 const k=keyOf(a),old=used.get(k)||[],free=a.map((_,i)=>i).filter(i=>!old.includes(i));
 const i=free[Math.floor(Math.random()*free.length)];
 used.delete(k);used.set(k,[...old,i].slice(-Math.max(1,Math.floor(a.length*.6))));
 try{localStorage.setItem(MEM,JSON.stringify([...used].slice(-250)));}catch{}
 return a[i];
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
function matchCtx(m){const s=m.s.map(x=>[x[0]||0,x[1]||0,x[2]||0]);const our=s.reduce((a,x)=>a+x[0],0),opp=m.oppGoals??0;return{s,our,opp,result:our>opp?'win':our<opp?'loss':m.pens||'draw',pens:our===opp&&!!m.pens,L:linkCounts([m]),phase:m.phase,opponent:m.opponent||''};}

// ---------- Olof Pund: intervju efter var 3:e match ----------
const OLOF_Q1={
 win:[c=>`${res(c)}${c.opponent?' mot '+c.opponent:''}, och ${line(c.g,c.a)} för din del. Vad var det som fungerade?`,
      c=>`Var det verkligen så enkelt som det såg ut? ${res(c)}, trots allt.`,
      c=>`${cap(line(c.g,c.a))}. Det är lätt att vara glad en sådan här kväll. Men vad tar du med dig?`,
      ()=>'Grattis. Sätt ord på det här, om du kan.',
      c=>`Ni vinner${c.opponent?' mot '+c.opponent:''}. Vad säger det om er, och vad säger det om dem?`,
      ()=>'Du ler. Berätta varför, men försök låta bli att säga laget.'],
 loss:[c=>`${res(c)}. Du var ändå bäst i laget. Är det någon tröst?`,
       c=>`Förlust, ${res(c)}. Var gick det fel, enligt dig?`,
       c=>`${cap(line(c.g,c.a))}, och ändå står vi här. Hur förklarar du det?`,
       ()=>'Jag såg att du blev stående kvar på planen. Vad tänkte du på?',
       ()=>'En tung kväll. Vad händer nu?'],
 draw:[c=>`${res(c)}. Ett kryss. Är du nöjd eller irriterad?`,
       c=>`Oavgjort, men ${line(c.g,c.a)} för din del. Vad väger tyngst?`,
       ()=>'Ingen vann och ingen förlorade. Vad gör man av en sådan kväll?',
       ()=>'Är det här en poäng ni tog, eller två ni tappade?']
};
// Avgjort på straffar, och matcher där ingen av de tre gjorde poäng (Marlin 2026-12-27).
const OLOF_PENS={win:[c=>`${res(c)} och sedan vinst på straffar. Är det skicklighet, eller bara tur med snygg frisyr?`],loss:[c=>`${res(c)} och sedan förlust på straffar. Vem får sova i hallen i natt?`]};
const OLOF_ZERO={
 loss:[c=>`${res(c)}. Noll mål, noll assist, från alla tre. Det var en katastrofal insats. Du var möjligen minst dålig. Hur känns den titeln?`,c=>`${res(c)}. Jag letade efter matchens lirare och hittade ingen. Så jag tog dig. Vad hände?`],
 draw:[c=>`0–0. Ingen av er gjorde någonting framåt, men ni släppte inte in något heller. Var det en plan?`]
};
const OLOF_ZERO_Q2=['Ingen av er tre gjorde en enda poäng. Vem var egentligen sämst?','Tre man, noll poäng. Var kontrollerna ens på?'];
const ANS1={
 0:{win:['Det här är ytterligare ett kapitel i FIFA Babyboys historia. Jag föreslår att vi läser det högt på bussen.','Jag såg hela matchen som en film. Tyvärr klippte jag bort motståndarna.','Siffrorna ljuger inte. Det var en historisk insats, och nu vill jag ha en korv.',c=>`${line(c.g,c.a)}. Jag åt en Bamse-korv i paus. Forskarna får dra sina egna slutsatser.`,'Jag vill lyfta de andra två. Inte högt, men jag vill lyfta dem.'],
    loss:['Vi ska inte fatta några förhastade beslut. Jag vill se siffrorna först.','Som låssmed kan jag säga att dörren stod vidöppen där bak. Jag tänker inte säga vem som hade nyckeln.','Jag gjorde fel. Där, jag sa det. Nu vill jag att vi går vidare till de andras fel.','Vi vann den moraliska halvleken. Den visades inte på skärmen.'],
    draw:['Individuellt ser siffrorna bra ut. Det tar jag med mig.','Ett kryss är som alkoholfritt bubbel. Det ser ut som en fest, men ingen dansar.','Ett kryss är ett lås som har hakat upp sig. Ingen kom in, men ingen kom ut heller.']},
 1:{win:[c=>`${cap(line(c.g,c.a))}. Jag är ödmjuk, men jag är det väldigt högt.`,'Det där var fotboll som man egentligen ska betala inträde för. Titta på repriserna, gärna på storbild.',c=>`${c.p2} poäng. Barnen på fritids kommer få höra om det här hela veckan, vare sig de vill eller inte.`,'Jag såg en lucka, och luckan såg mig. Resten är historia.','Vet du vad som är vackrast? Att de två andra log. På riktigt. Jag blev nästan rörd.'],
    loss:['Vi förlorade med stil. Stilen var min, förlusten var gemensam.','Jag har tänkt igenom allt, och jag har kommit fram till att det var alla andras fel.','Det är svårt att göra mål när man inte får några passningar. Jag säger inte vems fel det är, men de sitter där borta.','Jag säger som vi säger på fritids: alla får vara ledsna en stund, sedan är det fruktstund.'],
    draw:['Ett kryss. Halva jag är nöjd, och det är den snygga halvan.','Vi var bättre. Det syns inte på resultattavlan, men det syntes på min mustasch.','Vi skulle ha vunnit. Det säger jag inte för att jag är bitter. Jag är väldigt bitter, men det är inte därför.']},
 2:{win:['En kapten måste visa vägen. Ikväll visade jag den, och sedan sprang jag den själv.','Som trummis hör man när en match svänger. Den här svängde.',c=>`${line(c.g,c.a)}. Kaninerna kommer sova gott inatt.`,'Vi gör en helhetsbedömning, och den är godkänd.','Jag ska inte överdriva, men killarna var bra. Skriv inte vem som sa det.'],
    loss:['Inte godkänt. Vi kommer se över vissa befattningar.','Vi tappade takten efter fem minuter och hittade den i omklädningsrummet.','Som kapten tar jag på mig förlusten. Sedan delar jag upp den på de andra två.','Hockeyfrillan satt. Resten får vi titta på.'],
    draw:['Inte godkänt, men det fanns positiva delar.','Ett kryss är en trumfill som aldrig landar.','Vi släppte in mål, vi gjorde mål. I min värld är det dubbelarbete.']}
};
function olofQ2(c){
 const helpers=[0,1,2].filter(x=>x!==c.p&&c.L[x][c.p]>0).sort((a,b)=>c.L[b][c.p]-c.L[a][c.p]);
 const fed=[0,1,2].filter(x=>x!==c.p&&c.L[c.p][x]>0).sort((a,b)=>c.L[c.p][b]-c.L[c.p][a]);
 if(helpers.length){const x=helpers[0],k=c.L[x][c.p];c.q2={kind:'helped',x,k};
  return rnd([`Fast riktigt så enkelt är det väl inte? ${N[x]} låg bakom ${k===1?'ett':word(k)} av dina mål.`,`${N[x]} hittade dig ${k===1?'en gång':word(k)+' gånger'} ikväll. Är du matchens lirare eller hans bästa kund?`,`Hur mycket av den här kvällen är egentligen ${N[x]}s förtjänst?`,`Hade du stått här utan ${N[x]}?`,`Om du fick ge bort en del av äran till ${N[x]}, hur stor bit hade det blivit?`]);}
 if(fed.length){const x=fed[0],k=c.L[c.p][x];c.q2={kind:'fed',x,k};
  return rnd([`Du serverade ${N[x]} ikväll. Vem ska egentligen tacka vem?`,`${cap(assists(k))} till ${N[x]}. Driver du en prenumerationstjänst nu?`,`${N[x]} får rubrikerna, du gjorde förarbetet. Hur känns det?`,`Varför sköt du inte själv i stället för att leta efter ${N[x]}?`]);}
 c.q2={kind:'solo'};
 if(c.g>0)return rnd(['Dina mål kom utan hjälp av de andra. Spelar du ensam nu?','Jag misstänker att de andra två har en annan version av ditt mål. Vad säger de?','Du gjorde det på egen hand ikväll. Var det ett beslut?','Vad höll de andra två på med under tiden?']);
 return rnd(['Inga mål, men ändå matchens lirare. Hur gick det till?','Det var jämnt om vem som skulle stå här. Varför ska det vara du?','Man såg dig inte så mycket. Var det meningen?']);
}
function ansQ2(c){const x=c.q2.x,X=N[x];
 if(c.q2.kind==='helped')return({
  0:[x===2?'Jag har fullt förtroende för kaptenen. Han ska ha sin del, absolut.':`${X} såg mig innan jag såg mig själv. Det är nästan obehagligt.`,'Det noteras i protokollet. Ett utmärkt samarbete.','Fyrtio procent. Resten är teknik, keps och god sömn.'],
  1:[`${X} slog passningen, men jag gav den en mening.`,'Han ska ha en stor del. Jag bjuder på en öl. En liten.',x===2?'Äntligen fick jag bollen. Det var den bästa idé August har haft på hela kvällen.':'Vi har en kemi, Isak och jag. Han passar, jag får applåderna.'],
  2:['Det är enkelt att göra mål med sådana framspelningar. Men någon måste avsluta också.',x===0?'Isak förstår åtminstone hur det fungerar.':'Jonatan levererade. Det ska han ha, och det säger jag inte ofta när det är mikrofoner i närheten.','Han slog an takten, jag spelade solot. Så fungerar ett band.']
 })[c.p];
 if(c.q2.kind==='fed')return({
  0:[`${X} ska tacka mig, jag ska tacka August, och August ska tacka sig själv. Så ser ordningen ut.`,x===2?'Jag håller med August. Han behövde bollen, jag gav honom den.':'Jag passar Jonatan mer än han tror. Det står i statistiken.','Jag dyrkade upp försvaret, han gick in genom dörren. Det är jag som ska skicka fakturan.'],
  1:['Jag la den på foten åt honom. Jag la nästan in foten också.',`${X} behövde bara stå där. Det är inte kritik, han stod väldigt bra.`,'Ser ni? Jag passar. Rama in statistiken och häng den över soffan.'],
  2:['En kapten serverar. Det är ledarskap.',`Jag la bollen på en silverbricka åt ${X}. Disken får han ta själv.`,'Det är som att trumma. Ingen tittar på dig, men utan dig är det bara tre killar som skriker.']
 })[c.p];
 if(!c.g)return({0:['Jag regisserade. Det syns inte i bild, men det blir ingen film utan mig.','Jag offrade mig för laget. Laget märkte det inte, så jag säger det nu.'],1:['Det räcker att jag är på planen. Motståndarna blir nervösa av mustaschen.','Jag sparade målen till nästa match. Jag är generös mot framtiden.'],2:['En kapten leder. Ibland gör han det helt i tysthet.','Trummisen sitter längst bak, men det är han som håller ihop låten.']})[c.p];
 return({0:['Det finns förmildrande omständigheter.','Ibland måste huvudrollen skriva sitt eget manus.','Vi får ta det internt.'],1:['Kolla repriserna. Det var inte ensamt, det var exklusivt.','Jag var inne i en zon. Det fanns bara plats för en där.','Jag frågade de andra om lov med blicken. De blinkade. Det räknas.'],2:['Jag letade efter en passning, men jag hittade mig själv.','Vi gör en helhetsbedömning.','Ett trumsolo är inte egoism. Det är en paus för de andra.']})[c.p];
}
// Tredje frågan och svaret hör ihop. Högst en per spelare handlar om hans vanligaste käpphäst.
const OLOF_Q3={
 0:[['Du är låssmed. Hur dyrkar man upp ett försvar?','Man lyssnar efter klicket. Ikväll var det mest deras högerback som klickade.'],['Jag måste fråga. Hur ställer du dig till straffar just nu?','Det finns förmildrande omständigheter. Jag vill inte kommentera domarinsatsen.'],[c=>`${c.ev} poäng under kvällen. Är du på väg att bli kvällens Babyboy?`,'Det är inte upp till mig. Jag har bara råkat förbereda ett tal på fyra sidor.'],['Hur skulle affischen till filmen om matchen se ut?','Mitt ansikte. Sedan en boll. Sedan mitt ansikte igen, fast mer allvarligt.'],['Om du fick göra om en sak från matchen, vad skulle det vara?','Korven i paus. Jag åt den för fort, och det syntes i presspelet.'],['Vem av de andra två skulle du ringa om bilen gick sönder mitt i natten?','August. Han skulle inte kunna laga den, men han skulle ha en åsikt om den.']],
 1:[['Du är matchens lirare. Hur tar du dig hem ikväll?','Spårvagnen. Jag ställer mig längst fram, så att alla hinner se vem det är.'],['Vad har du lärt dig som fritidspedagog som du har nytta av på planen?','Att alltid räkna in alla innan man går hem. Vi har glömt August två gånger.'],['Häcken eller Babyboys, om du bara fick rädda ett av lagen?','Häcken, alla dagar i veckan. Isak och August håller på Blåvitt, så de är redan vana vid att ingen räddar dem.'],[c=>`${c.ev} poäng under kvällen. Vad tänker du när du ser den siffran?`,'Att den är för låg, men väldigt vacker. Som jag i motljus.'],['Vad var det finaste någon av de andra gjorde ikväll?','Isak tröstade mig utan att filma det. Det har aldrig hänt förut.'],['Du ser oförskämt lugn ut. Vad är hemligheten?','Jag är inte lugn. Jag är i chock över hur bra jag var.']],
 2:[['Jag har hört att skottknappen var försvunnen ett tag. Är den återfunnen?','Det var ett taktiskt beslut. Man springer inte in bollen i mål av misstag.'],[c=>`Du har ${c.ev} poäng under kvällen. Är det kaptenens privilegium att vara bäst?`,'Nej, det är kaptenens plikt. Privilegiet är att få sitta i mitten av soffan.'],['Vad säger kaninerna hemma om din insats ikväll?','De är nöjda. Den ena hade synpunkter på presspelet.'],['Finns det något trummandet har lärt dig om fotboll?','Att den som slår hårdast sällan håller takten. Jag försöker göra båda.'],['När sa du senast förlåt till de andra två?','Jag gjorde ett utkast i höstas. Det ligger hos juristerna.'],['Vem av Isak och Jonatan har överraskat dig mest?','Båda. Den ena positivt. Jag säger inte vilken, då slutar de anstränga sig.']]
};
function interview(m,p,eveningTotals){
 const c=matchCtx(m);c.p=p;c.g=c.s[p][0];c.a=c.s[p][1];c.p2=pts(c.s[p]);c.ev=eveningTotals?pts(eveningTotals[p]):c.p2;
 const r=c.result,zero=c.s.every(v=>pts(v)===0),q2=pick(OLOF_ZERO_Q2);if(zero)c.q2={kind:'solo'};
 // Gjorde ingen poäng passar varken frågor om hur bra han var eller svar om lagets mål.
 const first=pick(zero?ANS1[p][r].filter(x=>!/vi gjorde mål/.test(x)):ANS1[p][r],c),grumpy=p===1&&/materialare|passningar/.test(first); // rollen högst en gång per intervju
 const thirds=zero?OLOF_Q3[p].filter(([q,a])=>typeof q!=='function'&&!/matchens lirare/.test(q)&&!/hur bra jag var/.test(a)):OLOF_Q3[p];
 let last=rnd(thirds);if(grumpy&&last===OLOF_Q3[p][0])last=rnd(thirds);
 const [q3,a3]=last;
 return[
  {who:'olof',text:pick((c.pens?OLOF_PENS:zero?OLOF_ZERO:OLOF_Q1)[r],c)},{who:'player',text:first},
  {who:'olof',text:zero?q2:olofQ2(c)},{who:'player',text:rnd(ansQ2(c))},
  {who:'olof',text:typeof q3==='function'?q3(c):q3},{who:'player',text:a3}
 ];
}

// ---------- Pixel-Kukkasslan: presskonferens före slutspelsmatch (ej final) ----------
// Fråga två: gamla möten med motståndaren, vem som passar vem, eller något helt annat.
const PAST_Q={
 0:[['Tror du att de minns dig?','Jag hoppas det. Annars påminner jag dem. Jag har siffrorna med mig, utskrivna.'],['Vad händer i dig när du ser deras tröjor?','Jag blir artig i ungefär tio sekunder. Sedan blir jag tävlingsmänniska.'],['Vad vet du om dem som ingen annan vet?','Att deras målvakt är rädd för straffar. Det är jag också, men av andra skäl.'],['Vilket minne tar du med dig därifrån?','Att jag var väldigt bra och att det regnade snyggt.']],
 1:[['Tror du att de minns dig?','De minns mustaschen. Ansiktet kommer tillbaka senare, i drömmarna.'],['Vad händer i dig när du ser deras tröjor?','Jag tänker att de borde tvättas i fyrtio, inte sextio. Yrkesskada.'],['Vad vet du om dem som ingen annan vet?','Att de är rädda för höger. Eller vänster. Ett av hållen, och jag kommer springa åt båda.'],['Vilket minne tar du med dig därifrån?','Tystnaden när jag fick bollen. Det var antingen respekt eller en paus i musiken.']],
 2:[['Tror du att de minns dig?','De minns frisyren. Sedan kom resten av mig.'],['Vad händer i dig när du ser deras tröjor?','Pulsen går upp till exakt 120. Det är ett bra tempo.'],['Vad vet du om dem som ingen annan vet?','Jag vet allt. Jag tänker inte säga det här, för de har tv i omklädningsrummet.'],['Vilket minne tar du med dig därifrån?','Att Isak ville ha en gruppbild och att jag sa nej. Han tog den ändå.']]
};
const PAST_ZERO={
 0:[['Vad hände med dig i de matcherna, egentligen?','Jag stod för ljuset den kvällen.'],['Känner du att du har något ogjort där?','Det var en förberedande insats. Uppföljaren blir alltid dyrare och bättre.']],
 1:[['Vad hände med dig i de matcherna, egentligen?','Jag studerade dem. Ingen har studerat ett lag så länge utan att röra bollen.'],['Känner du att du har något ogjort där?','Jag lät de andra få lite uppmärksamhet. Den generositeten tog slut i morse.']],
 2:[['Vad hände med dig i de matcherna, egentligen?','Jag ledde. Det syns inte i protokollet, men det hördes i trapphuset.'],['Känner du att du har något ogjort där?','Jag höll takten. Ikväll tänker jag ta ett solo också.']]
};
const LINK_TO={
 0:[[(o,k)=>`${o} hittade dig ${k} ikväll. Är det vänskap eller taktik?`,()=>'Det är taktik. Och vänskap. Mest taktik.'],[o=>`vad händer om ${o} vaknar på fel sida i morgon och inte vill passa?`,()=>'Jag är låssmed. Jag tar mig in och väcker honom med kaffe.'],[o=>`${o} letar efter dig hela tiden. Vad ger du tillbaka?`,()=>'Bildrättigheterna. Hälften av dem.']],
 1:[[(o,k)=>`${o} hittade dig ${k} ikväll. Är det vänskap eller taktik?`,()=>'Det är kärlek. Men skriv taktik, annars blir det konstig stämning i bilen hem.'],[o=>`vad händer om ${o} vaknar på fel sida i morgon och inte vill passa?`,()=>'Då gör vi som på fritids. Vi sitter i ring tills han har ändrat sig.'],[o=>`${o} letar efter dig hela tiden. Vad ger du tillbaka?`,()=>'Mål. Och en kram som är lite för lång.']],
 2:[[(o,k)=>`${o} hittade dig ${k} ikväll. Är det vänskap eller taktik?`,()=>'Det är organisation. Jag står där jag har sagt att jag ska stå.'],[o=>`vad händer om ${o} vaknar på fel sida i morgon och inte vill passa?`,()=>'Då får han sitta på bänken. Vi har ingen bänk, så han får stå.'],[o=>`${o} letar efter dig hela tiden. Vad ger du tillbaka?`,()=>'En nick. En nick från mig håller i ungefär två veckor.']]
};
const LINK_FROM={
 0:[[(o,k)=>`du serverade ${o} ${k} ikväll. Blir du aldrig sugen på att skjuta själv?`,()=>'Hela tiden. Men någon måste vara den stora människan, och jag anmälde mig själv.'],[o=>`har ${o} sagt tack?`,()=>'Han nickade. Jag har noterat det som ett tal.'],[o=>`om ${o} är stjärnan, vad är då du?`,()=>'Låssmeden. Ingen minns honom, men utan honom står alla kvar i trapphuset.']],
 1:[[(o,k)=>`du serverade ${o} ${k} ikväll. Blir du aldrig sugen på att skjuta själv?`,()=>'Varenda gång. Men jag har börjat bjuda på det. Jag är en bättre människa nu.'],[o=>`har ${o} sagt tack?`,o=>`${o} sa "bra där". Jag har funderat på tonläget sedan dess.`],[o=>`om ${o} är stjärnan, vad är då du?`,()=>'Publikens favorit. Det är en finare titel, fråga vem som helst på Hisingen.']],
 2:[[(o,k)=>`du serverade ${o} ${k} ikväll. Blir du aldrig sugen på att skjuta själv?`,()=>'Bollen går dit kaptenen bestämmer. Ibland bestämmer jag att jag vill vila.'],[o=>`har ${o} sagt tack?`,()=>'Han fick skriva under en kvittens.'],[o=>`om ${o} är stjärnan, vad är då du?`,()=>'Kaptenen. Stjärnor kommer och går.']]
};
const PRESS_MISC={
 0:[['du får hjälpa mig att förstå din kväll. Vad har du sysslat med?','Research. Det syns aldrig på planen, men det är därför planen finns.'],['vem av de andra två är mest nervös just nu?','Jonatan. Han har pratat om vädret i tio minuter, och vi sitter inomhus.'],['vad har ni pratat om i omklädningsrummet?','Slutscenen. Vi är oense om musiken.']],
 1:[['du får hjälpa mig att förstå din kväll. Vad har du sysslat med?','Du ska inte förstå den. Du ska njuta av den.'],['vem av de andra två är mest nervös just nu?','August. Han har trummat på mitt ben sedan vi satte oss.'],['vad har ni pratat om i omklädningsrummet?','Vem som tog min handduk. Utredningen pågår.']],
 2:[['du får hjälpa mig att förstå din kväll. Vad har du sysslat med?','Jag har hållit ihop två vuxna män. Det är ett heltidsjobb, och ingen klappar.'],['vem av de andra två är mest nervös just nu?','Isak. Han har kontrollerat att dörren är låst sju gånger, och han är ändå låssmed.'],['vad har ni pratat om i omklädningsrummet?','Jag pratade. De andra höll med, i olika hög grad.']]
};
const PRESS_Q1={
 0:[['Är du i form, eller är det bara tur?','Formen är historisk. Turen är också bra, men den tar jag inte åt mig av.'],['Vilket har varit ditt svåraste beslut hittills?','Att välja mellan korv och kebab före matchen. Jag tog det internt.'],['Vem tillägnar du kvällen?','Laget, Göteborg och en korv som väntar hemma.'],['Hur skulle du beskriva turneringen med en filmtitel?','"Keps i motvind". Den går upp på bio när Jonatan har godkänt affischen.'],['Vad säger du till den som tycker att det räcker så?','Att man inte lämnar Gamla Ullevi i halvlek, och inte min soffa heller.']],
 1:[['Hur mår kroppen?','Bra. Kroppen är varm, hjärnan är avstängd. Det är så jag är som farligast.'],['Vad har du fått kämpa mest med?','Att vara tyst när de andra gör mål. Jag klarar ungefär en sekund.'],['Vem spelar du för ikväll?','För Hisingen, för barnen på fritids och för den där tjejen i kiosken som sa "lycka till" utan att titta upp.'],['Vad fattas dig just nu?','En boll. Gärna från höger. Gärna från August, med ett litet kort.'],['Vad ser motståndarna när du kommer springande?','Först mustaschen. Sedan skuggan av mustaschen. Sedan ligger bollen i nät.']],
 2:[['Hur är takten i laget?','Rytmen sitter. När den gör det behöver jag bara nicka.'],['Vad är det jobbigaste med att vara kapten så här långt?','Parkeringen.'],['Vilka gör du det här för?','För de två bredvid mig. Titta inte på dem nu, då blir de olidliga.'],['Vad har du ändrat sedan första matchen?','Ingenting. Jag har bara sagt samma sak högre.'],['Sover du gott natten före ett slutspel?','Som en kanin. Alltså med öppna ögon och ett öra uppe.']]
};
const PRESS_Q3={
 0:[['Du ses som lagets politiker. Vem håller du med ikväll, August eller Jonatan?','Jag håller med August. Det gör jag alltid. Nästan.'],['Om det blir straff ikväll, vem i laget orsakar den?','Det finns förmildrande omständigheter redan nu.'],['Vad har du i fickan som de andra inte vet om?','En reservnyckel, ett minneskort och en halv korv. Jag är förberedd på allt.'],['Vad tar du upp på nästa möte med kaptenen?','Snacksen. Sedan min lojalitet, om det finns tid. Det brukar jag se till att det finns.'],['Vad lovar du att göra om ni åker ut?','Tillsätta en utredning. Jag leder den själv, och jag är redan frikänd.'],['Vad beundrar du hos Jonatan, på riktigt?','Att han aldrig tvivlar. Han kan gå in i fel hus och ändå fråga varför ni är där.']],
 1:[['Hur laddar man på Hisingen inför en sån här match?','Man ställer sig på bron, tar vinden rakt i ansiktet och låtsas att det är publiken.'],['Vad äter man inför en sån här match?','Det som finns kvar när Isak har varit i kylen. Alltså senap.'],['Vad säger du till barnen på fritids när de frågar vad du gör på helgerna?','Att jag är proffs. De frågar mig vilken division. Jag säger att rasten är slut.'],['Vad lovar du göra om du avgör matchen?','Jag springer ett ärevarv runt soffan. Tröjan åker av redan vid soffbordet.'],['Vad är du egentligen rädd för ikväll?','Ingenting. Och höga staket.'],['Vad beundrar du hos August, på riktigt?','Hans lugn. Och håret bak. Jag tänker ofta på håret bak.']],
 2:[['Den stora frågan: har du skottknappen med dig ikväll?','Den har jag. Men den används när kaptenen bestämmer.'],['Som kapten, vem i laget skulle du sälja först om du var tvungen?','Isak. Han skulle hålla med om beslutet, och det sparar så mycket tid.'],['Vad gör du de sista fem minuterna före avspark?','Trummar på soffbordet tills någon ber mig sluta. Sedan är vi redo.'],['Vad lovar du laget om ni går vidare?','Beröm. Ett per person, kontant.'],['Vem ringer du först om ni vinner?','Kaninerna. De svarar aldrig, men de förstår.'],['Vad beundrar du hos de andra två, på riktigt?','Isak ger aldrig upp en idé. Jonatan ger aldrig upp en diskussion. Jag är den som ger upp, vid midnatt.']]
};
function pressConf(phase,tourMatches,eveningMatches,past){
 const t=sum(tourMatches),e=sum(eveningMatches),L=linkCounts(eveningMatches),tl=topLink(L);
 const order=[0,1,2].sort(()=>Math.random()-.5);const q=[order[0],order[1],order[Math.random()<.5?0:2]];
 const lines=[];
 const tone=rnd({Sextondelsfinal:['Sextondelsfinal, vi tar det lugnt.','Första slutspelssteget.'],Åttondelsfinal:['Åttondelsfinal nu.','Nu är det slut på gruppspelsmys.'],Kvartsfinal:['Kvartsfinal. Nu börjar det på riktigt.','Åtta lag kvar, och ni är ett av dem.'],Semifinal:['Semifinal. Det här är inget skämt längre.','En match från finalen.']}[phase]||['']);
 // Fråga 1: form
 let p=q[0],v=t.s[p];
 const [formAsk,formAnswer]=rnd(PRESS_Q1[p]),facts=line(v[0],v[1]);
 lines.push({who:'kukkasslan',to:p,text:rnd([(n,f,q)=>`${n}, ${f} så här långt. ${q}`,(n,f,q)=>`${n}, vi börjar med dig. ${q}`,(n,f,q)=>`${n}! ${tone} ${q}`,(n,f,q)=>`${n}, jag läste ${f} på mitt papper och blev nyfiken. ${q}`,(n,f,q)=>`${n}, god kväll. Du ser utvilad ut, så jag går rakt på. ${q}`,(n,f,q)=>`${n}, du sitter närmast kaffet, så du får börja. ${q}`])(N[p],facts,formAsk).replace(/  +/g,' ')});
 lines.push({who:p,text:formAnswer});
 // Fråga 2: assistlänkar
 p=q[1];
 const old=past?.list?.length?past.total[p]:null,n=old&&past.list.length;
 if(old&&Math.random()<.5){
  const [q,a]=rnd(pts(old)?PAST_Q[p]:PAST_ZERO[p]);
  lines.push({who:'kukkasslan',to:p,text:`${N[p]}, ${rnd([o=>`ni har mött ${o} förut. `,o=>`jag har suttit med gamla matcher mot ${o}. `,o=>`${o} väntar, igen. `,o=>`du är ju gammal bekant med ${o}. `])(past.opponent)}${q}`});
  lines.push({who:p,text:a});
 }else if(tl.n>0&&(tl.to===p||tl.from===p)){
  const other=N[tl.to===p?tl.from:tl.to],[q,a]=rnd((tl.to===p?LINK_TO:LINK_FROM)[p]);
  lines.push({who:'kukkasslan',to:p,text:`${N[p]}, ${q(other,word(tl.n)+(tl.n===1?' gång':' gånger'))}`});lines.push({who:p,text:a(other)});
 }else{
  const [q,a]=rnd(PRESS_MISC[p]);
  lines.push({who:'kukkasslan',to:p,text:`${N[p]}, ${q}`});lines.push({who:p,text:a});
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
const cap=s=>!s?'':s[0].toUpperCase()+s.slice(1);
// Marlin 2026-12-27: experterna ska prata, inte läsa upp ett papper. En siffra tas bara upp när den är intressant:
// någon har betydligt mer än de andra, någon står helt utan, eller så är det väldigt jämnt. Annars null.
const STATS=[['mål',v=>v[0],n=>'gjort '+(n===1?'ett':word(n))+' mål'],['assist',v=>v[1],n=>'slagit '+(n===1?'en':word(n))+' assist'],['poäng',pts,n=>'gjort '+word(n)+' poäng']];
function notable(s){
 let best=null;const add=(score,x)=>{if(!best||score>best.score)best={score,...x};};
 for(const [what,f,did] of STATS){
  const o=[0,1,2].map(i=>[i,f(s[i])]).sort((a,b)=>b[1]-a[1]),[[p,a],[q,b],[r,c]]=o,all=a+b+c,base={what,did,p,q,r,a,b,c,n:did(a).replace(/^\S+ /,'')};
  if(a>=3&&a>b+c)add(300+10*a/(b+c+1),{kind:'big',...base});
  else if(a-b>=3&&a>=2*b)add(200+a-b,{kind:'big',...base});
  else if(b>=2&&c===0)add(100+b,{kind:'zero',...base});
  else if(all>=8&&a-c<=1)add(50+all/100,{kind:'even',...base});
 }
 return best;
}
const FIRST={djordjic:'Bojan',niva:'Erik',andersson:'Janne',olsson:'Jonas'};
// Första experten om en siffra som sticker ut. w = "mot Barcelona" eller "i den här turneringen".
// Varje rad har sin egen jämförelse, och flera har ingen siffra alls: samma vändning ska inte komma tillbaka (Marlin 2026-12-27).
const TELL={
 djordjic:{
  big:[(x,w)=>`Alltså, ${N[x.p]}! ${cap(x.n)} ${w}. Hur kan man ens diskutera vem som ska ha bollen?`,(x,w)=>`Jag hade byggt hela finalen runt ${N[x.p]}. Ingen annan har varit i närheten av honom ${w}, sorry killar!`,(x,w)=>`Ge bollen till ${N[x.p]}! Nej men allvarligt, han har ${x.did(x.a)} ${w}. Vad mer behöver ni, ett brev hemifrån?`,(x)=>`Om ${N[x.p]} inte får bollen ikväll går jag hem. Mitt i sändning!`,(x,w)=>`${N[x.p]} tänder ju till ${w}! Man ser det på honom, och man ser det på hur sur ${N[x.q]} blir.`],
  zero:[(x,w)=>`Vad gör ${N[x.r]} då? Hallå? Inga ${x.what} ${w}! Jag älskar killen, men kom igen nu, det är final!`,(x)=>`Jag vill se ${N[x.r]} bli förbannad ikväll. Han har varit alldeles för snäll, och snälla killar får inga statyer.`,(x,w)=>`${N[x.r]} är skyldig oss något. ${w==='i den här turneringen'?'Hela turneringen':'Varje gång de möts'} säger jag att nu kommer det, och så kommer det inte. Ikväll kommer det!`],
  even:[()=>`Vet du vad jag gillar? Ingen av dem gömmer sig. Det är tre killar som vill vara kung, och jag älskar det!`,(x,w)=>`Man kan inte ens reta någon! De ligger ju på samma ${x.what==='poäng'?'poäng':'antal '+x.what} ${w}, nästan på pricken. Vad ska jag göra av min kväll?`,()=>`Fråga dem vem som är bäst, så får du tre svar och ett slagsmål. Så ska det vara inför en final!`]
 },
 niva:{
  big:[(x,w)=>`Jag fastnar för ${N[x.p]}. ${cap(x.n)} ${w}. Någonstans där slutar det vara form och börjar bli en berättelse.`,(x,w)=>`Det är något med ${N[x.p]} ${w}. Jag kan inte bevisa det, men jag har skrivit två sidor om det.`,(x)=>`Om någon om tjugo år frågar vem det här handlade om så kommer svaret att vara ${N[x.p]}. De andra får nöja sig med fotnoterna, och det säger jag som någon som tycker väldigt mycket om fotnoter.`,(x,w)=>`Jag räknade om, för jag trodde inte på det. ${N[x.p]} har ${x.did(x.a)} ${w}, och närmast bakom stannar det på ${word(x.b)}. Det är ett ganska ensamt avstånd.`,(x)=>`${join([N[x.q],N[x.r]])} gör strålande biroller i den här filmen. Men det är ${N[x.p]} som står på affischen, och jag tror att alla tre vet om det.`],
  zero:[(x)=>`Den jag tänker på är ${N[x.r]}. Det är nästan alltid de som ingen frågar om som finalerna till slut handlar om.`,(x,w)=>`${N[x.r]} har en tom sida i sin bok ${w}. Jag är barnsligt förtjust i tomma sidor, för det är där de bästa slutkapitlen får plats.`,(x)=>`Man skulle kunna skriva en vemodig liten novell om ${N[x.r]} just nu. Jag har faktiskt börjat.`],
  even:[()=>`Tänk på hur få band som har hållit ihop med tre sångare. Det är egentligen det vi tittar på här, och det är ganska rörande.`,(x,w)=>`Jag letade efter en huvudperson ${w}, men det finns ingen. Det finns tre. Det är så ovanligt att jag fick gå ut och ta luft.`,()=>`Det här är ett kollektivt verk. Sådana brukar underskattas i sin samtid och hyllas när det är för sent.`]
 },
 andersson:{
  big:[(x)=>`${N[x.p]}. Ge honom bollen. Klart.`,(x,w)=>`Det är ${N[x.p]} som har gjort grovjobbet ${w}. Då frågar man honom hur han vill ha det, och så gör man så.`,(x,w)=>`${N[x.p]} har ${x.did(x.a)} ${w}. Jag hade låtit honom bestämma musiken i bussen också.`,(x)=>`Bra spelare ska man inte prata sönder. ${N[x.p]} är bra. Nästa fråga.`,(x)=>`Jag hade skrivit ett ord på tavlan: ${N[x.p]}. Sedan hade vi ätit.`],
  zero:[(x)=>`${N[x.r]} behöver en kaffe och en klapp på axeln. Inte en panel i kostym som pratar om honom.`,(x)=>`Det lossnar för ${N[x.r]} när det lossnar. Man kan inte beställa det.`,(x)=>`Jag hade startat med ${N[x.r]} ikväll ändå. Han är hungrigast.`],
  even:[()=>`Så ska det se ut. Då har ingen något att vara sur för i bilen hem.`,(x)=>`Alla har bidragit lika mycket. Det är inget att analysera, det är bara att vara glad för.`,()=>`Tre som drar åt samma håll. Då rör sig vagnen.`]
 },
 olsson:{
  big:[(x)=>`Hade jag mött dem ikväll hade jag bara frågat en sak: var är ${N[x.p]}? Honom vill man inte upptäcka för sent.`,(x,w)=>`Ska man vara ärlig är det ${N[x.p]} som gör ont. ${cap(x.n)} ${w}. Som back börjar man må lite illa redan i tunneln.`,(x)=>`Jag är imponerad av ${N[x.p]}, och det säger jag som någon som har haft till yrke att inte tycka om sådana som han.`,(x,w)=>`Att ${N[x.p]} sticker ut ${w} är ju ingen hemlighet. Jag är mer nyfiken på vem som städar efter honom.`,(x)=>`Mot ${N[x.p]} finns det två sätt. Det ena är att vara smart. Det andra ger gult kort. Jag minns inte det första.`],
  zero:[(x)=>`Alla kommer prata om ${N[x.r]} nu. Jag hade varit försiktig. Han kan mycket väl vara den som gör det tråkiga jobbet.`,(x)=>`${N[x.r]} har det lite tungt, men det är inget fel på det. Halva lagsporten går ut på att se nöjd ut när någon annan får applåderna.`,(x,w)=>`Som motståndare hade jag slappnat av när ${N[x.r]} kom, efter det vi har sett ${w}. Det är precis så man blir bortgjord.`],
  even:[()=>`Det värsta en försvarare vet är när hotet kommer från alla håll. Du vet aldrig vem du ska vara elak mot.`,()=>`Jag hade hatat att möta de här. Man ställer sig rätt, är nöjd med sig själv, och så är det fel kille man markerar.`,(x)=>`Ingen av dem sticker iväg, och det är ett gott tecken. Det brukar betyda att någon vågar säga ifrån i soffan.`]
 }
};
// Wenström följer upp, och den andra experten svarar honom.
const ASK={
 big:x=>[`Men är det inte farligt att hänga upp en hel final på ${N[x.p]}?`,`Fast det där har ju motståndarna också upptäckt. Och om de stänger av ${N[x.p]}?`,`Jag provar en obekväm tanke. Har laget blivit för beroende av ${N[x.p]}?`,`Och de andra två, ska de bara stå och titta på när ${N[x.p]} avgör?`],
 zero:x=>[`Är det orättvist att lägga det på ${N[x.r]}, precis före en final?`,`Hur går man in i en final med det i ryggen, som ${N[x.r]}?`,`Om ${N[x.r]} sitter hemma i soffan och hör det här, vad ska han tänka?`],
 even:()=>['Men behöver inte ett lag någon som kliver fram när det gäller?','Är det en styrka eller ett sätt att slippa ta ansvar?','Det låter nästan för fint. Var är haken?']
};
const REPLY={
 djordjic:{big:['Farligt? Ska du förlora, förlora med din bästa spelare på bollen. Allt annat är fegt!','Tre gubbar på honom, och bakom dem är det helt tomt. Tack så mycket, säger jag då!','Alla stora lag är beroende av någon! Det heter att ha en stjärna, Ola.','Ja! Med popcorn! Nej, okej, de får springa också. Lite.'],zero:['Ett mål ikväll så minns ingen någonting annat. Det är därför man spelar final!','Han ska vara förbannad! Inte ledsen, förbannad. Det är en jäkla skillnad.','Han ska stänga av tv:n! Och sedan ska han gå ut och göra så att vi får skämmas.'],even:['Någon måste vilja ha bollen när benen skakar. Det kan man inte rösta om i en gruppchatt!','Snälla, säg inte ansvar, jag får utslag. Gå ut och vinn matchen!','Haken är att alla tre vill ta straffen. Det blir handgemäng, och jag tänker titta.']},
 niva:{big:['De vackraste finalerna har ju ofta en huvudperson. De tragiska också, tyvärr. Fråga en Tottenham-supporter.','Då öppnar sig utrymmet för någon annan, och det är oftast där legenden börjar. Jag ska försöka låta bli att berätta om alla gånger.','Beroende är ett hårt ord. Jag skulle säga hängivenhet, men jag hör själv hur det låter.','Det är en fin roll, att vara den som såg det på närmast håll. Någon måste ju berätta om det efteråt.'],zero:['Kanske lite. Men fotbollen har en förmåga att betala tillbaka sent, och med ränta.','Med en sorts lätthet, tror jag. Den som inte har ett rykte att försvara kan ju faktiskt skapa ett.','Att någon bryr sig så mycket att det blev ett helt inslag. Det är ju också en form av kärlek.'],even:['Jag tänker att det är tvärtom. De som litar på varandra behöver inte bestämma i förväg vem det blir.','Det är en gammal fråga, och jag har ett långt svar. Din blick säger att jag ska spara det, Ola.','Haken är väl att ingen kommer att komma överens om vem statyn ska föreställa.']},
 andersson:{big:['Nej. Är någon bra så använder man honom. Det är inte konstigare än så.','Då får de andra två göra det. Det är ju därför man är tre.','Man är alltid beroende av någon. Så är det i vilket lag som helst.','De ska springa hem. Det är också fotboll.'],zero:['Han vet det själv. Ut och spela.','Man knyter skorna och går ut. Det är nästa match som gäller.','Att tv-program är långa.'],even:['Någon gör det alltid. Det brukar vara den som inte pratade i omklädningsrummet.','Det är en lagsport. Jag vet att det låter tråkigt, men det är ju faktiskt det.','Det finns ingen hake. Ibland är saker bara bra, Ola.']},
 olsson:{big:['Jag köper oron, delvis. Men stänger man en dörr så drar det från en annan. Man blir ganska kall om fötterna som mittback.','Det går att stänga av en spelare. Problemet är att man samtidigt glömmer den som står och ser ofarlig ut.','Lite, kanske. Å andra sidan är jag beroende av kaffe, och jag fungerar utmärkt.','Det är precis vad de ska få motståndarna att tro. Sedan ska en av dem stå helt fri.'],zero:['Lite orättvist, ja. Alla gör inte sitt jobb framför kameran.','Det är ganska mänskligt att känna av det. Fast ibland är det skönt att ingen förväntar sig något.','Att vi inte vet vad vi pratar om. Och det hade han haft delvis rätt i.'],even:['Till slut är det alltid någon som tar det. Oftast den som är för trött för att tänka.','En styrka. Jag hade i alla fall inte sovit gott kvällen innan, som motståndare.','Haken är att de är vänner. Det finns ingen man blir så arg på som en vän som skjuter i stället för att passa.']}
};
// Frågan och svaret står på samma plats i listorna, så att svaret alltid hör till frågan.
const followUp=(x,who)=>rnd(ASK[x.kind](x).map((q,i)=>[{who:'wenstrom',text:q},{who,text:REPLY[who][x.kind][i]}]));
// När ingen spelarsiffra sticker ut pratar de om resultaten i stället: good, bad eller mixed.
const MOOD={
 djordjic:{good:['De äger ju dem! Då går man in med bröstet före och låter dem känna det redan i tunneln.','Självförtroende, Ola! Man ska gå in som om man redan har betalat för pokalen.','Jag hade skickat ett vykort till dem före match. "Vi ses igen." Inget mer.'],bad:['Och? Jag bryr mig inte! Det finns inget skönare än att slå ett lag som tror att de har dig.','Hämnd! Får man säga det i tv? Hämnd!','Då är det dags att någon blir förbannad på riktigt. Jag kan gå ner och hjälpa till.'],mixed:['Den där historien kan ni slänga. Den som är modigast ikväll vinner!','Jag tittar inte bakåt. Jag har ont i nacken, och det är final!','Ingen vet, och det är ju det som är så gött!']},
 niva:{good:['Det finns en trygghet i att ha slagit någon förut. Men också en fälla, för man börjar gärna spela mot minnet i stället för mot laget.','Sådant lämnar ett spår. Jag tror att de känner igen doften av varandra, bildligt talat, hoppas jag.','Det vackra med en god vana är att den känns evig, ända fram till kvällen då den tar slut. Jag säger inte att det är ikväll. Jag bara nämner det.'],bad:['Där har ni ju en spökmotståndare. Alla lag har en. Och ikväll finns chansen att bli av med den för gott.','Jag håller på Tottenham, så jag känner igen den här känslan i hela kroppen. Den går att leva med. Man blir bara lite tystare.','Alla bra berättelser behöver någon som man inte rår på. Fram till sista sidan.'],mixed:['Det är som en långfilm där ingen riktigt vet vem som är hjälten än. Jag tycker om att vi får se slutet ikväll.','Det liknar ett gammalt äktenskap, tycker jag. De har slutat räkna vem som hade rätt.','Man kan läsa det åt vilket håll man vill, och det har jag också gjort. Tre gånger.']},
 andersson:{good:['Då vet de att det går. Mer än så behöver man inte säga i omklädningsrummet.','Gör likadant igen.','Bra. Men poängen från förra gången får man inte ta med sig, det har jag kontrollerat.'],bad:['Det är bara att göra fler mål än dem. Det har fungerat förr, för andra.','Då kan det bara bli bättre. Jag menar det.','Någon gång ska vara den första. Ikväll passar bra.'],mixed:['Ät ordentligt, gå ut och spela. Resten är prat.','Det är elva mot elva, eller vad de nu är i den där soffan.','Jag hade inte tagit upp det alls.']},
 olsson:{good:['Jag hade varit lite vaksam. Det är när man känner sig hemma som man glömmer att låsa dörren.','Man vill ju inte erkänna det som spelare, men det är klart att det är skönare att möta någon man har slagit.','Det andra laget har pratat om det här hela veckan. Det hade jag gjort. Med höjd röst.'],bad:['Sådant sitter i huvudet, det går inte att låtsas annat. Men det kan sitta kvar på ett bra sätt också, som irritation.','Det finns ingen enkel medicin. Man får vinna första duellen och hoppas att resten av kroppen hänger med.','Jag har respekt för det. Men siffror från i höstas har aldrig vunnit en nickduell.'],mixed:['Det är två lag som känner varandra lite för väl. Sådana matcher brukar avgöras av något dumt.','Det betyder att ingen är rädd. Då blir det en riktig match, och någon får ont i smalbenet.','Jag hade kallat det balans. Eller kaos. Det beror på var man står.']}
};
const YES={
 djordjic:['Fråga dem i tunneln! Man ser direkt vem som minns.','För den som förlorade? Varje sekund! Det ligger och kokar.','Nej! Eller jo. Nej! Ställ en lättare fråga.'],niva:['Mer än spelarna vill erkänna, tror jag. Men mindre än vad jag skulle vilja.','För mig, absolut. För dem? De minns nog mest vad de åt efteråt.','Ett lag är ju summan av allt det har varit med om. Och av vad det valt att aldrig prata om igen.'],
 andersson:['Nej.','Inte om man har sovit ordentligt.','Bara om någon tar upp det. Så tack för den.'],olsson:['I tio minuter, ungefär. Sedan har man fullt upp med att andas.','Det beror på om man blev bortgjord. Då minns man skostorleken.','Lite. Man säger att man inte tänker på det, och det säger man rätt ofta.']
};
const BLANK={
 djordjic:['Skönt! Ingen historia, inga ursäkter. Ut och kör över dem!','Vad ska jag med ett arkiv till? De har ju ögon! Titta på dem i tunneln och avgör vem som är rädd.','Första intrycket är allt! Gå ut och var obehaglig från första minuten.'],
 niva:['Ett tomt blad är ju också en sorts historia, det är bara att ingen har skrivit den än. Jag blir lite rörd, faktiskt.','Jag ska erkänna att jag har letat längre än vad som är sunt.','Det är som en första dejt. Alla är artiga, ingen äter räkor, och efteråt minns man bara det som gick fel.'],
 andersson:['Då vet inte de något om killarna heller. Bra.','Man hälsar, och sedan vinner man. Det är inte svårare än så.','Det är skönt. Mindre att läsa.'],
 olsson:['Jag har aldrig sovit bättre för att jag visste mer om en anfallare. Det är nog en fördel.','Då får man lära känna dem på gammalt vis. Med axeln, i första duellen.','Man letar efter den som ser mest nervös ut. Hittar man ingen så är det en själv.']
};
// Gamla möten med finalmotståndaren (Marlin 2026-12-27): Wenström berättar kort, sedan pratar experterna.
function studioPast(past,x1,x2){
 if(!past)return [];
 const opp=past.opponent,n=past.list.length,last=past.list[0],r=past.record,f=past.finals[0],a=FIRST[x1],b=FIRST[x2];
 if(!n)return [{who:'wenstrom',text:rnd([`Babyboys har aldrig mött ${opp}, i alla fall inte så länge någon har antecknat. ${a}, vad gör man då?`,`Vi har letat, men ${opp} finns inte i arkivet. Är det en fördel, ${a}?`,`Isak, Jonatan och August har aldrig mött ${opp}. Hur förbereder man sig på det, ${a}?`,`Trion har aldrig ställts mot ${opp}, och jag fick ett tomt kuvert från arkivet. ${a}, blir du orolig?`])},{who:x1,text:rnd(BLANK[x1])},
  ...(f&&f.our!==f.opp?[{who:'wenstrom',text:rnd(f.our>f.opp?[`Finalvana har de i alla fall. Mot ${f.rival||'det förra laget'} gick det vägen. Sitter det kvar i kroppen, ${b}?`,`Den förra finalen vann de. Är det en tillgång eller en tröstfilt, ${b}?`,`${b}, de lyfte pokalen senast. Hur mycket är det värt ikväll?`]:[`Den förra finalen slutade i tårar mot ${f.rival||'ett bättre lag'}. Var har man det ikväll, ${b}?`,`${b}, senast de stod här förlorade de. Går det att lägga ifrån sig?`])},{who:x2,text:rnd(MOOD[x2][f.our>f.opp?'good':'bad'])}]:[])];
 const pens=last.our===last.opp&&last.pens,won=last.our>last.opp||pens==='win',lost=last.our<last.opp||pens==='loss',where=PHASE[last.phase]?'i '+PHASE[last.phase]:'när de möttes',score=lost?`${last.opp}–${last.our}`:`${last.our}–${last.opp}`,ended=(won?'vinst':lost?'förlust':'kryss')+(pens?' på straffar':''),W=word(n);
 const story=n===1?rnd([`Babyboys har mött ${opp} en gång förut, ${where} den ${DATE(last.date)}. Det blev ${ended}, ${score}.`,`Den ${DATE(last.date)} stod de mot ${opp} ${where}. ${cap(ended)} med ${score}, och sedan dess har de inte setts.`,`Det finns ett enda gammalt möte att luta sig mot. ${score} mot ${opp}, ${where}, och ${won?'pokalminen var på plats':lost?'det var väldigt tyst på vägen hem':'ingen blev riktigt glad'}.`,`De har träffats förut. ${cap(where)} den ${DATE(last.date)} slutade det ${score}, och ${won?`${opp} lär minnas det`:lost?'det är inget Babyboys har på väggen':'båda sa att de borde ha vunnit'}.`])
  :rnd(r.win===n?[`${cap(W)} matcher mot ${opp}, och Babyboys har vunnit varenda en.`,`${opp} har försökt ${W} gånger. Det har aldrig lyckats.`]:r.loss===n?[`${cap(W)} försök mot ${opp}, noll framgång. Det är ingen rolig läsning.`,`${opp} har vunnit varje gång. Jag säger det rakt ut, så är det gjort.`]:!r.loss?[`Babyboys har faktiskt aldrig förlorat mot ${opp}, trots att de har setts ${W} gånger.`,`${cap(W)} möten, och ${opp} väntar fortfarande på sin första seger.`,`Obesegrade mot ${opp}. Det är inte många lag man kan säga det om.`]:!r.win?[`Det här är ett lag som Babyboys aldrig har lyckats slå, trots ${W} försök.`,`${opp} har blivit något av ett spöke. ${cap(W)} möten utan en enda seger.`]:[`Babyboys och ${opp} har setts ${W} gånger, och det har gått lite upp och ner.`,`Man kan kalla ${opp} för en gammal bekant. Ibland har det varit trevligt, ibland inte alls.`])
  +' '+rnd([`Senast ${where} slutade det ${score}${lost?' åt fel håll':''}.`,`Det färskaste minnet är ${where}: ${ended}, ${score}.`,`${cap(where)} den ${DATE(last.date)} blev det ${ended}.`,'']);
 const x=notable(past.total),mood=!r.loss&&r.win?'good':!r.win&&r.loss?'bad':'mixed';
 const out=[{who:'wenstrom',text:(story.trim()+' '+rnd([`${a}, vad tänker du?`,`Vad tar du med dig av det, ${a}?`,`Hur läser du det, ${a}?`,`${a}, du ser ut att vilja säga något.`,`Du skakar på huvudet, ${a}?`])).trim()}];
 if(x)out.push({who:x1,text:rnd(TELL[x1][x.kind])(x,'mot '+opp)},...followUp(x,x2));
 else out.push({who:x1,text:rnd(MOOD[x1][mood])},{who:'wenstrom',text:rnd([`${b}, spelar gamla möten någon roll en kväll som den här?`,`Tänker spelarna ens på sådant, ${b}?`,`Minns kroppen en sådan match, ${b}?`,`Är det här bara något vi i studion bryr oss om, ${b}?`])},{who:x2,text:rnd(YES[x2])});
 return out;
}
// Turneringen hittills. Bara det som sticker ut, annars pratar de om känslan.
function studioForm(t,tl,x){
 const s=notable(t.s),a=FIRST[x],k=[...(s?['stat','stat']:[]),...(tl.n>=4?['pair']:[]),'feel'],kind=k[Math.floor(Math.random()*k.length)];
 const ask=rnd({stat:[`Och den här turneringen då, ${a}? Vad har du sett?`,`${a}, du har följt varje match hit. Vem har du tittat mest på?`,`Om vi lämnar historien, ${a}. Hur ser de ut just nu?`,`Vad har överraskat dig på vägen hit, ${a}?`],
  pair:[`${a}, har du lagt märke till hur ofta ${N[tl.from]} hittar ${N[tl.to]}?`,`Vi måste prata om ${N[tl.from]} och ${N[tl.to]}. Vad är det med de två, ${a}?`,`${N[tl.from]} till ${N[tl.to]}, gång på gång. Är det inövat, ${a}?`],
  feel:[`Vilka är de här tre just ikväll, ${a}?`,`${a}, du såg dem komma in i arenan. Hur kändes det?`,`Glöm papperen, ${a}. Vad säger magen?`,`Hur mår ett lag en timme före en final, ${a}?`]}[kind]);
 return[{who:'wenstrom',text:ask},{who:x,text:kind==='stat'?rnd(TELL[x][s.kind])(s,'i den här turneringen'):kind==='pair'?rnd(PAIR[x])(N[tl.from],N[tl.to]):rnd(FEEL[x])}];
}
const PAIR={
 djordjic:[(a,b)=>`Det är ju kärlek! ${a} letar efter ${b} hela tiden. Sånt kan man inte träna in, det bara finns där.`,(a,b)=>`Skaffa ett rum! Nej men det är vackert. ${b} behöver bara höja ett ögonbryn så kommer bollen.`],
 niva:[(a,b)=>`Jag har tänkt mycket på det. ${a} spelar bollen dit ${b} ska vara, inte dit han är. Det är ganska vackert, och lite obehagligt.`,(a,b)=>`De har ett språk som ingen annan i rummet talar. Den tredje i laget sitter bredvid och nickar artigt.`],
 andersson:[(a,b)=>`${a} passar, ${b} skjuter. Ändra inget. Rör det inte ens.`,()=>`Det fungerar. Då ska man inte fråga varför.`],
 olsson:[(a,b)=>`Hade jag varit back hade jag struntat i ${b} och ställt mig i vägen för ${a}. Det är där det börjar.`,(a,b)=>`Alla kommer ihåg ${b} efteråt. Jag hade bjudit ${a} på middag.`]
};
const FEEL={
 djordjic:['De är hungriga! Man ser det på hur de går. Och på att ingen av dem har bytt tröja sedan i morse.','Jag såg tre killar som inte hälsade på någon. Älskar det! Var otrevliga, vinn, hälsa sen.','Magen säger vinst. Magen säger också att jag borde ha ätit lunch, men mest vinst.'],
 niva:['Tre vänner som har hållit på så länge att de inte längre vet vem som började. Det är en underskattad form av storhet.','Det låg en sorts högtid över dem. Eller så var det någon som hade glömt att tvätta matchtröjan. Det var i alla fall något i luften.','Jag blir sentimental av den där timmen före. Allt är fortfarande möjligt, och ingen har hunnit skylla på någon.'],
 andersson:['Tre killar som vill vinna. Och äta efteråt. Det är en bra grund.','De såg hela och rena ut. Det räcker långt.','Någon är nervös, någon är tyst och någon är på toaletten. Det är som det ska.'],
 olsson:['Jag tycker de ser lugna ut. Antingen är de trygga eller så har de inte förstått att det är final. Båda brukar fungera.','Man känner sina egna händer, plötsligt. Man undrar vad de är till för. Det går över.','Ingen av dem tittade i golvet. Det är ett bra tecken, om inte golvet har något fel.']
};
// Sidospår: något annat än statistiken. Ett per studio, ibland i stället för experternas vanliga gnabb.
const SIDE=[
 ['Vi får uppgifter om att August har trummat på bussen hela vägen hit. Är det ledarskap?',{djordjic:'Det är energi! Jag hade hellre haft trummor än en sån där peppspellista med pianomusik.',niva:'Det finns en lång tradition av rytm och fotboll. Den brukar sluta med att någon tar ifrån kaptenen pinnarna.',andersson:'Jag hade låtit honom trumma. Då vet man var han är.',olsson:'Som försvarare gillar jag folk som håller takten. Det är solona som oroar mig.'}],
 ['Isak lär ha med sig en egen filmkamera till finalen. Behövs den?',{djordjic:'Ja! Någon måste filma när han gör det avgörande målet och låtsas bli förvånad.',niva:'Det är källmaterial. Om femtio år kommer någon att tacka honom.',andersson:'Bara han lägger den på bänken när de har hörna emot sig.',olsson:'Som försvarare gillade jag aldrig repriser. De tog alltid fram min sämsta sida, och den är stor.'}],
 ['Jonatan kom till finalen i Häcken-halsduk, trots att det är ett helt annat lag som spelar. Rätt uppladdning?',{djordjic:'Jag älskar det! Han vet vem han är. Han vet inte vilken match det är, men han vet vem han är.',niva:'Halsduken är ju en berättelse i sig. Fel berättelse, men en berättelse.',andersson:'Den får han hänga på kroken. Sedan är det nästa match som gäller.',olsson:'Det är ganska mänskligt, egentligen. Man tar med sig något hemifrån när man är nervös.'}],
 ['Vi måste tala om håret. En hockeyfrilla, en keps och en mustasch. Vad säger det om laget?',{djordjic:'Att de har personlighet! Hellre det än tre likadana killar med samma frisör.',niva:'Det är tre helt olika decennier på samma soffa. Kulturhistoriskt är det ovärderligt.',andersson:'Att ingen hemma har sagt ifrån.',olsson:'Hockeyfrillan är en lagfrisyr. Affär fram, försvarslinje bak.'}],
 ['Vad säger man till tre bästa vänner som ska spela final ihop och som inte har pratat med varandra sedan lunch?',{djordjic:'Säg förlåt efteråt! Nu är det final. Bråka med bollen!',niva:'Tystnaden före en final är ofta det vackraste samtalet ett lag har.',andersson:'Maten är serverad. Det har löst det mesta jag har varit med om.',olsson:'Ingenting. Man behöver inte vara sams för att stå rätt. Det räcker att vara överens om offside.'}],
 ['Champagnen är alkoholfri och redan lagd på kylning. Är det att utmana ödet?',{djordjic:'Nej, det är vinnarmentalitet! Fast alkoholfri… okej, vi tar en sak i taget.',niva:'Ödet har en tendens att läsa etiketten. Men jag är supporter till ett lag som knappt behövt en korkskruv.',andersson:'Ställ in den bakom mjölken och säg inget till någon.',olsson:'Jag köper delar av det. Kylen är okej. Att redan ha glasen framme är oprofessionellt.'}]
];
function studio(experts,tourMatches,team,past){
 const t=sum(tourMatches),tl=topLink(linkCounts(tourMatches));
 const tg=topBy(t.s,v=>v[0]),ta=topBy(t.s,v=>v[1]),us=team||'Babyboys';
 const [x1,x2]=experts,where=past?' mot '+past.opponent:'';
 const a=FIRST[x1],b=FIRST[x2],lines=[{who:'wenstrom',text:rnd([`God kväll och välkommen till finalstudion. ${us}${where}, och jag har ${a} och ${b} med mig. Ingen av dem har suttit still sedan sminket.`,`Finalkväll. ${us}${where}. Man skulle kunna tro att det bara är en match, men då har man inte träffat de här tre.`,`Tre män, en soffa och en pokal som ingen har dammat av. Ikväll avgörs det${where}.`,`Man säger att finaler inte ska spelas utan vinnas. Ikväll försöker ${us} göra båda${where}.`,`Kostymen är struken, kaffet är urdrucket, och ${a} och ${b} har redan börjat käbbla. Då kan vi börja.`,`Det finns kvällar som man glömmer. Det här blir inte en av dem. Välkommen, ${a}. Välkommen, ${b}.`,`Jag har lovat producenten att vi ska hålla tiden. ${b} skrattar redan. Välkommen till final${where}.`,`${us} är i final. Smaka på den meningen en stund, medan ${a} rättar till slipsen.`])}];
 const pair=[x1,x2].sort().join('+');
 const banter=rnd({
  'andersson+djordjic':[[{who:'djordjic',text:'Janne, du går väl inte härifrån nu bara för att jag har rätt?'},{who:'andersson',text:'Inte ikväll, Bojan. Jag har ställt bilen långt bort.'}],[{who:'djordjic',text:'Janne, säg något djärvt för en gångs skull!'},{who:'andersson',text:'Jag tog två bullar i pausen.'}],[{who:'andersson',text:'Du kan prata lite lugnare, Bojan. Vi sitter bredvid varandra.'},{who:'djordjic',text:'Det här ÄR lugnt! Du skulle höra mig i bilen!'}]],
  'djordjic+niva':[[{who:'djordjic',text:'Erik, vi behöver inte gå tillbaka till 1800-talet. Det är en final vi pratar om!'},{who:'niva',text:'Jag hade tänkt börja på 1970-talet, men jag kan hoppa fram lite.'}],[{who:'niva',text:'Bojan, får jag säga en sak utan att du suckar?'},{who:'djordjic',text:'Hur lång är den? Ge mig en siffra. I minuter!'}],[{who:'djordjic',text:'Erik, har du någonsin bara hejat? Rakt upp och ner?'},{who:'niva',text:'En gång. Jag skrev en krönika om det.'}]],
  'djordjic+olsson':[[{who:'djordjic',text:'Jonas, du har ägnat en karriär åt att förstöra livet för sådana som mig.'},{who:'olsson',text:'Och jag ångrar ingenting.'}],[{who:'olsson',text:'Bojan, du vet att det finns en egen planhalva också?'},{who:'djordjic',text:'Jag har hört talas om den. Lät deppigt.'}],[{who:'djordjic',text:'Erkänn nu, Jonas. Du hade sparkat på alla tre.'},{who:'olsson',text:'Inte sparkat. Hälsat. Med eftertryck.'}]],
  'andersson+niva':[[{who:'niva',text:'Janne, jag misstänker att du vill sammanfatta det jag nyss sa på en rad.'},{who:'andersson',text:'Gör fler mål än motståndarna.'}],[{who:'andersson',text:'Hur många sidor har du med dig ikväll, Erik?'},{who:'niva',text:'Bara fjorton. Jag lät bilagorna ligga kvar hemma.'}],[{who:'niva',text:'Det finns en poesi i det här som jag tror att även du känner, Janne.'},{who:'andersson',text:'Jag känner att det drar från dörren.'}]],
  'andersson+olsson':[[{who:'olsson',text:'Där är Janne och jag överens. Det är nästan lite oroande.'},{who:'andersson',text:'Man vänjer sig.'}],[{who:'andersson',text:'Du hade fått spela hos mig, Jonas.'},{who:'olsson',text:'Tack, Janne. Du sa det väldigt tyst, men jag tar det.'}],[{who:'olsson',text:'Janne, hur länge håller ett bra peptalk?'},{who:'andersson',text:'Till första inkastet.'}]],
  'niva+olsson':[[{who:'olsson',text:'Erik, man kan inte vinna en final på historia.'},{who:'niva',text:'Nej, men man kan förlora den på att glömma den.'}],[{who:'niva',text:'Jonas, vad tänker en mittback på under nationalsången?'},{who:'olsson',text:'Om man låste bilen.'}],[{who:'olsson',text:'Du gör det här väldigt vackert, Erik. Jag minns det mest som lera.'},{who:'niva',text:'Lera är underskattat. Jag har ett helt kapitel om lera.'}]]
 }[pair]);
 // Blocken byter plats, så att inslaget inte alltid är upplagt likadant.
 const meet=studioPast(past,x1,x2),form=studioForm(t,tl,x2),[ask,replies]=rnd(SIDE),first=rnd([x1,x2]);
 const side=[{who:'wenstrom',text:ask},{who:first,text:replies[first]}],order=Math.floor(Math.random()*3);
 const before=order===0?form.at(-1):order===1?meet.at(-1)||form.at(-1):lines[0];
 const talk=Math.random()<.6&&before.who!==banter[0].who?banter:side;
 lines.push(...[[meet,form,talk],[form,meet,talk],[talk,meet,form]][order].flat());
 lines.push({who:'wenstrom',text:rnd(['Vi närmar oss avspark. Jag vill ha ett namn från er båda.','Ett namn var. Vem blir hjälten?','Inga utläggningar nu. Vem kliver fram ikväll?',`Då är det dags att lova något man får äta upp. ${a} först. Vem avgör?`,'Vem står med bucklan över huvudet när vi hörs igen?','Jag tar fram pennan nu. Vem skriver jag upp?'])});
 const pickName={
  djordjic:()=>pick([g=>`${g}. Han är hetast just nu, och man går på det som är hett!`,g=>`${g}! Och om jag har fel får ni ringa mig. Jag svarar inte, men ni får ringa.`,g=>`Det finns bara ett svar. ${g}. Skriv det med stora bokstäver.`,g=>`${g}. Och nej, jag tänker inte förklara. Vänta bara.`,g=>`Ta fram bläcket: ${g}! I sista minuten, dessutom.`],N[tg.who[0]]),
  niva:()=>pick([u=>`Jag säger ${u}. Finaler älskar en upprättelse.`,u=>`${u}. Jag har inget belägg för det, bara en känsla, och det är nästan pinsamt att säga i den här kostymen.`,u=>`Hjärtat säger ${u}, och jag har lärt mig att inte lyssna på hjärtat. Men ändå. ${u}.`,u=>`Den här rollen är skriven för ${u}. Det är bara han själv som inte har läst manuset.`,u=>`${u}, för att det vore den vackraste rubriken i morgon.`],N[[0,1,2].sort((i,j)=>pts(t.s[i])-pts(t.s[j]))[0]]),
  andersson:()=>rnd(['Alla tre. Det är ingen som vinner en fotbollsmatch själv.','Jag tar alla tre. Du får sura om du vill, Ola.','Laget.','Den som vill mest. Och det är tre stycken.','Jag tippar inte. Men alla tre, om jag måste.']),
  olsson:()=>pick([a=>`${a}. Den som serverar avgör oftare än man tror.`,a=>`${a}. Och han kommer inte få beröm för det förrän på måndag.`,a=>`Jag tror på ${a}, med något som ser enkelt ut och inte är det.`,a=>`${a}. Han kommer säga att det var tur. Tro honom inte.`,a=>`Lågoddsaren är någon annan, men jag går på ${a}. Det är sådana man glömmer att markera.`],N[ta.who[0]])
 };
 lines.push({who:x1,text:pickName[x1]()});lines.push({who:x2,text:pickName[x2]()});
 lines.push({who:'wenstrom',text:rnd(['Där har vi det. Vi lämnar över till finalen.','Det är noterat, och det kommer användas mot er efteråt. Över till finalen.','Då säger vi inget mer. Nu är det deras tur. Varsågoda, finalen.','Vi ses på andra sidan, med facit i hand. Här är finalen.','Någon i den här studion kommer att få be om ursäkt om en stund. Först finalen.','Sätt er tillrätta. Nu kör vi finalen.'])});
 return lines;
}

// Poddens sista fråga och svaren på den.
const POD_LAST=[
 [m=>`Sista frågan: vad vill du säga till ${m} inför nästa turnering?`,{0:['Att vi tar det internt. Och att jag har full förståelse, utom när det gäller mig.'],1:['Att jag tycker om honom. Säg inte att jag sa det. Vänta, spelar ni in?','Att han gärna får passa mig lite oftare. Sedan är vi sams igen.'],2:['Att han är bra. Skriftligt, med två vittnen.']}],
 [m=>`Om du fick byta ut ${m} mot en valfri spelare, vem skulle det bli?`,{0:['Ingen. Jag har fullt förtroende för laget. Nästan.'],1:['Vem som helst i Häcken. Till och med vaktmästaren. Särskilt vaktmästaren.'],2:['Det är inte en demokrati. Men han får vara kvar. Tills vidare.']}],
 [m=>`Du får välja: en vecka i stuga med ${m}, eller aldrig mer spela FIFA?`,{0:['Stugan. Jag fixar låset, korven och schemat. Efter två dagar hatar ni mig, men allt fungerar.'],1:['Stugan! Vi grillar, jag väljer musiken, och på tisdag är någon av oss försvunnen.'],2:['Stugan, om jag får egen ingång och trumsetet får plats.']}],
 [()=>'Vad är det första du gör i morgon bitti?',{0:['Kollar statistiken. Sedan kollar jag den igen, fast i lurar med dramatisk musik.'],1:['Tittar på mina egna mål i sängen. Frukosten får vänta, publiken vill ha mer.'],2:['Informerar kaninerna. De har rätt att få veta först.']}],
 [m=>`Ärligt nu, vad är ${m} bättre på än du?`,{0:['Att inte tänka på vinklar. Jag avundas det. Det ser vilsamt ut.'],1:['Att vara tyst. Jag har provat. Det var de värsta elva sekunderna i mitt liv.'],2:['Jag återkommer. Det behöver utredas. Det blir en kort utredning.']}],
 [()=>'Vad ska det stå på statyn när ni får en?',{0:['"Siffrorna ljuger inte." Och under, i mindre text: det fanns förmildrande omständigheter.'],1:['"Han bad om bollen." I guld. Med utsträckta armar, så att duvorna får plats.'],2:['Bara "Kaptenen". De andra kan få stå på en skylt bredvid, om det finns budget.']}]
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
// Marlin 2026-12-27: värdarna ska gå att skilja åt. Därför har varje värd egna repliker i varje del av avsnittet,
// skrivna ur hans egen värld: Svanemar AIK/Napoli och stora ord, Arnesson Djurgården och känslor, Spångberg AIK och principer,
// Thapper ståuppkomikern från Östergötland med IFK Norrköping, Hanäs Göteborg och Blåvitt.
// d: team, type, won, gw/nG (skyttekung), aw/nA (assist), bw/nP (turneringens spelare), many (delad skyttekung), s (en skytt), w, l.
const HOST={
 svanemar:{
  open:{won:[d=>`Mamma mia, vilken kväll! Välkomna till Curva Babyboys. ${d.team} har vunnit ${d.type}, och jag har vrålat så högt att grannen vet precis hur det gick.`,d=>`Välkomna till Curva Babyboys! Neapel hade sin fest 2023. Nu är det vår tur, för ${d.type} är hemma med ${d.team}!`,d=>`Stoppa pressarna! ${d.team} vann ${d.type}! Det här är Curva Babyboys, och vad är det vi har bevittnat?`],
   lost:[d=>`Välkomna till Curva Babyboys. ${d.team} är ute ur ${d.type}, och vi måste sätta det här i perspektiv. Det är den största tragedin i fotbollshistorien.`,d=>`Curva Babyboys, god kväll. Jag hade skrivit ett segertal på italienska. Nu får jag läsa det för mig själv, för ${d.team} föll.`,d=>`Det är tyst i studion. ${d.team} åkte ut ur ${d.type}. Välkomna till Curva Babyboys, nu måste vi faktiskt prata om det här.`]},
  goals:[d=>`Skytteligan! ${d.gw}, ${d.nG}! Någon måste ringa Neapel och säga att vi har hittat en ny Maradona.`,d=>`${d.gw} gjorde flest mål, ${d.nG}. Grande! Den siffran ska sjungas, inte läsas.`],
  assists:[d=>`Flest assist: ${d.aw}, ${d.nA}. Sådana passningar får vuxna män i Neapel att kyssa tv:n.`,d=>`Och assistkungen är ${d.aw} med ${d.nA}. Bellissimo! Ge någon en väggmålning.`],
  best:[d=>`Då så, res er upp i stugorna! Turneringens spelare är ${d.bw}, med ${d.nP}! Grande, grande, grande!`,d=>`Turneringens spelare: ${d.bw}, ${d.nP}. Det är bara att kapitulera.`,d=>`Jag har väntat på det här sedan avspark. Turneringens spelare heter ${d.bw}! ${cap(d.nP)}, och jag får gåshud.`],
  form:[f=>`Vi måste prata om ${f.n}! Från ${f.from} till ${f.to} procent av ${f.what} sedan ${f.cup}. Det är en renässans, och jag använder inte det ordet lättvindigt. Jo, det gör jag.`],
  take:{won:['Jag vill ändå slå ett slag för att det här är den största idrottsprestationen i ett vardagsrum någonsin.','Forza Babyboys! Jag har redan beställt väggmålningen.'],lost:['Jag har sett Napoli tappa ligatitlar på hotellrum. Det här gjorde ondare.','Det var inte ett uttåg, det var en opera. Alla dog i sista akten.']},
  ring:[n=>`Nu ringer vi ${n}! Direktsänt, precis som i de stora tv-husen, fast med sämre täckning.`,n=>`Mina damer och herrar, på linjen: ${n}. Förhoppningsvis. Det ringer.`],
  hi:{won:[n=>`${n}, mästare! Beskriv känslan, och snåla inte med orden!`,n=>`${n}! Hela Neapel undrar: hur firar du?`],lost:[n=>`${n}, min vän. Hur lever man vidare efter det här?`,n=>`${n}. Italienarna har ett ord för det här, men jag får inte säga det i sändning. Hur mår du?`]},
  fedBy:[m=>`${m} serverade dig som en kypare i Neapel. Fick han någon dricks?`,m=>`Har du tackat ${m}? På knä, helst?`],
  fedTo:[m=>`Du dukade upp för ${m} hela turneringen. Vem är det egentligen som är stjärnan?`],
  none:['Inte en enda assist åt något håll! Pratar ni ens med varandra?','Tre man i samma lag, och du passade aldrig någon! Är det vendetta? Talar ni med varandra?'],
  bye:[n=>`Grazie, ${n}! Du får komma tillbaka när du vill. Ta hand om dig!`,n=>`Tack för att du tog samtalet, ${n}. Det är alltid en ära. Ciao!`],
  after:['Vilken karaktär! Sådana görs det inte många av, och det är nog lika bra.','Jag hade kunnat lyssna på honom i nittio minuter plus tillägg.'],
  sign:['Det var allt från Curva Babyboys. Tack för att ni har lyssnat, tack till er i studion, och vi hörs efter nästa turnering. Forza Babyboys!','Där blåser vi av. Tusen tack för att ni har lyssnat på Curva Babyboys. Vi är tillbaka efter nästa turnering, med ännu mindre självkontroll. Ciao!','Klockan är mycket och jag måste sova, fast jag kommer inte kunna. Tack för att ni har lyssnat på Curva Babyboys! Vi ses efter nästa turnering. Ciao, ciao!']
 },
 arnesson:{
  open:{won:[d=>`Välkomna till Curva Babyboys! ${d.team} har vunnit ${d.type}, och jag är så jävla lycklig att jag nästan hade kramat en AIK:are.`,d=>`Curva Babyboys, hej och välkomna! ${d.type} är vår, med ${d.team}. Jag har stått upp och sjungit i en timme, ensam i ett kök.`],
   lost:[d=>`Välkomna till Curva Babyboys. ${d.team} är ute ur ${d.type}. Fullständigt haveri. Jag älskar dem fortfarande, och det är det värsta.`,d=>`Hej och välkomna till Curva Babyboys. Som djurgårdare trodde jag att jag var härdad. Sedan åkte ${d.team} ut.`]},
  goals:[d=>`${d.gw} gjorde flest mål, ${d.nG}. Jag vill ha namnet på en halsduk, i blårandigt.`,d=>`Flest mål: ${d.gw}, ${d.nG}. Så jävla vackert. Någon får hålla i mig.`],
  assists:[d=>`Flest assist har ${d.aw}, ${d.nA}. Det är kärlek till laget, det där. Otroligt fint.`,d=>`Och ${d.aw} toppar assistligan med ${d.nA}. Sådana spelare får en egen ramsa på min läktare.`],
  best:[d=>`Turneringens spelare är ${d.bw}, ${d.nP}! Jag gråter inte, det är pyroröken.`,d=>`Och turneringens spelare: ${d.bw}, med ${d.nP}. Den nordiska besten, fast i mjukisbyxor.`],
  form:[f=>`Har ni sett ${f.n}? I ${f.cup} stod han för ${f.from} procent av ${f.what}. Nu är det ${f.to} procent. Jag trodde aldrig på honom, och jag har trott på honom hela tiden.`],
  take:{won:['Jag går från "sparka alla" till "staty åt alla" på en kväll. Det kallas att vara supporter.','Det här är hjärta. Det går inte att köpa, även om Hammarby säkert har frågat vad det kostar.'],lost:['Jag vill aldrig mer se fotboll. När är nästa match?','I går var de bäst i världen. I dag vill jag sälja allihop, inklusive soffan.']},
  ring:[n=>`Vi ringer ${n}. Jag är nervös, det är som derbydag.`,n=>`Får jag ringa ${n}? Jag lovar att inte bli känslosam. Det går fram.`],
  hi:{won:[n=>`${n}! Jag är så jävla stolt över dig. Hur känns det?`,n=>`${n}, grattis från hela läktaren. Hur ser firandet ut?`],lost:[n=>`${n}. Först och främst, vi älskar dig. Hur mår du?`,n=>`${n}, jag har bara suttit och stirrat i väggen. Vad gör du?`]},
  fedBy:[m=>`Det du och ${m} har är ju fint på riktigt. Har du sagt det till honom?`,m=>`${m} passade och passade till dig. Hur visar man tacksamhet för något sådant?`],
  fedTo:[m=>`Du ger allt för ${m}, och han får rubrikerna. Vem är stjärnan, egentligen?`],
  none:['Jag blir orolig i hjärtat här. Ni passade ju aldrig till varandra. Hur är det med vänskapen, pratar ni?','Ingen fick en passning av någon. Det gör ont i mig. Säg att ni fortfarande umgås?'],
  bye:[n=>`Tack snälla ${n}, du är bäst. Eller näst bäst, beroende på vilken av de andra vi ringer nästa gång. Hejdå!`,n=>`Stor kram, ${n}. Tack för att du ville vara med. Vi hörs!`],
  after:['Jag blir varm av honom. Det är sådant här man åker på bortamatch för.','Han låter tuff, men det där var en kille som behöver en kram.'],
  sign:['Det var allt för den här gången. Tack för att ni har lyssnat på Curva Babyboys. Krama någon i samma halsduk, så hörs vi efter nästa turnering. Hejdå!','Tack till er som lyssnar, ni är det finaste vi har. Curva Babyboys är tillbaka efter nästa turnering. Hej då, och ta hand om varandra!']
 },
 spangberg:{
  open:{won:[d=>`Välkomna till Curva Babyboys. ${d.team} har vunnit ${d.type}. Jag är glad, men jag har fyra invändningar, och vi tar dem i ordning.`,d=>`Det här är Curva Babyboys. ${d.type} är vunnen med ${d.team}. Så jävla fint. Nu ska vi reda ut varför, för "de var bra" är ingen analys.`],
   lost:[d=>`Välkomna till Curva Babyboys. ${d.team} åkte ut ur ${d.type}. Jag är inte arg över förlusten, jag är arg över attityden till förlusten.`,d=>`Curva Babyboys. ${d.team} är ute ur ${d.type}, och det finns en större problematik här. Ni kan sätta er, det här tar en stund.`]},
  goals:[d=>`Flest mål: ${d.gw}, ${d.nG}. Bra. Men vad skickar det för signaler till de andra?`,d=>`${d.gw} vann skytteligan med ${d.nG}. Jag vill ändå att vi diskuterar hur målen firades. Det är en fråga om värdegrund.`],
  assists:[d=>`Flest assist har ${d.aw}, ${d.nA}. DÄR har ni lagets själ. Mentalità!`,d=>`Assistligan toppas av ${d.aw}, ${d.nA}. Den som passar har förstått vad en förening är.`],
  best:[d=>`Turneringens spelare är ${d.bw}, ${d.nP}. Jag har granskat underlaget två gånger, och jag har inget att anmärka på. Det stör mig.`,d=>`Turneringens spelare: ${d.bw}, med ${d.nP}. Beslutet är fattat i demokratisk ordning, alltså av mig.`],
  form:[f=>`Ingen pratar om det här, så då får jag göra det. ${f.n} har gått från ${f.from} till ${f.to} procent av ${f.what} sedan ${f.cup}. Fråga er inte vad som har hänt. Fråga er varför.`],
  take:{won:['Det här var ett kollektiv. Jag är nästan nöjd, och jag vet inte vad jag ska göra av känslan.','De firade innan slutsignalen. Det är en liten sak, och precis så börjar alla stora kriser.'],lost:['Jag kräver ett extra årsmöte. Ikväll. Någon får ta med fika.','Någon måste faktiskt ta ansvar. Och nej, man kan inte skylla på EA Sports.']},
  ring:[n=>`Nu ringer vi ${n}. Han ska få svara på kritiken. Och på berömmet, om vi hinner.`,n=>`Jag vill höra det från ${n} själv. Allt annat är andrahandskällor. Ring.`],
  hi:{won:[n=>`${n}, grattis. Jag har en fråga i tre delar, men vi börjar enkelt: hur firar du?`,n=>`${n}. Du vann. Har du hunnit reflektera över det, eller har du bara varit glad?`],lost:[n=>`${n}, jag vill inte ha några floskler nu. Hur mår du?`,n=>`${n}. Vad är det ni håller på med? Nej förlåt, vi börjar om. Hur är det med dig?`]},
  fedBy:[m=>`Utan ${m} hade du inte fått en vettig boll. Hur tar du ansvar för den skulden?`,m=>`Har du tackat ${m}? Offentligt, menar jag. Det är skillnad.`],
  fedTo:[m=>`Du passade, ${m} fick äran. Jag köper inte det systemet. Vem är den riktiga stjärnan?`],
  none:['Noll assist. Det är ett organisatoriskt haveri. Har ni ens möten?','Du och lagkamraterna har inte passat varandra en enda gång. Vem bär ansvaret för kommunikationen?'],
  bye:[n=>`Tack ${n}. Du svarade på nästan allt jag frågade, och det är mer än jag är van vid. Ha det bra.`,n=>`Bra, ${n}. Tack för att du ställde upp. Protokollet skickas hem till dig. Hejdå.`],
  after:['Han undvek kärnfrågan. Men han undvek den med stil, det ska han ha.','Där har ni det. Jag köper kanske sextio procent av resonemanget.'],
  sign:['Då förklarar jag avsnittet avslutat. Tack för att ni har lyssnat på Curva Babyboys. Vi hörs efter nästa turnering, och då vill jag se förbättringar. Hejdå!','Vi hann med två av mina elva punkter, så resten tar vi efter nästa turnering. Tack för att ni har lyssnat på Curva Babyboys. Hej då!']
 },
 thapper:{
  open:{won:[d=>`Hej och välkomna till Curva Babyboys! ${d.team} har vunnit ${d.type}. Tre vuxna män skrek åt en tv, och för en gångs skull hjälpte det.`,d=>`Curva Babyboys, välkomna. ${d.type} är hemma med ${d.team}. Jag kommer från Östergötland, vi vet inte hur man firar. Vi nickar och går hem.`],
   lost:[d=>`Hej och välkomna till Curva Babyboys. ${d.team} åkte ut ur ${d.type}. En otrolig nivå av misär. Jag kände mig hemma direkt.`,d=>`Välkomna till Curva Babyboys. Det gick åt helvete för ${d.team} i ${d.type}. Det är ändå något fint i det.`]},
  goals:[d=>`Flest mål: ${d.gw}, ${d.nG}. ${d.many?'De får':'Han får'} smeknamnet "Kranen". Det bara rinner, och ingen vet var man stänger av.`,d=>`${d.gw} gjorde flest mål, ${d.nG}. Jag har stått på scen inför färre personer än så.`],
  assists:[d=>`Flest assist: ${d.aw}, ${d.nA}. Det är som att vara den som kör hem alla från krogen. Viktigast av alla, och ingen minns det.`,d=>`Assistligan toppas av ${d.aw}, ${d.nA}. I Norrköping hade det räckt till en egen korvkiosk med namnet på skylten.`],
  best:[d=>`Turneringens spelare är ${d.bw}, ${d.nP}. Priset är ett presentkort på Gekås. Det har gått ut, men det är tanken.`,d=>`Då har vi turneringens spelare: ${d.bw}, med ${d.nP}! Mamma ringer säkert. Inte till oss, men ändå.`],
  form:[f=>`${f.n} har gått från ${f.from} till ${f.to} procent av ${f.what} sedan ${f.cup}. Antingen har han tränat, eller så har han bytt batterier i handkontrollen.`],
  take:{won:['Man får ju respektera det. Tre killar i mjukisbyxor skrev historia, och en av dem hade säkert chips på magen.','Jag är från Ljungsbro. Där hade det här fått en egen rondell.'],lost:['Det är nästan imponerande att vara så dålig. Det krävs tajming, och tajming kan jag något om.','Det var peak Allsvenskan. En blöt måndag i november, fast inomhus.']},
  ring:[n=>`Ska vi ringa ${n}? Han kommer bli så glad. Eller så blockerar han oss. Båda är bra radio.`,n=>`Jag slår numret till ${n}. Om en gammal dam svarar kör vi intervjun med henne i stället.`],
  hi:{won:[n=>`${n}! Du är mästare i tv-spel. Hur berättar man det för sina föräldrar?`,n=>`Tjena ${n}! Hur firar man? Har du satt på dig riktiga byxor?`],lost:[n=>`Tjena ${n}! På en skala från Norrköping till Norrköping på hösten, hur mår du?`,n=>`Hallå ${n}. Ligger du på golvet? Man brukar ligga på golvet. Hur är det?`]},
  fedBy:[m=>`${m} har matat dig hela turneringen, som en fågelunge. Hur tackar man för det?`,m=>`Vad köper man till en kille som ${m}, som gör allt jobb? Blommor? Dubbdäck?`],
  fedTo:[m=>`Du är alltså förbandet, och ${m} kommer in på slutet och tar applåderna. Vem är den riktiga stjärnan?`],
  none:['Ni passade aldrig till varandra. Det är som en svensk trappuppgång. Hälsar ni ens?','Ni spelar som tre killar som råkade sätta sig i samma soffa på Ikea. Känner ni varandra?'],
  bye:[n=>`Tack ${n}! Gå och lägg dig nu. Eller ät en macka. Du låter som att du behöver en macka.`,n=>`Du var ju skitbra, ${n}. Tack för att du svarade, det gör inte ens min tandläkare. Hejdå!`],
  after:['Jag hade tänkt göra ståupp av det där, men det går inte att förbättra.','Det är ändå något fint i det. Jag vet inte vad, men något.'],
  sign:['Det var Curva Babyboys det. Tack för att ni har lyssnat, ni hade ju kunnat göra något vettigt. Vi hörs efter nästa turnering. Hejdå!','Då packar vi ihop. Tack för att ni har lyssnat på Curva Babyboys, och kör försiktigt om ni är i Östergötland. Vi hörs efter nästa turnering!']
 },
 hanas:{
  open:{won:[d=>`Hej och välkomna till Curva Babyboys! ${d.team} har vunnit ${d.type}. Två blåvita och en från Häcken, och ändå gick det. Göteborg, ni kan släppa fram bubblet.`,d=>`Välkomna till Curva Babyboys. ${d.type} vanns med ${d.team}! Som blåvit har jag väntat länge på att få säga ordet guld i en podd.`],
   lost:[d=>`Välkomna till Curva Babyboys. ${d.team} är ute ur ${d.type}. Så jävla typiskt. Jag håller på Blåvitt, så jag hade redan jackan på mig.`,d=>`Hej, det här är Curva Babyboys. ${d.team} föll i ${d.type}. I Göteborg biter man ihop, tar spårvagnen hem och skyller på Häcken.`]},
  goals:[d=>`Flest mål: ${d.gw}, ${d.nG}. Hade någon gjort det i Blåvitt hade halva Göteborg döpt barnen efter honom.`,d=>`${d.gw} vann skytteligan med ${d.nG}. Sådana siffror har vi inte sett på Gamla Ullevi på ett tag, och jag säger det med tårar i ögonen.`],
  assists:[d=>`Flest assist har ${d.aw}, ${d.nA}. Vi ska inte glömma vem som serverar. Det är så man byggde Blåvitt en gång i tiden.`,d=>`Och flest assist, det har ${d.aw}, ${d.nA}. Gött! Alla pratar om målen, men i Göteborg hyllar vi den som gör grovjobbet.`],
  best:[d=>`Turneringens spelare är ${d.bw}, med ${d.nP}! Ge honom en räkmacka och nyckeln till Avenyn.`,d=>`Då säger vi det. Turneringens spelare: ${d.bw}, ${d.nP}. Kamratanda, det är vad det är.`],
  form:[f=>`Nu ska vi inte bli historielösa. I ${f.cup} stod ${f.n} för ${f.from} procent av ${f.what}, och nu är han uppe i ${f.to} procent. En sådan formkurva hade jag betalat medlemsavgift för.`],
  take:{won:['Isak och August är Blåvitt-pojkar, så två tredjedelar av äran hör hemma på Kamratgården. Resten får Häcken hämta på Hisingen.','Till och med Häckensupportern i laget har börjat förstå lagarbete. Det är stort. Det är nästan lite obehagligt.'],lost:['Man lär sig det som blåvit: det är aldrig kört, det är bara väldigt, väldigt tungt.','Jag har höga krav på August och Isak, de är ju blåvita. På Jonatan har jag Häckenkrav. Han klarade dem.']},
  ring:[n=>`Nu ringer vi ${n}. ${n==='Jonatan'?'Jag lovar att vara snäll, fast han håller på Häcken.':'En blåvit broder. Honom litar jag på, tills motsatsen är bevisad.'}`],
  hi:{won:[n=>n==='Jonatan'?'Jonatan! Du vann något, och det var inte med Häcken. Hur firar du?':`${n}! Grattis från en blåvit till en annan. Hur firar du?`],lost:[n=>n==='Jonatan'?'Jonatan. Jag hade tänkt retas om Häcken, men jag har inte hjärta. Hur mår du?':`${n}, vi blåvita är vana vid det här. Hur mår du, på riktigt?`]},
  fedBy:[m=>m==='Jonatan'?'Jonatan har serverat dig bollar hela turneringen. Hur känns det att stå i skuld till en Häckensupporter?':`${m} har slagit passningar till dig som om han satt på en spårvagn och aldrig missade en hållplats. Har du tackat honom?`],
  fedTo:[m=>`Du gör grovjobbet och ${m} syns på bild. Klassiskt Göteborg, det där. Vem är den riktiga stjärnan?`],
  none:['Inga passningar alls. Är det derbyt mellan Blåvitt och Häcken som spökar? Hur går snacket hemma i soffan?','I Göteborg pratar vi med alla på spårvagnen, men ni passar inte ens varandra. Har ni slutat prata?'],
  bye:[n=>`Tack ${n}, det var gött att höra dig. ${n==='Jonatan'?'Hälsa Hisingen!':'Vi ses på Gamla Ullevi!'}`],
  after:['Göttigt. Han är rak, och det gillar vi på västkusten.','Man kan säga mycket om honom, men tråkig är han inte.'],
  sign:['Tack för att ni har lyssnat på Curva Babyboys, det var gött att ha er med. Vi hörs efter nästa turnering. Hejdå, och heja Blåvitt!','Där sätter vi punkt. Tack för den här gången, ta spårvagnen hem försiktigt, så hörs vi i Curva Babyboys efter nästa turnering. Hej då!']
 }
};
// Värdarna retas med varandra: [den som börjar, repliken, svaret från den andre].
const HOST_PAIR={
 'arnesson+svanemar':[['svanemar','Freddie, det här är vad vi i AIK kallar en normal kväll. Ni i Djurgården får läsa om den.','Du har rätt, Christoffer. I Djurgården firar vi på planen och inte i poddar.'],['arnesson','Svanen, du har jämfört dem med Napoli två gånger nu. Kan vi inte bara säga att de var bra?','Bra? BRA? Freddie, man säger inte att Vesuvius är en kulle!']],
 'spangberg+svanemar':[['spangberg','Du sa historiskt, Svanen. Historiskt jämfört med vad? Jag vill ha en definition.','Spången, jag älskar dig, men vi behöver inte tillsätta en extern utredning.'],['svanemar','Säg att du njuter, Spången! En gång!','Jag njuter. Men jag njuter kritiskt.']],
 'svanemar+thapper':[['svanemar','Det var som Maradona mot England!','Jag tänkte mer på en inhoppare i Superettan som fick kramp av att knyta skorna. Men absolut.'],['thapper','Svanen, hur många gånger har du sagt "grande" ikväll?','Inte tillräckligt! Grande!']],
 'hanas+svanemar':[['hanas','Kan vi i en sekund erkänna att det finns fotboll utanför Stockholm och Neapel?','Jocke, självklart. Den heter Rom.'],['svanemar','Jocke, le lite! Det är fest!','Jag ler. Så här ser det ut i Göteborg, vi sparar på krafterna till Blåvitt.']],
 'arnesson+spangberg':[['spangberg','Hade det varit AIK som firade så där hade du ringt polisen, Freddie.','Ja! Och jag hade gråtit av avund hela vägen till stationen.'],['arnesson','Spången, får man bara vara glad en stund?','Tio minuter. Sedan vill jag prata om målsättningen på sikt.']],
 'arnesson+thapper':[['thapper','Freddie, du gråter redan. Vi har inte ens hunnit till reklamen.','Vi har ingen reklam. Och jag har känslor!'],['arnesson','Känn stämningen! Det är som Djurgården i Europa!','Eller Norrköping på bortaplan. Tolv personer, en termos och en trumma.']],
 'arnesson+hanas':[['hanas','Freddie, i Göteborg hade vi inte skrikit så där. Vi hade sagt "gött" och menat samma sak.','Och det är därför ni är så lugna i tabellen, Jocke.'],['arnesson','Jocke, erkänn att du är lite rörd.','Lite. Men skriver du det någonstans så säger jag att det blåste från havet.']],
 'spangberg+thapper':[['spangberg','Vi måste prata om strukturen i den här klubben. På allvar.','Håller med. Sälj klubbhuset, elda upp soffan och börja om i division sex.'],['thapper','Spången, du har antecknat igen. Hur många sidor?','Nio. Och en bilaga. Skratta du, men någon måste göra det.']],
 'hanas+spangberg':[['hanas','Spången, du och jag är överens för en gångs skull. Det måste finnas krav.','Tack, Jocke. Krav är kärlek. Det borde stå på Gamla Ullevi också.'],['spangberg','Vad gör ni i Blåvitt när spelarna inte tar ansvar?','Vi ringer in till radion, Spången. Hela stan ringer in.']],
 'hanas+thapper':[['thapper','Jocke, du och jag borde starta en stödgrupp. Du för Blåvitt, jag för Norrköping.','Jag är med. Men vi får ha den i en arena, det kommer bli fullt.'],['hanas','Thapper, var det där ett skämt eller en analys?','Jag vet aldrig själv förrän någon skrattar.']]
};
const HOST_SHARED={ // delat pris: samma värd, men ingen ensam vinnare
 svanemar:[d=>`Dramatik! Priset som turneringens spelare delas av ${d.bw}, ${d.nP}. Mamma mia, flera kungar och bara en tron!`,d=>`Jag har fler än ett kuvert, och det är inget misstag! ${d.bw}, ${d.nP}, är turneringens spelare. Det är som Neapel och Milano på samma tron!`],
 arnesson:[d=>`Turneringens spelare blir delat! ${d.bw}, ${d.nP}. Så jävla vackert, de får hålla varandra i handen.`,d=>`Och turneringens spelare, det går inte att välja, är ${d.bw}, ${d.nP}. Jag älskar dem lika mycket. Det säger jag annars aldrig.`],
 spangberg:[d=>`Turneringens spelare delas av ${d.bw}, ${d.nP}. Jag är emot delade priser av princip, men jag är tydligen ensam om det.`,d=>`${d.bw}, ${d.nP}. Priset som turneringens spelare delas, och nej, jag har inte hittat något i stadgarna som förbjuder det.`],
 thapper:[d=>`Turneringens spelare är ${d.bw}, ${d.nP}. De får dela på priset. Någon får ta locket.`,d=>`${d.bw} är turneringens spelare, ${d.nP}. Det finns bara en medalj, så det blir växelvis boende.`],
 hanas:[d=>`Turneringens spelare delas av ${d.bw}, ${d.nP}. De får ha pokalen varannan vecka och lämna över den på Centralstationen.`,d=>`Turneringens spelare? Det går inte att skilja dem åt. ${d.bw}, ${d.nP}. Räkmackan får delas, och ingen får ta alla räkorna.`]
};
// Den uppringde säger hejdå på sitt eget sätt.
const CALLER_BYE={0:['Tack själva! Jag måste sluta, korven kokar. Hejdå!','Tack för att ni ringde. Hälsa August om han lyssnar. Han har rätt i allt. Vi hörs!','Hejdå, grabbar. Det här samtalet går in i arkivet.'],
 1:['Tack för att ni ringde! Ring igen i morgon. Och på onsdag. Hejdå!','Hejdå! Hälsa alla barn på fritids, de lyssnar. Eller nej, det får de inte. Hejdå!','Tack, tack! Ni är mina favoriter, säg inte det till de andra. Hejdå!'],
 2:['Tack för samtalet. Kaptenen godkänner det. Hejdå.','Hejdå. Kaninerna hälsar. Den ena gör det i alla fall.','Tack ska ni ha. Nu ska jag trumma en stund innan grannen kommer hem. Hejdå!']};
const CALLER_MOOD={
 0:{won:['Med alkoholfritt bubbel i finglas. Jag är den enda som kommer att minnas kvällen, och det tänker jag utnyttja.','Jag sitter redan och klipper. Jag är med i varje bild, det blev bara så.','Jag har ställt pokalen bredvid korven i kylen. Där är den säker, för jag är den enda som har nyckel.'],lost:['Vi tar det internt. Jag har fullt förtroende för kaptenen.','Jag har tittat på siffrorna, och de tittade tillbaka. Det var obehagligt.','Jag har lagat ett lås hemma som inte var trasigt. Det kändes bättre ett tag.']},
 1:{won:['Jag kollar på mina egna mål i repris och är lika förvånad varje gång.','Jag har ringt mamma, Häcken och grannen. I den ordningen. Grannen la på.','Jag har sprungit ett ärevarv runt kvarteret. Någon ringde vakten. Det var värt det.','Jag har vinkat till en hel spårvagn. Ingen vinkade tillbaka, men föraren plingade.'],lost:['Jag mår bra. Jag har pratat med en vägg i en timme, och den höll med om allt.','Jag gör som jag säger åt barnen på fritids: jag är ledsen i fem minuter, sedan äter jag en banan.','Jag är inte sur. Jag är besviken på alla andra.','Ingen passade mig. Jag har redan bokat Isaks säng.']},
 2:{won:['En kapten firar inte. En kapten planerar nästa turnering.','Jag spelade ett trumsolo på köksbordet. Kaninerna applåderade, tror jag.','Jag har gett laget ledigt till klockan åtta i morgon. Man får inte bli för hård.'],lost:['Inte godkänt. Vi kommer se över vissa befattningar.','Jag har trummat av mig det värsta. Grannen har varit här två gånger.','Kaninerna har inte sagt något, men jag ser hur de tittar.']}
};
// Marlin 2026-12-27: Hanäs, och bara han, tar ibland upp senaste derbyt (derby.js) med den som rings upp.
// Ett nytt resultat kommer alltid upp första gången Hanäs är med, sedan bara då och då.
const DERBY_AGAIN=.25;
function derbyTalk(hosts,game,seenId){
 if(!game||!hosts.includes('hanas')||(game.id===seenId&&Math.random()>=DERBY_AGAIN))return null;
 const won=game.ifk>game.hacken?'ifk':game.hacken>game.ifk?'hacken':'even';
 return{id:game.id,date:game.date,won,score:Math.max(game.ifk,game.hacken)+'–'+Math.min(game.ifk,game.hacken)};
}
const DERBY_ASK={
 jonatan:{
  ifk:[s=>`Jonatan, vi måste prata om derbyt. IFK Göteborg vann med ${s}, och jag har hållit inne med det hela avsnittet. Hur är stämningen på Hisingen?`,s=>`Du trodde att du slapp undan, Jonatan. ${s} till Blåvitt i senaste derbyt! Ska vi hålla en tyst minut för Häcken?`,s=>`Senaste derbyt, Jonatan. Blåvitt vann med ${s}. Jag har ramat in resultatet, vill du ha ett eget exemplar till toaletten?`],
  hacken:[s=>`Det här gör ont att säga, Jonatan. Häcken slog IFK Göteborg med ${s} i senaste derbyt. Kan du njuta lite tystare?`,s=>`Jonatan, jag är blåvit men jag är ingen fegis. ${s} till Häcken i derbyt. Grattis. Så, nu behöver jag något starkt att dricka.`,s=>`Vi tar det jobbiga nu. Du vann derbyt med ${s}, Jonatan, ensam mot två blåvita. Hur länge tänker du leva på det?`],
  even:[s=>`Derbyt, Jonatan! ${s} mellan IFK Göteborg och Häcken. Jag räknar det som en seger för Blåvitt, vad säger du?`,s=>`Senaste derbyt slutade ${s}, Jonatan. Ingen i Göteborg får skryta. Hur står du ut?`]
 },
 blue:{
  ifk:[(s,n)=>`${n}, min blåvita broder, får jag bara säga derbyt? ${s} mot Häcken! Hur mycket har Jonatan fått höra?`,(s,n)=>`Vi kan inte lägga på utan att nämna derbyt, ${n}. Blåvitt slog Häcken med ${s}. Jag sov med halsduken på. Vad gjorde du?`],
  hacken:[(s,n)=>`${n}, nu blir jag allvarlig. Häcken vann derbyt med ${s}. Ni var två blåvita mot en Jonatan. Förklara dig.`,(s,n)=>`Jag har försökt förtränga det, ${n}, men ${s} till Häcken i senaste derbyt? Vet du vad jag har fått höra på spårvagnen?`],
  even:[(s,n)=>`${n}, derbyt slutade ${s} mot Häcken. Två blåvita mot en Jonatan, och ändå bara kryss. Hur gick det till?`,(s,n)=>`Senaste derbyt, ${n}. ${s} mot Häcken. Ska jag vara nöjd eller lägga mig på golvet?`]
 }
};
const DERBY_REPLY={
 0:{ifk:['Jag har klippt ihop en film om det. Jonatans ansikte är med i slow motion. Länge.','Vi var ödmjuka i segern. Vi sjöng bara utanför hans dörr i en timme.','Jonatan fick en kram. Sedan fick han resultatet på en tårta.'],
  hacken:['Vi tar det internt, jag och August. Det blir ett kort möte med långa tystnader.','Jag har letat efter fel i siffrorna. Felet var tyvärr vi.','Vi har förmildrande omständigheter. Jag återkommer när vi har kommit på vilka.'],
  even:['Vi lät Jonatan ta en poäng. Det är välgörenhet, och det är avdragsgillt.','Det kändes som en förlust för honom och en seger för oss. Så står det i mitt protokoll.']},
 1:{ifk:['Det var två mot en! Det är inget derby, det är ett överfall.','Hisingen sover inte. Hisingen laddar om. Och gråter lite, men mest laddar om.','Nu bryts det, Jocke. Tunnel. Jag är i en tunnel. Tuuut.'],
  hacken:['Ensam mot två! Jag har börjat signera autografer på bussen. Ingen har bett om det.','Tills jag dör, Jocke. Och sedan ska det stå på stenen.','Säg det en gång till. Långsamt. Jag spelar in det och har det som väckarklocka.'],
  even:['Jag var en, de var två. I min värld är det seger, guld och parad.','Oavgjort? Jag höll emot två vuxna män. Det kallas hjältedåd, Jocke.']},
 2:{ifk:['En kapten hånar inte en slagen motståndare. Jag gjorde det bara tills han gick hem.','Jag trummade segermarschen på hans dörr. Han öppnade inte.','Vi hade en plan, och den hette August. Isak var också där.'],
  hacken:['Jag har utrett matchen. Utredningen visar att det var Isak.','Kaptenen tar ansvar. Isak tar straffet.','Vi pratar inte om det hemma. Kaninerna har fått munkavle.'],
  even:['Ett strategiskt kryss. Jag förklarar strategin när jag har kommit på den.','Lägg dig på golvet, Jocke. Isak ligger redan där, på min order.']}
};
function derbyFacts(d,cp){
 if(!d)return '';
 return `DERBYSNACK: trions eget derby, där Isak och August är IFK Göteborg och Jonatan är BK Häcken. Senaste derbyt (${d.date}): ${d.won==='even'?'oavgjort '+d.score:(d.won==='ifk'?'IFK Göteborg':'BK Häcken')+' vann med '+d.score}. Bara Hanäs tar upp det, på sin plats i mallen, och bara ${N[cp]} svarar. De andra värdarna nämner det inte. Behåll ämnet, vinnaren och resultatet på de två replikerna, men formulera dem på nytt. Hitta inte på målskyttar eller händelser som om de vore fakta. Derbyt räknas inte in i statistiken.`;
}
function podcast(hosts,tour,callPlayer,bgIndex,prev,derby){
 const ms=tour.matches||[];const t=sum(ms),L=linkCounts(ms);
 const won=!!(tour.outcome==='winner'||tour.won),how=won?'won':'lost';const {goals:tg,assists:ta,best}=tourAwards(ms);
 const lead=hosts.includes('svanemar')?'svanemar':hosts[0];const [second,third]=hosts.filter(h=>h!==lead);
 const d={team:tour.team||'laget',type:tour.type||'turneringen',gw:names(tg.who),nG:tg.value+(each(tg.who)||' stycken'),many:tg.who.length>1,aw:names(ta.who),nA:ta.value+(each(ta.who)||' stycken'),bw:names(best.who),nP:best.value+' poäng'+each(best.who)};
 const cp=callPlayer,n=N[cp],lines=[];
 const say=(who,pool,arg)=>{const f=rnd(pool);lines.push({who,text:typeof f==='function'?f(arg):f});};
 const other=()=>{const h=hosts.filter(x=>x!==lines.at(-1).who);return h[Math.floor(Math.random()*h.length)];}; // aldrig samma värd två gånger i rad
 say(lead,HOST[lead].open[how],d);
 const form=Math.random()<FORM_CHANCE?formUp(prev,tour):null;
 if(best.value>0&&Math.random()<ALL_THREE){
  say(second,tg.value?HOST[second].goals:['Skytteligan står tom. Inte ett mål på hela turneringen. Det är nästan imponerande.'],d);
  say(third,ta.value?HOST[third].assists:['Och assistligan står på noll. Ingen har passat någon.'],d);
  say(lead,best.who.length>1?HOST_SHARED[lead]:HOST[lead].best,d);
 }else for(const h of [second,third])say(h,HOST[h].take[how]);
 if(form){const h=other();say(h,HOST[h].form,{n:N[form.p],from:form.from,to:form.to,what:form.what,cup:cupName(prev)});}
 // Två av värdarna retas med varandra i varje avsnitt.
 const last=lines.at(-1).who,duels=[[lead,second],[lead,third],[second,third]].flatMap(p=>{const k=[...p].sort();return HOST_PAIR[k.join('+')].filter(x=>x[0]!==last).map(([a,x,y])=>[{who:a,text:x},{who:k.find(h=>h!==a),text:y}]);});
 lines.push(...rnd(duels));
 const ringer=other();say(ringer,HOST[ringer].ring,n);
 lines.push({type:'call',player:cp});
 const loc=LOCATIONS[bgIndex%LOCATIONS.length];
 say('caller',[`Hallå? Jag är ${loc}, kan vi ta det snabbt?`,`Vad fan, ringer ni nu? Jag är ${loc}.`,`Ja? Jag är ${loc}, och nej, jag har inte tid. Kör.`,`Hallå, hallå! Hör ni mig? Jag är ${loc}.`,`Om det här handlar om förra matchen så lägger jag på. Jag är ${loc}.`,`Ni har tur, jag är ${loc} och har inget bättre för mig.`]);
 // Alla tre värdarna får prata med spelaren.
 const [q1,q2,q3]=[ringer,...hosts.filter(h=>h!==ringer)];
 say(q1,HOST[q1].hi[how],n);
 say('caller',CALLER_MOOD[cp][how]);
 const fedBy=[0,1,2].filter(x=>x!==cp&&L[x][cp]>0).sort((a,b)=>L[b][cp]-L[a][cp])[0];
 const fedTo=[0,1,2].filter(x=>x!==cp&&L[cp][x]>0).sort((a,b)=>L[cp][b]-L[cp][a])[0];
 if(derby&&q2==='hanas'){/* derbyt nedan är hans fråga */}
 else if(fedBy!==undefined){
  say(q2,HOST[q2].fedBy,N[fedBy]);
  say('caller',{0:['Jag bjöd honom på en Bamse-korv ur min egen reserv. Större än så blir det inte.','Han får vara med på omslaget. Lite i bakgrunden, men i fokus.',fedBy===2?'Jag tackade kaptenen så länge att han till slut lämnade rummet.':'Jag har noterat det i protokollet, med understrykning.'],1:[`Jag tackade ${N[fedBy]} genom att göra mål. Det är det finaste man kan ge en vän.`,`Jag köpte en öl till ${N[fedBy]}. Sedan drack jag den. Men tanken räknas.`,`Jag kramade ${N[fedBy]} så länge att han bad mig sluta. Två gånger.`],2:['Han har fått ett handslag. Fast, torrt, två sekunder.','Jag sa "bra jobbat" till honom. Han har skrivit upp datumet.','Jag köper honom en kebab. Utan extra kött, han ska inte bli bortskämd.']}[cp]);
 }else if(fedTo!==undefined){
  say(q2,HOST[q2].fedTo,N[fedTo]);
  say('caller',{0:['Siffrorna ljuger inte. Men jag är för ödmjuk för att säga det.','Han är stjärnan. Det sa jag till honom också, och sedan bad jag om en ny räkning.','Fråga publiken. Fast fråga rätt del av publiken.'],1:['Jag! Och jag säger det bara så ofta som någon frågar, plus nio gånger till.','Vi är båda stjärnor. Jag är bara den som lyser på dagen också.'],2:['Den som organiserar. Alltså kaptenen.','Han får glänsa, jag får bestämma. Det är ett bra byte.','Stjärnor är till för himlen. Här nere behövs det någon som håller takten.']}[cp]);
 }else{
  say(q2,HOST[q2].none);
  say('caller',{0:['Vi har en öppen dialog. Internt.','Vi hörs dagligen. Via ombud.'],1:['Vi pratar jättemycket. Mest jag. Det kanske är där skon klämmer.','Vi kommunicerar med blickar. Mina är väldigt tydliga.'],2:['Det behövs inte. Alla vet vad kaptenen tycker.','Vi hade tyst vecka. Det var min idé, och ingen protesterade.','Bra fråga. Jag kallar till möte.']}[cp]);
 }
 const mate=[0,1,2].filter(x=>x!==cp)[Math.random()<.5?0:1];
 if(derby){
  lines.push({who:'hanas',text:rnd(DERBY_ASK[cp===1?'jonatan':'blue'][derby.won])(derby.score,n)});
  say('caller',DERBY_REPLY[cp][derby.won]);
 }
 if(!derby||q3!=='hanas'){
  const [ask,answers]=rnd(POD_LAST);
  lines.push({who:q3,text:ask(N[mate])});
  say('caller',answers[cp]);
 }
 // Marlin 2026-12-27: ett ordentligt hejdå till spelaren, och sedan en vanlig poddavslutning.
 const host=q3===lead?q1:q3;say(host,HOST[host].bye,n);
 say('caller',CALLER_BYE[cp]);
 lines.push({type:'hangup'});
 const c=[second,third][Math.floor(Math.random()*2)];say(c,HOST[c].after);
 say(lead,HOST[lead].sign);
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
  main:[a=>`Det här är historiskt. ${a.value} poäng. Kapten, jag har fullt förtroende för dig, men titta gärna en gång till på vem som håller i bollen.`,a=>`${a.value} poäng. Jag har fyllt i pappren för en staty. Det enda som saknas är kaptenens underskrift och bronset.`]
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

// ---------- Ramsor (ca 15 % av målen) ----------
const CHANTS={
 0:['Han har en blå keps, han har en blå keps! ISAK! ISAK!','Vice, vice, vice-kaptenen! Vice, vice, vice-kaptenen!','Bamse-korv på bänken och Isak i nätet!','Ingen straff den här gången, Isak, Isak, Isak!','Dokumentera det, dokumentera det, Isak har gjort mål igen!'],
 1:['Materialaren, materialaren, ge honom en befordran!','PASSA JONATAN! PASSA JONATAN!','Han sålde våra tröjor, men vi älskar honom ändå!','Sängen står tom ikväll, Jonatan har gjort mål!','Brun keps, gult blod, Jonatan på tå!'],
 2:['Kaptenen, kaptenen, han hittade skottknappen!','Hockeyfrillan fladdrar, August gör mål!','Det är inte en demokrati, det är AUGUST!','Trumvirvel, trumvirvel, August på kanonen!','En kapten visar vägen, oh-oh-oh!']
};
// Nyckeln pekar på den sjungna versionen (ai-ramsor/<nyckel>.mp3 i Storage): p<skytt>-<nr> eller a<assist>-<skytt>.
// Ohörda ramsor går först, sedan den som var längst sedan. heard = spelade nycklar, senast spelad sist.
// Ramsan om passningen går före bland de ohörda, eftersom den bara kan spelas när just de två gjorde målet.
function nextChant(scorer,assister,heard=[]){
 const keys=CHANTS[scorer].map((_,i)=>'p'+scorer+'-'+i),pair=Number.isInteger(assister)&&assister!==scorer?'a'+assister+'-'+scorer:null;
 if(pair&&!heard.includes(pair))return pair;
 const fresh=keys.filter(k=>!heard.includes(k));
 if(fresh.length)return fresh[Math.floor(Math.random()*fresh.length)];
 return (pair?[pair,...keys]:keys).sort((x,y)=>heard.indexOf(x)-heard.indexOf(y))[0];
}
function chantText(key){
 const m=/^a(\d)-(\d)$/.exec(key);if(m)return `${N[m[1]]} till ${N[m[2]]}, ${N[m[1]]} till ${N[m[2]]}, la-la-la-la-la!`;
 const q=/^p(\d)-(\d+)$/.exec(key);return q?CHANTS[q[1]]?.[q[2]]||'':'';
}
function chantKeys(){const k=[];for(const p of [0,1,2])CHANTS[p].forEach((_,i)=>k.push('p'+p+'-'+i));for(const a of [0,1,2])for(const s of [0,1,2])if(a!==s)k.push('a'+a+'-'+s);return k;}

window.BB_AI_LINES={N,notable,interview,pressConf,studio,podcast,podcastFacts,derbyTalk,derbyFacts,tourAwards,formUp,galaAwards,galaLines,nextChant,chantText,chantKeys,sum,linkCounts,EXPERT_NAMES,HOST_NAMES,LOCATIONS};
})();

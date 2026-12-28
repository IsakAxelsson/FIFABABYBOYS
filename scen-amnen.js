/* Ämnen till AI-scenerna (Marlin 2026-12-27): studion går igenom gamla möten med finalmotståndaren, och varje
   scen får en egen samtalsplan så att frågor och svar inte blir likadana. Personligheterna ändras aldrig här,
   bara VAD de pratar om. Detaljer om spelarna ligger i de låsta profilerna, så här står bara vilken sorts ämne det är. */
(function(root){
'use strict';
const N=['Isak','Jonatan','August'];
const KEEP=5;          // så många senaste val hoppas över
// Hur ofta en spelares vanligaste käpphäst får vara med. Jonatans är den Marlin tröttnade på; de andra två är en större del av vilka de är.
// Marlin 2026-12-28: "alla måste tjöta mindre om befordran", så Jonatans är nu ungefär en gång per spelkväll.
const ROLE_CHANCE=[.6,.12,.6];
const FILM_CHANCE=.2;    // Marlin 2026-12-27: Isaks film- och dokumentärskämt bara ibland, aldrig två scener i rad

// ---------- Gamla möten ----------
const DAY=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
const day=d=>{const [y,m,n]=String(d).slice(0,10).split('-').map(Number);return n?`${n} ${DAY[m-1]} ${y}`:String(d);};
const total=list=>[0,1,2].map(i=>[list.reduce((a,x)=>a+(x.scored[i]||0),0),list.reduce((a,x)=>a+(x.assists[i]||0),0)]);
// Underlaget till mall och AI: alla möten med laget, våra tidigare finaler och pokaler vunna med just det laget.
function past(evenings,opponent,skipId){
 const A=root.BB_ARENA,name=A?.teamName(opponent)||'';if(!name)return null;
 const all=A.games(evenings,skipId),list=A.meetings(evenings,opponent,skipId);
 const finals=all.filter(x=>x.phase==='Final').sort((a,b)=>a.at<b.at?1:-1);
 return{opponent:name,list,record:A.record(list),total:total(list),finals,finalsTotal:total(finals),own:all.filter(x=>x.team===name).length};
}
const per=list=>list.map(([g,a],i)=>`${N[i]} ${g} mål, ${a} assist, ${g+a} poäng`).join('; ');
const row=x=>{const who=root.BB_ARENA.who;return`- ${day(x.date)}, ${x.phase||'match'} med ${x.team||'okänt lag'} mot ${x.rival||'okänt lag'}: ${x.our}–${x.opp}${x.pens?`, ${x.pens==='win'?'vinst':'förlust'} på STRAFFAR`:''}. Mål: ${who(x.scored)||'inga'}. Assist: ${who(x.assists)||'inga'}.`;};
// Bara det som är intressant ska sägas i studion: betydligt mer än de andra, helt utan, eller väldigt jämnt.
function worth(t){
 const x=root.BB_AI_LINES.notable(t);
 if(!x)return 'INGEN SPELARSIFFRA HÄR ÄR VÄRD ATT TA UPP: prata om resultaten och känslan i stället.';
 return 'VÄRT ATT TA UPP: '+(x.kind==='big'?`${N[x.p]} sticker ut i ${x.what} (${x.a}, de andra ${x.b} och ${x.c})`:x.kind==='zero'?`${N[x.r]} har inte ${x.did(1)} mot dem, till skillnad från de andra två`:`det är väldigt jämnt mellan de tre i ${x.what}`)+'.';
}
function pastText(p,withFinals){
 if(!p)return '';
 const r=p.record,n=p.list.length,out=[];
 if(n){
  out.push(`TIDIGARE MÖTEN MED ${p.opponent.toUpperCase()} (alla sparade, senaste först): ${n} ${n===1?'match':'matcher'}, ${r.win} V / ${r.draw} O / ${r.loss} F, målskillnad ${r.our}–${r.opp}.`,...p.list.slice(0,6).map(row));
  if(n>1)out.push(`Sammanlagt i alla ${n} mötena: ${per(p.total)}.`);
 }else out.push(`TIDIGARE MÖTEN MED ${p.opponent.toUpperCase()}: inga sparade. Matcherna sparas sedan 23 oktober 2026, så säg att det inte finns något i arkivet, inte att lagen aldrig har mötts. Hitta inte på något gammalt möte.`);
 if(n)out.push(worth(p.total));
 if(p.own)out.push(`Trion har själva spelat som ${p.opponent} i ${p.own} ${p.own===1?'match':'matcher'}.`);
 if(withFinals&&p.finals.length)out.push(`TRIONS TIDIGARE SPARADE FINALER (senaste först):`,...p.finals.slice(0,5).map(row),`Sammanlagt i de finalerna: ${per(p.finalsTotal)}.`);
 return out.join('\n');
}

// ---------- Samtalsplanen ----------
const ANGLES={
 interview:[
  'målen och passningarna i just den här matchen: vem gjorde vad, och vem tar åt sig äran',
  'motsägelsen: en siffra från kvällen som inte går ihop med hur spelaren pratar',
  'uppföljning av något spelaren sa i en tidigare scen (minnet); finns inget, ta en gammal nyhet',
  'nästa match: vad ska göras annorlunda, och vem ska göra det',
  'lagkamraterna: vem var egentligen bäst efter spelaren själv, och varför säger han det inte',
  'milstolpar och karriärsiffror: vad betyder matchen i det stora hela',
  'livet utanför planen och hur det påverkade insatsen',
  'ett oväntat allvarligt ögonblick: Olof är uppriktigt imponerad eller bekymrad, och spelaren vet inte vad han ska göra av det',
  'motståndarna: vad säger resultatet om dem, och har trion respekt för någon',
  'en hypotetisk fråga som spelaren tar på alldeles för stort allvar',
  'firandet: vad händer efter slutsignalen, och vem betalar'
 ],
 press:[
  'historiken mot just den här motståndaren (de gamla mötena i faktan)',
  'vem som passar vem, och vem som inte gör det',
  'vad en av de andra vid bordet nyss svarade: håller spelaren med?',
  'förberedelserna inför matchen: mat, dryck, sömn och vidskepelse',
  'pressen: vad är spelaren egentligen rädd för i en slutspelsmatch',
  'en gammal nyhet eller händelse som aldrig fick en ordentlig förklaring',
  'ett löfte: vad lovar spelaren att göra om de vinner eller förlorar',
  'beröm som spelaren inte är beredd på',
  'ett lagval: vem tar straffen, vem börjar med bollen, vem får skulden',
  'livet utanför planen: människan bakom siffrorna',
  'spelarens egen syn på lagkamratens form, med siffror',
  'arvet: hur vill spelaren bli ihågkommen efter kvällen'
 ],
 podcast:[
  'ett rykte från turneringen som värdarna blåser upp till en skandal (tydligt påhittat)',
  'en principdebatt om en helt obetydlig detalj',
  'ett smeknamn: vem förtjänar ett nytt, och vad ska det bli',
  'turneringens märkligaste match eller vändpunkt i faktan',
  'vänskapen i trion: vem är egentligen limmet',
  'en jämförelse med en obskyr spelare eller klubb som bara en av värdarna bryr sig om',
  'supporterkulturen kring Babyboys: ramsor, tifo och souvenirer',
  'en omröstning bland värdarna som slutar i kaos',
  'vad trion borde göra till nästa turnering: värvningar, träning, livsstil',
  'en gammal händelse ur nyheterna eller minnet som får en ny förklaring',
  'värdarna är för en gångs skull rörda och försöker dölja det'
 ]
};
// Vad spelarna själva kan prata om. Detaljerna hämtar AI:n ur den låsta profilen.
const THEMES=[
 'sin egen spelstil, beskriven som något man borde studera',
 'målen och passningarna i siffrorna, med överdriven stolthet eller skam',
 'äkta beröm till en lagkamrat, som han ångrar halvvägs',
 'livet utanför planen: jobbet, hemmet, djuren, maten eller fritiden ur profilen',
 'favoritlaget och riktig fotboll, som han tycker hör hit',
 'en mindre uttjatad händelse ur profilen eller nyheterna, i hans egen version',
 'en orimlig plan för nästa spelkväll',
 'vad studion, podden eller tidningen har sagt om honom (bara om det finns i minnet eller nyheterna)',
 'ritualer: vad han äter, dricker och gör före avspark',
 'motståndarna, och varför de borde vara tacksamma',
 'en egen fotbollsteori som låter klok i ungefär tio sekunder',
 'nerverna: oväntat ärlig, och sedan snabbt tillbaka till att vara tuff',
 'självkritik som visar sig handla om någon annan',
 'framtiden: karriären, arvet och vad som står på statyn'
];
const HABIT=['att fjäska för kaptenen och hålla Jonatan på plats i hierarkin','missnöjet med sin roll, befordran och att ingen passar honom','att han är kapten och bestämmer'];
// Vad värdarna och experterna bär med sig (ur profilerna i databasen). Alltid något som är deras, men inte samma sak varje gång.
const TRAITS={
 svanemar:['Napoli och Maradonas stad','AIK-hjärtat, och hur en AIK:are egentligen klarar sig i Göteborg','en alldeles för stor historisk jämförelse','ett italienskt utrop som passar läget','travet, som liknelse','att han kommenterar en vardaglig sak som en Champions League-final'],
 arnesson:['Djurgården och läktarkärleken','djurgårdaren som har blivit svag för något göteborgskt och skäms','bortaresor och supporterliv','att han svänger från förtvivlan till eufori mitt i en mening','lojalitet och hjärta framför pengar','att han blir rörd av något litet'],
 spangberg:['AIK och föreningsdemokratin','ett krav på krismöte eller extra årsmöte för en struntsak','italiensk fotboll och mentalitet','att han frågar varför i stället för vad','självironi över hur nördig han är','supporterkultur och principer'],
 thapper:['IFK Norrköping och Östergötland','ståuppscenen, som liknelse','ett nytt smeknamn på en spelare','en bortglömd spelartyp från Allsvenskan eller Superettan','ett absurt framtidsscenario som han beskriver helt allvarligt','att han sticker hål på en annan värds stora ord'],
 hanas:['IFK Göteborg och Gamla Ullevi','Göteborg som världens självklara mittpunkt','Isak och August som blåvita bröder','Jonatan och Häcken, kärleksfullt retsamt','att man inte får vara historielös','höga krav på dem han tycker om'],
 djordjic:['mod och individuell klass','att han hatar ursäkter','skillnaden mellan att vara bra och att avgöra','en vänlig pik till Niva om historielektioner','försvar av en spelare som får orättvis kritik','självironi över sin egen talang','dagsform framför historia'],
 niva:['Tottenham och konsten att förlora finaler','en förbisedd detalj som blir en berättelse','upprättelsen','att han försöker fatta sig kort och misslyckas','spelarnas plats i Babyboys historia','underdogen'],
 andersson:['kollektivet','att det inte behöver krånglas till','ett kort svar på en lång fråga','vad han hade sagt i omklädningsrummet','en folklig liknelse från vardagen','att han inte tål ursäkter'],
 olsson:['det mindre glamorösa jobbet','försvararens ögon på en anfallare','pressen och psykologin före en final','att siffror inte berättar allt','engelsk fotboll','att han håller med om halva resonemanget och lägger till något eget']
};
function traits(ids,mem){
 return (ids||[]).filter(h=>Object.hasOwn(TRAITS,h)).map(h=>{const [a]=choose(mem,'v_'+h,TRAITS[h],1);return `- ${NAME[h]} visar den här gången särskilt: ${a}. Resten av profilen gäller som alltid.`;}).join('\n');
}
const NAME={svanemar:'Svanemar',arnesson:'Arnesson',spangberg:'Spångberg',thapper:'Thapper',hanas:'Hanäs',djordjic:'Bojan',niva:'Niva',andersson:'Janne',olsson:'Jonas'};
// Väljer något som inte använts de senaste gångerna och minns valet.
function choose(mem,key,list,n=1){
 const recent=Array.isArray(mem[key])?mem[key]:[];
 const pool=list.map((_,i)=>i).filter(i=>!recent.includes(i)),out=[];
 while(out.length<n&&pool.length)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
 mem[key]=[...recent,...out].slice(-KEEP);
 return out.map(i=>list[i]);
}
const ASKER={interview:'olof',press:'kukkasslan'};
function asked(log,type){
 return (log||[]).filter(x=>x&&x.type===type).flatMap(x=>(x.lines||[]).filter(([w])=>w===ASKER[type]).map(([,t])=>String(t).replace(/\s+/g,' ').slice(0,110))).slice(-9);
}
// Marlin 2026-12-28: mer göteborgshumor än stockholmsskämt. Bara ämnen, aldrig färdiga skämt.
const GBG=['spårvagnen: förseningar, hållplatser och medresenärer','regnet som kommer från sidan, och blåsten','Hisingen mot fastlandet, och bron emellan','Liseberg: köerna, chokladhjulet och Balder','Feskekörka, räkor och räkmackor','Danmarksbåten','Paddanbåtarna och de låga broarna','Poseidon på Götaplatsen','Avenyn sent på natten','kanelbullarna i Haga','Slottsskogen och sälarna','skärgården och färjan till Styrsö eller Brännö','Gamla Ullevi och läktaren','trafiken i Tingstadstunneln','Volvo','Kal och Ada','en riktigt torr göteborgsvits, en ordlek som den som säger den är alldeles för nöjd med','att allt är gött, även när det är katastrof','Göteborgarens underdrift: något enormt beskrivs som helt okej','byggkranarna och vägarbetena som aldrig blir klara'];
function gbg(mem){return `- GÖTEBORG: låt gärna en replik, där det faller sig naturligt, få göteborgsk humor med det här: ${choose(mem,'gbg',GBG,1)[0]}. Hitta på skämtet själv.`;}
function plan(sc,mem,log){
 if(!Object.hasOwn(ANGLES,sc?.type))return '';
 const out=['SAMTALSPLAN FÖR DEN HÄR SCENEN (styr ämnena, så att scenen inte blir lik de förra):'];
 const cast=sc.type==='interview'?[sc.player]:sc.type==='podcast'?[sc.call]:[...new Set(sc.lines.filter(l=>l.who==='kukkasslan').map(l=>l.to))];
 if(sc.type==='press'){
  const to=sc.lines.filter(l=>l.who==='kukkasslan').map(l=>l.to),angles=choose(mem,'press',ANGLES.press,2);
  out.push('- Fråga 1 handlar om vägen hit eller formen, med en ny ingång.',...angles.map((a,i)=>`- Fråga ${i+2} (till ${N[to[i+1]]}): ${a}.`));
 }else if(sc.type==='interview'){
  const [a,b]=choose(mem,'interview',ANGLES.interview,2);
  out.push('- Fråga 1 är den direkta reaktionen på matchen.',`- Fråga 2: ${a}.`,`- Fråga 3: ${b}.`);
 }else{
  const [a,b]=choose(mem,'podcast',ANGLES.podcast,2);
  if(sc.hosts?.length)out.push(traits(sc.hosts,mem));
  if(sc.derby)mem.derby=sc.derby; // så att samma derby inte tas upp i varje avsnitt
  out.push(`- Repliker i mallen om turneringens priser${sc.derby?', derbyt':''} och någons form behåller sitt ämne.`,`- Värdarnas snack, utöver turneringens siffror: ${a}.`,`- En av frågorna i samtalet: ${b}.`);
 }
 for(const p of cast){
  const themes=choose(mem,'p'+p,THEMES,2),last=mem['vana'+p],ok=!(p===1&&last)&&Math.random()<ROLE_CHANCE[p];mem['vana'+p]=ok;
  out.push(`- ${N[p]} kommer in på: ${themes.join('; ')}. Hans vanligaste skämt (${HABIT[p]}) ${ok?'får vara med i högst EN replik':'används INTE i den här scenen'}.`);
  if(p===0){const film=!mem.film&&Math.random()<FILM_CHANCE;mem.film=film;out.push(`- Isaks filmande, kameran och dokumentärerna ${film?'får nämnas i högst EN replik':'nämns INTE i den här scenen, av någon, även om utkastet, minnet eller nyheterna gör det'}.`);}
 }
 if(!cast.includes(1)||!mem.vana1)out.push('- Befordran, Jonatans titel och materialarjobbet nämns INTE i den här scenen, av någon, även om utkastet, minnet eller nyheterna gör det.');
 out.push(gbg(mem));
 const old=asked(log,sc.type);
 if(old.length)out.push('- Frågor som redan har ställts tidigare (ställ dem inte igen, inte heller omskrivna): '+old.map(x=>'"'+x+'"').join(' / '));
 return out.join('\n');
}
root.BB_AMNEN={past,pastText,plan,choose,traits,gbg,GBG,TRAITS,day,ANGLES,THEMES,HABIT};
})(window);

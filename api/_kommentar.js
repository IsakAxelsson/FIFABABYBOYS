'use strict';
// Vad Glenn och Niklas får prata om vid varje mål (Marlin 2026-12-28: för mycket statistik, samma siffror om och om igen,
// för mycket befordran, och hellre göteborgshumor än stockholmsskämt).
// AI:n fick alla kvällens siffror vid varje mål och använde dem varje gång. Nu avgör servern om repliken får ha en siffra,
// och skickar annars inte med dem. Siffrorna som skickas är alltid riktiga.
const SIFFRA_CHANS=.2,BEFORDRAN_CHANS=.04,GBG_CHANS=.45;
const VINKLAR=[
 'Hur målskytten är som person: välj en egenskap eller vana ur profilen som inte har nämnts i kväll.',
 'Samspelet mellan målskytten och den som passade, som två vänner och inte som statistik. Fanns ingen assist: att han gjorde allt själv.',
 'Kommentatorsbåset: något absurt som händer där inne just när målet kommer.',
 'Motståndarlaget och hur de måste känna sig nu.',
 'Vad de andra två i soffan tänker just nu.',
 'Känslan i matchen och vad som står på spel i den här ronden.',
 'En vardagsliknelse som ingen har hört förut.',
 'Niklas och Glenn är oense om något litet och onödigt kring målet.',
 'En torr ordvits på motståndarens namn eller landet eller staden de kommer från.',
 'Rent och ärligt beröm till målskytten, varmt och med en liten pik i slutet.',
 'Rent och ärligt beröm till passningen, varmt och med en liten pik i slutet. Fanns ingen assist: till modet att gå själv.',
 'Väldigt kort: bara ett utrop och några få ord.',
 'En påhittad, tydligt orimlig följd av målet ute på stan eller hemma hos någon.',
 'Målskyttens sätt att fira.'
];
const GBG=['spårvagnen som är försenad','regn från sidan','Liseberg','räkmackor','Feskekörka','Avenyn en lördagsnatt','Göta älv och en båt som ska förbi','Slottsskogen','Hisingen','färjan ut i skärgården','måsar som stjäl mat','Älvsborgsbron','Paddanbåten och låga broar','Haga och jättestora kanelbullar','Masthugget och alla trappor','Saltholmen och ett kallt dopp','Majorna','Lindholmen','Kungsportsplatsen och Kopparmärra','halv special','Delsjön','Nordstan','Långedrag och segelbåtar','grus och vägarbeten i hela stan'];
// Allt i listan används en gång innan något kommer igen.
const lotta=(lista,nyss,rand)=>{const n=new Set(nyss.filter(x=>lista.includes(x)).slice(1-lista.length)),kvar=lista.filter(x=>!n.has(x));return kvar[Math.floor(rand()*kvar.length)];};
function plan(said=[],facts='',rand=Math.random){
 const nyss=said.filter((x,i)=>x.at===undefined||x.at!==said[i-1]?.at),senast // två repliker vid samma mål räknas som en
 =said.at(-1)||{};
 const milstolpe=/MILSTOLPAR[^\n]*nådde just/.test(facts);
 const skytt=facts.match(/^HÄNDELSE: MÅL av (\p{L}+)/mu)?.[1];
 const hattrick=!!skytt&&facts.includes('\n'+skytt.toUpperCase()+': i den här matchen 3 mål');
 return{
  hattrick,
  siffra:milstolpe||(!senast.siffra&&rand()<SIFFRA_CHANS),milstolpe,
  befordran:!nyss.some(x=>x.befordran)&&rand()<BEFORDRAN_CHANS,
  vinkel:lotta(VINKLAR,nyss.map(x=>x.vinkel),rand),
  gbg:rand()<GBG_CHANS?lotta(GBG,nyss.map(x=>x.gbg),rand):null
 };
}
// Utan siffra skickas bara det som behövs för att veta vad som hände: händelsen, matchen, ronden och vem som gjorde målen.
function underlag(facts,p){
 facts=String(facts||'');
 if(p.siffra)return facts;
 return facts.split('\n\n').filter(b=>!/^(Kvällen hittills|Karriären totalt|Turnering:|SLUTSPELET|TITLAR JUST NU)/.test(b))
  .map(b=>b.split('\n').filter(r=>!/^MILSTOLPAR/.test(r)).map(r=>r.replace(/ I kväll \(alla matcher\) .*$/,'').replace(/ Siffrorna nedan är redan uppdaterade med målet\./,'')).join('\n')).filter(Boolean).join('\n\n');
}
function regler(p){
 return 'SÅ HÄR SKA DE HÄR REPLIKERNA VARA (går före profilerna, fördelningen fotboll/personligt och utkastet):\n'
  +(p.milstolpe?'- SIFFROR: en milstolpe nåddes just. Fira den, och nämn ingen annan siffra.\n'
   :p.siffra?'- SIFFROR: högst EN siffra totalt i svaret, en som är intressant och som inte finns i REDAN SAGT, varken siffran eller sorten (alltså inte ännu en räkning av samma spelares assist eller av hur många gånger någon har hittat någon). Finns ingen sådan: ingen siffra alls.\n'
   :'- SIFFROR: inga alls. Räkna inte mål, assist eller hur många gånger någon har hittat någon, varken i matchen, i kväll eller i karriären, och säg inte "andra målet" eller liknande.'+(p.hattrick?' Undantag: det är hattrick, och det ska firas.':'')+'\n')
  +(p.befordran?'- Jonatans dröm om befordran får nämnas som en kort bisak om han är inblandad.\n'
   :'- BEFORDRAN är uttjatat: nämn inte befordran, ledningen, möten, kontor, nycklar, titlar eller visitkort, och anspela inte på det. Kalla spelarna vid namn, inte vid titel.\n')
  +'- INNEHÅLL den här gången: '+p.vinkel+'\n'
  +'- HUMOR: göteborgshumor, alltså torra ordvitsar, värme, självironi och underdrifter. '+(p.gbg?'Väv gärna in '+p.gbg+' om det blir roligt på riktigt.':'Inga platsnamn den här gången.')+' Aldrig platser eller skämt från Stockholm, och aldrig två hopklistrade ord som utrop ("X och Y på Z"): det är uttjatat. Nämn inte derbyt mellan IFK Göteborg och BK Häcken.\n'
  +'- Niklas är fortfarande den hetsiga och Glenn den lugna och varma. Glenn ska inte förklara varje passning.';
}
// Slinker det ändå in används de färdiga replikerna i stället.
const TAL='(?:\\d+|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv|\\p{L}*ton|tjugo\\p{L}*|trettio\\p{L}*|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde|nionde|tionde|elfte|tolfte|\\p{L}*tonde)';
const RAKNAT=new RegExp('(?<!\\p{L})'+TAL+'(?::\\p{L}+)? (?:\\p{L}+ ){0,2}?(?:gång(?:en|er)?|assist(?:en)?|boll(?:en|ar|arna)|mål(?:et|en)?|passningar)(?!\\p{L})','iu');
const BEFORDRAN=/befordr|visitkort|materialarens? (?:titel|kontrakt)/i,STHLM=/stockholm|slussen|söder(?:malm)|stureplan|hornstull|kungsholm|västerbron|skansen|kungsträdgård|mälaren|gröna lund|östermalm|vasastan/i;
function bryter(text,p){
 if(!p.siffra&&RAKNAT.test(p.hattrick?text.replace(/(?<!\p{L})(tre|tredje) (raka )?mål(et|en)?/giu,''):text))return 'siffra';
 if(!p.befordran&&BEFORDRAN.test(text))return 'befordran';
 return STHLM.test(text)?'stockholm':null;
}
module.exports={plan,underlag,regler,bryter,VINKLAR,GBG};

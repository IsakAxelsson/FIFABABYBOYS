// Röster före Breaking News (Marlin 2026-12-23). Spelas in EN gång från Inställningar (admin) och återanvänds sedan gratis.
// Samma lista används av sidan och av api/ai-voice.js, så servern spelar aldrig in någon annan text.
// Byta eller göra om en replik: ge den en NY key. Då räknas den som ej inspelad och bara den spelas in.
(function(){
const NEW=[ // Marlin 2026-12-28: tio repliker räckte inte, en spelkväll har nästan trettio nyheter
 {key:'fisk-i-tidningen',who:'glenn',text:'Niklas, lägg undan korvbrödet. Det har hänt något, och jag tror tyvärr att det är på riktigt.'},
 {key:'faxen',who:'holmgren',text:'FAXEN LEVER! Jag trodde vi slängde den nittonhundranittioåtta, men nu spottar den ut en nyhet!'},
 {key:'kaffe-kallt',who:'glenn',text:'Jaha. Där blev kaffet kallt. Läs det här, så förstår ni varför.'},
 {key:'flamtande',who:'holmgren',text:'En praktikant kommer springande, han är alldeles svettig, och han viftar med ett PAPPER!'},
 {key:'lugnt-och-stilla',who:'glenn',text:'Vi hade det så lugnt och skönt här en stund. Det är slut med det nu.'},
 {key:'avbryt-allt',who:'holmgren',text:'Avbryt allt! Pausa matchen, pausa middagen, pausa förhållandet! Redaktionen har något!'},
 {key:'advokaten',who:'glenn',text:'Jag har pratat med advokaten. Hon sa: läs inte upp det. Så nu läser vi upp det.'},
 {key:'roda-telefonen',who:'holmgren',text:'Den röda telefonen ringer, Glenn! Den har ALDRIG ringt förut! Jag visste inte ens att den var inkopplad!'},
 {key:'last-det-tva-ganger',who:'glenn',text:'Jag har läst den här två gånger nu, och det blev bara dummare andra gången.'},
 {key:'trumvirvel',who:'holmgren',text:'Mina damer, herrar och materialare! Rikta blicken mot tidningen, för nu smäller det!'},
 {key:'grannen',who:'glenn',text:'Min granne ringde precis och frågade om det är sant. Jag är rädd att det är det.'},
 {key:'hemlig-kalla',who:'holmgren',text:'En källa i en buske med lösmustasch har just bekräftat alltihop!'},
 {key:'journalistpris',who:'glenn',text:'Det här vinner inga journalistpriser, det kan jag lova. Men läsa ska vi ju ändå.'},
 {key:'tryckpressen',who:'holmgren',text:'Tryckpressen skakar, svärtan stänker, chefredaktören ligger i fosterställning! EXTRA, EXTRA!'},
 {key:'skona-barnen',who:'glenn',text:'Finns det barn i rummet så är det läge att skicka ut dem på en promenad nu.'},
 {key:'duvan',who:'holmgren',text:'Det sitter en brevduva på mitt mixerbord! Den ser stressad ut, och den har NYHETER!'},
 {key:'inte-forvanad',who:'glenn',text:'Vet du, Niklas, jag är inte ens förvånad längre. Inte med de här tre.'},
 {key:'larmet',who:'holmgren',text:'Larmet går i hela huset! Är det brand? Nej, det är värre, det är en RUBRIK!'},
 {key:'farbror-berattar',who:'glenn',text:'Kom och sätt er en stund, så ska ni få höra vad som har hänt nu då.'},
 {key:'inga-byxor',who:'holmgren',text:'Jag hann inte ens få på mig byxorna! Så stor är den här nyheten, Glenn!'},
 {key:'bilen-igang',who:'glenn',text:'Niklas, har du bilen igång? Vi kan behöva åka härifrån när folk har läst det här.'},
 {key:'forsta-sidan',who:'holmgren',text:'Riv förstasidan! Kasta vädret! Strunta i korsordet! Det här måste ut NU!'},
 {key:'stavfel',who:'glenn',text:'Först trodde jag att det var ett stavfel. Det var det inte.'},
 {key:'minister',who:'holmgren',text:'Säg till regeringen, säg till kungahuset, säg till mannen i korvkiosken! Något har HÄNT!'},
 {key:'tyst-minut',who:'glenn',text:'Vi kanske ska ta en tyst minut först. Nej? Nej, då kör vi väl då.'},
 {key:'skvallret',who:'holmgren',text:'Åååh, det här är SAFTIGT! Jag borde skämmas, men jag har aldrig varit gladare!'},
 {key:'pinsamt',who:'glenn',text:'Usch, det här är pinsamt. Alltså inte för oss, men för någon annan i rummet.'},
 {key:'direktsandning',who:'holmgren',text:'Kamerorna rullar, håret ligger fel, och jag har ingen aning om vad som står här! Vi läser!'},
 {key:'mormor',who:'glenn',text:'Sånt här brukade min mormor kalla för rena rama eländet. Och hon hade sett en del.'},
 {key:'sista-varningen',who:'holmgren',text:'Sista varningen! Den som har dåligt samvete lämnar rummet, för här kommer SANNINGEN!'}
];
const OLD=[
 {key:'breaking',who:'holmgren',text:'BREEEAAAAKING NEEEEWS!'},
 {key:'pa-gang',who:'holmgren',text:'Nej men vad händer här då? Är det en nyhet på gång?'},
 {key:'stoppa-pressarna',who:'holmgren',text:'Stoppa pressarna! Eller starta dem! Jag vet inte hur det funkar, men NU HÄNDER DET NÅGOT!'},
 {key:'plingade',who:'glenn',text:'Alltså Niklas, nu plingade det till i telefonen här. Det här ser inte bra ut för någon.'},
 {key:'mackan',who:'holmgren',text:'Glenn, släpp mackan! Det har kommit in en lapp till redaktionen, och den är skriven i VERSALER!'},
 {key:'pa-min-tid',who:'glenn',text:'Oj oj oj. Det här hade vi aldrig släppt ut på min tid i Atalanta.'},
 {key:'hall-i-olen',who:'holmgren',text:'Håll i ölen, håll i kontrollen, håll i varandra! Här kommer en NYYYYHET!'},
 {key:'i-orat',who:'holmgren',text:'Jag får något i örat här… nej, det kan inte stämma. JO, DET STÄMMER!'},
 {key:'ring-mamma',who:'glenn',text:'Sätt er ner, grabbar. Och ring era mammor innan de läser det här.'},
 {key:'kallorna',who:'holmgren',text:'Källorna är osäkra, juristerna gråter, men vi kör ändå! BREAKING NEWS!'}
];
const LINES=[...NEW,...OLD];
// Servern väljer (api/news-archive.js?intro=): nyhet nummer n i ordningen får nästa replik i listan, så att alla skärmar
// säger samma sak och ingen replik kommer igen förrän alla inspelade har hörts, även från en spelkväll till nästa.
const FIRST=48; // nyhet nummer 48 är den första efter bytet och börjar på de nya
function turn(n,have){
 const ready=LINES.filter(l=>have.includes(l.key));
 return ready.length?ready[(((n-FIRST)%ready.length)+ready.length)%ready.length]:null;
}
// Reserv om servern inte svarar: de tio första, som alltid är inspelade. Aldrig samma två gånger i rad.
function pick(id,last){
 let h=2166136261;for(const c of String(id)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
 let i=(h>>>0)%OLD.length;if(OLD[i].key===last)i=(i+1)%OLD.length;
 return OLD[i];
}
const out={LINES,OLD,pick,turn,url:key=>'https://xcdbglfngfcmjsgkwntd.supabase.co/storage/v1/object/public/babyboys-voices/ai-nyheter/'+key+'.mp3'};
if(typeof module!=='undefined'&&module.exports)module.exports=out;else window.BB_NEWS_INTRO=out;
})();

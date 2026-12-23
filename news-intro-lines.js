// Röster före Breaking News (Marlin 2026-12-23). Spelas in EN gång från Inställningar (admin) och återanvänds sedan gratis.
// Samma lista används av sidan och av api/ai-voice.js, så servern spelar aldrig in någon annan text.
// Byta eller göra om en replik: ge den en NY key. Då räknas den som ej inspelad och bara den spelas in.
(function(){
const LINES=[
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
// Nyhetens id avgör repliken, så att alla skärmar säger samma sak samtidigt. Aldrig samma två gånger i rad.
function pick(id,last){
 let h=2166136261;for(const c of String(id)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
 let i=(h>>>0)%LINES.length;if(LINES[i].key===last)i=(i+1)%LINES.length;
 return LINES[i];
}
const out={LINES,pick,url:key=>'https://xcdbglfngfcmjsgkwntd.supabase.co/storage/v1/object/public/babyboys-voices/ai-nyheter/'+key+'.mp3'};
if(typeof module!=='undefined'&&module.exports)module.exports=out;else window.BB_NEWS_INTRO=out;
})();

// Glenns och Niklas munnar i kommentatorsrutan (Marlin 2026-12-27).
// Med röst följer munnen ljudet. Utan röst rör den sig ungefär så länge som repliken tar att läsa.
(function(){
'use strict';
const readTime=text=>{const n=String(text||'').trim().length;return n?Math.min(7000,Math.max(1000,n*55)):0;};
// "…" betyder att repliken inte är klar än. Holmgren pratar alltid före Glenn.
const plan=(holm,glenn)=>[['holmgren',holm],['glenn',glenn]].filter(([,t])=>t&&t.trim()&&t.trim()!=='…').map(([who,t])=>({who,ms:readTime(t)}));

const face=who=>document.querySelector(who==='glenn'?'.scene .glenn-pixel':'.scene .holm-portrait');
let flap=null,next=null,voice=null;
function stop(){
 clearInterval(flap);clearTimeout(next);flap=next=null;
 for(const who of ['holmgren','glenn'])face(who)?.classList.remove('bb-pratar');
}
function start(who){
 stop();const f=face(who);if(!f)return;
 let open=true;f.classList.add('bb-pratar');
 flap=setInterval(()=>{open=!open&&Math.random()>.15;f.classList.toggle('bb-pratar',open);},150);
}
function read(list){
 stop();if(!list.length)return;
 const [now,...rest]=list;start(now.who);next=setTimeout(()=>read(rest),now.ms);
}
// Kopplar munnen till ett ljud. Pausat, avbrutet och färdigt ljud stänger munnen.
function follow(audio,who){
 audio.addEventListener('playing',()=>{voice=audio;start(who);});
 const end=()=>{if(voice===audio){voice=null;stop();}};
 for(const e of ['pause','ended','error'])audio.addEventListener(e,end);
}
window.BB_MUN={follow,plan,readTime};

if(typeof document==='undefined')return;
let last='';
function changed(){
 const h=document.getElementById('quote')?.textContent||'',g=document.getElementById('quoteGlenn')?.textContent||'',key=h+'\n'+g;
 if(key===last)return;
 last=key;if(!voice)read(plan(h,g));
}
function watch(){
 const box=document.querySelector('.scene .v8-bubbles');if(!box)return;
 // Vänta tills index.html har delat upp repliken i två bubblor.
 let t=null;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(changed,30);}).observe(box,{childList:true,characterData:true,subtree:true});
 changed();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
})();

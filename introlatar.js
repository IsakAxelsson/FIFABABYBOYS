/* Introlåtar (Marlin 2026-12-28): "Direktsändning" till finalstudion och "Soffgroove" till podden.
   Låten spelas en gång medan scenen laddar, bara på datorn. Skärmen där scenen beställs säger till de andra via
   samspel.js, för det är oftast mobilen och den är tyst. Megafonen stänger av låten. Kostar inget. */
(function(root){
'use strict';
const SONGS={studio:'/ljud/intro-studio.mp3',podcast:'/ljud/intro-podd.mp3'};
const LOUD=.8,DUCKED=.22,WAIT_MS=90000;
const ready={};
let now=null; // {type,au,timer}

function stop(type){
 if(!now||(type&&now.type!==type))return;
 const {au,timer}=now;now=null;clearInterval(timer);au.onended=au.onerror=null;au.pause();
}
// wait: något annat visas och låten får vänta. talking: Glenn, Niklas eller kören låter, då sänks låten.
function play(type,{wait=()=>false,talking=()=>false,blocked}={}){
 if(!Object.hasOwn(SONGS,type)||root.bbVoicesMuted?.())return false;
 stop();
 const au=ready[type]||new Audio(SONGS[type]),since=Date.now(),me={type,au};let started=false;
 now=me;au.currentTime=0;
 const step=()=>{
  if(now!==me)return;
  if(root.bbVoicesMuted?.())return stop();
  if(!started){
   if(wait()){if(Date.now()-since>WAIT_MS)stop();return;}
   started=true;au.volume=talking()?DUCKED:LOUD;
   au.play().catch(e=>{if(now!==me)return;if(e?.name==='NotAllowedError')blocked?.();stop();});
   return;
  }
  // Glider mjukt mellan låg och hög volym
  const to=talking()?DUCKED:LOUD;au.volume=Math.max(0,Math.min(1,au.volume+Math.max(-.12,Math.min(.06,to-au.volume))));
 };
 au.onended=au.onerror=()=>{if(now===me)stop();};
 me.timer=setInterval(step,100);step();
 return true;
}
root.BB_INTRO={play,stop,has:type=>Object.hasOwn(SONGS,type),playing:()=>now?.type||null};
if(typeof document!=='undefined'){
 root.addEventListener('bb-mute-change',()=>{if(root.bbVoicesMuted?.())stop();});
 // Hämtas i förväg på datorn, så att låten börjar direkt
 root.addEventListener('load',()=>{if(matchMedia('(pointer:coarse)').matches)return;for(const [type,src] of Object.entries(SONGS)){const au=new Audio(src);au.preload='auto';ready[type]=au;}});
}
})(typeof window==='undefined'?globalThis:window);

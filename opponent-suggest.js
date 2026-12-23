/* Namnförslag för motståndarlag i "Ny match" (Marlin 2026-12-23).
   Förslagen hämtas ur alla sparade matcher, så varje nytt lag kommer med automatiskt nästa gång. */
(function(root){
 'use strict';
 const MAX=6;
 // Jämförelsenyckel: struntar i stora/små bokstäver, accenter och extra mellanslag.
 const key=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 // "Barcelona (andra halvlek)" är samma lag som "Barcelona".
 const tidy=s=>String(s??'').replace(/\s*\([^)]*\)/g,' ').replace(/\s+/g,' ').trim();
 const capitals=s=>(s.match(/\p{Lu}/gu)||[]).length;
 const titled=s=>s.replace(/(^|[\s-])(\p{Ll})/gu,(_,gap,letter)=>gap+letter.toUpperCase());

 // Alla lag i sparade matcher: [{key,name,count}]. Vid olika stavning vinner den med flest versaler (PSG före Psg).
 function teams(evenings){
  const found=new Map();
  for(const e of evenings||[])for(const t of e.tournaments||[])for(const m of t.matches||[]){
   const name=tidy(m.opponent),k=key(name);if(!k)continue;
   const team=found.get(k);
   if(!team)found.set(k,{key:k,name,count:1});
   else{team.count++;if(capitals(name)>capitals(team.name))team.name=name;}
  }
  return [...found.values()].map(t=>({...t,name:titled(t.name)}));
 }
 // Först lag som börjar på texten, sedan lag där ett senare ord gör det ("united"). Vanligast först.
 function suggest(evenings,text){
  const q=key(text);if(!q)return [];
  const rank=t=>t.key.startsWith(q)?0:t.key.split(/[\s-]/).some(w=>w.startsWith(q))?1:2;
  const hits=teams(evenings).map(t=>({...t,rank:rank(t)})).filter(t=>t.rank<2)
   .sort((a,b)=>a.rank-b.rank||b.count-a.count||a.name.localeCompare(b.name,'sv')).slice(0,MAX).map(t=>t.name);
  return hits.length===1&&hits[0]===String(text).trim()?[]:hits;
 }
 // Känt lag får sin vanliga stavning; nya namn sparas som de skrevs, utan extra mellanslag.
 function spelling(evenings,text){
  const clean=String(text??'').replace(/\s+/g,' ').trim();
  return teams(evenings).find(t=>t.key===key(clean))?.name||clean;
 }
 root.BB_OPPONENTS={teams,suggest,spelling};
 if(typeof document==='undefined')return;

 function show(input){
  const box=document.getElementById('opponentSuggest');if(!box)return;
  box.replaceChildren(...suggest(state.evenings,input.value).map(name=>{
   const b=document.createElement('button');b.type='button';b.textContent=name;
   b.onclick=()=>{input.value=name;box.replaceChildren();};
   return b;
  }));
 }
 document.addEventListener('input',e=>{if(e.target.id==='opponent')show(e.target);});
 const start=root.createMatch;
 root.createMatch=function(...a){
  const input=document.getElementById('opponent');
  if(input)input.value=spelling(state.evenings,input.value);
  return start.apply(this,a);
 };
})(window);

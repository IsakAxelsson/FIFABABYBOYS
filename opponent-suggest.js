/* Namnförslag för motståndarlag i "Ny match" (Marlin 2026-12-23).
   Förslagen kommer från laglistan i opponent-teams.js, inte från gamla matcher (där finns felstavningar).
   Lag som saknas i listan och skrivs in för hand från och med NEW_FROM föreslås också nästa gång. */
(function(root){
 'use strict';
 const MAX=8,NEW_FROM='2026-12-23';
 const LETTERS={'ø':'o','ł':'l','ı':'i','æ':'ae','ß':'ss'};
 // Jämförelsenyckel: struntar i stora/små bokstäver, accenter och skiljetecken.
 const key=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[øłıæß]/g,c=>LETTERS[c]).replace(/['’.]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const clean=s=>String(s??'').replace(/\s+/g,' ').trim();

 // Laglistan först, sedan nya handskrivna lag med stavningen från första gången de lades in.
 function teams(evenings){
  const found=new Map();
  const add=name=>{const k=key(name);if(k&&!found.has(k))found.set(k,name);};
  (root.BB_TEAMS||[]).forEach(add);
  (evenings||[]).flatMap(e=>(e.tournaments||[]).flatMap(t=>t.matches||[]))
   .filter(m=>String(m.date||'')>=NEW_FROM).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0)
   .forEach(m=>add(clean(m.opponent)));
  return [...found].map(([k,name])=>({key:k,name}));
 }
 // 0 = namnet börjar på texten, 1 = ett senare ord gör det ("united"), 2 = ingen träff. "man c" hittar Manchester City.
 function rank(name,q){
  const words=key(name).split(' '),parts=q.split(' ');
  const at=words.findIndex((_,i)=>parts.every((p,j)=>words[i+j]?.startsWith(p)));
  return at<0?2:at?1:0;
 }
 function suggest(evenings,text){
  const q=key(text);if(!q)return [];
  const aliases=root.BB_TEAM_ALIASES||{};
  const hits=teams(evenings).map(t=>({name:t.name,rank:Math.min(rank(t.name,q),rank(aliases[t.name]||'',q))}))
   .filter(t=>t.rank<2).sort((a,b)=>a.rank-b.rank).slice(0,MAX).map(t=>t.name);
  return hits.length===1&&hits[0]===clean(text)?[]:hits;
 }
 // Känt lag får listans stavning; nya namn sparas som de skrevs, utan extra mellanslag.
 function spelling(evenings,text){
  return teams(evenings).find(t=>t.key===key(text))?.name||clean(text);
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

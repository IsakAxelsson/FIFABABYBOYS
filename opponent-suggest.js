/* Namnförslag för motståndarlag i "Ny match" och för vårt eget lag i "Turnering" (Marlin 2026-12-23).
   Förslagen kommer från laglistan i opponent-teams.js, inte från gamla matcher (där finns felstavningar).
   Lag som saknas i listan och skrivs in för hand från och med NEW_FROM föreslås också nästa gång. */
(function(root){
 'use strict';
 const MAX=6,NEW_FROM='2026-12-23';
 const LETTERS={'ø':'o','ł':'l','ı':'i','æ':'ae','ß':'ss'};
 // Jämförelsenyckel: struntar i stora/små bokstäver, accenter och skiljetecken.
 const key=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[øłıæß]/g,c=>LETTERS[c]).replace(/['’.]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const clean=s=>String(s??'').replace(/\s+/g,' ').trim();

 // VM spelas med landslag, Champions League med klubblag (Marlin 2026-12-24). Okänd turnering ger undefined = alla lag.
 const isNational=type=>/^vm/i.test(type||'')?true:/^(champions league|cl)/i.test(type||'')?false:undefined;
 // Laglistan först, sedan nya handskrivna lag med stavningen från första gången de lades in.
 function teams(evenings){
  const found=new Map();
  const nations=new Set(root.BB_NATIONAL_TEAMS||[]);
  const add=(name,national)=>{const k=key(name);if(k&&!found.has(k))found.set(k,{key:k,name,national});};
  (root.BB_TEAMS||[]).forEach(name=>add(name,nations.has(name)));
  (evenings||[]).flatMap(e=>(e.tournaments||[]).flatMap(t=>{
    const matches=t.matches||[],national=isNational(t.type);
    return [{name:t.team,at:String(matches[0]?.date||e.date||''),national},...matches.map(m=>({name:m.opponent,at:String(m.date||''),national}))];
   })).filter(x=>x.at>=NEW_FROM).sort((a,b)=>a.at<b.at?-1:a.at>b.at?1:0)
   .forEach(x=>add(clean(x.name),x.national));
  return [...found.values()];
 }
 // 0 = namnet börjar på texten, 1 = ett senare ord gör det ("united"), 2 = ingen träff. "man c" hittar Manchester City.
 function rank(name,q){
  const words=key(name).split(' '),parts=q.split(' ');
  const at=words.findIndex((_,i)=>parts.every((p,j)=>words[i+j]?.startsWith(p)));
  return at<0?2:at?1:0;
 }
 // first = lag som ska ligga först (förra motståndaren vid dubbelmöte), även innan man har skrivit något.
 // type = turneringen, så att bara landslag eller bara klubblag föreslås.
 function suggest(evenings,text,first='',type=''){
  const q=key(text);if(!q)return first?[first]:[];
  const aliases=root.BB_TEAM_ALIASES||{};
  const national=isNational(type);
  const hits=teams(evenings).filter(t=>national===undefined||t.national===undefined||t.national===national).map(t=>({name:t.name,rank:Math.min(rank(t.name,q),rank(aliases[t.name]||'',q)<2?1:2)}))
   .filter(t=>t.rank<2).sort((a,b)=>(b.name===first)-(a.name===first)||a.rank-b.rank).slice(0,MAX).map(t=>t.name);
  return hits.length===1&&hits[0]===clean(text)?[]:hits;
 }
 // Känt lag får listans stavning; nya namn sparas som de skrevs, utan extra mellanslag.
 function spelling(evenings,text){
  const k=key(text),alias=Object.entries(root.BB_TEAM_ALIASES||{}).find(([,other])=>key(other)===k)?.[0];
  return alias||teams(evenings).find(t=>t.key===k)?.name||clean(text);
 }
 // Dubbelmöte (Marlin 2026-12-23): bara i Champions League, aldrig i VM. Slutspelsfaserna före finalen är två
 // matcher mot samma lag, så efter en första match i vald fas är nästa match returen.
 const TWO_LEGS=['Sextondelsfinal','Åttondelsfinal','Kvartsfinal','Semifinal'];
 function returnOpponent(evenings,tournament,phase){
  if(!/^(champions league|cl)/i.test(tournament?.type||'')||!TWO_LEGS.includes(phase))return '';
  const played=(tournament.matches||[]).filter(m=>m.finished),last=key(played.at(-1)?.opponent);
  if(!last)return '';
  let legs=0;
  for(let i=played.length-1;i>=0&&played[i].phase===phase&&key(played[i].opponent)===last;i--)legs++;
  return legs===1?spelling(evenings,played.at(-1).opponent):'';
 }
 // Fasen som fylls i på nästa match (Marlin 2026-12-24): ett steg upp efter varje slutspelsmatch, men i
 // Champions League först efter returen. Gruppspelets längd vet vi inte, så där byter man själv.
 const LADDER=[...TWO_LEGS,'Final'];
 function nextPhase(tournament){
  const phases=(tournament?.matches||[]).map(m=>m.phase).filter(p=>p!=='Annat'),last=phases.at(-1),step=LADDER.indexOf(last);
  if(step<0)return 'Gruppspel';
  const firstLeg=isNational(tournament.type)===false&&TWO_LEGS.includes(last)&&phases.at(-2)!==last;
  return firstLeg?last:LADDER[step+1]||last;
 }
 root.BB_OPPONENTS={teams,suggest,spelling,returnOpponent,nextPhase};
 if(typeof document==='undefined')return;

 // Skrivfält -> rutan under där förslagen visas.
 const FIELDS={opponent:'opponentSuggest',tteam:'teamSuggest'};
 function show(id){
  const input=document.getElementById(id),box=document.getElementById(FIELDS[id]);if(!input||!box)return;
  const back=id==='opponent'?returnOpponent(state.evenings,activeT(),document.getElementById('phase')?.value):'';
  const type=id==='tteam'?document.getElementById('ttype')?.value:activeT()?.type;
  box.replaceChildren(...suggest(state.evenings,input.value,back,type).map(name=>{
   const b=document.createElement('button');b.type='button';b.textContent=name===back?'Returmöte: '+name:name;
   b.onclick=()=>{input.value=name;box.replaceChildren();};
   return b;
  }));
 }
 document.addEventListener('input',e=>{if(Object.hasOwn(FIELDS,e.target.id))show(e.target.id);});
 document.addEventListener('change',e=>{if(e.target.id==='phase')show('opponent');if(e.target.id==='ttype')show('tteam');});
 // Fyll i fasen när "Ny match" öppnas. Den går att ändra som vanligt, och returmötets lag visas direkt.
 const openMatch=root.newMatch;
 root.newMatch=function(...a){
  const result=openMatch.apply(this,a),phase=document.getElementById('phase');
  if(phase){phase.value=nextPhase(activeT());show('opponent');}
  return result;
 };
 // Rätta stavningen precis innan matchen eller turneringen skapas.
 function spellBefore(fn,id){
  const original=root[fn];
  root[fn]=function(...a){
   const input=document.getElementById(id);
   if(input)input.value=spelling(state.evenings,input.value);
   return original.apply(this,a);
  };
 }
 spellBefore('createMatch','opponent');
 spellBefore('createTournament','tteam');
})(window);

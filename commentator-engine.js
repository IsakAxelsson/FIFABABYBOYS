/* Väljer kommentarer. Skriver inga nya texter: använder bankerna i index.html
   och egna rader från commentator-lines.js.
   Utbytbar källa: ersätt window.BB_PICK_LINE(context, candidates) för t.ex. AI senare. */
(()=>{
 'use strict';
 const own=window.BB_OWN_LINES||{};
 const KEY='babyboys-used-lines-v2';
 const uniq=a=>[...new Set(a)];
 const tailOf=l=>l.includes('! ')?l.slice(l.indexOf('! ')+2):l;
 const openOf=l=>l.slice(0,l.indexOf('!')+1);
 const sentences=t=>t.match(/[^.!?]+[.!?]+/g)?.map(x=>x.trim())||[t];
 // Banken har 1 000 rader men är 20 inledningar × ett fåtal poänger + utfyllnad.
 // Dela upp den så att varje poäng bara räknas, och används, en gång.
 const split=kind=>{
  const lib=V8_ACTION_LIBRARY[kind],tails=lib.map(tailOf),counts={};
  const last=t=>{const s=sentences(t);return s.length>1?s[s.length-1]:null;};
  tails.forEach(t=>{const f=last(t);if(f)counts[f]=(counts[f]||0)+1;});
  const isFiller=f=>counts[f]>=5;
  const fillers=Object.keys(counts).filter(isFiller);
  const cores=uniq(tails.map(t=>{const f=last(t);return f&&isFiller(f)?t.slice(0,t.length-f.length).trim():t;}));
  return {openings:uniq(lib.map(openOf)),cores,fillers};
 };
 const bank={g:split('g'),a:split('a')};
 // Den äldre spelarspecifika banken låg kvar i filen men användes aldrig. Rad 0–4 är situationsrader.
 const oldTails=(i,k)=>uniq((HOLMGREN_LINES[k+i]||[]).slice(5).filter(l=>l.includes(' från '+PEOPLE[i]+'! ')).map(tailOf));

 let memory=null;
 const evening=()=>(typeof activeE==='function'&&activeE()?.id)||'none';
 function used(){
  const id=evening();
  if(memory?.id===id)return memory;
  try{memory=JSON.parse(localStorage.getItem(KEY)||'null');}catch{memory=null;}
  if(memory?.id!==id||!Array.isArray(memory.lines))memory={id,lines:[]};
  return memory;
 }
 function remember(line){
  const m=used();m.lines=m.lines.filter(x=>x!==line);m.lines.push(line);
  try{localStorage.setItem(KEY,JSON.stringify(m));}catch{}
 }
 const random=a=>a[Math.floor(Math.random()*a.length)];
 // Oanvända rader först. När allt är använt: välj bland de som användes för längst sedan.
 function pick(lines,context){
  lines=uniq(lines).filter(Boolean);
  if(!lines.length)return '';
  const order=used().lines,fresh=lines.filter(l=>!order.includes(l));
  const pool=fresh.length?fresh:[...lines].sort((a,b)=>order.indexOf(a)-order.indexOf(b)).slice(0,Math.max(1,Math.ceil(lines.length/5)));
  const line=(typeof window.BB_PICK_LINE==='function'&&window.BB_PICK_LINE(context,pool))||random(pool);
  remember(line);return line;
 }
 const unused=lines=>lines.filter(l=>!used().lines.includes(l));
 const name=i=>PEOPLE[i];
 const fill=(l,i,c)=>l.replaceAll('{n}',name(i)).replaceAll('{name}',name(i)).replaceAll('{matchN}',c.matchN).replaceAll('{eveningN}',c.eveningN);
 function situation(i,k){
  const j=k==='g'?0:1,m=activeM(),e=totals();
  const pts=x=>e[x][0]+e[x][1];
  const before=pts(i)-1,others=[0,1,2].filter(x=>x!==i).map(pts),best=Math.max(...others);
  return {player:name(i),kind:k,matchN:m?.s?.[i]?.[j]||0,eveningN:e[i][j]||0,takesLead:k==='g'&&before<=best&&pts(i)>best};
 }
 const punchPool=(i,k)=>[...bank[k].cores,...bank[k].fillers,...oldTails(i,k)];
 const lastOpening={};
 const passOpenings=uniq(V8_ACTION_LIBRARY.a.slice(0,400).map(openOf)); // bara de som faktiskt handlar om en passning
 function opening(i,k,all=bank[k].openings){
  const recent=lastOpening[k]||[];
  const o=random(all.filter(x=>!recent.includes(x)));
  lastOpening[k]=[...recent,o].slice(-12);
  return o.replaceAll('{n}',name(i));
 }
 window.v8Punchline=(i,k)=>{const c=situation(i,k);return fill(pick(punchPool(i,k),c),i,c);};
 window.v8AssistShort=i=>opening(i,'a',passOpenings).replace(/!$/,'.');
 window.v8ActionQuote=(i,k)=>{
  const c=situation(i,k),old=HOLMGREN_LINES[k+i]||[],kind=k==='g'?'goal':'assist';
  // 1. Situationen går först, om det finns en oanvänd rad som passar.
  const special=k==='g'?[
   ...(c.matchN===3?[...(own.hattrick||[]),old[4]]:[]),
   ...(c.takesLead&&c.eveningN>1?own.takesLead||[]:[]),
   ...(c.eveningN===1?[...(own.firstOfEvening||[]),old[1]]:[])
  ].filter(Boolean):[];
  const hit=unused(special);
  if(hit.length)return fill(pick(hit,c),i,c);
  // 2. Ibland en rad som bara gäller den här spelaren, eller en egen rad.
  const mine=unused([...(own.players?.[name(i)]?.[kind]||[]),...(own[kind]||[]),...(V8_PLAYER_LINES[i]?.[k]||[])]);
  if(mine.length&&Math.random()<0.35)return fill(pick(mine,c),i,c);
  // 3. Annars inledning + en poäng som inte har använts i kväll.
  return opening(i,k)+' '+fill(pick(punchPool(i,k),c),i,c);
 };
 window.v8LifecycleQuote=kind=>V8_LIFECYCLE_QUOTES[kind]?.length?pick(V8_LIFECYCLE_QUOTES[kind],{kind}):null;
 const redIndex={};
 window.redCardQuote=i=>{
  const lines=RED_CARD_LINES.map((f,n)=>{const key='röd:'+n;redIndex[key]=f;return key;});
  return redIndex[pick(lines,{player:name(i),kind:'red'})](name(i));
 };
 // Tidigare fick Glenn exakt samma slutreplik var tredje gång. Nu talar en i taget vid start, slut osv.
 let turn=Math.random()<.5;
 window.v8FormatSpeakers=line=>/^(HOLMGREN|GLENN):/.test(line)?line:((turn=!turn)?'HOLMGREN: ':'GLENN: ')+line;
})();

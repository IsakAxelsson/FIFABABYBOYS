/* Väljer kommentarer. Källor: commentator-bank.js (nya repliker), egna rader i
   commentator-lines.js och, som reserv, de äldre bankerna i index.html.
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
 const B=window.BB_BANK;
 const assistShort=i=>opening(i,'a',passOpenings).replace(/!$/,'.');
 const SPEAKER={H:'HOLMGREN: ',G:'GLENN: '};
 const other=w=>w==='H'?'G':'H';
 const oldLine=(i,k,c)=>opening(i,k)+' '+fill(pick(punchPool(i,k),c),i,c);
 // En replik för mål ('g') eller assist ('a') från en viss figur.
 function line(i,k,who){
  const c={...situation(i,k),speaker:who},kind=k==='g'?'goal':'assist';
  const special=k!=='g'?[]:[
   [c.matchN>=4&&Math.random()<.5,'goalRush'],[c.matchN===3,'hattrick'],
   [c.takesLead&&c.eveningN>1,'takesLead'],[c.eveningN===1,'firstOfEvening']
  ].filter(x=>x[0]).map(x=>unused([...(own[x[1]]||[]),...B[x[1]][who]]));
  const hit=special.find(x=>x.length);
  if(hit)return fill(pick(hit,c),i,c);
  const mine=unused([...(own.players?.[name(i)]?.[kind]||[]),...(own[kind]||[]),...B.player[name(i)][kind][who]]);
  if(mine.length&&Math.random()<.3)return fill(pick(mine,c),i,c);
  const fresh=unused(B[kind][who]);
  if(fresh.length&&Math.random()<.85)return fill(pick(fresh,c),i,c);
  return unused(punchPool(i,k)).length?oldLine(i,k,c):fill(pick(B[kind][who],c),i,c);
 }
 const withLore=(text,who)=>Math.random()<1/18?text+' '+pick(B.lore[who],{speaker:who,kind:'lore'}):text;
 window.bbGoalQuote=(i,assister)=>{
  const mode=v8NextSpeakerMode(); // 0 = Holmgren, 1 = Glenn, 2 = båda
  if(mode<2){
   const who=mode?'G':'H',text=line(i,'g',who);
   return SPEAKER[who]+(assister!==null?text+' '+assistShort(assister):withLore(text,who));
  }
  if(assister!==null){
   const who=Math.random()<.5?'H':'G',parts={[who]:line(i,'g',who),[other(who)]:line(assister,'a',other(who))};
   return SPEAKER.H+parts.H+'\n'+SPEAKER.G+parts.G;
  }
  const c=situation(i,'g'),talk=unused(B.dialog);
  if(talk.length){const [h,g]=fill(pick(talk,c),i,c).split(' | ');return SPEAKER.H+h+'\n'+SPEAKER.G+g;}
  return SPEAKER.H+line(i,'g','H')+'\n'+SPEAKER.G+fill(pick(bank.g.cores,c),i,c);
 };
 // Figurerna turas om vid avspark, slutsignal, rött kort osv.
 let turn=Math.random()<.5;
 const next=()=>(turn=!turn)?'H':'G';
 window.v8LifecycleQuote=kind=>{const who=next();return B[kind]?SPEAKER[who]+pick(B[kind][who],{kind,speaker:who}):null;};
 window.redCardQuote=i=>{const who=next();return SPEAKER[who]+pick(B.red[who],{player:name(i),kind:'red',speaker:who}).replaceAll('{n}',name(i));};
 window.v8FormatSpeakers=text=>/^(HOLMGREN|GLENN):/.test(text)?text:SPEAKER[next()]+text;
 // Hälsningen när sidan öppnas. Claudes nyaste omgång gäller; annars de gamla raderna utan verkliga karriärer.
 const welcome=window.BB_CLAUDE_LINES?.welcome;
 V8_WELCOMES.splice(0,V8_WELCOMES.length,...(welcome?.length?welcome:[...V8_WELCOMES.filter(x=>!/Bergamo|Premier League/.test(x)),...['H','G'].flatMap(w=>B.newEvening[w].map(x=>SPEAKER[w]+x))]));
})();

/* Två admin-skärmar samtidigt (Marlin 2026-12-27): mål kan matas in på mobilen och datorn om vartannat.
   Hela statistiken sparas i en rad. Har en annan skärm hunnit spara före läggs ändringarna ihop i stället för att skrivas över.
   merge(base,mine,theirs): base = det skärmen senast hade gemensamt med databasen, mine = skärmen nu, theirs = databasen nu. */
(function(root){
 'use strict';
 const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 // Databasen sorterar om nycklarna, så ordningen får inte spela någon roll.
 function same(a,b){
  if(a===b)return true;
  if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>same(x,b[i]));
  if(!isObj(a)||!isObj(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>has(b,k)&&same(a[k],b[k]));
 }
 // Mål, assist och röda kort räknas ihop: +1 på mobilen och +1 på datorn blir +2.
 const count=(b,m,t)=>m.map((row,i)=>row.map((n,j)=>Math.max(0,(t[i]?.[j]||0)+(n||0)-(b[i]?.[j]||0))));
 // Loggar: det som har lagts till läggs sist, det som har ångrats tas bort (det senaste likadana).
 function log(b,m,t,alike){
  let p=0;while(p<b.length&&p<m.length&&same(b[p],m[p]))p++;
  let q=0;while(q<b.length-p&&q<m.length-p&&same(b[b.length-1-q],m[m.length-1-q]))q++;
  const gone=b.slice(p,b.length-q),added=m.slice(p,m.length-q),out=[...t];
  if(gone.length&&same(out.slice(p,p+gone.length),gone)){out.splice(p,gone.length,...added);return out;}
  for(const x of gone.reverse()){
   let n=out.findLastIndex(y=>same(x,y));if(n<0&&alike)n=out.findLastIndex(y=>alike(x,y));
   if(n>=0)out.splice(n,1);
  }
  return [...out,...added];
 }
 const goals=m=>(m.goalLog||[]).map((g,i)=>[g,m.assistLog?.[i]??null]); // skytt och passare hör ihop
 const DOUBLE_MS=5000;
 function forget(m,k){const n=(m.times||[]).findLastIndex(x=>x.k===k);if(n>=0)m.times.splice(n,1);}
 // Samma mål eller assist intryckt på båda skärmarna inom fem sekunder räknas en gång: trycket härifrån stryks.
 function dropDoubles(b,m,t){
  const fresh=l=>(l||[]).filter(x=>!(b.times||[]).some(y=>same(x,y))),theirs=fresh(t.times);
  const fromEnd=(times,x)=>times.slice(times.indexOf(x)+1).filter(y=>y.k===x.k).length;
  const nth=(list,v,skip)=>{for(let i=list.length-1;i>=0;i--)if(list[i]===v&&skip--===0)return i;return -1;};
  for(const x of fresh(m.times)){
   const n=theirs.findIndex(y=>y.k===x.k&&Math.abs(y.at-x.at)<DOUBLE_MS);if(n<0)continue;
   const y=theirs.splice(n,1)[0],p=Number(x.k[1]),skip=fromEnd(m.times,x);
   m.s[p][x.k[0]==='g'?0:1]--;
   const a=nth(m.acts||[],x.k,skip);if(a>=0)m.acts.splice(a,1);
   if(x.k[0]==='g'){
    const g=nth(m.goalLog||[],p,skip),tg=nth(t.goalLog||[],p,fromEnd(t.times,y));
    const by=g<0?null:m.assistLog?.[g]??null;
    if(g>=0){m.goalLog.splice(g,1);m.assistLog?.splice(g,1);}
    if(by!==null&&tg>=0&&t.assistLog&&t.assistLog[tg]==null)t.assistLog[tg]=by; // passningen kan ha tryckts in bara här
   }
   m.times.splice(m.times.indexOf(x),1);
  }
 }
 function match(b,m,t){
  dropDoubles(b,m,t);
  const out=object(b,m,t,['s','acts','goalLog','assistLog','times']);
  if(m.times||t.times)out.times=log(b.times||[],m.times||[],t.times||[]);
  out.s=count(b.s,m.s,t.s);
  if(m.acts||t.acts)out.acts=log(b.acts||[],m.acts||[],t.acts||[]);
  if(m.goalLog||t.goalLog){
   const g=log(goals(b),goals(m),goals(t),(x,y)=>x[0]===y[0]);
   out.goalLog=g.map(x=>x[0]);if(m.assistLog||t.assistLog)out.assistLog=g.map(x=>x[1]);
  }
  return out;
 }
 const withIds=(...lists)=>lists.some(l=>l.length)&&lists.every(l=>l.every(x=>isObj(x)&&x.id!==undefined));
 function byId(b,m,t){
  const find=(l,x)=>l.find(y=>y.id===x.id),out=[];
  for(const x of t){
   const old=find(b,x),mine=find(m,x);
   if(mine)out.push(old?value(old,mine,x):x);else if(!old)out.push(x); // borttagen här: följer inte med
  }
  const fresh=m.filter(x=>!find(b,x)&&!find(t,x)),first=m.findIndex(x=>find(b,x));
  const before=fresh.filter(x=>first>=0&&m.indexOf(x)<first); // nya spelkvällar ligger först
  return [...before,...out,...fresh.filter(x=>!before.includes(x))];
 }
 function value(b,m,t){
  if(same(m,b))return t;
  if(same(t,b))return m;
  if(isObj(b)&&isObj(m)&&isObj(t))return Array.isArray(m.s)&&Array.isArray(t.s)&&Array.isArray(b.s)&&m.id!==undefined?match(b,m,t):object(b,m,t,[]);
  if([b,m,t].every(Array.isArray)&&withIds(b,m,t))return byId(b,m,t);
  return m;
 }
 function object(b,m,t,skip){
  const out={};
  for(const k of new Set([...Object.keys(t),...Object.keys(m)])){
   if(skip.includes(k))continue;
   const v=value(b[k],m[k],t[k]);if(v!==undefined)out[k]=v;
  }
  return out;
 }
 const ACTIVE=['activeEvening','activeTournament','activeMatch'];
 const LOGS=['aiLog','titleHistory','chantsHeard'];
 const WHOLE=['lastLiveEvent','freshLines','promo','titles','rev','revs','testRev','testRun','admin'];
 // Bara en händelse i taget får plats. En scen går före ett mål, som går före en replik och en ljudfil.
 const weight=e=>!e?-1:e.kind==='commentAudio'||e.kind==='bbSync'?0:e.kind==='quote'?1:e.kind==='goal'||e.kind==='red'?2:3;
 const blank=m=>!m.finished&&!m.acts?.length&&!m.s.flat().some(Boolean);
 function merge(base,mine,theirs){
  const b=clone(base)||{},m=clone(mine),t=clone(theirs),out=object(b,m,t,[...ACTIVE,...LOGS,...WHOLE]);
  for(const k of WHOLE){const v=same(m[k],b[k])?t[k]:m[k];if(v!==undefined)out[k]=v;}
  for(const k of ['rev','revs','testRun'])if(t[k]===undefined)delete out[k];else out[k]=t[k];
  if(!same(m.lastLiveEvent,b.lastLiveEvent)&&!same(t.lastLiveEvent,b.lastLiveEvent)&&weight(t.lastLiveEvent)>weight(m.lastLiveEvent))out.lastLiveEvent=t.lastLiveEvent;
  for(const k of LOGS)if(m[k]||t[k])out[k]=same(m[k],b[k])?t[k]:same(t[k],b[k])?m[k]:
   [...(t[k]||[]).filter(x=>!(b[k]||[]).some(y=>same(x,y))||(m[k]||[]).some(y=>same(x,y))),...(m[k]||[]).filter(x=>!(b[k]||[]).some(y=>same(x,y))&&!(t[k]||[]).some(y=>same(x,y)))];
  if(m.aiGalaScenes&&t.aiGalaScenes)out.aiGalaScenes={...m.aiGalaScenes,...t.aiGalaScenes}; // galan skrivs en gång: den först sparade gäller
  // Pågående kväll, turnering och match hör ihop. Har båda bytt gäller det som redan är sparat.
  const kept=ACTIVE.some(k=>(t[k]??null)!==(b[k]??null))?t:m;
  for(const k of ACTIVE)out[k]=kept[k]??null;
  tidy(out,b,t);
  return out;
 }
 // Startades samma match på båda skärmarna (mobilen utan nät) blir det en match, inte två.
 function tidy(d,b,t){
  const known=(root,id)=>(root.evenings||[]).some(e=>e.id===id||(e.tournaments||[]).some(x=>x.id===id||(x.matches||[]).some(y=>y.id===id)));
  const extra=x=>!known(b,x.id)&&!known(t,x.id)&&!ACTIVE.some(k=>d[k]===x.id); // startad bara här och inte den som gäller
  const ev=(d.evenings||[]).find(e=>e.id===d.activeEvening);
  for(const e of d.evenings||[])for(const tour of e.tournaments||[]){
   const now=tour.matches.find(x=>x.id===d.activeMatch);
   tour.matches=tour.matches.filter(x=>{
    if(x.finished||!extra(x))return true;
    if(blank(x))return false;
    if(!now||now.finished||known(b,now.id))return true;
    dropDoubles({},x,now);
    now.s=count([],x.s,now.s);if(x.times)now.times=[...(now.times||[]),...x.times];
    if(x.acts)now.acts=[...(now.acts||[]),...x.acts];
    const g=[...goals(now),...goals(x)];if(g.length){now.goalLog=g.map(y=>y[0]);now.assistLog=g.map(y=>y[1]);}
    return false;
   });
  }
  for(const e of d.evenings||[])e.tournaments=(e.tournaments||[]).filter(x=>x.matches.length||!extra(x));
  if(d.evenings)d.evenings=d.evenings.filter(e=>e.tournaments.length||!extra(e));
  // En match som inte är avslutad får aldrig bli kvar utan att synas.
  const tour=ev?.tournaments.find(x=>x.id===d.activeTournament);
  if(!ev){d.activeEvening=d.activeTournament=d.activeMatch=null;return;}
  if(!tour){d.activeTournament=d.activeMatch=null;return;}
  const live=tour.matches.find(x=>x.id===d.activeMatch);
  if(!live||live.finished){
   const open=tour.matches.find(x=>!x.finished);
   if(open)d.activeMatch=open.id;else if(!live)d.activeMatch=null;
  }
 }
 const api={merge,same,clone,forget,DOUBLE_MS};
 if(typeof module!=='undefined')module.exports=api;else root.BB_MERGE=api;
})(typeof window==='undefined'?globalThis:window);

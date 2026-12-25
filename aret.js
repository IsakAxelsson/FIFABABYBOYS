/* Året (Marlin 2026-12-25): en återblick i stil med Spotify Wrapped, en per år. Spelas upp på den skärm där man trycker.
   Låst tills galan för året har visats, eftersom den avslöjar vinnarna. Räknar bara på det som redan är sparat, använder ingen AI och sparar inget.
   Bilder utan underlag hoppas över. Utseendet ligger i aret.css. Laddas efter derby.js. */
(function(root){
 'use strict';
 const {games,records,passes}=root.BB_ARENA,{nights,trophies}=root.BB_POKALER;
 const dayNumber=d=>Math.round(Date.parse(d+'T12:00:00Z')/864e5);
 const top=(list,better)=>list.reduce((b,x)=>!b||better(x,b)>=0?x:b,null); // vid lika gäller det senaste
 const points=v=>v[0]+v[1];
 const matchesOf=e=>(e.tournaments||[]).flatMap(t=>t.matches||[]);

 /* ---------- Spelartyper: varje spelare får en egen, den som sticker ut mest mot de andra två ---------- */
 const spread=v=>{const m=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length);return {m,sd};};
 const TYPES={
  malspruta:p=>p.points?p.goals/p.points:0,
  budfirma:p=>p.points?p.assists/p.points:0,
  raket:p=>p.points?p.best.points/p.points:0,
  diesel:p=>{const {m,sd}=spread(p.curve);return m?-sd/m:-9;},
  kung:p=>p.tops,
  slaktare:p=>p.reds,
 };
 function playerTypes(players){
  const score={};
  for(const [k,f] of Object.entries(TYPES)){const v=players.map(f),{m,sd}=spread(v);score[k]=v.map(x=>sd>1e-9?(x-m)/sd:0);}
  const names=Object.keys(TYPES).filter(k=>k!=='slaktare'||players.some(p=>p.reds)),ok=(k,p)=>k!=='slaktare'||players[p].reds>0;
  let best=null;
  for(const a of names)for(const b of names)for(const c of names){
   if(a===b||b===c||a===c||!ok(a,0)||!ok(b,1)||!ok(c,2))continue;
   const sum=score[a][0]+score[b][1]+score[c][2];
   if(!best||sum>best.sum+1e-9)best={sum,types:[a,b,c]};
  }
  return best.types;
 }

 // Årets siffror. until: sista datum som räknas (galan stänger året om den visas i förväg).
 function recap(data,year,until){
  const y=String(year),inYear=d=>String(d).startsWith(y)&&(!until||String(d)<=until);
  const all=nights(data.evenings,data.hist,data.overrides),list=all.filter(n=>inYear(n.date));
  if(!list.length)return null;
  const evenings=(data.evenings||[]).filter(e=>inYear(e.date)),reds=[0,0,0];
  (data.hist||[]).forEach((h,i)=>{if(inYear(h[0]))(data.overrides?.[i]?.reds||h[3]||[]).forEach((n,p)=>{reds[p]+=n||0;});});
  for(const m of evenings.flatMap(matchesOf))m.s.forEach((v,p)=>{reds[p]+=v[2]||0;});
  const total=l=>l.reduce((a,n)=>a+n.s.reduce((x,v)=>x+v[0],0),0);
  const players=[0,1,2].map(p=>{
   const curve=list.map(n=>points(n.s[p])),b=top(list,(a,c)=>points(a.s[p])-points(c.s[p])||a.s[p][0]-c.s[p][0]);
   const goals=list.reduce((a,n)=>a+n.s[p][0],0),assists=list.reduce((a,n)=>a+n.s[p][1],0);
   return {goals,assists,points:goals+assists,reds:reds[p],curve,tops:list.filter(n=>points(n.s[p])===Math.max(...n.s.map(points))).length,
    best:{date:b.date,goals:b.s[p][0],assists:b.s[p][1],points:points(b.s[p])}};
  });
  playerTypes(players).forEach((t,p)=>{players[p].type=t;});
  const months=Array(12).fill(0);for(const n of list)months[Number(n.date.slice(5,7))-1]++;
  let gap=0;list.forEach((n,i)=>{if(i)gap=Math.max(gap,dayNumber(n.date)-dayNumber(list[i-1].date));});
  const before=all.filter(n=>n.date.startsWith(String(year-1)));
  // Matcherna sparas var för sig först från 23 oktober 2026.
  const played=games(evenings).sort((a,b)=>a.at<b.at?-1:1),perDay=new Map();
  for(const g of played)perDay.set(g.date,(perDay.get(g.date)||0)+1);
  const known=new Set(played.map(g=>g.date)),r=records(played),rivals=new Map();
  for(const g of played)if(g.rival&&g.our>g.opp)rivals.set(g.rival,(rivals.get(g.rival)||0)+1);
  const victim=top([...rivals].filter(([name])=>name!==r.foe?.name).map(([name,wins])=>({name,wins})),(a,b)=>a.wins-b.wins);
  const logged=evenings.flatMap(matchesOf).filter(m=>m.assistLog?.some(Number.isInteger)),pairs=passes(logged).filter(x=>x[2]);
  const derby=root.BB_DERBY.derbies(data.derbies).filter(d=>inYear(d.date));
  return {
   year:Number(year),nights:list,months,gap,goals:total(list),before:before.length?{goals:total(before),nights:before.length}:null,players,
   night:top([0,1,2].map(p=>({p,...players[p].best})),(a,b)=>a.points-b.points||a.goals-b.goals),
   matches:played.length,since:played.length&&list.some(n=>!known.has(n.date))?played[0].date:null,
   longest:top([...perDay].map(([date,n])=>({date,n})),(a,b)=>a.n-b.n),
   win:r.win,loss:top(played.filter(g=>g.opp>g.our),(a,b)=>(a.opp-a.our)-(b.opp-b.our)||a.opp-b.opp),
   foe:r.foe,victim:victim?.wins>1?victim:null,
   cups:trophies(data.evenings,data.hist,data.overrides).filter(t=>inYear(t.date)).reverse(),
   pairs,derby:derby.length?{games:derby,...root.BB_DERBY.standing(derby)}:null,
  };
 }
 root.BB_ARET={recap,playerTypes};
 if(typeof document==='undefined')return;

 /* ---------- Småsaker ---------- */
 const SLUG=['isak','jonatan','august'],NAME=['Isak','Jonatan','August'];
 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const add=(x,...kids)=>{x.append(...kids.filter(k=>k!=null&&k!==false));return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 const picture=(cls,src,alt='')=>{const i=el('img',cls);i.src=src;i.alt=alt;return i;};
 const MONTHS=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
 const day=d=>{const [,m,n]=String(d).split('-').map(Number);return n+' '+MONTHS[m-1];};
 const num=n=>n.toLocaleString('sv-SE');
 const some=(n,one,many)=>num(n)+' '+(n===1?one:many);
 const and=list=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' och '+list.at(-1);
 const pose=(p,n)=>picture('ar-pose','/ai/pos/'+SLUG[p]+'-'+n+'.webp');
 const derbyPose=(p,n)=>picture('ar-pose','/ai/derby/'+SLUG[p]+'-'+n+'.webp');
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const crew=(...figures)=>add(el('div','ar-crew n'+figures.length),...figures);
 const kicker=t=>el('p','ar-kicker',t),big=(t,cls='')=>{const b=el('p','ar-big bb-px '+cls,t);b.style.setProperty('--n',Math.max(3,...String(t).split(/[\s-]+/).map(w=>w.length)));return b;};
 const line=(t,cls='')=>el('p','ar-line '+cls,t);
 const shirt=team=>{const c=root.BB_KITS.shirt(team);c.classList.add('ar-shirt');return c;};
 function sprinkle(cls,n,colors=['#ffdb42','#2f93fa','#f04458','#fff']){
  const box=el('div',cls);box.setAttribute('aria-hidden','true');
  for(let i=0;i<n;i++){const x=el('i');x.style.cssText=`left:${(i*37+11)%100}%;background:${colors[i%colors.length]};animation-delay:${-(i%11)*.31}s;animation-duration:${2.4+(i%5)*.4}s`;box.append(x);}
  return box;
 }
 // Kör step(0..1) under ms millisekunder så länge bilden visas.
 function animate(node,ms,step){
  if(calm.matches)return step(1);
  let start=null;step(0);
  const f=t=>{if(!node.isConnected)return;start??=t;const k=Math.min(1,(t-start)/ms);step(k);if(k<1)requestAnimationFrame(f);};
  requestAnimationFrame(f);
 }
 const countUp=(node,to,ms=1500)=>animate(node,ms,k=>{node.textContent=num(Math.round(to*(1-(1-k)**3)));});

 /* ---------- Bilderna. Varje funktion ger {look, text, art, start} eller null när det saknas siffror. ---------- */
 const SINCE=r=>r.since&&line('Räknat sedan '+day(r.since)+', då sidan började spara matcherna.','small');

 function intro(r){
  const walkers=SLUG.map(s=>picture('ar-walker','/ai/gala/'+s+'-ga1.webp')),art=crew(...walkers);art.classList.add('walk');
  return {look:'natt rays center',text:[kicker('FIFA Babyboys presenterar'),big('Året '+r.year,'gold'),line(some(r.nights.length,'spelkväll','spelkvällar')+', tre babyboys och alldeles för lite sömn.')],art,
   start(){if(calm.matches)return;let k=0;const t=setInterval(()=>{if(!art.isConnected)return clearInterval(t);k++;walkers.forEach((w,i)=>{w.src='/ai/gala/'+SLUG[i]+'-ga'+((k+i)%4+1)+'.webp';});},150);}};
 }
 function evenings(r){
  const n=big('0'),grid=el('div','ar-months'),most=Math.max(...r.months),busy=r.months.flatMap((v,i)=>v===most?[MONTHS[i]]:[]);
  r.months.forEach((v,i)=>{const m=el('div',v?'on':'');add(m,el('small','',MONTHS[i].slice(0,3)),el('b','bb-px',v||'–'));m.style.animationDelay=i*70+'ms';grid.append(m);});
  return {look:'bla checker',text:[kicker('Så många kvällar satt ni i soffan'),n,line(busy.length===1&&most>1?'Flitigast var ni i '+busy[0]+'.':'Jämnt fördelat, som en kostcirkel med bara chips.'),
   r.gap>1&&line('Längsta uppehållet varade i '+num(r.gap)+' dagar. Ingen har kunnat förklara varför.')],art:grid,start:()=>countUp(n,r.nights.length)};
 }
 function goals(r){
  const n=big('0'),each=r.goals/r.nights.length,b=r.before;let compare=null;
  if(b){const d=r.goals-b.goals;compare=line(!d?'Exakt lika många som '+(r.year-1)+'. Misstänkt.':num(Math.abs(d))+(d>0?' fler än ':' färre än ')+(r.year-1)+(d>0?'. Utveckling!':'. Vi skyller på domarna.'));}
  return {look:'gron stripes',text:[kicker('Så många mål gjorde ni tillsammans'),n,line('Det är '+num(Math.round(each))+' per kväll. Någon borde ringa motståndarnas målvakter.'),compare],
   art:crew(pose(1,4),pose(0,8),pose(2,2)),start:()=>countUp(n,r.goals,2000)};
 }
 function longest(r){
  if(!r.longest||r.longest.n<2)return null;
  const n=big('0'),h=Math.round(r.longest.n/4); // drygt en kvart per match med menyer
  return {look:'lila stars',text:[kicker('Årets maraton: '+day(r.longest.date)),n,line('matcher på en och samma speldag.','strong'),line(h>1?'Räkna med en kvart per match, så blir det '+h+' timmar. Kroppen är ett tempel, men ingen sa vilket skick det ska vara i.':'Kort och intensivt.'),SINCE(r)],
   art:crew(pose(2,3),pose(0,7),pose(1,1)),start:()=>countUp(n,r.longest.n)};
 }
 function night(r){
  const x=r.night,n=big('0');
  return {look:'p'+x.p+' rays',text:[kicker('Årets kväll: '+day(x.date)),el('h2','ar-name bb-px',NAME[x.p]),add(el('div','ar-pair'),n,el('span','','poäng')),
   line(some(x.goals,'mål','mål')+' och '+some(x.assists,'assist','assist')+'. Ingen gjorde fler poäng på en kväll i år.')],art:crew(pose(x.p,4)),confetti:true,start:()=>countUp(n,x.points)};
 }
 function result(g,won,r){
  const score=add(el('div','ar-score'),shirt(g.team||'Babyboys'),el('b','bb-px',g.our+'–'+g.opp),shirt(g.rival||'Okänt lag'));
  const who=g.scored.map((n,p)=>[n,p]).filter(x=>x[0]).sort((a,b)=>b[0]-a[0]).map(([n,p])=>NAME[p]+' '+n);
  return {look:won?'orange rays':'regn',text:[kicker(won?'Årets största seger':'Årets värsta förlust'),score,line((g.team||'Ni')+' mot '+(g.rival||'okänt lag'),'strong'),
   line(day(g.date)+(g.phase&&g.phase!=='Annat'?' · '+g.phase:'')),
   line(won?(who.length?'Målen: '+and(who)+'.':'Och ändå minns ingen hur det gick till.'):'Handkontrollen var trasig. Solen låg på. Gräset var för långt.'),SINCE(r)],
   art:won?crew(pose(0,5),pose(2,4),pose(1,8)):crew(derbyPose(0,3),derbyPose(2,3),derbyPose(1,3)),confetti:won};
 }
 const win=r=>r.win&&result(r.win,true,r),loss=r=>r.loss&&result(r.loss,false,r);
 function rivals(r){
  if(!r.foe&&!r.victim)return null;
  const box=el('div','ar-rivals');
  const card=(cls,title,team,sub,joke)=>add(el('div','ar-rival '+cls),el('small','',title),shirt(team),el('b','bb-px',team),el('span','',sub),el('em','',joke));
  if(r.victim)box.append(card('good','Favoritoffret',r.victim.name,'slaget '+r.victim.wins+' gånger','De byter vägg när ni ringer på.'));
  if(r.foe)box.append(card('bad','Ärkefienden',r.foe.name,some(r.foe.loss,'förlust','förluster')+' på '+some(r.foe.games,'möte','möten'),'Vi pratar inte om dem vid matbordet.'));
  return {look:'lila stripes stack',text:[kicker(r.foe&&r.victim?'En ni älskar, en ni hatar':'Årets motståndare'),SINCE(r)],art:box};
 }
 function cups(r){
  const n=r.cups.length,shelf=el('div','ar-cups'+(n>12?' many lots':n>6?' many':''));
  r.cups.forEach((t,i)=>{const c=add(el('div'),picture('','/ikoner/pokal-'+t.cup+'.png',t.cup==='vm'?'VM-pokal':'Champions League-pokal'),el('b','',t.team),el('small','',day(t.date)));c.style.animationDelay=300+i*220+'ms';shelf.append(c);});
  const vm=r.cups.filter(t=>t.cup==='vm').length,cl=n-vm;
  const b=big('0','gold');
  return {look:'natt spots',text:[kicker(n?'In i prisskåpet':'Prisskåpet'),b,line(n===1?'pokal':'pokaler','strong'),
   line(n?and([cl&&cl+' i Champions League',vm&&vm+' i VM'].filter(Boolean))+'. Resten av tiden var ni moraliska segrare.':'Skåpet är i alla fall väldigt lättdammat.')],
   art:n?shelf:crew(derbyPose(1,4),derbyPose(0,4),derbyPose(2,4)),confetti:n>0,start:()=>countUp(b,n,900)};
 }
 function passing(r){
  if(!r.pairs.length)return null;
  const [from,to,n]=r.pairs[0],bars=el('div','ar-bars');
  r.pairs.forEach(([a,b,v],i)=>{
   const bar=el('i','p'+a);bar.style.width=v/n*100+'%';
   const row=add(el('div'),el('span','',NAME[a]+' ▶ '+NAME[b]),add(el('div','track'),bar),el('b','bb-px',v));row.style.animationDelay=400+i*140+'ms';bars.append(row);
  });
  const pair=[SLUG[from],SLUG[to]].sort().join('-'),least=r.pairs.at(-1);
  return {look:'gron checker',text:[kicker('Årets kärlekshistoria'),el('h2','ar-name bb-px',NAME[from]+' ▶ '+NAME[to]),line(some(n,'målpassning','målpassningar')+'. Skaffa ett rum.','strong'),bars,
   r.pairs.length>3&&line('Svalast var det från '+NAME[least[0]]+' till '+NAME[least[1]]+'.'),line('Räknat på matcherna där sidan har sparat vem som passade.','small')],
   art:add(el('div','ar-photo'),picture('','/firanden/duo-'+pair+'-1.webp'))};
 }
 function race(r){
  if(r.nights.length<2)return null;
  const track=el('div','ar-race'),date=el('p','ar-date bb-px','Start'),verdict=line('','strong ar-verdict');
  const rows=NAME.map((name,p)=>{const x=add(el('div','ar-runner p'+p),picture('','/portratt/'+SLUG[p]+'-1.webp'),add(el('div','lane'),el('i'),el('span','',name)),el('b','bb-px','0'));track.append(x);return x;});
  const sums=[[0,0,0]];for(const n of r.nights)sums.push(sums.at(-1).map((v,p)=>v+points(n.s[p])));
  const end=sums.at(-1),max=Math.max(...end,1),rank=v=>[0,1,2].sort((a,b)=>v[b]-v[a]||a-b);
  const winners=[0,1,2].filter(p=>end[p]===max);
  return {look:'svart race stack',text:[kicker('Kampen om flest poäng, kväll för kväll'),date],art:add(el('div','ar-racebox'),track,verdict),start(){
   let told=false;
   animate(track,Math.min(11000,2500+r.nights.length*650),k=>{
    const at=k*r.nights.length,i=Math.min(r.nights.length-1,Math.floor(at)),f=Math.min(1,(at-i)*1.4),v=sums[i].map((x,p)=>x+(sums[i+1][p]-x)*f);
    date.textContent=day(r.nights[i].date);
    rank(v).forEach((p,place)=>{const x=rows[p];x.style.setProperty('--place',place);x.classList.toggle('lead',place===0&&v[p]>0);x.querySelector('i').style.width=v[p]/max*100+'%';x.lastChild.textContent=num(Math.round(v[p]));});
    if(k===1&&!told){told=true;const o=rank(end);rows.forEach((x,p)=>x.classList.toggle('lead',winners.includes(p)));
     verdict.textContent=winners.length>1?and(winners.map(p=>NAME[p]))+' delar på segern!':NAME[o[0]]+' vann året med '+some(max-end[o[1]],'poängs','poängs')+' marginal!';verdict.classList.add('show');}
   });
  }};
 }
 const TYPE_TEXT={
  malspruta:['Målsprutan',p=>Math.round(p.goals/p.points*100)+' procent av poängen var egna mål. Passa är något man gör av misstag.'],
  budfirma:['Budfirman',p=>num(p.assists)+' assist levererade. Till skillnad från paketen från Kina kom allt fram.'],
  raket:['Raketen',p=>num(p.best.points)+' poäng bara den '+day(p.best.date)+'. Resten av året gick åt till att prata om det.'],
  diesel:['Dieselmotorn',()=>'Jämnast av alla, kväll efter kväll. Låter mycket, luktar lite, stannar aldrig.'],
  kung:['Kvällskungen',p=>'Flest poäng '+some(p.tops,'kväll','kvällar')+'. Outhärdlig redan efter den första.'],
  slaktare:['Slaktaren',p=>some(p.reds,'rött kort','röda kort')+'. Domaren har börjat ta omvägar hem.'],
 };
 const LAST_WORD=[
  ['Allt är dokumenterat. Tyvärr även missarna.','Straffarna hade förmildrande omständigheter.'],
  ['Och ja, de andra kunde ha passat mer.','Sängen fick stå orörd nästan hela året.'],
  ['Skottknappen är fortfarande efterlyst.','Trumvirvel, tack.'],
 ];
 function person(r,p){
  const x=r.players[p];if(!x.points)return null;
  const [title,text]=TYPE_TEXT[x.type],stats=el('div','ar-stats');
  for(const [v,label] of [[x.goals,'mål'],[x.assists,'assist'],[x.points,'poäng'],[x.best.points,'bästa kvällen'],[x.tops,'kvällar som bäst'],[x.reds,x.reds===1?'rött kort':'röda kort']])stats.append(add(el('div'),el('b','bb-px',num(v)),el('span','',label)));
  return {look:'p'+p+' stripes person',text:[kicker(NAME[p]+' '+r.year+' · Din spelartyp'),big(title,'type'),line(text(x)),stats,line(LAST_WORD[p][r.year%2],'small')],art:crew(pose(p,[5,3,7,6][(r.year+p)%4]))};
 }
 function derby(r){
  const d=r.derby;if(!d)return null;
  const lead=d.ifk===d.hacken?null:d.ifk>d.hacken?'ifk':'hacken',n=lead?[1,3]:[4,4],mood=t=>lead===t?n[0]:n[1];
  return {look:'derby',text:[kicker('Derbyt'),add(el('div','ar-score'),picture('ar-badge','/ikoner/derby-ifk.png','IFK Göteborg'),el('b','bb-px',d.ifk+'–'+d.hacken),picture('ar-badge','/ikoner/derby-hacken.png','BK Häcken')),
   line('i segrar'+(d.draws?', och '+some(d.draws,'oavgjort','oavgjorda'):'')+'. Målen: '+d.goals.ifk+'–'+d.goals.hacken+'.','strong'),
   line(lead==='ifk'?'Göteborg är blåvitt. Hisingen vill inte kommentera.':lead==='hacken'?'Ensam mot två, och ändå störst i stan. Isak och August har slutat svara i telefon.':'Ingen får skryta. Värsta tänkbara utgången för alla.')],
   art:crew(derbyPose(0,mood('ifk')),derbyPose(2,lead==='ifk'?2:mood('ifk')),Object.assign(derbyPose(1,mood('hacken')),{className:'ar-pose flip'}))};
 }
 // Nyheterna kräver inloggning. Ni väljer själva vilken som var roligast; valet sparas inte.
 function news(r,list){
  if(!list||list.length<2)return null;
  const box=el('div','ar-news'),verdict=line('Tryck på den som var roligast.','strong');
  for(const a of list){
   const b=button('ar-paper','',()=>{for(const x of box.children){x.classList.toggle('won',x===b);x.setAttribute('aria-pressed',String(x===b));}verdict.textContent='Årets roligaste nyhet är utsedd!';});
   b.setAttribute('aria-pressed','false');add(b,a.imageUrl&&picture('',a.imageUrl),el('strong','',a.headline));box.append(b);
  }
  return {look:'rod stripes stack',text:[kicker('Årets roligaste nyhet'),verdict],art:box};
 }
 function finale(r){
  const card=el('div','ar-poster'),order=[0,1,2].sort((a,b)=>r.players[b].points-r.players[a].points||a-b),faces=el('div','ar-podium');
  order.forEach(p=>faces.append(add(el('div','p'+p),picture('','/portratt/'+SLUG[p]+'-1.webp'),el('b','bb-px',NAME[p]),el('span','',num(r.players[p].points)+' poäng'),el('small','',TYPE_TEXT[r.players[p].type][0]))));
  const facts=el('dl');
  for(const [k,v] of [['Kvällar',num(r.nights.length)],['Mål',num(r.goals)],['Pokaler',num(r.cups.length)],['Årets kväll',NAME[r.night.p]+', '+num(r.night.points)+' poäng'],r.win&&['Största segern',r.win.our+'–'+r.win.opp+' mot '+(r.win.rival||'okänt lag')],r.foe&&['Ärkefienden',r.foe.name]].filter(Boolean))facts.append(add(el('div'),el('dt','',k),el('dd','',v)));
  add(card,add(el('header'),picture('','/logo-retro.webp','FIFA Babyboys'),el('b','bb-px','Året '+r.year)),faces,facts);
  return {look:'natt rays solo',text:[],art:card,confetti:true};
 }

 /* ---------- Uppspelaren ---------- */
 async function yearNews(year){
  if(!role)return null;
  try{
   const found=new Map();
   for(let page=0;page<15;page++){
    const get=()=>fetch('/api/news-archive?page='+page,{cache:'no-store',headers:{Authorization:'Bearer '+sessionToken()}});
    let x=await get();if(x.status===401&&await refreshSession())x=await get();
    if(!x.ok)throw Error('HTTP '+x.status);
    const {articles=[],hasMore}=await x.json();
    for(const a of articles)if(a.imageUrl&&new Date(a.publishedAt).getFullYear()===year)found.set(a.id,a);
    if(!hasMore||articles.some(a=>new Date(a.publishedAt).getFullYear()<year))break;
   }
   const list=[...found.values()];
   for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
   return list.slice(0,6);
  }catch(e){console.warn('Årets nyheter:',e.message);return null;}
 }
 const data=()=>({evenings:state.evenings,hist:HIST,overrides:state.histOverrides,derbies:state.derbyMatches});
 function yearOf(year){
  const shown=state.aiGalaShown?.[String(year)],d=shown&&new Date(shown).toLocaleDateString('sv-SE');
  return recap(data(),Number(year),d&&d.startsWith(String(year))?d:null);
 }
 const ready=year=>!!root.bbGalaRevealed?.(Number(year))&&!!yearOf(year);
 let show=null;
 function open(year){
  if(show||!ready(year))return;
  dismiss();
  const r=yearOf(year),back=document.activeElement,box=el('div','ar'),stage=el('div','ar-stage'),bars=el('div','ar-progress'),foot=el('footer');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Året '+r.year);
  const shut=button('ar-shut','✕',close),prev=button('ar-prev','◀',()=>turn(-1)),next=button('ar-next bb-px','Nästa ▶',()=>turn(1));
  shut.setAttribute('aria-label','Stäng');prev.setAttribute('aria-label','Förra bilden');
  add(foot,prev,next);add(box,bars,shut,stage,foot);document.body.append(box);document.documentElement.classList.add('ar-open');
  const build=[intro,evenings,goals,longest,night,win,loss,rivals,cups,passing,derby,r=>news(r,articles),race,r=>person(r,0),r=>person(r,1),r=>person(r,2),finale];
  let articles=null,at=-1,slides=[];
  // Kitten till tröjorna och nyheterna hämtas under tiden. Kommer de inte visas neutrala tröjor och ingen nyhetsbild.
  root.BB_KITS.load().catch(()=>{});
  yearNews(r.year).then(a=>{articles=a;if(!box.isConnected||!a)return;const was=slides[at];plan();at=slides.indexOf(was);mark();});
  function plan(){const now=slides.map(s=>s.make);slides=build.map(make=>slides[now.indexOf(make)]||{make}).filter(s=>s.make(r));}
  function mark(){bars.replaceChildren(...slides.map((_,i)=>el('i',i<=at?'on':'')));bars.setAttribute('aria-label',(at+1)+' av '+slides.length);prev.disabled=at<1;next.textContent=at===slides.length-1?'Klart ✓':'Nästa ▶';}
  function turn(step){
   if(at+step>=slides.length)return close();
   if(at+step<0)return;
   at+=step;const s=slides[at].make(r),x=el('section','ar-slide '+s.look+(step<0?' back':''));
   const text=add(el('div','ar-text'),...s.text);
   add(x,s.confetti&&sprinkle('ar-confetti',34),s.look==='regn'&&sprinkle('ar-rain',40,['#cfe6ff99']),s.text.length>0&&text,add(el('div','ar-art'),s.art));
   x.setAttribute('aria-live','polite');stage.replaceChildren(x);mark();s.start?.();
  }
  function close(){document.removeEventListener('keydown',onKey,true);box.remove();document.documentElement.classList.remove('ar-open');show=null;if(back?.isConnected)back.focus({preventScroll:true});}
  function onKey(e){
   if(document.querySelector('.ai-scene,.bb-news-overlay'))return; // något annat ligger överst
   if(e.key==='Escape')close();
   else if(e.key==='ArrowRight'||e.key===' '&&e.target.tagName!=='BUTTON')turn(1);
   else if(e.key==='ArrowLeft')turn(-1);
   else if(e.key==='Tab'){const all=[...box.querySelectorAll('button:not(:disabled)')],i=all.indexOf(document.activeElement);all[(i+(e.shiftKey?-1:1)+all.length)%all.length].focus();}
   else return;
   e.preventDefault();e.stopPropagation();
  }
  // Som i en story: tryck till höger för nästa, till vänster för förra.
  stage.onclick=e=>{if(e.target.closest('button'))return;turn(e.clientX<innerWidth*.28?-1:1);};
  document.addEventListener('keydown',onKey,true);
  show={close};plan();turn(1);next.focus({preventScroll:true});
 }

 /* ---------- Efter galan: en liten ruta som erbjuder återblicken ---------- */
 let card=null;
 function dismiss(){card?.remove();card=null;}
 function invite(year){
  if(show||!ready(year))return;
  dismiss();card=el('aside','ar-invite');
  add(card,add(el('div'),el('b','bb-px','Året '+year),el('span','','Galan är över. Vill ni se hur året gick?')),button('btn gold','▶ Spela upp',()=>open(year)),button('btn','Senare',dismiss));
  document.body.append(card);
 }
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);if(card&&activeM()&&!activeM().finished)dismiss();return r;}; // en match startar
 Object.assign(root.BB_ARET,{open,ready,invite});
})(window);

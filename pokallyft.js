/* Pokallyftet (Marlin 2026-12-27): när finalens resultat sparas och ni har vunnit skakar champagneflaskan på sidan,
   växer, poppar och sprutar över hela skärmen. När champagnen rinner av firar Isak, Jonatan och August på arenan
   med CL- eller VM-pokalen tills någon trycker på krysset. Podden kommer som vanligt när turneringen avslutas.
   Varje skärm ser själv i statistiken att finalen är vunnen, så inget skickas eller sparas och det kostar inget.
   Bilderna klipps med /mnt/project-files/pokallyft/klipp.py. Ta bort pokallyft-raderna i index.html för att stänga av. */
(function(root){
 'use strict';
 const finalWon=m=>{
  if(!m||m.phase!=='Final'||!m.finished||!Number.isInteger(m.oppGoals))return false;
  const our=root.BB_SLUTSPEL.goalsOf(m);
  return our>m.oppGoals||our===m.oppGoals&&m.pens==='win';
 };
 const wonFinals=evenings=>(evenings||[]).flatMap(e=>e.tournaments||[]).flatMap(t=>t.matches||[]).filter(finalWon).map(m=>m.id);
 // Samma slump på alla skärmar, eftersom fröet är matchens id.
 function random(seed){
  let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 }
 /* takt = ms per bild, hopp = höjd i procent, egen = pokalen är med i bilden (en version per pokal).
    hog = figurerna når högt upp, så bilden görs lite mindre. utan = ingen pokal bredvid.
    Champagne: första bilden skakar flaskorna, andra sprutar från flaskhalsarna [x,y,riktning] i delar av bildrutan. */
 const POSES={
  lyft:{takt:[1000,620],hopp:4,egen:true},puss:{takt:[1100,1100],hopp:0,egen:true},dans:{takt:[480,480],hopp:3,egen:true},hatt:{takt:[1300,800],hopp:0,egen:true},
  kram:{takt:[620,520],hopp:3},hissa:{takt:[620,760],hopp:0,hog:true},champagne:{takt:[1500,2600],hopp:0,sprut:[[.073,.475,-.5],[.61,.447,.22],[.927,.48,.55]]},medalj:{takt:[1300,1300],hopp:0},glid:{takt:[1500,900],hopp:0,glider:true}
 };
 const NAMES=Object.keys(POSES);
 // Spexiga firanden som kommer sällan (Marlin 2026-12-27)
 const RARE={
  korvtango:{takt:[900,1100],hopp:0},leksak:{takt:[1500,1100],hopp:3},direktor:{takt:[1400,1200],hopp:0},tvattmaskin:{takt:[1500,1300],hopp:3},
  badkar:{takt:[1300,1500],hopp:0},riddare:{takt:[330,330],hopp:0},hast:{takt:[900,900],hopp:0},skottkarra:{takt:[1500,1200],hopp:0},
  frisor:{takt:[1500,1700],hopp:0},kanon:{takt:[1700,1600],hopp:0,hog:true},sumo:{takt:[1300,1000],hopp:0},roddbat:{takt:[1600,1400],hopp:0},
  pyramid:{takt:[1700,1700],hopp:0},bob:{takt:[620,620],hopp:0},kafferep:{takt:[1500,1500],hopp:0},gas:{takt:[300,300],hopp:0}
 };
 /* Hemliga firanden som nästan aldrig kommer: upptakten visas en gång och sedan stannar skämtet kvar.
    studs = de hoppar i upptakten, skratt = de skakar av skratt, bubbla = [munnens läge i sidled, bubblans vänsterkant, text]. */
 const EGGS={
  sover:{takt:[2000,5200],hopp:0,studs:true,skratt:true},
  stangsel:{takt:[1500,5200],hopp:0,skratt:true},
  blek:{takt:[2400,5600],hopp:0,bubbla:[.2,.04,()=>'Shit, titta vad blek han är!']},
  flygvardinna:{takt:[3600,6200],hopp:0,studs:true,utan:true,gar:true,bubbla:[.68,.2,()=>'SHIT! Det är ju Augusts ex'+(exName?' '+exName:'')+'!']}
 };
 // Chansen för VART OCH ETT, varje gång ett nytt firande slumpas fram. Resten av gångerna kommer något av de vanliga nio.
 const RARE_CHANCE=.01,EGG_CHANCE=.005;
 const RARE_NAMES=Object.keys(RARE),EGG_NAMES=Object.keys(EGGS);let exName='';
 Object.assign(POSES,RARE,EGGS);
 function rare(x){
  const r=Math.floor(x/RARE_CHANCE);if(r<RARE_NAMES.length)return RARE_NAMES[r];
  return EGG_NAMES[Math.floor((x-RARE_NAMES.length*RARE_CHANCE)/EGG_CHANCE)];
 }
 // Lyftet kommer först. Sedan blandas alla, och samma firande kommer aldrig två gånger i rad.
 function order(seed,count){
  const next=random(seed),out=['lyft'];
  while(out.length<count){
   const lap=[...NAMES];for(let i=lap.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[lap[i],lap[j]]=[lap[j],lap[i]];}
   if(out.length===1)lap.splice(lap.indexOf('lyft'),1);else if(lap[0]===out.at(-1))lap.push(lap.shift());
   out.push(...lap);
  }
  const luck=random(seed+' sällsynt'),all=[];
  for(const name of out){
   for(let x;all.length&&(x=rare(luck()));)if(x!==all.at(-1))all.push(x);
   all.push(name);
  }
  return all.slice(0,count);
 }
 root.BB_LYFT={finalWon,wonFinals,order,random,NAMES,RARE_NAMES,EGG_NAMES,busy:()=>false};
 if(typeof document==='undefined')return;

 const DIR='/ai/lyft/',POSE_MS=5200,SHAKE_MS=4600,FILL_MS=1500,DRAIN_MS=2600;
 const calm=matchMedia('(prefers-reduced-motion:reduce)'),coarse=matchMedia('(pointer:coarse)');
 const el=(tag,cls,parent)=>{const x=document.createElement(tag);if(cls)x.className=cls;parent?.append(x);return x;};
 const picture=(cls,src,parent)=>{const i=el('img',cls,parent);i.alt='';if(src)i.src=src;return i;};
 const source=(pose,cup,frame)=>DIR+pose+(POSES[pose].egen?'-'+cup:'')+'-'+frame+'.webp';
 const kept=new Map(); // hämtade bilder hålls kvar så att de visas direkt
 const load=u=>kept.get(u)||kept.set(u,new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{kept.delete(u);r();};i.src=u;})).get(u);
 const loaded=urls=>Promise.race([Promise.all(urls.map(load)),new Promise(r=>setTimeout(r,8000))]);
 const WALK=['gar-1','gar-2','vinkar'].map(f=>DIR+'flygvardinna-'+f+'.webp');
 const files=(pose,cup)=>[source(pose,cup,'a'),source(pose,cup,'b'),...(POSES[pose].gar?WALK:[])];
 // Namnet i pratbubblan ligger i den privata databasen, eftersom koden är öppen. Utan inloggning visas repliken utan namn.
 async function fetchName(){
  const token=typeof sessionToken==='function'&&sessionToken();if(!token||exName)return;
  try{const r=await fetch('/api/konto',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:'{"action":"lyft_name"}'});if(r.ok)exName=String((await r.json()).name||'').slice(0,20);}catch{}
 }
 // Lagets styrka (Marlin 2026-12-27): "vi vann med ett 3,5-stjärnigt lag". Saknas stjärnorna visas ingen rad.
 function starRow(n){
  const row=el('div','bb-lyft-stjarnor'),icons=el('i','',row);
  for(let i=0;i<Math.ceil(n);i++)picture(n-i<1?'halv':'','/ikoner/stjarna.png',icons);
  el('em','bb-px',row).textContent=String(n).replace('.',',')+'-stjärnigt lag';return row;
 }
 let show=null;const closed=new Set();

 function play(info,shared){
  if(show||shared&&closed.has(info.id))return;
  const cup=info.cup,run=info.run||order(info.id,400);
  // Hämtar bilderna till de närmaste firandena, inte alla på en gång.
  const prepare=(from,n)=>{const next=Array.from({length:n},(_,k)=>run[(from+k)%run.length]);if(next.some(p=>POSES[p].gar))fetchName();return next.flatMap(p=>files(p,cup));};
  const box=el('div','bb-lyft',document.body);box.setAttribute('role','dialog');box.setAttribute('aria-label',info.title);
  const scene=el('div','bb-lyft-scen',box);
  picture('bb-lyft-arena',DIR+'arena.webp',scene);
  const group=el('div','bb-lyft-grupp',scene);el('div','bb-lyft-skugga',group);
  const walker=picture('bb-lyft-gar','',null);group.before(walker);
  const figures=el('div','bb-lyft-figurer',group),a=el('img','a',figures),b=el('img','b',figures);a.alt=b.alt='';
  const trophy=picture('bb-lyft-pokal','/ikoner/pokal-'+cup+'.png',group);
  const bubble=el('div','bb-lyft-bubbla',box);
  const title=el('div','bb-lyft-titel',box);el('b','bb-px',title).textContent=info.title;if(info.stars)title.append(starRow(info.stars));if(info.result)el('span','',title).textContent=info.result;
  el('div','bb-lyft-skymning',box);
  const canvas=el('canvas','',box),g=canvas.getContext('2d');
  const bottle=el('div','bb-lyft-flaska',box);
  const cross=el('button','bb-lyft-kryss',box);cross.type='button';cross.textContent='×';cross.setAttribute('aria-label','Stäng firandet');

  /* ---------- Flaskan: en kopia av den som redan finns på sidan, så att den växer från sin egen plats ---------- */
  const real=document.getElementById('bb-champagne-bottle'),from=real?.getBoundingClientRect(),visible=from?.width>0&&from.bottom>0&&from.top<innerHeight;
  if(real){
   bottle.innerHTML=real.innerHTML.replaceAll('bb-champagne-clip','bb-lyft-clip').replace(/ id="bb-champagne-liquid"/,' data-vatska');
   bottle.querySelector('.bb-champagne-spray')?.remove();
   if(visible)real.style.visibility='hidden';
  }
  const size=visible?from:{width:48,height:80,left:innerWidth/2-24,top:innerHeight*.5-40},liquid=bottle.querySelector('[data-vatska]');
  bottle.style.width=size.width+'px';bottle.style.height=size.height+'px';
  const big=Math.min(innerHeight*.66/size.height,innerWidth*.62/size.width);
  function placeBottle(k,time){
   const grow=k*k*(3-2*k),x0=size.left,y0=size.top,x1=innerWidth/2-size.width/2,y1=innerHeight*.6-size.height/2;
   const force=calm.matches?0:Math.min(1,k*1.15)**2;
   const dx=Math.sin(time*.071)*force*size.width*.34,dy=Math.sin(time*.093)*force*size.height*.07,turn=Math.sin(time*.058)*force*11;
   bottle.style.transform=`translate(${x0+(x1-x0)*grow+dx}px,${y0+(y1-y0)*grow+dy}px) rotate(${turn}deg) scale(${1+(big-1)*grow})`;
   const h=Math.round(47*(.9+.1*k));liquid?.setAttribute('y',73-h);liquid?.setAttribute('height',h);
  }
  // Flaskhalsens läge på skärmen när korken går
  const neck=()=>({x:innerWidth/2,y:innerHeight*.6-size.height/2+size.height*.62+(size.height*.14-size.height*.62)*big});

  /* ---------- Pixelduken: champagne, konfetti, kork och blixtar ---------- */
  let cell=4,W=0,H=0,pool=null,poolG=null,columns=[],bits=[],drops=[];
  function resize(){
   cell=Math.max(3,Math.round(Math.max(innerWidth,innerHeight)/330));W=Math.ceil(innerWidth/cell);H=Math.ceil(innerHeight/cell);
   canvas.width=W;canvas.height=H;
   const old=pool;pool=document.createElement('canvas');pool.width=W;pool.height=H;poolG=pool.getContext('2d');if(old)poolG.drawImage(old,0,0,W,H);
   // Varje spalt rinner av i sin egen takt, med mjuka skillnader så att det blir droppar
   let v=.5,goal=.5;columns=Array.from({length:W},(_,x)=>{if(x%9===0)goal=Math.random();return v+=(goal-v)*.28;});
  }
  resize();addEventListener('resize',resize);
  const FOAM=['#f6b92f','#f6b92f','#fbc743','#ffd35a','#ffe79a'],GOLD=['#f6b92f','#ffd35a','#ffe79a','#fff6d8','#e79a1c'],PAPER=cup==='vm'?['#ffd93d','#fff4c0','#2f93fa','#f04458','#f9c532']:['#ffffff','#c9d6ea','#2f93fa','#f04458','#ffd93d'];
  const pick=list=>list[Math.floor(Math.random()*list.length)];
  function spray(x,y,dir,n,power){for(let i=0;i<n;i++){const s=power*(.55+Math.random()*.6);drops.push({x:x/cell,y:y/cell,vx:(dir+(Math.random()-.5)*.5)*s,vy:-s*(.75+Math.random()*.4),r:Math.random()<.3?2:1,c:pick(GOLD)});}}
  const paper=(x,y,vx,vy)=>bits.push({x,y,vx,vy,w:Math.random()<.5?2:1,s:Math.random()*7,c:pick(PAPER)});
  function cannons(n){for(let i=0;i<n;i++){const left=i%2;paper(left?0:W,H*.75,(left?1:-1)*(20+Math.random()*75)*W/330,-(70+Math.random()*95)*H/190);}}
  function disc(x,y,r,color){poolG.fillStyle=color;for(let dy=-r;dy<=r;dy++){const w=Math.floor(Math.sqrt(r*r-dy*dy));poolG.fillRect(x-w,y+dy,w*2+1,1);}}
  // Champagnen täcker skärmen från flaskhalsen och utåt
  function fill(k){
   const n=neck(),x=Math.round(n.x/cell),y=Math.round(n.y/cell),reach=Math.hypot(W,H)*k*1.05;
   for(let i=0;i<60;i++){const t=Math.random()*Math.PI*2,d=reach*(.55+Math.random()*.45);disc(Math.round(x+Math.cos(t)*d),Math.round(y+Math.sin(t)*d),Math.round(3+Math.random()*(5+24*k)),pick(FOAM));}
   disc(x,y,Math.round(reach*.62),'#f6b92f');
   for(let i=0;i<9;i++){const bx=Math.random()*W|0,by=Math.random()*H|0,br=1+Math.random()*4|0;disc(bx,by,br,'#ffe79a');if(br>1)disc(bx,by,br-1,'#f6b92f');poolG.fillStyle='#fff';poolG.fillRect(bx-br+1,by-br+1,1,1);} // bubblor
  }
  function drain(k){
   for(let x=0;x<W;x++){
    const t=Math.max(0,k*1.55-columns[x]*.5),off=Math.round(H*t*t*1.08);if(off>=H)continue;
    g.drawImage(pool,x,0,1,H-off,x,off,1,H-off);
    if(off>0){g.fillStyle='#fffbe8';g.fillRect(x,off,1,3);g.fillStyle='#ffe79a';g.fillRect(x,off+3,1,2);}
   }
  }
  /* ---------- Firandet ---------- */
  let nr=-1,poseAt=0,frame=-1,frameAt=0,pose=null,beats=0;
  function setPose(now){
   nr++;const name=run[nr%run.length];pose=POSES[name];poseAt=now;frame=-1;beats=0;
   a.src=source(name,cup,'a');b.src=source(name,cup,'b');trophy.style.display=pose.egen||pose.utan?'none':'';
   prepare(nr+1,3).forEach(load);bubble.classList.remove('visa');walker.style.display=pose.gar?'block':'none';
   group.classList.toggle('hog',!!pose.hog);group.classList.toggle('sida',!!pose.gar);group.classList.toggle('bred',!NAMES.includes(name));group.classList.remove('glider');if(pose.glider){void group.offsetWidth;group.classList.add('glider');}
   cannons(calm.matches?20:150);
  }
  function setFrame(now){
   frame=frame===0?1:0;frameAt=now;beats++;
   figures.classList.remove('hopp');void figures.offsetWidth;
   figures.className='bb-lyft-figurer '+(frame?'b':'a')+(pose.sprut&&!frame?' skaka':'')+(pose.hopp&&frame?' hopp':'')+(pose.studs&&!frame?' studs':'')+(pose.skratt&&frame?' skratt':'');
   if(pose.bubbla&&frame){const [mouth,left,text]=pose.bubbla;bubble.textContent=text();const r=group.getBoundingClientRect();
    bubble.style.left=r.left+r.width*left+'px';bubble.style.bottom=innerHeight-r.top-r.height*.39+'px';bubble.style.maxWidth=Math.min(r.width*.85,innerWidth*.9)+'px';bubble.style.setProperty('--mun',r.width*(mouth-left)+'px');bubble.classList.add('visa');}
   figures.style.setProperty('--takt',pose.takt[frame]+'ms');figures.style.setProperty('--hopp',pose.hopp);
  }
  // Flygvärdinnan går förbi bakom de tre, stannar till höger och vinkar, och går sedan vidare.
  function walk(t){
   const r=group.getBoundingClientRect(),w=r.width,from=-w*.8,stop=Math.min(r.right-w*.25,innerWidth-w*.74),wave=pose.takt[0],on=wave+3000,end=pose.takt[0]+pose.takt[1];
   const x=t<wave?from+(stop-from)*Math.min(1,t/wave):t<on?stop:stop+(innerWidth-stop)*(t-on)/(end-on),still=t>=wave&&t<on,step=Math.floor(t/210)%2,src=WALK[still?2:step];
   if(walker.getAttribute('src')!==src)walker.src=src;
   walker.style.width=w+'px';walker.style.height=r.height+'px';walker.style.top=r.top+'px';walker.style.transform=`translate(${x}px,${still?0:-step*r.height*.006}px)`;
  }
  function celebrate(now,dt){
   if(!pose||now-poseAt>POSE_MS&&frame===1&&now-frameAt>pose.takt[1])setPose(now);
   if(frame<0||now-frameAt>pose.takt[frame])setFrame(now);
   if(pose.gar)walk(now-poseAt);
   for(let n=dt*(calm.matches?6:85);n>0;n--)if(Math.random()<n)paper(Math.random()*W,-3,(Math.random()-.5)*12,14+Math.random()*16);
   if(pose.sprut&&frame===1){const r=group.getBoundingClientRect();for(const [x,y,dir] of pose.sprut)spray(r.left+r.width*x,r.top+r.height*y,dir,Math.ceil(dt*560),H*1.25);}
   else if(Math.random()<dt*2.2){const left=Math.random()<.5;spray(left?0:innerWidth,innerHeight*.8,left?.55:-.55,26,H*1.15);} // champagne från sidorna
   if(Math.random()<dt*7){g.fillStyle='#fff';const x=Math.floor(Math.random()*W),y=Math.floor(H*(.25+Math.random()*.3));g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3);} // kamerablixtar på läktaren
  }
  function particles(dt){
   const fall=H*1.5;
   drops=drops.filter(d=>{d.vy+=fall*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;g.fillStyle=d.c;g.fillRect(d.x|0,d.y|0,d.r,d.r);return d.y<H+4;});
   bits=bits.filter(p=>{p.s+=dt*8;const drag=1-Math.min(1,dt*1.6);p.vx*=drag;p.vy=p.vy*drag+34*dt;p.x+=(p.vx+Math.sin(p.s)*7)*dt;p.y+=p.vy*dt;g.fillStyle=p.c;g.fillRect(p.x|0,p.y|0,Math.sin(p.s*1.7)>0?p.w+1:1,p.w);return p.y<H+4;});
   if(bits.length>520)bits.splice(0,bits.length-520);
  }
  /* ---------- Förloppet ---------- */
  let raf=0,start=0,last=0,popAt=0,ready=false,done=false,cork=null;
  loaded([DIR+'arena.webp',...prepare(0,4)]).then(()=>{ready=true;});
  function tick(now){
   if(done)return;raf=requestAnimationFrame(tick);
   if(!start){start=last=now;box.classList.add('igang');}
   const dt=Math.min(.05,(now-last)/1000);last=now;g.clearRect(0,0,W,H);
   if(!popAt){
    const k=(now-start)/SHAKE_MS;placeBottle(Math.min(1,k),now-start);
    if(k<1||!ready)return; // flaskan fortsätter skaka tills bilderna är hämtade
    popAt=now;bottle.classList.add('poppad');const n=neck();cork={x:n.x/cell,y:n.y/cell,vx:W*.16,vy:-H*1.5};
   }
   const t=now-popAt;
   if(t<FILL_MS){
    fill(Math.min(1,t/FILL_MS)**1.7);if(t>FILL_MS*.12)g.drawImage(pool,0,0);
    const n=neck();spray(n.x,n.y,0,calm.matches?6:34,H*1.5);
   }else{
    if(!box.classList.contains('scen')){poolG.fillStyle='#f6b92f';poolG.globalCompositeOperation='destination-over';poolG.fillRect(0,0,W,H);poolG.globalCompositeOperation='source-over';box.classList.add('scen');box.classList.remove('igang');box.querySelector('.bb-lyft-skymning').remove();bottle.remove();cross.focus({preventScroll:true});}
    celebrate(now,dt);
   }
   particles(dt);
   if(cork&&cork.y>-20){cork.vy+=H*.5*dt;cork.x+=cork.vx*dt;cork.y+=cork.vy*dt;const s=Math.max(3,Math.round(10*big*size.width/48/cell));g.fillStyle='#472a24';g.fillRect(cork.x-s/2-1|0,cork.y-1|0,s+2,s+2);g.fillStyle='#bb8244';g.fillRect(cork.x-s/2|0,cork.y|0,s,s);}
   if(t>=FILL_MS&&t<FILL_MS+DRAIN_MS)drain((t-FILL_MS)/DRAIN_MS);
  }
  raf=requestAnimationFrame(tick);
  const onKey=e=>{if(e.key==='Escape'&&box.classList.contains('scen'))close();};
  function close(remote){
   if(done)return;done=true;show=null;cancelAnimationFrame(raf);removeEventListener('resize',resize);document.removeEventListener('keydown',onKey);
   if(real)real.style.visibility='';box.remove();closed.add(info.id);
   if(shared&&remote!==true&&(state.admin||!coarse.matches))root.BB_SYNC?.send({kind:'lyft',id:info.id});
   root.dispatchEvent(new Event('bb-lyft-slut')); // intervjun och nyheterna som väntar får komma
  }
  cross.onclick=()=>close();document.addEventListener('keydown',onKey);
  show={id:info.id,close};
 }
 // Krysset på mobilen stänger på datorn också, och tvärtom.
 root.BB_SYNC?.on('lyft',({id})=>{closed.add(id);if(show?.id===id)show.close(true);});

 function details(t,m){
  const cup=root.BB_POKALER.cupOf(t.type),name=x=>root.BB_ARENA.teamName(x);
  const rival=name(m.opponent);
  return {id:m.id,cup,stars:root.BB_POKALER.starsOf(t.stars),title:cup==='vm'?'VÄRLDSMÄSTARE!':'MÄSTARE I CHAMPIONS LEAGUE!',
   result:(name(t.team)||'Vårt lag')+' '+root.BB_SLUTSPEL.goalsOf(m)+'–'+m.oppGoals+(rival?' '+rival:'')+(m.pens==='win'?' (straffar)':'')};
 }
 // Finaler som redan var vunna när sidan öppnades firas inte igen.
 let seen=null;
 function follow(){
  if(!cloudReady)return;
  const won=wonFinals(state.evenings);
  if(!seen){seen=new Set(won);return;}
  const t=activeT(),fresh=t&&!t.closed&&(t.matches||[]).find(m=>won.includes(m.id)&&!seen.has(m.id));
  won.forEach(id=>seen.add(id));
  if(fresh)play(details(t,fresh),true);
 }
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);try{follow();}catch(e){console.error('Pokallyftet:',e);}return r;};
 follow(); // statistiken kan ha hunnit läsas in före den här filen
 root.BB_LYFT.busy=()=>!!show;
 // Testknapparna: bara på den här skärmen, med ett påhittat resultat.
 root.BB_LYFT.test=(cup,run)=>play({id:'test-'+Math.random(),cup,run,stars:cup==='vm'?4:3.5,title:cup==='vm'?'VÄRLDSMÄSTARE!':'MÄSTARE I CHAMPIONS LEAGUE!',result:cup==='vm'?'Sverige 3–1 Brasilien':'Napoli 2–1 Real Madrid'},false);
})(typeof window==='undefined'?globalThis:window);

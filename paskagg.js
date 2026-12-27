/* Sällsynta händelser (Marlin 2026-12-27: "gör att det händer väldigt sällan").
   Streakern: 1 match av 100, när resultatet är sparat. Samma matcher på alla skärmar.
   Gåsen: 1 gång av 100 när någon öppnar Statistik, högst varannan månad på samma skärm. Lånar bara siffran på skärmen, aldrig ur statistiken.
   Fel nummer i podden: 1 podd av 25 (Marlin). Replikerna läggs till efter att AI:n har skrivit klart, så det kostar inget.
   Streakern finns bara på datorn (Marlin), och där kan man fånga honom. Under tiden är sidan låst där. Gåsen tar inte emot klick, så det går alltid att fortsätta trycka på sidan.
   Bilderna klipps med /mnt/project-files/hemliga-handelser/klipp.py. Ta bort paskagg-raderna i index.html för att stänga av. */
(function(root){
 'use strict';
 const STREAKER=1/100,GOOSE=1/100,WRONG_NUMBER=1/25,GOOSE_REST=60*864e5;

 /* ---------- Fel nummer: p = pizzabagaren, a = värden som ringer, b = en annan värd ---------- */
 const PIZZA=[
  n=>[['p','Pizzeria Hörnan, var god dröj. Nej, vänta, det var ni som ringde mig. Vad ska ni ha?'],
   ['a',`Hej! Det här är podden Curva Babyboys. Vi söker ${n}.`],
   ['p',`${n}? Den har vi inte på menyn. Jag kan göra en Vesuvio.`],
   ['b',`Nej, ${n} är en person. En fotbollsspelare. Nästan.`],
   ['p','Jaha, nästan! Då vet jag. Det ligger fyra kebabpizzor här på det namnet sedan i tisdags. Vem av er betalar?'],
   ['a','Fel nummer! Lägg på! Lägg på!'],
   ['p','Vitlökssås till det?'],
   ['b','Okej. Vi provar igen. Och nu är jag hungrig.']],
  n=>[['p','Äntligen! Är det ni som har beställt tolv familjepizzor med banan och sedan slutat svara?'],
   ['a',`Nej, nej. Vi ringer från Curva Babyboys. Är ${n} där?`],
   ['p',`Det beror på. Är ${n} den som ringer varje fredag och frågar om man kan få en pizza utan att betala den?`],
   ['b','Det låter som rätt person. Men det är fel nummer.'],
   ['p',`Då får ni hälsa ${n} att tolv bananpizzor står här och kallnar. De tittar på mig.`],
   ['a','Det ska vi hälsa. Hejdå!'],
   ['p','Vänta! Ska jag skära dem, eller gör ni det själva?'],
   ['b',`Tolv familjepizzor med banan. Det där måste vi ta upp med ${n}. Ring igen.`]],
  n=>[['p','Hallå, du är på högtalare! Jag har deg på båda händerna. Vart ska den levereras?'],
   ['a',`Levereras? Vi ska prata med ${n} om turneringen!`],
   ['p','Turneringen? Är det ni som ska ha en calzone där det står "förlåt för allt" i ketchup?'],
   ['b','Nej. Men vem har beställt den?'],
   ['p','Det får jag inte säga. Men det var tre killar i luren, och alla tre skyllde på varandra.'],
   ['a','Det räcker så. Vi har ringt fel. Tack och hej!'],
   ['p','Fel? Ni ringer mig, stör min deg och kallar det fel? Hälsa att den är klar om en kvart!'],
   ['b','Jag kommer inte att kunna sova förrän jag vet vem den calzonen är till. Ring rätt nummer nu.']]
 ];
 // Skjuter in samtalet precis före det riktiga. Scenen ändras inte om den inte har något samtal.
 function wrongNumber(sc,names,which=Math.floor(Math.random()*PIZZA.length)){
  const at=sc?.type==='podcast'?(sc.lines||[]).findIndex(l=>l.type==='call'):-1;
  if(at<1||sc.lines.some(l=>l.wrong))return sc;
  const a=sc.lines[at-1].who,b=sc.hosts.find(h=>h!==a),who={p:'pizza',a,b};
  const talk=PIZZA[which](names[sc.call]).map(([w,text])=>({who:who[w],text,wrong:true}));
  const last=talk.pop();
  sc.lines.splice(at,0,{type:'call',wrong:true},...talk,{type:'hangup',wrong:true},last);
  return sc;
 }
 const maybeWrongNumber=(sc,names,rand=Math.random)=>rand()<WRONG_NUMBER?wrongNumber(sc,names):sc;

 const isStreakerMatch=id=>root.BB_LYFT.random('streaker'+id)()<STREAKER;
 const gooseMayCome=(now,last,rand=Math.random)=>!(now-last<GOOSE_REST)&&rand()<GOOSE;
 root.BB_PASKAGG={wrongNumber,maybeWrongNumber,isStreakerMatch,gooseMayCome,PIZZA};
 if(typeof document==='undefined')return;

 const DIR='/ai/agg/',calm=matchMedia('(prefers-reduced-motion:reduce)');
 // Mått i delar av bildrutan (768x1024): näbbspetsen
 // Antal bilder i varje rörelse: a, b, c ...
 const FRAMES={streaker:6,'vakt-lang':6,'vakt-kort':6,'gas-gar':6,'streaker-fangad':6,'streaker-bortford':4},letters=n=>[...'abcdefgh'].slice(0,FRAMES[n]||2);
 const BEAK={'gas-gar':[.92,.385],'gas-tjuv':[.92,.6]};
 const el=(tag,cls,parent)=>{const x=document.createElement(tag);if(cls)x.className=cls;parent?.append(x);return x;};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const load=names=>Promise.all(names.flatMap(n=>letters(n).map(k=>new Promise((ok,no)=>{const i=new Image();i.onload=ok;i.onerror=no;i.src=DIR+n+'-'+k+'.webp';}))));
 const BUSY='.ai-scene,.ai-loading,.bb-news-overlay,.bb-vs,.bb-lyft,.celebrate,.v8-red-referee,.popup-bg,.ar,.bb-wheel,.bb-road,.bb-agg';
 const typing=()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||'');
 const playing=()=>{const m=activeM();return !!m&&!m.finished;};
 const quiet=()=>!document.hidden&&!calm.matches&&!typing()&&!document.querySelector(BUSY);

 function figure(box,name,height,shape=.75){
  const f=el('div','bb-agg-figur',box),body=el('div','bb-agg-kropp',f);let imgs=[],at=0,timer=0;
  f.style.setProperty('--h',height+'px');f.style.setProperty('--w',height*shape+'px');
  const frame=k=>{at=k%imgs.length;imgs.forEach((i,n)=>{i.style.visibility=n===at?'':'hidden';});};
  const picture=(n,k=0)=>{imgs=letters(n).map(x=>{const i=new Image();i.alt='';i.src=DIR+n+'-'+x+'.webp';return i;});body.replaceChildren(...imgs);frame(k);};
  // ms = ett helt varv genom bilderna, 0 = stå still
  const walk=ms=>{clearInterval(timer);f.classList.toggle('gar',!!ms);if(ms){f.style.setProperty('--takt',ms+'ms');timer=setInterval(()=>f.isConnected?frame(at+1):clearInterval(timer),ms/imgs.length);}};
  picture(name);
  return{node:f,w:height*shape,h:height,picture,walk};
 }
 function bubble(f,text){const b=el('div','bb-agg-prat',f.node);b.textContent=text;return b;}

 /* ---------- Streakern ---------- */
 // Vakternas vrål innehåller ett namn. Det ligger i den privata databasen, eftersom koden är öppen. Utan inloggning ropar de STANNA.
 async function fetchShout(){
  const token=typeof sessionToken==='function'&&sessionToken();
  if(token)try{const r=await fetch('/api/konto',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(6000),headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:'{"action":"agg_rop"}'});if(r.ok){const d=await r.json(),au=v=>/^data:audio\//.test(v||'')?v:null;return{text:String(d.name||'').slice(0,24)||'STANNAAAA!',ljud:au(d.ljud),fniss:[].concat(d.fniss||[]).map(au).filter(Boolean)};}}catch{}
  return{text:'STANNAAAA!'};
 }
 // Han springer tills någon fångar honom (Marlin 2026-12-27), bara på datorn: håll inne musknappen på honom så sprattlar han
 // tills vakterna är framme. Släpper man innan dess rymmer han. Vakterna är för långsamma för att ta honom själva.
 // Hela sidan är låst tills han är fångad (Marlin). Mobilen påverkas inte.
 // Startar nästa match, eller kommer något annat upp på skärmen, springer han ut själv.
 const computer=matchMedia('(hover:hover) and (pointer:fine)'),OTHER=BUSY.replace(',.bb-agg','');
 async function streaker(){
  if(document.querySelector('.bb-agg'))return;
  const [{text:shout,ljud,fniss}]=await Promise.all([fetchShout(),load(['streaker','vakt-lang','vakt-kort','streaker-fangad','streaker-bortford'])]);
  if(document.querySelector(BUSY))return;
  const box=el('div','bb-agg',document.body);box.setAttribute('aria-hidden','true');
  const W=()=>innerWidth,size=innerHeight*.32,floor=()=>innerHeight-size*.97,speed=Math.max(420,innerWidth*.38)/1000,w=size*.75;
  const cast={lang:figure(box,'vakt-lang',size),kort:figure(box,'vakt-kort',size),he:figure(box,'streaker',size)},{he,lang,kort}=cast;
  const say=(f,text,top='9%')=>{f.b?.remove();f.b=null;if(!text)return;f.b=bubble(f,text);f.b.classList.toggle('rop',text===shout);f.b.style.top=top;};
  const put=f=>{f.node.style.transform=`translate(${f.x}px,${f.y-(f.hopp||0)}px)`;f.node.classList.toggle('vand',!!f.left);};
  // Flyttar mot en punkt med högst max bildpunkter. Tittar åt det håll den rör sig.
  const move=(f,x,y,max)=>{const dx=x-f.x,dy=y-f.y,d=Math.hypot(dx,dy);if(Math.abs(dx)>4)f.left=dx<0;const k=d>max?max/d:1;f.x+=dx*k;f.y+=dy*k;return d<=max;};
  const away=right=>right?W()+w*.15:-w*1.15,top=innerHeight*.07,lane=()=>top+Math.random()*(floor()-top);
  for(const f of Object.values(cast)){f.x=away(false);f.y=floor();put(f);}he.walk(440);lang.walk(620);kort.walk(700);
  lang.x-=w*.5;kort.x-=w*1.4;
  box.classList.add('las');document.activeElement?.blur();

  // Vakternas inspelade rop, den korta strax efter och lite mörkare. Högtalarknappen tystar.
  const sounds=ljud?[1,.86].map(v=>{const a=new Audio(ljud);a.preservesPitch=false;a.playbackRate=v;a.volume=.8;return a;}):[];let late=0;
  // Fnissen turas om
  const giggles=(fniss||[]).map(u=>{const a=new Audio(u);a.volume=.8;return a;});let giggle=null,turn=Math.floor(Math.random()*giggles.length);
  const quietNow=()=>{clearTimeout(late);sounds.forEach(a=>a.pause());giggle?.pause();};
  // Streakern fnissar när han är lös och syns
  const laugh=()=>{if(!giggles.length||window.bbVoicesMuted?.())return;giggle?.pause();giggle=giggles[turn++%giggles.length];giggle.currentTime=0;giggle.play().catch(()=>{});};let nextLaugh=2200;
  const roar=()=>{if(!sounds.length||window.bbVoicesMuted?.())return;quietNow();const play=a=>{a.currentTime=0;a.play().catch(()=>{});};play(sounds[0]);late=setTimeout(play,650,sounds[1]);};
  const onMute=()=>{if(window.bbVoicesMuted?.())quietNow();};addEventListener('bb-mute-change',onMute);

  let mode='spring',route=[],rest=0,held=0,carry=null,pace=1,pass=0;
  function plan(){ // ett varv: in från ena kanten, kors och tvärs över hela skärmen, ut igen
   const right=he.x<0,turns=pass++?2+Math.floor(Math.random()*4):1;route=[];he.y=lane();pace=1;
   say(he,'');say(lang,shout);say(kort,shout,'31%');roar();
   // Varannan gång högt upp, varannan långt ner
   for(let i=0,r=right,up=he.y>(top+floor())/2;i<turns;i++,r=!r,up=!up)route.push({x:(r?.5+Math.random()*.35:.03+Math.random()*.35)*W(),y:top+(up?Math.random()*.3:.7+Math.random()*.3)*(floor()-top)});
   route.push({x:away(turns%2?!right:right),y:lane()});
  }
  const leave=quick=>{pace=quick;route=[{x:away(he.x+w/2>W()/2),y:lane()}];};

  let mouse={x:-1,y:-1};
  const over=()=>mode!=='gripen'&&mouse.x>he.x-15&&mouse.x<he.x+w+15&&mouse.y>he.y-(he.hopp||0)-20&&mouse.y<he.y-(he.hopp||0)+size;
  const at=e=>{mouse={x:e.clientX,y:e.clientY};};
  function letGo(quick){he.picture('streaker');he.walk(400);mode='spring';leave(1.45);laugh();nextLaugh=4000;say(he,quick?'Du måste hålla fast mig!':'HAHA! Hej då!','6%');}
  const drop=()=>{if(mode==='fast')letGo(held<400);};
  const on={
   pointerdown(e){at(e);if(e.button!==0||!e.isPrimary||mode!=='spring'||giveUp)return;
    if(!over()){if(route.length)say(he,'Fånga mig först!','6%');return;}
    mode='fast';held=0;giggle?.pause();he.y-=he.hopp||0;he.hopp=0;he.picture('streaker-fangad');he.walk(520);say(he,'NEJ! SLÄPP MIG!','6%');say(lang,shout);say(kort,shout,'31%');roar();},
   pointermove:at,pointerup(e){at(e);drop();},pointercancel:drop,blur(e){if(e.target===window)drop();},
   dragstart:stop,selectstart:stop,contextmenu:stop,touchmove:stop,wheel:locked,
   keydown(e){if(!giveUp&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^F\d/.test(e.key)&&e.key!=='Escape'){e.preventDefault();e.stopImmediatePropagation();}}
  };
  function locked(e){if(!giveUp&&e.cancelable)e.preventDefault();}
  function stop(e){if(mode==='fast'&&e.cancelable)e.preventDefault();}
  for(const [k,fn] of Object.entries(on))addEventListener(k,fn,{capture:true,passive:false});

  let checked=0,giveUp=false;
  function tick(dt){
   const step=speed*dt;
   if(!giveUp&&(checked+=dt)>250){checked=0;
    if(playing()||typing()||document.querySelector(OTHER)){
     giveUp=true;drop();if(mode==='spring')leave(1.9);
     box.classList.remove('las','hall');quietNow(); // sidan fungerar igen direkt
    }
   }
   if(mode==='spring'){
    if(!giveUp&&route.length&&(nextLaugh-=dt)<0){nextLaugh=4500+Math.random()*2500;laugh();}
    if(route.length){if(move(he,route[0].x,route[0].y,step*pace))route.shift();if(!route.length)say(kort,'Var tog han vägen?','31%');}
    else if(!giveUp&&(rest+=dt)>1500){rest=0;plan();}
    // Springer han mot en vakt hoppar han över honom
    const near=Math.min(...[lang,kort].map(f=>Math.hypot(f.x-he.x,f.y-he.y))),up=near<w*1.1?Math.cos(near/(w*1.1)*Math.PI/2)*Math.max(0,size*.75):0;
    he.hopp=(he.hopp||0)+(up-(he.hopp||0))*(1-Math.exp(-dt/70));put(he);let out=!route.length;
    for(const [f,v] of [[lang,.4],[kort,.33]]){ // alltid efter honom, alltid för sent
     const x=giveUp?away(f.x+w/2>W()/2):Math.min(W()-w*.6,Math.max(-w*.4,he.x+(he.left?w*.5:-w*.5)));
     if(!move(f,x,giveUp?f.y:he.y,step*(giveUp?1.7:v))&&giveUp)out=false;put(f);
    }
    if(giveUp&&out)return true;
   }else if(mode==='fast'){
    held+=dt;const k=1-Math.exp(-dt/60);he.x+=(mouse.x-w*.5-he.x)*k;he.y+=(mouse.y-size*.3-he.y)*k;put(he);
    const l=he.x-w*.62,r=he.x+w*.62;const y=Math.max(top,Math.min(floor(),he.y));move(lang,l,y,step*.95);move(kort,r,y,step*.9);
    const a=Math.hypot(lang.x-l,lang.y-y)<w*.25,b=Math.hypot(kort.x-r,kort.y-y)<w*.25;if(a)lang.left=false;if(b)kort.left=true;put(lang);put(kort);
    if(held>1500&&a&&b||held>9000){mode='gripen';for(const f of Object.values(cast))say(f,'');}
   }else if(!carry){ // ner till vakterna innan de går iväg med honom
    if(move(he,he.x,lang.y,step*2.2)){
     carry=figure(box,'streaker-bortford',size,1.5);carry.x=he.x+w/2-carry.w/2;carry.y=lang.y;carry.walk(720);put(carry);
     say(carry,'Okej, okej! Det var värt det!','4%');for(const f of Object.values(cast))f.node.remove();
    }
   }else{
    carry.x+=step*(giveUp?1.2:.42);put(carry);if(carry.x>W()+20)return true;
   }
   box.classList.toggle('hall',mode==='fast');box.classList.toggle('over',over());
   return false;
  }
  try{
   plan();
   await new Promise((ok,no)=>{let last=performance.now();requestAnimationFrame(function f(now){
    try{if(tick(Math.min(50,Math.max(0,now-last))))return ok();}catch(e){return no(e);}
    last=now;requestAnimationFrame(f);
   });});
  }finally{
   quietNow();removeEventListener('bb-mute-change',onMute);for(const [k,fn] of Object.entries(on))removeEventListener(k,fn,{capture:true});
   box.remove();
  }
 }
 // Väntar tills resultatet, Olof och nyheterna är klara. Startar nästa match innan dess blir det inget.
 async function streakerWhenQuiet(){
  await wait(6000);
  for(const end=Date.now()+180000;Date.now()<end;await wait(500)){
   if(playing())return;
   if(quiet())return streaker();
  }
 }
 let seen=null;
 function follow(){
  if(!cloudReady)return;
  const done=(state.evenings||[]).flatMap(e=>e.tournaments||[]).flatMap(t=>t.matches||[]).filter(m=>m.finished).map(m=>m.id);
  if(!seen){seen=new Set(done);return;}
  const now=(activeT()?.matches||[]).filter(m=>m.finished&&!seen.has(m.id));done.forEach(id=>seen.add(id));
  if(computer.matches&&now.length===1&&isStreakerMatch(now[0].id))streakerWhenQuiet().catch(e=>console.warn('Streakern:',e));
 }
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);try{follow();}catch(e){console.error('Streakern:',e);}return r;};
 follow();

 /* ---------- Gåsen ---------- */
 // Sista siffran i ett tal som syns på skärmen, helst en av de stora poängsummorna.
 function findDigit(){
  const seenNow=b=>{const r=b.getBoundingClientRect();return r.width&&r.top>innerHeight*.12&&r.bottom<innerHeight*.94&&r.left>=0&&r.right<=innerWidth;};
  for(const where of ['.bb-card-top b','.bb-card-grid b','.table td']){
   const list=[...document.querySelectorAll('#sideBody '+where)].filter(b=>b.childNodes.length===1&&b.firstChild.nodeType===3&&/^\d+$/.test(b.textContent)&&seenNow(b));
   if(list.length)return list[Math.floor(Math.random()*list.length)];
  }
  return null;
 }
 async function goose(){
  if(document.querySelector('.bb-agg'))return false;
  await load(['gas-gar','gas-tjuv']);
  const cell=findDigit();if(!cell)return false;
  const value=cell.textContent,style=getComputedStyle(cell),digit=document.createElement('span');digit.textContent=value.slice(-1);
  cell.replaceChildren(value.slice(0,-1),digit);
  const giveBack=()=>{if(cell.contains(digit))cell.textContent=value;};
  const box=el('div','bb-agg',document.body);box.setAttribute('aria-hidden','true');
  const size=Math.max(190,Math.min(innerHeight*.36,innerWidth*.5,330)),f=figure(box,'gas-gar',size);
  const loot=el('div','bb-agg-siffra',box);loot.textContent=digit.textContent;loot.style.display='none';
  Object.assign(loot.style,{fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,color:style.color,lineHeight:'1'});
  const fromRight=digit.getBoundingClientRect().left<innerWidth*.4; // från den bortre sidan, så att den syns länge
  let left=fromRight,name='gas-gar',pos={x:0,y:0},carry=false;
  const beak=()=>{const [x,y]=BEAK[name];return{x:(left?1-x:x)*f.w,y:y*f.h};};
  const place=()=>{
   f.node.classList.toggle('vand',left);f.node.style.transform=`translate(${pos.x}px,${pos.y}px)`;
   if(carry){const b=beak(),r=loot.getBoundingClientRect();loot.style.transform=`translate(${pos.x+b.x-(left?r.width*.8:r.width*.2)}px,${pos.y+b.y-r.height*.35}px)`;}
  };
  const pose=(n,k)=>{name=n;f.picture(n,k);f.walk(n==='gas-gar'?560:0);place();};
  // Målet räknas om i varje bild, så att gåsen träffar rätt även om någon bläddrar på sidan
  const atDigit=()=>{const r=digit.getBoundingClientRect(),b=beak();return{x:r.left+r.width/2-b.x,y:r.top+r.height/2-b.y};};
  const outside=()=>({x:fromRight?innerWidth+30:-f.w-30,y:pos.y});
  const walk=(to,ms)=>new Promise(done=>{
   const from={...pos};let start=0;
   const step=now=>{start=start||now;const k=Math.min(1,(now-start)/ms),t=to();pos={x:from.x+(t.x-from.x)*k,y:from.y+(t.y-from.y)*k};place();k<1?requestAnimationFrame(step):done();};
   requestAnimationFrame(step);
  });
  const show=on=>{digit.style.visibility=on?'':'hidden';};
  const here=()=>digit.isConnected&&digit.getClientRects().length>0,stroll=900+innerWidth*1.5;
  try{
   pos=outside();pos.y=atDigit().y;pose('gas-gar');
   await walk(atDigit,stroll);f.walk(0);await wait(500);
   pose('gas-tjuv');pos=atDigit();place();await wait(420);if(!here())return true;
   show(false);carry=true;loot.style.display='';left=!left;pose('gas-gar');
   await walk(outside,stroll*.55);await wait(2600);
   if(!here())return true; // någon har bytt sida: då är siffran redan tillbaka där
   left=fromRight;pose('gas-gar');pos.y=atDigit().y;await walk(atDigit,stroll*1.5);f.walk(0);await wait(600);
   carry=false;loot.style.display='none';show(true);await wait(450);
   pose('gas-tjuv',1);const honk=bubble(f,'HONK!');await wait(1300);honk.remove();
   left=!left;pose('gas-gar');await walk(outside,stroll);
   return true;
  }finally{box.remove();giveBack();}
 }
 const REST='bb-gas-senast';
 const lastGoose=()=>{try{return Number(localStorage.getItem(REST))||0;}catch{return Infinity;}};
 const goBefore=root.go;
 root.go=function(view){
  const r=goBefore.apply(this,arguments);
  if(view==='stats'&&!calm.matches&&gooseMayCome(Date.now(),lastGoose()))setTimeout(()=>{
   if(!quiet()||playing()||document.getElementById('side').classList.contains('hide'))return;
   goose().then(came=>{if(came)try{localStorage.setItem(REST,Date.now());}catch{}}).catch(e=>console.warn('Gåsen:',e));
  },2500);
  return r;
 };
 Object.assign(root.BB_PASKAGG,{streaker,goose});
})(typeof window==='undefined'?globalThis:window);

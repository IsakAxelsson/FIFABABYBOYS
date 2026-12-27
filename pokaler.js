/* Prisskåp, Vägen till pokalen, spelarkort och hopfällbar historik (Marlin 2026-12-24).
   Visar bara det som redan finns i statistiken. Utseendet ligger i pokaler.css. Laddas efter arena.js. */
(function(root){
 'use strict';
 const {teamName,who}=root.BB_ARENA;
 const LADDER=['Sextondelsfinal','Åttondelsfinal','Kvartsfinal','Semifinal','Final'];
 const SECOND_HALF=/\(andra halvlek\)\s*$/i;
 const cupOf=type=>/^vm/i.test(type||'')?'vm':'cl';
 const sum=s=>s.reduce((a,v)=>a+v[0],0);

 // Turneringens matcher i ordning. En match som sparades i två halvlekar blir en.
 function matchList(t){
  const out=[];
  for(const m of t?.matches||[]){
   const rival=teamName(m.opponent),known=!!m.finished&&Number.isInteger(m.oppGoals),last=out.at(-1);
   if(known&&last?.known&&rival&&rival===last.rival&&SECOND_HALF.test(m.opponent)){if(m.pens)last.pens=m.pens;last.our+=sum(m.s);last.opp+=m.oppGoals;m.s.forEach((v,i)=>{last.scored[i]+=v[0];last.assists[i]+=v[1];last.reds[i]+=v[2]||0;});continue;}
   out.push({phase:m.phase,rival,our:sum(m.s),opp:known?m.oppGoals:null,known,finished:!!m.finished,scored:m.s.map(v=>v[0]),assists:m.s.map(v=>v[1]),reds:m.s.map(v=>v[2]||0),...(m.pens?{pens:m.pens}:{})});
  }
  // Vunnen turnering utan sparad final: sista matchen räknas som finalen (Marlin om Barcelona 23 oktober 2026).
  const end=out.at(-1);if(t?.won&&end?.known&&!out.some(m=>m.phase==='Final'))end.phase='Final';
  return out;
 }
 // Slutspelets omgångar. Dubbelmöten räknas ihop.
 // status: 'won' vidare, 'lost' utslagna, 'half' returen återstår, 'even' lika och inget mer sparat, 'live' matchen pågår.
 function rounds(t){
  const out=[];
  for(const m of matchList(t)){
   if(!LADDER.includes(m.phase))continue;
   let r=out.at(-1);
   if(!r||r.phase!==m.phase||r.rival!==m.rival){r={phase:m.phase,rival:m.rival,our:0,opp:0,legs:0,live:false};out.push(r);}
   if(m.known){r.our+=m.our;r.opp+=m.opp;r.legs++;r.pens=m.pens;}else r.live=true;
  }
  const twoLegs=cupOf(t?.type)==='cl';
  out.forEach((r,i)=>{
   const later=out.slice(i+1).some(x=>LADDER.indexOf(x.phase)>LADDER.indexOf(r.phase));
   r.status=later||(t.won&&i===out.length-1)?'won':r.live?'live':t.closed?'lost':twoLegs&&r.phase!=='Final'&&r.legs<2?'half':r.our>r.opp?'won':r.our<r.opp?'lost':r.pens==='win'?'won':r.pens==='loss'?'lost':'even';
  });
  return out;
 }
 // Banan på storbilden: från första slutspelsomgången till finalen.
 function road(t){
  const played=rounds(t);if(!played.length)return null;
  const byPhase=new Map(played.map(r=>[r.phase,r])),start=Math.min(...played.map(r=>LADDER.indexOf(r.phase)));
  const steps=LADDER.slice(start).map(phase=>byPhase.get(phase)||{phase,status:'todo'});
  const last=played.at(-1),lost=last.status==='lost';
  // Här står ni nu: nästa omgång när förra är klar, annars den ni är i.
  let at=steps.findIndex(s=>s.phase===last.phase);
  const champions=last.phase==='Final'&&last.status==='won';
  if(last.status==='won'&&!champions){at++;steps[at].status='next';}
  return {steps,at,lost,champions,last};
 }
 // Skyttekung, assistkung och poängkung: [antal, spelare]. Delat vid lika.
 function kings(s){
  const top=value=>{const all=s.map(value),n=Math.max(...all);return {n,players:n>0?all.flatMap((v,i)=>v===n?[i]:[]):[]};};
  return {goals:top(v=>v[0]),assists:top(v=>v[1]),points:top(v=>v[0]+v[1])};
 }
 const starsOf=v=>Number(String(v??'').replace(',','.'))||0;
 // Gamla kvällar har vinsterna och stjärnorna i namnet: "CL 4 / VM 3,5 – Brighton & Ungern 🏆".
 // Då sparades bara hela kvällens mål och assist, inte per turnering.
 function oldTrophies(hist,overrides){
  return (hist||[]).flatMap(([date,label,s],h)=>{
   if(!label.includes('🏆'))return [];
   const [types,names]=label.replace('🏆','').split('–'),kinds=types.split('/');
   return names.split('&').map((team,i)=>{const kind=(kinds[i]||kinds[0]).trim();return {cup:cupOf(kind),stars:starsOf(kind.split(' ')[1]),team:teamName(team),date,old:true,kings:kings(overrides?.[h]?.s||s)};});
  });
 }
 // Alla vunna turneringar, senaste först.
 function trophies(evenings,hist,overrides){
  const now=(evenings||[]).flatMap(e=>(e.tournaments||[]).filter(t=>t.won).map(t=>{
   const list=matchList(t).filter(m=>m.known),total=[[0,0],[0,0],[0,0]];
   for(const m of t.matches||[])m.s.forEach((v,i)=>{total[i][0]+=v[0];total[i][1]+=v[1];});
   return {cup:cupOf(t.type),team:teamName(t.team)||'Okänt lag',date:e.date,stars:starsOf(t.stars),kings:kings(total),video:t.video||'',final:list.filter(m=>m.phase==='Final').at(-1)||null,way:rounds(t).filter(r=>r.phase!=='Final'&&r.legs).reverse()};
  }));
  return [...now,...oldTrophies(hist,overrides)].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
 }
 // Mål och assist per spelare och datum, äldst först. Kvällar utan mål och assist räknas inte.
 function nights(evenings,hist,overrides){
  const days=new Map();
  const add=(date,s)=>{const d=days.get(date)||[[0,0],[0,0],[0,0]];s.forEach((v,i)=>{d[i][0]+=v[0];d[i][1]+=v[1];});days.set(date,d);};
  (hist||[]).forEach((h,i)=>add(h[0],overrides?.[i]?.s||h[2]));
  for(const e of evenings||[])for(const t of e.tournaments||[])for(const m of t.matches||[])add(e.date,m.s);
  return [...days].filter(([,s])=>s.flat().some(Boolean)).sort((a,b)=>a[0]<b[0]?-1:1).map(([date,s])=>({date,s}));
 }
 // En rad per avslutad turnering eller match, äldst först. Finns bara sedan matcherna började sparas (2026-10-23).
 // En turnering helt utan poäng räknas inte, precis som en sådan kväll. En mållös match räknas däremot som spelad.
 const byDate=list=>[...(list||[])].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
 function cupUnits(evenings,cup,running){
  return byDate(evenings).flatMap(e=>(e.tournaments||[]).filter(t=>t.id==null||t.id!==running).filter(t=>cupOf(t.type)===cup).map(t=>({date:e.date,name:teamName(t.team),s:[0,1,2].map(p=>[0,1].map(j=>(t.matches||[]).reduce((a,m)=>a+m.s[p][j],0)))}))).filter(n=>n.s.flat().some(Boolean));
 }
 const matchUnits=evenings=>byDate(evenings).flatMap(e=>(e.tournaments||[]).flatMap(t=>matchList(t).filter(m=>m.finished).map(m=>({date:e.date,name:m.rival&&'mot '+m.rival,s:[0,1,2].map(p=>[m.scored[p],m.assists[p]])}))));
 // Form: så många procent spelarens andel har ändrats de 5 senaste kvällarna mot de 5 före, för mål, assist och poäng.
 // Andel och inte antal, eftersom antalet matcher skiljer mycket och inte finns sparat för äldre kvällar.
 const FORM=5;
 function form(list,p,size=FORM){
  if(list.length<2*size)return null;
  const mean=(part,value)=>{const v=part.map(n=>{const all=n.s.reduce((a,x)=>a+value(x),0);return all?value(n.s[p])/all:null;}).filter(x=>x!=null);return v.reduce((a,x)=>a+x,0)/v.length;};
  const now=list.slice(-size),before=list.slice(-2*size,-size);
  return [v=>v[0],v=>v[1],v=>v[0]+v[1]].map(value=>{const b=mean(before,value),n=Math.round(100*(mean(now,value)/b-1));return Number.isFinite(n)?n:null;});
 }
 // Formen efter varje kväll, från den första som har tillräckligt många före sig.
 const formCurve=(list,p,size=FORM)=>list.slice(2*size-1).map((_,i)=>form(list.slice(0,2*size+i),p,size)[2]??0);
 // Spelarens rekord. Vid lika gäller det senaste.
 function playerCard(list,p){
  const best=value=>list.reduce((b,n)=>{const v=value(n.s[p]);return !b||v>=b.n?{n:v,date:n.date,name:n.name}:b;},null);
  const points=v=>v[0]+v[1];
  return {total:list.reduce((a,n)=>a+points(n.s[p]),0),night:best(points),goals:best(v=>v[0]),assists:best(v=>v[1]),
   tops:list.filter(n=>{const max=Math.max(...n.s.map(points));return max&&points(n.s[p])===max;}).length};
 }
 // Bara de senaste spelkvällarna får rättas, äldre är låsta även för admin (Marlin 2026-12-24). Samma datum räknas som en kväll.
 const OPEN_NIGHTS=5;
 const isOpenNight=(date,evenings,hist)=>[...new Set([...(evenings||[]).map(e=>e.date),...hist.map(h=>h[0])])].sort().slice(-OPEN_NIGHTS).includes(date);
 root.BB_POKALER={cupOf,starsOf,matchList,rounds,road,trophies,kings,nights,cupUnits,matchUnits,playerCard,form,formCurve,isOpenNight};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 const cupImg=cup=>{const i=el('img','bb-cup');i.src='/ikoner/pokal-'+cup+'.png';i.alt=cup==='vm'?'VM-pokalen':'Champions League-pokalen';return i;};
 const CUP_NAME={cl:'Champions League',vm:'VM'};
 const MONTHS=['jan','feb','mars','apr','maj','juni','juli','aug','sep','okt','nov','dec'];
 const LONG=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
 const day=(d,names=MONTHS)=>{const [y,m,n]=String(d).split('-').map(Number);return n+' '+(names[m-1]||'')+' '+y;};
 const score=r=>r.our+'–'+r.opp;
 const film=url=>{const a=el('a','btn gold','▶ Se segerfilmen');a.href=safeUrl(url);a.target='_blank';a.rel='noopener';return a;};

 /* ---------- Prisskåpet, under Priser ---------- */
 // Pixelstjärna och antalet efteråt (Marlin).
 function starTag(n){
  const x=el('span','bb-star'),i=el('img'),text=String(n).replace('.',',');i.src='/ikoner/stjarna.png';i.alt='';
  x.append(i,el('b','bb-px',text));x.setAttribute('role','img');x.setAttribute('aria-label',text+' stjärnor');return x;
 }
 function kingBox(t){
  const box=el('div','bb-kings');
  if(t.old)box.append(el('p','muted','Matcherna sparades inte då, så siffrorna gäller hela kvällen.'));
  for(const [k,title,unit] of [['goals','Skyttekung','mål'],['assists','Assistkung','assist'],['points','Poängkung','poäng']]){
   const {n,players}=t.kings[k];if(!players.length)continue;
   const x=el('div'),faces=el('div','bb-king-faces');
   for(const p of players){const f=el('img','face-mini');f.src=FACES[p];f.alt='';faces.append(f);}
   x.append(el('small','',title),faces,el('b','',players.map(p=>PEOPLE[p]).join(' & ')),el('span','',n+' '+unit));box.append(x);
  }
  return box;
 }
 function cabinet(){
  const list=trophies(state.evenings,HIST,state.histOverrides),box=el('section','history-card bb-cabinet');
  box.append(el('h2','bb-px','Prisskåp'));
  if(!list.length){box.append(el('p','muted','Den första pokalen väntar.'));return box;}
  const count=el('p','bb-cup-count');
  for(const cup of ['cl','vm']){const x=el('span');x.append(el('b','bb-px',list.filter(t=>t.cup===cup).length),' '+CUP_NAME[cup]);count.append(x);}
  const shelves=el('div','bb-shelves');
  for(const t of list){
   const b=button('bb-place','',()=>openTrophy(t)),plate=el('span','bb-plate');
   plate.append(el('b','',t.team),...(t.stars?[starTag(t.stars)]:[]),el('small','',day(t.date)));b.append(cupImg(t.cup),plate);shelves.append(b);
  }
  // Tomma platser så att sista hyllan går hela vägen: tre per hylla i mobilen, sex på datorn.
  const three=Math.ceil(list.length/3)*3,six=Math.ceil(list.length/6)*6;
  for(let i=list.length;i<six;i++){const x=el('div','bb-place empty'+(i>=three?' wide':''));x.append(el('span','bb-plate'));shelves.append(x);}
  box.append(count,shelves,el('p','muted','Tryck på en pokal för att se mer.'));
  return box;
 }
 function openTrophy(t){
  modal('Prisskåp','<div class="bb-trophy"></div>');
  const box=document.querySelector('.bb-trophy');
  box.append(cupImg(t.cup),el('h3','bb-px',t.team),el('p','',CUP_NAME[t.cup]+' · '+day(t.date,LONG)));
  if(t.stars)box.append(starTag(t.stars));
  const m=t.final;
  if(m){const f=el('div','bb-final');f.append(el('small','','FINALEN'),el('b','bb-px',score(m)),el('span','','mot '+(m.rival||'okänt lag')));box.append(f);}
  box.append(kingBox(t));
  if(t.way?.length){
   const way=el('div','bb-way');way.append(el('b','','Vägen dit'));
   for(const r of t.way)way.append(el('span','',r.phase+': '+(r.rival||'okänt lag')+', '+score(r)+(r.legs>1?' totalt':'')));
   box.append(way);
  }
  if(t.video)box.append(film(t.video));
 }
 Object.assign(root.BB_POKALER,{starTag,openTrophy}); // används av hem.js
 const drawAwards=root.renderAwards;
 root.renderAwards=function(...a){
  const r=drawAwards.apply(this,a),body=document.getElementById('sideBody'),table=body.querySelector('.history-card .table')?.closest('.history-card');
  if(table)table.after(cabinet());else body.append(cabinet());
  return r;
 };

 /* ---------- Vägen till pokalen, på datorn efter en slutspelsmatch ----------
    Ligger under Breaking News och scenerna, så att den syns när de har stängts.
    Stängs med krysset, Escape eller när nästa match startar. */
 const bigScreen=matchMedia('(min-width:1000px) and (min-height:560px) and (orientation:landscape)');
 let roadBox=null;
 const closeRoad=()=>{roadBox?.remove();roadBox=null;};
 function showRoad(t){
  const w=road(t);if(!w)return;
  closeRoad();
  roadBox=el('div','bb-road');roadBox.setAttribute('role','dialog');roadBox.setAttribute('aria-label','Vägen till pokalen');
  const shut=button('bb-road-close','✕',closeRoad);shut.setAttribute('aria-label','Stäng');
  const title=w.champions?'Mästare!':w.lost?'Resan tog slut':'Vägen till pokalen';
  const head=el('header');head.append(el('h2','bb-px',title),el('p','',CUP_NAME[cupOf(t.type)]+' · '+(teamName(t.team)||'Vårt lag')));
  const track=el('div','bb-track-road'),n=w.steps.length;track.style.setProperty('--n',n+1);
  const DOWN=[0,1]; // stegen går växelvis ner och upp
  const NOTE={won:'',lost:'Utslagna',half:'Returen återstår',even:'Straffar avgör',next:'Nästa match',live:'Pågår',todo:''};
  w.steps.forEach((s,i)=>{
   const x=el('div','bb-step '+s.status+(DOWN[i%2]?' up':''));
   if(i===w.at&&!w.champions){const crew=el('div','bb-crew');for(const p of ['isak','jonatan','august']){const g=el('img');g.src='/ai/'+p+'-hoodie-stangd.webp';g.alt='';crew.append(g);}x.append(crew);}
   x.append(el('div','bb-tile bb-px',{won:'✓',lost:'✕',todo:'?'}[s.status]||'!'));
   const sign=el('div','bb-sign');sign.append(el('b','',s.phase));
   if(s.rival)sign.append(el('span','',s.rival));
   if(s.legs)sign.append(el('em','',score(s)+(s.legs>1?' totalt':'')));
   if(NOTE[s.status])sign.append(el('i','',NOTE[s.status]));
   x.append(sign);track.append(x);
  });
  const goal=el('div','bb-goal-cup'+(w.champions?' won':''));goal.append(cupImg(cupOf(t.type)),el('div','bb-podium'));
  if(w.champions){const crew=el('div','bb-crew');for(const p of ['isak','jonatan','august']){const g=el('img');g.src='/ai/'+p+'-hoodie-oppen.webp';g.alt='';crew.append(g);}goal.prepend(crew);}
  track.append(goal);roadBox.append(shut,head,track);document.body.append(roadBox);shut.focus({preventScroll:true});
 }
 document.addEventListener('keydown',e=>{ // stänger bara om inget ligger ovanpå
  if(e.key==='Escape'&&roadBox&&!document.querySelector('.bb-news-overlay,.ai-scene,.ai-promo,.popup'))closeRoad();
 },true);
 let liveId=null; // matchen som pågick förra gången sidan ritades
 function followRoad(){
  if(!cloudReady)return;
  const all=state.evenings.flatMap(e=>(e.tournaments||[]).flatMap(t=>(t.matches||[]).map(m=>({m,t})))),m=activeM(),before=liveId;
  liveId=m&&!m.finished?m.id:null;
  if(liveId){closeRoad();return;}
  const done=before&&all.find(x=>x.m.id===before&&x.m.finished);
  if(root.BB_LYFT?.finalWon(done?.m))return; // vunnen final: pokallyftet visas i stället
  if(done&&LADDER.includes(done.m.phase)&&bigScreen.matches)showRoad(done.t);
 }
 bigScreen.addEventListener('change',()=>{if(!bigScreen.matches)closeRoad();});
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);try{followRoad();}catch(e){console.error('Vägen till pokalen:',e);}return r;};

 /* ---------- Spelarkorten, överst i Statistik ---------- */
 const SVG='http://www.w3.org/2000/svg';
 const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n)+' %';
 function curve(values,reach){ // reach: största ändringen på något av korten, så att alla har samma skala
  const W=316,H=92,svg=document.createElementNS(SVG,'svg'),x=i=>values.length<2?W/2:6+i*(W-12)/(values.length-1),y=v=>H/2-v/reach*(H/2-8);
  const add=(tag,at)=>{const n=document.createElementNS(SVG,tag);for(const k in at)n.setAttribute(k,at[k]);svg.append(n);};
  const last=values.length-1;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Formkurva för poäng, nu '+signed(values[last]));
  add('line',{x1:0,x2:W,y1:y(0),y2:y(0),stroke:'#b9cdf0','stroke-width':1.5,'stroke-dasharray':'5 5'});
  add('polyline',{points:values.map((v,k)=>x(k)+','+y(v)).join(' '),fill:'none',stroke:'var(--c)','stroke-width':3,'stroke-linejoin':'round'});
  add('rect',{x:x(last)-5,y:y(values[last])-5,width:10,height:10,fill:'#fff',stroke:'#111'});
  return svg;
 }
 // Statistikunderlag (Marlin 2026-12-27). size = så många som jämförs med lika många före i formkurvan.
 const VIEWS={
  night:{tab:'Per spelkväll',best:'Bästa kväll',one:'en kväll',tops:'Kvällar som bäst',plural:'kvällar',size:FORM},
  cl:{tab:'Per CL-turnering',best:'Bästa CL',one:'en CL',tops:'CL som bäst',plural:'CL-turneringar',avg:'poäng per CL',size:3},
  vm:{tab:'Per VM-turnering',best:'Bästa VM',one:'ett VM',tops:'VM som bäst',plural:'VM-turneringar',avg:'poäng per VM',size:3},
  match:{tab:'Per match',best:'Bästa match',one:'en match',tops:'Matcher som bäst',plural:'matcher',avg:'poäng per match',size:10},
 };
 let view='night'; // gäller bara den här fliken och börjar alltid på spelkväll
 function cardData(){
  if(view==='match'){const list=matchUnits(state.evenings);return [list,list];}
  if(view!=='night'){const list=cupUnits(state.evenings,view,state.activeTournament);return [list,list];}
  // En pågående kväll räknas inte in i formen förrän den är avslutad.
  const list=nights(state.evenings,HIST,state.histOverrides),running=state.evenings.find(e=>e.id===state.activeEvening&&!e.closed);
  return [list,running?nights(state.evenings.filter(e=>e!==running),HIST,state.histOverrides):list];
 }
 function cardPicker(){
  const box=el('div','bb-card-views');box.setAttribute('role','group');box.setAttribute('aria-label','Statistik på spelarkorten');
  for(const key in VIEWS){
   const b=button('btn',VIEWS[key].tab,()=>{
    view=key;const old=document.querySelector('.bb-card-area'),left=old.querySelector('.bb-cards')?.scrollLeft||0,area=playerCards();
    old.replaceWith(area);const cards=area.querySelector('.bb-cards');if(cards)cards.scrollLeft=left;
    area.querySelector('[aria-pressed=true]').focus({preventScroll:true});
   });
   b.setAttribute('aria-pressed',String(view===key));box.append(b);
  }
  return box;
 }
 const oneDecimal=n=>n.toFixed(1).replace('.',',');
 function playerCards(){
  const [list,ended]=cardData(),v=VIEWS[view],size=v.size,area=el('div','bb-card-area');
  if(!list.length&&view==='night')return null;
  area.append(cardPicker());
  if(!list.length){area.append(el('p','bb-card-hint','Inga avslutade '+v.plural+' ännu.'));return area;}
  if(view!=='night')area.append(el('p','bb-card-hint',list.length+' '+v.plural+' sedan '+day(list[0].date)+'. Äldre kvällar sparades bara som helhet.'));
  const cards=PEOPLE.map((_,p)=>playerCard(list,p)),box=el('section','bb-cards');box.setAttribute('aria-label','Spelarkort');
  // Bara ändringen visas, aldrig andelen, så att ingen ser vem som leder ett hemligt år.
  const lines=PEOPLE.map((_,p)=>formCurve(ended,p,size)),reach=Math.max(10,...lines.flat().map(Math.abs));
  cards.forEach((c,p)=>{
   const x=el('article','bb-card p'+p),head=el('div','bb-card-top'),img=el('img'),pts=el('div');
   img.src='/ai/'+['isak','jonatan','august'][p]+'-hoodie-stangd.webp';img.alt='';
   pts.append(el('b','bb-px',v.avg?oneDecimal(c.total/list.length):c.total),el('span','',v.avg||'poäng totalt'));head.append(img,pts);
   const grid=el('div','bb-card-grid');
   const when=b=>(b.name?b.name+'\n':'')+day(b.date); // namnet på egen rad, så att rutorna blir lika höga
   for(const [n,label,note] of [[c.night.n,v.best+', poäng',when(c.night)],[c.goals.n,'Flest mål '+v.one,when(c.goals)],[c.assists.n,'Flest assist '+v.one,when(c.assists)],[c.tops,v.tops,'av '+list.length]]){
    const g=el('div');g.append(el('b','bb-px',n),el('span','',label),el('small','',note));grid.append(g);
   }
   const span=el('div','bb-card-span'),month=d=>{const [y,m]=d.split('-').map(Number);return MONTHS[m-1]+' '+y;};
   x.append(head,el('h2','bb-px',PEOPLE[p]),grid,el('strong','',lines[p].length>1?'Formkurva':'Form'));
   const now=form(ended,p,size);
   if(now){
    const first=ended[2*size-1],row=el('div','bb-form');
    span.append(el('span','',month(first.date)),el('span','',month(ended.at(-1).date)));
    now.forEach((n,i)=>{const g=el('div',n>0?'up':n<0?'down':'');g.append(el('b','',n==null?'–':(n>0?'▲ ':n<0?'▼ ':'')+signed(n)),el('span','',['Mål','Assist','Poäng'][i]));row.append(g);});
    const line=lines[p].length>1; // en enda punkt är ingen kurva
    if(line)x.append(curve(lines[p],reach),span);
    x.append(row,el('p','bb-card-note','Andel de '+size+' senaste '+(view==='night'?'kvällarna':view==='match'?'matcherna':'turneringarna')+' mot de '+size+' innan.'+(line?' Kurvan gäller poäng.':'')));
   }else x.append(el('p','bb-card-note','Visas efter '+2*size+' '+v.plural));
   box.append(x);
  });
  area.append(box);return area;
 }
 const drawStats=root.renderStats;
 root.renderStats=function(...a){const r=drawStats.apply(this,a),cards=playerCards();if(cards)document.getElementById('sideBody').prepend(cards);return r;};

 /* ---------- Historiken: en rad per kväll ---------- */
 const open=new Set(); // utfällda kvällar, så att de står kvar när sidan ritas om
 function nightRow(id,date,s,note,cups,fill){
  const row=el('details','history-card bb-night'),head=el('summary'),text=el('div'),pts=s.map(v=>v[0]+v[1]),max=Math.max(...pts);
  text.append(el('b','',day(date)),el('span','',max?'Bäst: '+PEOPLE.filter((_,i)=>pts[i]===max).join(' & ')+', '+max+' poäng':'Inga poäng ännu'),el('small','',note));
  head.append(text,...cups.map(cupImg));row.append(head);
  const show=()=>{if(row.open&&row.childElementCount===1){const box=el('div','bb-night-body');fill(box);row.append(box);}};
  row.addEventListener('toggle',()=>{row.open?open.add(id):open.delete(id);show();});
  if(open.has(id)){row.open=true;show();}
  return row;
 }
 const html=(box,text)=>box.insertAdjacentHTML('beforeend',text);
 const lockNote=()=>el('p','muted','🔒 Låst. Bara de '+OPEN_NIGHTS+' senaste spelkvällarna kan ändras.');
 // Lagets tröja i miniatyr. Ritas när tröjorna har laddats (matchstall.js laddas efter den här filen).
 function miniShirt(team){
  const x=el('span','bb-mini');
  root.BB_KITS.load().then(()=>x.append(root.BB_KITS.shirt(team))).catch(()=>{});
  return x;
 }
 function tournamentBox(e,t){
  const box=el('div','list-card bb-tour'),head=el('div','bb-tour-head'),name=el('div');
  name.append(el('b','',teamName(t.team)||'Okänt lag'),el('span','',(t.type||'')+' · '+t.stars+' ★ · '+(t.closed?t.won?'Vinnare':'Förlorare':'Pågående')));
  head.append(miniShirt(teamName(t.team)),name);if(t.won)head.append(cupImg(cupOf(t.type)));box.append(head);
  if(t.note)box.append(el('p','bb-tour-note',t.note));
  for(const m of matchList(t).reverse()){
   // Tryck på matchen för mål och assist (Marlin 2026-12-25).
   const match=el('details','bb-match'),line=el('summary','bb-line'),facts=el('div','bb-match-facts'),kind=!m.known?'':m.our>m.opp?'win':m.our<m.opp?'loss':'draw';
   line.append(el('span','',m.phase),miniShirt(m.rival),el('b','',m.rival||'Okänt lag'),el('b','bb-res '+kind,m.our+'–'+(m.known?m.opp:'?')));
   if(!m.finished)line.append(el('small','','pågår'));
   if(m.pens)line.append(el('small','',m.pens==='win'?'vann på straffar':'förlorade på straffar'));
   for(const [label,counts] of [['Mål',m.scored],['Assist',m.assists],['Rött kort',m.reds]]){
    const text=who(counts);if(text||label==='Mål'){const p=el('p');p.append(el('b','',label+': '),text||'Inga');facts.append(p);}
   }
   match.append(line,facts);box.append(match);
  }
  if(t.won&&t.video)box.append(film(t.video));
  if(state.admin&&!nightLocked(e))box.append(button('btn',t.closed?'✏️ Ändra turneringsresultat':'🏁 Avsluta turnering',()=>finishTournament(e.id,t.id)));
  return box;
 }
 root.renderHistory=function(){
  const body=document.getElementById('sideBody'),old=oldTrophies(HIST),rows=[];
  for(const e of state.evenings){
   const s=[[0,0,0],[0,0,0],[0,0,0]],list=(e.tournaments||[]).flatMap(t=>t.matches||[]);
   for(const m of list)m.s.forEach((v,i)=>v.forEach((n,j)=>{s[i][j]+=n;}));
   rows.push([e.date,nightRow(e.id,e.date,s,list.length+(list.length===1?' match':' matcher'),(e.tournaments||[]).filter(t=>t.won).map(t=>cupOf(t.type)),box=>{
    html(box,statTable(s,s.map(v=>v[2])));
    for(const t of [...(e.tournaments||[])])box.append(tournamentBox(e,t));
    if(state.admin&&nightLocked(e))box.append(lockNote());
    else if(state.admin)box.append(button('btn',e.closed?'🔓 Lås upp / korrigera':'✏️ Korrigera kväll',()=>editEvening(e.id)),button('btn red','🗑️ Ta bort spelkväll',()=>deleteEvening(e.id)));
   })]);
  }
  HIST.forEach(([date,label,original,reds],i)=>{
   const o=state.histOverrides?.[i],s=o?.s||original;
   rows.push([date,nightRow('h'+i,date,s,label.replace('🏆','').trim(),old.filter(t=>t.date===date&&label.includes('🏆')).map(t=>t.cup),box=>{
    html(box,statTable(s,o?.reds||reds||[0,0,0]));
    box.append(el('p','muted','Matcherna sparades inte på den här tiden.'));
    if(state.admin)box.append(nightLocked({date})?lockNote():button('btn','✏️ Korrigera statistik',()=>editOldHistory(i)));
   })]);
  });
  rows.sort((a,b)=>a[0]<b[0]?1:a[0]>b[0]?-1:0);
  const list=el('div','bb-nights');list.append(el('p','muted','Tryck på en kväll för att se matcherna, och på en match för att se mål och assist.'));
  let year='';
  for(const [date,row] of rows){if(date.slice(0,4)!==year){year=date.slice(0,4);list.append(el('h2','bb-px',year));}list.append(row);}
  list.append(el('p','muted','Dubbletten 13 april 2025 räknas en gång.'));
  body.replaceChildren(list);
 };
 render();
})(window);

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
   if(known&&last?.known&&rival&&rival===last.rival&&SECOND_HALF.test(m.opponent)){last.our+=sum(m.s);last.opp+=m.oppGoals;m.s.forEach((v,i)=>{last.scored[i]+=v[0];last.assists[i]+=v[1];last.reds[i]+=v[2]||0;});continue;}
   out.push({phase:m.phase,rival,our:sum(m.s),opp:known?m.oppGoals:null,known,finished:!!m.finished,scored:m.s.map(v=>v[0]),assists:m.s.map(v=>v[1]),reds:m.s.map(v=>v[2]||0)});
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
   if(m.known){r.our+=m.our;r.opp+=m.opp;r.legs++;}else r.live=true;
  }
  const twoLegs=cupOf(t?.type)==='cl';
  out.forEach((r,i)=>{
   const later=out.slice(i+1).some(x=>LADDER.indexOf(x.phase)>LADDER.indexOf(r.phase));
   r.status=later||(t.won&&i===out.length-1)?'won':r.live?'live':t.closed?'lost':twoLegs&&r.phase!=='Final'&&r.legs<2?'half':r.our>r.opp?'won':r.our<r.opp?'lost':'even';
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
 // Spelarens andel av de tres poäng i procent, kväll för kväll. Då spelar det ingen roll hur många matcher det blev (Marlin 2026-12-25).
 const shares=(list,p)=>list.map(({s})=>100*(s[p][0]+s[p][1])/s.flat().reduce((a,n)=>a+n,0));
 // Form: så många procent spelarens andel har ändrats de 5 senaste kvällarna mot de 5 före, för mål, assist och poäng.
 // Andel och inte antal, eftersom antalet matcher skiljer mycket och inte finns sparat för äldre kvällar.
 const FORM=5;
 function form(list,p){
  if(list.length<2*FORM)return null;
  const mean=(part,value)=>{const v=part.map(n=>{const all=n.s.reduce((a,x)=>a+value(x),0);return all?value(n.s[p])/all:null;}).filter(x=>x!=null);return v.reduce((a,x)=>a+x,0)/v.length;};
  const now=list.slice(-FORM),before=list.slice(-2*FORM,-FORM);
  return [v=>v[0],v=>v[1],v=>v[0]+v[1]].map(value=>{const b=mean(before,value),n=Math.round(100*(mean(now,value)/b-1));return Number.isFinite(n)?n:null;});
 }
 // Spelarens rekord. Vid lika gäller det senaste.
 function playerCard(list,p){
  const best=value=>list.reduce((b,n)=>{const v=value(n.s[p]);return !b||v>=b.n?{n:v,date:n.date}:b;},null);
  const points=v=>v[0]+v[1];
  return {night:best(points),goals:best(v=>v[0]),assists:best(v=>v[1]),
   tops:list.filter(n=>points(n.s[p])===Math.max(...n.s.map(points))).length};
 }
 // Bara de senaste spelkvällarna får rättas, äldre är låsta även för admin (Marlin 2026-12-24). Samma datum räknas som en kväll.
 const OPEN_NIGHTS=5;
 const isOpenNight=(date,evenings,hist)=>[...new Set([...(evenings||[]).map(e=>e.date),...hist.map(h=>h[0])])].sort().slice(-OPEN_NIGHTS).includes(date);
 root.BB_POKALER={matchList,rounds,road,trophies,kings,nights,playerCard,shares,form,isOpenNight};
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
  if(done&&LADDER.includes(done.m.phase)&&bigScreen.matches)showRoad(done.t);
 }
 bigScreen.addEventListener('change',()=>{if(!bigScreen.matches)closeRoad();});
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);try{followRoad();}catch(e){console.error('Vägen till pokalen:',e);}return r;};

 /* ---------- Spelarkorten, överst i Statistik ---------- */
 const SVG='http://www.w3.org/2000/svg';
 const EVEN=100/3; // lika mycket var
 function curve(values,low,high){
  const W=316,H=112,svg=document.createElementNS(SVG,'svg'),x=i=>values.length<2?W/2:6+i*(W-12)/(values.length-1),y=v=>H-8-(v-low)/(high-low)*(H-28);
  const add=(tag,at,text)=>{const n=document.createElementNS(SVG,tag);for(const k in at)n.setAttribute(k,at[k]);if(text!=null)n.textContent=text;svg.append(n);};
  const max=Math.max(...values),i=values.lastIndexOf(max),left=i>values.length/2,best=Math.round(max)+' %';
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Andel av poängen kväll för kväll, som mest '+best);
  add('line',{x1:0,x2:W,y1:y(EVEN),y2:y(EVEN),stroke:'#b9cdf0','stroke-width':1.5,'stroke-dasharray':'5 5'});
  add('polyline',{points:values.map((v,k)=>x(k)+','+y(v)).join(' '),fill:'none',stroke:'var(--c)','stroke-width':3,'stroke-linejoin':'round'});
  add('rect',{x:x(i)-5,y:y(max)-5,width:10,height:10,fill:'#fff',stroke:'#111'});
  add('text',{x:x(i)+(left?-11:11),y:y(max)-1,fill:'#fff','font-size':15,'font-weight':800,'text-anchor':left?'end':'start'},best);
  return svg;
 }
 function playerCards(){
  const list=nights(state.evenings,HIST,state.histOverrides);if(!list.length)return null;
  // En pågående kväll räknas inte in i formen förrän den är avslutad.
  const running=state.evenings.find(e=>e.id===state.activeEvening&&!e.closed),ended=running?nights(state.evenings.filter(e=>e!==running),HIST,state.histOverrides):list;
  const cards=PEOPLE.map((_,p)=>playerCard(list,p)),box=el('section','bb-cards');box.setAttribute('aria-label','Spelarkort');
  // Ett hemligt år syns inte i kurvan förrän galan har visats, annars går det att se vem som leder.
  const year=n=>n.date.slice(0,4),shown=list.filter(n=>!secretYear(year(n))),secret=[...new Set(list.map(year).filter(secretYear))];
  const lines=PEOPLE.map((_,p)=>shares(shown,p)),low=Math.min(EVEN,...lines.flat())-3,high=Math.max(EVEN,...lines.flat())+3; // samma skala på alla kort
  cards.forEach((c,p)=>{
   const x=el('article','bb-card p'+p),head=el('div','bb-card-top'),img=el('img'),pts=el('div');
   img.src='/ai/'+['isak','jonatan','august'][p]+'-hoodie-stangd.webp';img.alt='';
   pts.append(el('strong','bb-px','FORM'));
   // Inte "poäng totalt": där gick det att räkna ut det hemliga året (Marlin 2026-12-25).
   (form(ended,p)||[null,null,null]).forEach((n,i)=>{
    const row=el('span','bb-form '+(n>0?'up':n<0?'down':''));
    row.append(el('b','',n==null?'–':n?(n>0?'▲ +':'▼ −')+Math.abs(n)+' %':'0 %'),el('small','',['mål','assist','poäng'][i]));pts.append(row);
   });
   pts.append(el('small','bb-form-note',ended.length<2*FORM?'visas efter '+2*FORM+' kvällar':'andel, '+FORM+' senaste kvällarna mot '+FORM+' innan'));head.append(img,pts);
   const grid=el('div','bb-card-grid');
   for(const [n,label,when] of [[c.night.n,'Bästa kväll, poäng',day(c.night.date)],[c.goals.n,'Flest mål en kväll',day(c.goals.date)],[c.assists.n,'Flest assist en kväll',day(c.assists.date)],[c.tops,'Kvällar som bäst','av '+list.length]]){
    const g=el('div');g.append(el('b','bb-px',n),el('span','',label),el('small','',when));grid.append(g);
   }
   const span=el('div','bb-card-span'),month=d=>{const [y,m]=d.split('-').map(Number);return MONTHS[m-1]+' '+y;};
   x.append(head,el('h2','bb-px',PEOPLE[p]),grid,el('strong','','Andel av kvällens poäng'));
   if(shown.length){
    span.append(el('span','',month(shown[0].date)),el('span','',month(shown.at(-1).date)));
    x.append(curve(lines[p],low,high),span,el('p','bb-card-note','Streckad linje = lika mycket var (33 %)'));
   }
   if(secret.length)x.append(el('p','bb-card-note','🤫 '+secret.join(' och ')+' visas efter galan'));
   box.append(x);
  });
  return box;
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

/* Laghjulet (Marlin 2026-12-25): slumpar vilket lag ni ska vara i nästa turnering. Öppnas från rutan där turneringen startas.
   Man måste välja Champions League eller VM först, så att hjulet vet om det ska vara klubblag eller landslag.
   Betygen ligger i lag-styrka.js. Fem klubblag saknar betyg där och är därför inte med i hjulet. */
(function(root){
 'use strict';
 // Lägsta helhetsbetyg för varje stjärnnivå på lagvalsskärmen i FC27.
 const STARS=[[83,5],[79,4.5],[75,4],[71,3.5],[69,3],[67,2.5],[65,2],[63,1.5],[60,1],[0,.5]];
 const stars=team=>{const ovr=root.BB_OVR.get(team);return ovr===undefined?null:STARS.find(([low])=>ovr>=low)[1];};
 const {teamName}=root.BB_ARENA;
 // Alla lag ni har varit: turneringarna på sidan, och de gamla pokalerna där laget står skrivet.
 const played=(evenings,trophies=[])=>new Set([...(evenings||[]).flatMap(e=>(e.tournaments||[]).map(t=>teamName(t.team))),...trophies.map(t=>t.team)].filter(Boolean));
 // Lagen som kan komma upp. star=null betyder alla nivåer.
 function pool({cup,star=null,skip=new Set()}){
  const nations=new Set(root.BB_NATIONAL_TEAMS);
  return root.BB_TEAMS.filter(n=>nations.has(n)===(cup==='VM')&&stars(n)!==null&&(star===null||stars(n)===star)&&!skip.has(n));
 }
 // Först lottas laget, så att alla i högen har samma chans. Sedan fylls hjulet med andra lag ur samma hög.
 const SLICES=12;
 function draw(teams,random=Math.random){
  const next=n=>Math.floor(random()*n),rest=[...teams],pick=()=>rest.splice(next(rest.length),1)[0];
  const winner=pick(),wheel=[winner];
  while(wheel.length<SLICES&&rest.length)wheel.push(pick());
  const rounds=Math.max(1,Math.floor(SLICES/wheel.length)),slices=Array.from({length:rounds},()=>wheel).flat(),shift=next(slices.length);
  const turned=slices.map((_,i)=>slices[(i+shift)%slices.length]);
  return {winner,slices:turned,index:turned.indexOf(winner)};
 }
 // Ligan som klubben ligger under i FC27 (Marlin 2026-12-27), efter sidan i lagalbumet. Källor: ea.com, fifauteam.com och fifplay.com (2026-12-27).
 const LEAGUES={England:'Premier League',Spanien:'LALIGA EA SPORTS',Italien:'Serie A Enilive',Tyskland:'Bundesliga',Frankrike:"Ligue 1 McDonald's",Sverige:'Allsvenskan',Norge:'Eliteserien',Danmark:'3F Superliga',Portugal:'Liga Portugal','Nederländerna':'Eredivisie',Belgien:'Pro League',Skottland:'Scottish Premiership',Irland:'SSE Airtricity Premier Division',Turkiet:'Trendyol Süper Lig','Österrike':'Austrian Bundesliga',Schweiz:'Swiss Super League',Polen:'Ekstraklasa','Rumänien':'Superliga','Övriga Europa':'Rest of World'};
 const OTHER_LEAGUE={Leicester:'EFL League One'};
 // Klubbar utan licens heter något annat i spelet.
 const GAME_NAME={Inter:'Lombardia FC',Milan:'Milano FC',Atalanta:'Bergamo Calcio'};
 // Landslag har ingen liga och ger null.
 function league(team){
  const country=root.BB_ALBUM_PAGES.find(p=>LEAGUES[p.name]&&p.teams.some(t=>t.name===team))?.name;
  return country?{name:OTHER_LEAGUE[team]||LEAGUES[country],country:country==='Övriga Europa'?'':country,alias:GAME_NAME[team]||''}:null;
 }
 root.BB_LAGHJUL={stars,played,pool,draw,league};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 const swedish=n=>String(n).replace('.',',');
 const CUPS=[['Champions League','Klubblag'],['VM','Landslag']],SIZE=720,HUB=62;
 const calm=matchMedia('(prefers-reduced-motion:reduce)');

 // Hjulet som bild: en tårtbit per lag, med tröjan ytterst och namnet inåt mitten.
 function paint(slices){
  const c=el('canvas');c.width=c.height=SIZE;c.setAttribute('aria-hidden','true');
  const g=c.getContext('2d'),mid=SIZE/2,step=2*Math.PI/slices.length,colors=['#12347a','#8b1d2c','#0b6b45'];
  g.translate(mid,mid);
  slices.forEach((team,i)=>{
   // Första biten ligger mitt under pilen. Sista och första biten får aldrig samma färg.
   const color=i===slices.length-1&&i%3===0?colors[1]:colors[i%3];
   g.save();g.rotate(i*step-Math.PI/2);
   g.beginPath();g.moveTo(0,0);g.arc(0,0,mid-14,-step/2,step/2);g.closePath();
   g.fillStyle=color;g.fill();g.lineWidth=5;g.strokeStyle='#ffdb42';g.stroke();
   const shirt=root.BB_KITS.shirt(team);
   g.save();g.translate(mid-66,0);g.rotate(Math.PI/2);g.imageSmoothingEnabled=false;g.drawImage(shirt,-43,-38,86,76);g.restore();
   g.fillStyle='#fff';g.textAlign='right';g.textBaseline='middle';
   let size=27;do g.font='800 '+size+'px system-ui,sans-serif';while(g.measureText(team).width>mid-HUB-128&&--size>12);
   g.fillText(team,mid-112,0);
   g.restore();
  });
  g.lineWidth=14;g.strokeStyle='#ffdb42';g.beginPath();g.arc(0,0,mid-9,0,7);g.stroke();
  g.fillStyle='#071531';g.lineWidth=9;g.beginPath();g.arc(0,0,HUB,0,7);g.fill();g.stroke();
  return c;
 }

 let open=null,choice={star:null,fresh:false};
 function close(){if(!open)return;clearTimeout(open.timer);const back=open.back;open.box.remove();open=null;if(back.isConnected)back.focus({preventScroll:true});}
 // Laget, turneringen och stjärnorna fylls i där turneringen startas.
 function fill(cup,team){
  const value=swedish(stars(team)),level=document.getElementById('tstars');
  document.getElementById('ttype').value=cup;document.getElementById('tteam').value=team;document.getElementById('teamSuggest').replaceChildren();
  if(![...level.options].some(o=>o.value===value))level.prepend(new Option(value));
  level.value=value;
 }
 function show(){
  close();
  const back=document.activeElement,box=el('div','bb-wheel'),sheet=el('section');
  box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Laghjulet');
  const mine=open={box,back,timer:0},skip=played(state.evenings,root.BB_POKALER.trophies(state.evenings,HIST,state.histOverrides));
  let cup=null,spinning=false;
  const shut=button('bb-team-shut','✕',close);shut.setAttribute('aria-label','Stäng');
  const cups=el('div','bb-wheel-cups'),levels=el('div','bb-wheel-stars'),stage=el('div','bb-wheel-stage'),result=el('div','bb-wheel-result');
  result.setAttribute('role','status');levels.setAttribute('role','group');levels.setAttribute('aria-label','Stjärnor');
  const fresh=el('label','bb-wheel-fresh'),tick=el('input');tick.type='checkbox';tick.checked=choice.fresh;tick.onchange=()=>{choice.fresh=tick.checked;update();};fresh.append(tick,'Bara lag vi inte har spelat som');
  const go=button('btn green bb-px','Snurra!',spin),done=button('btn gold bb-px','Ta laget',close);done.hidden=true;
  const pick=star=>pool({cup,star,skip:choice.fresh?skip:undefined});
  const place=c=>{stage.querySelector('canvas')?.remove();stage.prepend(c);};
  function say(...nodes){result.replaceChildren(...nodes);}
  function update(){
   cups.replaceChildren(...CUPS.map(([name,kind])=>{const b=button('',null,()=>{cup=name;choice.star=null;update();});b.append(el('b','',name),el('small','',kind));b.setAttribute('aria-pressed',String(cup===name));return b;}));
   const steps=[null,...STARS.map(([,n])=>n)].filter(n=>n===null||cup&&pool({cup,star:n}).length);
   levels.replaceChildren(...steps.map(n=>{const count=cup?pick(n).length:0,b=button('',n===null?'Alla':swedish(n)+' ★',()=>{choice.star=n;update();});if(cup)b.append(el('small','',count));b.disabled=!count;b.setAttribute('aria-pressed',String(choice.star===n));return b;}));
   const teams=cup?pick(choice.star):[];
   go.disabled=!teams.length;go.textContent='Snurra!';done.hidden=true;
   say(el('p','',!cup?'Välj Champions League eller VM först.':!teams.length?'Inga lag kvar med de valen.':teams.length===1?'Bara 1 lag i hjulet.':teams.length+' lag kan komma upp.'));
   if(teams.length)place(paint(draw(teams).slices));else stage.querySelector('canvas')?.remove();
   stage.classList.toggle('empty',!teams.length);
  }
  function spin(){
   if(spinning)return;
   const teams=pick(choice.star),d=draw(teams),wheel=paint(d.slices),step=360/d.slices.length,time=calm.matches?0:5200;
   // Stannar någonstans på vinnarens bit, men aldrig så nära kanten att det går att tveka.
   const angle=360*6-d.index*step+(Math.random()-.5)*step*.7;
   spinning=true;sheet.classList.add('spinning');for(const b of sheet.querySelectorAll('button:not(.bb-team-shut),input'))b.disabled=true;
   place(wheel);say(el('p','','Hjulet snurrar…'));done.hidden=true;
   wheel.getBoundingClientRect();
   wheel.style.transition=time?'transform '+time+'ms cubic-bezier(.25,.3,.15,1)':'none';wheel.style.transform='rotate('+angle+'deg)';
   mine.timer=setTimeout(()=>{
    if(open!==mine)return;
    spinning=false;sheet.classList.remove('spinning');const team=d.winner;
    for(const b of sheet.querySelectorAll('button,input'))b.disabled=false;
    for(const b of levels.children)b.disabled=b.querySelector('small')?.textContent==='0';
    fill(cup,team);
    const shirt=root.BB_KITS.shirt(team),text=el('div');shirt.className='bb-shirt';
    const l=cup==='VM'?null:league(team);
    text.append(el('span','','Ni ska vara'),el('h3','bb-px',team));
    if(l)text.append(el('p','bb-wheel-league',[l.name,l.country].filter(Boolean).join(' · ')));
    if(l?.alias)text.append(el('p','bb-wheel-alias','Heter '+l.alias+' i FC27'));
    text.append(root.BB_POKALER.starTag(stars(team)));
    const card=el('div','bb-wheel-winner');card.append(shirt,text);say(card);
    go.textContent='Snurra igen';done.hidden=false;done.focus({preventScroll:true});result.scrollIntoView({block:'nearest',behavior:calm.matches?'auto':'smooth'});
   },time+150);
  }
  const top=el('header');top.append(el('h2','bb-px','Laghjulet'),shut);
  const row=el('div','bb-wheel-go');row.append(go,done);
  stage.append(el('i','bb-wheel-arrow'));
  const picks=el('div','bb-wheel-picks');picks.append(cups,levels,fresh);
  const end=el('div','bb-wheel-end');end.append(result,row);
  sheet.append(top,picks,stage,end);box.append(sheet);
  box.onclick=e=>{if(e.target===box&&!spinning)close();};
  box.onkeydown=e=>{
   if(e.key==='Escape'){e.stopPropagation();close();return;}
   if(e.key!=='Tab')return;
   const all=[...sheet.querySelectorAll('button,input')].filter(x=>!x.disabled&&!x.hidden),edge=e.shiftKey?all[0]:all.at(-1);
   if(document.activeElement===edge){e.preventDefault();(e.shiftKey?all.at(-1):all[0]).focus();}
  };
  document.body.append(box);update();shut.focus();
  root.BB_KITS.load().then(()=>{if(open===mine&&!spinning&&done.hidden)update();}).catch(e=>console.error('Matchställen:',e));
 }

 const openForm=root.openTournament;
 root.openTournament=function(...a){
  const r=openForm.apply(this,a),after=document.getElementById('teamSuggest');
  if(after)after.after(button('btn bb-wheel-open','🎡 Slumpa lag med laghjulet',show));
  return r;
 };
})(window);

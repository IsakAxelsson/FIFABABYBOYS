/* Derbyt (Marlin 2026-12-25): Isak och August som IFK Göteborg mot Jonatan som BK Häcken, ibland efter en spelkväll.
   Resultaten ligger i state.derbyMatches och räknas aldrig in i den vanliga statistiken. Utseendet ligger i derby.css. Laddas efter lagalbum.js. */
(function(root){
 'use strict';
 const FIRST={id:'derby-2026-10-23',date:'2026-10-23',ifk:2,hacken:1,note:'Första derbyt',historic:true};
 // Alla derbyn, senaste först.
 function derbies(records){
  return [FIRST,...(Array.isArray(records)?records:[]).filter(x=>x&&x.id!==FIRST.id)]
   .map(m=>({...m,ifk:Number(m.ifk)||0,hacken:Number(m.hacken)||0}))
   .sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.id).localeCompare(String(a.id)));
 }
 const winner=m=>m.ifk>m.hacken?'ifk':m.hacken>m.ifk?'hacken':null;
 // Ställningen. Skryträtten tas av den som vinner och behålls vid oavgjort.
 function standing(games){
  const s={ifk:0,hacken:0,draws:0,goals:{ifk:0,hacken:0},holder:null,since:null,defended:0,biggest:null};
  for(const m of [...games].reverse()){
   const w=winner(m);s.goals.ifk+=m.ifk;s.goals.hacken+=m.hacken;
   if(w)s[w]++;else s.draws++;
   if(w&&w!==s.holder){s.holder=w;s.since=m.date;s.defended=0;}else if(s.holder)s.defended++;
   const gap=x=>Math.abs(x.ifk-x.hacken);
   if(w&&(!s.biggest||gap(m)>gap(s.biggest)))s.biggest=m;
  }
  return s;
 }
 root.BB_DERBY={derbies,winner,standing};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const add=(x,...kids)=>{x.append(...kids.filter(k=>k!=null&&k!==false));return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 const picture=(cls,src,alt='')=>{const i=el('img',cls);i.src=src;i.alt=alt;return i;};
 const MONTHS=['januari','februari','mars','april','maj','juni','juli','augusti','september','oktober','november','december'];
 const day=d=>{const [y,m,n]=String(d).split('-').map(Number);return MONTHS[m-1]?n+' '+MONTHS[m-1]+' '+y:String(d);};
 const today=()=>new Date().toLocaleDateString('sv-SE');
 const daysSince=d=>Math.max(0,Math.round((Date.parse(today()+'T12:00:00Z')-Date.parse(d+'T12:00:00Z'))/864e5));
 const TEAMS={
  ifk:{name:'IFK Göteborg',crew:['isak','august'],who:'Isak & August',short:'Blåvitt'},
  hacken:{name:'BK Häcken',crew:['jonatan'],who:'Jonatan',short:'Häcken'},
 };
 const badge=(team,cls='bb-derby-badge')=>picture(cls,'/ikoner/derby-'+team+'.png',TEAMS[team].name);
 // Bilderna i ai/derby/: 1 jublar, 2 skrattar åt förloraren, 3 gråter, 4 surar. Två i samma lag får olika när det går.
 const POSES_FOR={won:[1,2],lost:[3,4],even:[4]};

 const LINES={
  ifk:{H:['Blåvitt tar derbyt! August och Isak kan fira, Jonatan får bära väskorna hem.','Göteborg är blåvitt i kväll! Jonatan söker redan nytt jobb som materialare i Skövde.','Kamraterna vinner, och på Hisingen släcker de lamporna en efter en!'],
   G:['Jonatan har putsat skorna. Synd att han glömde ta med ett försvar!','Jag har sett grindar på Hisingen som står emot bättre än Jonatans backlinje.','Två mot en, säger Jonatan. Ja, och ändå var det han som sprang vilse.']},
  hacken:{H:['Häcken vinner! Jonatan lär kräva kaptensbindeln innan kvällen är över.','Getingarna sticks! Ensam mot två, och Jonatan går hem med segern!','Materialaren slår både kaptenen och den assisterande. Vilken kväll på Hisingen!'],
   G:['August och Isak var två man och delade på noll idéer.','Två blåvita på planen, och ingen av dem markerade mannen med mustaschen.','Det här får Isak och August höra till nästa derby. Minst.']},
  even:{H:['Oavgjort i derbyt. Ingen får skryta, vilket kanske är det hårdaste straffet av alla.','Allt slutar lika, och alla tre går hem lika missnöjda!'],
   G:['Oavgjort. Som att kyssa sin syster, fast med Jonatans mustasch.','Rättvist, säger de som inte vågade vinna.']},
 };
 const pick=(list,n)=>list[n%list.length];

 function hero(m){
  const w=winner(m),box=el('section','bb-derby-hero');
  const shuffled=a=>[...a].sort(()=>Math.random()-.5);
  const side=team=>{
   const t=TEAMS[team],mood=!w?'even':w===team?'won':'lost',x=el('div','bb-derby-side '+team+' '+mood),crew=el('div','bb-derby-crew');
   const poses=shuffled(POSES_FOR[mood]);
   t.crew.forEach((p,i)=>crew.append(picture('','/ai/derby/'+p+'-'+poses[i%poses.length]+'.webp')));
   if(mood==='lost'){const rain=el('div','bb-derby-rain');rain.setAttribute('aria-hidden','true');crew.append(rain);}
   if(mood==='won'){
    const c=el('div','bb-confetti');c.setAttribute('aria-hidden','true');
    const colors=team==='ifk'?['#fff','#2f7bff','#ffdb42']:['#ffd61f','#111','#fff'];
    for(let n=0;n<22;n++){const i=el('i');i.style.cssText=`left:${(n*37+11)%100}%;background:${colors[n%3]};animation-delay:${(n%9)*.22}s;animation-duration:${2.6+(n%5)*.35}s`;c.append(i);}
    x.append(c);
   }
   const name=el('div','bb-derby-name'),label=el('div');
   label.append(el('b','bb-px',t.name),el('span','',t.who));name.append(badge(team),label);
   x.append(crew,name);return x;
  };
  const board=el('div','bb-derby-board');
  board.append(el('small','',w?TEAMS[w].short+' vann senast':'Oavgjort senast'),el('strong','bb-px',m.ifk+'-'+m.hacken),el('small','',day(m.date)));
  box.append(side('ifk'),side('hacken'),board);return box;
 }

 function bragging(s){
  const box=el('section','history-card bb-derby-brag '+(s.holder||''));
  const t=TEAMS[s.holder],n=daysSince(s.since);
  const text=el('div');
  text.append(el('small','','Skryträtten i Göteborg'),el('h2','bb-px',t.who),
   el('p','',(n?'i '+n+(n===1?' dag':' dagar'):'sedan i dag')+(s.defended?' · försvarad '+s.defended+(s.defended===1?' gång':' gånger'):'')));
  const total=s.ifk+s.draws+s.hacken,bar=el('div','bb-derby-bar');
  bar.setAttribute('role','img');bar.setAttribute('aria-label',`IFK ${s.ifk} segrar, ${s.draws} oavgjorda, Häcken ${s.hacken} segrar`);
  for(const [k,v] of [['ifk',s.ifk],['draws',s.draws],['hacken',s.hacken]])if(v){const b=el('i',k);b.style.flexGrow=v/total;bar.append(b);}
  const key=el('div','bb-derby-key');
  for(const [k,v,label] of [['ifk',s.ifk,'IFK-segrar'],['draws',s.draws,'Oavgjorda'],['hacken',s.hacken,'Häcken-segrar']]){const x=el('div',k);x.append(el('b','bb-px',v),el('span','',label));key.append(x);}
  const top=el('div','bb-derby-holder');top.append(badge(s.holder),text);
  box.append(top,bar,key);return box;
 }

 function facts(games,s){
  const box=el('div','bb-derby-facts'),b=s.biggest;
  for(const [v,label] of [[games.length,'Derbyn'],[s.goals.ifk+'-'+s.goals.hacken,'Mål totalt'],b&&[b.ifk+'-'+b.hacken,'Största segern']].filter(Boolean)){
   const x=el('div');x.append(el('b','bb-px',v),el('span','',label));box.append(x);
  }
  return box;
 }

 function booth(m,n){
  const l=LINES[winner(m)||'even'],box=el('div','bb-quotes bb-derby-quotes');
  for(const [face,who,text] of [[DERBY_HOLM,'PIXEL-HOLMGREN',pick(l.H,n-1)],[DERBY_GLENN_ORIGINAL,'PIXEL-GLENN',pick(l.G,n-1)]]){
   const q=el('div','bb-quote'),p=el('p');p.append(el('strong','',who),text);q.append(picture('',face),p);box.append(q);
  }
  return box;
 }

 function history(games){
  const box=el('section','history-card bb-derby-history');box.append(el('h2','bb-px','Alla derbyn'));
  const list=el('ol');
  for(const m of games){
   const w=winner(m),row=el('li',w||'even'),mid=el('div');
   mid.append(el('strong','bb-px',m.ifk+'-'+m.hacken),el('span','',day(m.date)));
   if(m.note)mid.append(el('em','',m.note));
   const a=badge('ifk'),b=badge('hacken');if(w)(w==='ifk'?b:a).classList.add('dim');
   row.append(a,mid,b);
   if(state.admin&&!m.historic){const x=button('btn red','Ta bort',()=>root.deleteDerby(m.id));row.append(x);}
   list.append(row);
  }
  box.append(list);return box;
 }

 let shown=null; // det som ritades senast, så att sidan ritas om när ett resultat läggs in på en annan enhet
 const mark=()=>JSON.stringify([state.derbyMatches||[],!!state.admin]);
 root.renderDerby=function(){
  const games=derbies(state.derbyMatches),s=standing(games),body=document.getElementById('sideBody'),box=el('div','bb-derby');
  add(box,hero(games[0]),state.admin&&button('btn green bb-derby-new','＋ Nytt derbyresultat',()=>root.derbyForm()),booth(games[0],games.length),bragging(s),facts(games,s),history(games),
   el('p','tiny','Derbyt räknas inte in i den vanliga statistiken.'));
  body.replaceChildren(box);shown=mark();
 };

 /* ---------- Lägga in och ta bort (bara admin) ---------- */
 const goals={ifk:null,hacken:null};
 root.derbyForm=function(){
  if(!state.admin)return;
  goals.ifk=goals.hacken=null;
  modal('⚽ Nytt derbyresultat',`${Object.keys(TEAMS).map(k=>`<div class="bb-derby-pick"><p id="derbyLabel-${k}"><img src="/ikoner/derby-${k}.png" alt=""><span><b>${TEAMS[k].name}</b>${escapeText(TEAMS[k].who)}</span></p>
<div class="opp-picker" role="group" aria-labelledby="derbyLabel-${k}">${[0,1,2,3,4,5].map(n=>`<button type="button" aria-pressed="false" onclick="pickDerby(this,'${k}',${n})">${n}</button>`).join('')}<button type="button" aria-pressed="false" aria-label="Fler än 5 mål, skriv själv" onclick="pickDerby(this,'${k}',null)">+</button></div>
<input id="derbyGoals-${k}" class="hide" type="number" inputmode="numeric" min="0" max="99" placeholder="Skriv antal mål" aria-labelledby="derbyLabel-${k}" oninput="typeDerby('${k}',this.value)"></div>`).join('')}
<label for="derbyDate">Datum</label><input id="derbyDate" type="date" value="${today()}"><label for="derbyNote">Kommentar (valfri)</label><input id="derbyNote" maxlength="250" placeholder="Vad hände i derbyt?">
<div class="row" style="margin-top:15px"><button class="btn green" id="derbySave" onclick="addDerby()" disabled>Välj båda lagens mål först</button><button class="btn" onclick="closeModal()">Avbryt</button></div>`);
 };
 const ready=()=>{const ok=goals.ifk!==null&&goals.hacken!==null,b=document.getElementById('derbySave');b.disabled=!ok;b.textContent=ok?`Spara ${goals.ifk}-${goals.hacken}`:'Välj båda lagens mål först';};
 root.pickDerby=function(btn,team,n){
  const input=document.getElementById('derbyGoals-'+team);
  btn.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  input.classList.toggle('hide',n!==null);input.value='';goals[team]=n;ready();if(n===null)input.focus();
 };
 root.typeDerby=function(team,value){goals[team]=/^\d{1,2}$/.test(value)?Number(value):null;ready();};
 // breaking-news-bridge.js lägger sig runt addDerby och ser vilket derby som kom till.
 root.addDerby=function(){
  if(!state.admin||!cloudReady)return;
  const date=document.getElementById('derbyDate').value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||goals.ifk===null||goals.hacken===null)return notify('Välj datum och mål för båda lagen.');
  if(!Array.isArray(state.derbyMatches))state.derbyMatches=[];
  state.derbyMatches.push({id:'derby-'+Date.now()+'-'+Math.random().toString(36).slice(2),date,ifk:goals.ifk,hacken:goals.hacken,note:document.getElementById('derbyNote').value.trim().slice(0,250)});
  save();closeModal();root.renderDerby();scrollTo(0,0);notify('⚽ Derbyresultat sparat!');
 };
 root.deleteDerby=function(id){
  if(!state.admin||!cloudReady||id===FIRST.id||!confirm('Ta bort detta derbyresultat?'))return;
  state.derbyMatches=(state.derbyMatches||[]).filter(m=>m.id!==id);
  save();root.renderDerby();notify('Derbyresultatet togs bort.');
 };

 const drawAll=root.render;
 root.render=function(...a){
  const r=drawAll.apply(this,a);
  try{if(document.querySelector('#sideBody>.bb-derby')&&!document.getElementById('side').classList.contains('hide')&&shown!==mark())root.renderDerby();}catch(e){console.error('Derbyt:',e);}
  return r;
 };
})(window);

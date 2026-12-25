/* Automatiska säkerhetskopior (Marlin 2026-12-25). Databasen tar kopiorna själv, se sql/backups.sql.
   Här finns listan med Återställ i Inställningar och månadens påminnelse om en egen kopia. Bara för admin. Laddas efter hem.js. */
(function(root){
 'use strict';
 const DAY=864e5,REMIND_DAYS=30,SNOOZE_DAYS=7,SNOOZE_KEY='bb-kopia-senare';
 const date=(d,year)=>new Date(d).toLocaleDateString('sv-SE',{day:'numeric',month:'long',...(year&&{year:'numeric'})});
 const time=d=>new Date(d).toLocaleTimeString('sv-SE',{hour:'2-digit',minute:'2-digit'});
 const matches=n=>n+(n===1?'\u00a0match':'\u00a0matcher');
 // Rubriken och förklaringen för en kopia i listan.
 function label(c,now=Date.now()){
  const saved=date(c.created_at,new Date(c.created_at).getFullYear()!==new Date(now).getFullYear())+' kl. '+time(c.created_at);
  if(c.kind==='kvall'){
   const d=c.evening_date?c.evening_date+'T12:00:00':c.created_at;
   return {title:date(d,new Date(d).getFullYear()!==new Date(now).getFullYear())+', '+matches(c.matches),note:'Spelkväll. Sparad '+saved+'.'};
  }
  return {title:saved+', '+matches(c.matches),note:c.kind==='fore_aterstallning'?'Så såg det ut precis före en återställning.':'Så såg det ut precis innan något togs bort.'};
 }
 // Dags att påminna? last är när en egen kopia senast laddades ner, later när någon tryckte på Senare.
 const due=(last,later,now=Date.now())=>!(now-last<REMIND_DAYS*DAY)&&!(now-later<SNOOZE_DAYS*DAY);
 root.BB_KOPIOR={label,due};
 if(typeof document==='undefined')return;

 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 const button=(cls,text,run)=>{const b=el('button',cls,text);b.type='button';b.onclick=run;return b;};
 async function call(path,options={}){
  const get=()=>fetch(SB_URL+'/rest/v1/'+path,{cache:'no-store',...options,headers:authHeaders(sessionToken())});
  let r=await get();if(r.status===401&&await refreshSession())r=await get();
  if(!r.ok)throw Error((await r.json().catch(()=>({}))).message||'Databasfel '+r.status);
  return r.status===204?null:r.json();
 }
 const nowMatches=()=>state.evenings.reduce((n,e)=>n+e.tournaments.reduce((k,t)=>k+t.matches.length,0),0);

 /* ---------- Återställ ---------- */
 function askRestore(copy){
  if(activeE())return notify('Avsluta spelkvällen först.');
  const l=label(copy);
  modal('Återställ kopian?','<div id="kopiaFraga"></div>');
  const yes=button('btn red','Ja, återställ',()=>restore(copy,yes)),row=el('div','row');row.append(yes,button('btn','Avbryt',()=>closeModal()));
  document.getElementById('kopiaFraga').append(el('p','kopia-val',l.title),el('p','',l.note),
   el('p','','All statistik på sidan blir som i den kopian. Just nu finns '+matches(nowMatches())+'.'),
   el('p','','Först sparas en kopia av hur det ser ut nu. Den hamnar överst i listan, så att du kan ångra dig.'),row);
 }
 async function restore(copy,b){
  if(!state.admin||!cloudReady)return notify('Admin krävs');
  b.disabled=true;b.textContent='Återställer…';
  let error;
  cloudReady=false; // inget annat får sparas medan statistiken byts ut
  try{await writeQueue.catch(()=>{});await call('rpc/bb_restore_backup',{method:'POST',body:JSON.stringify({p_id:copy.id})});}catch(e){error=e;console.error(e);}
  closeModal();await loadCloud();
  if(!cloudReady)return;
  go('settings');notify(error?'⚠️ Ingen återställning gjordes: '+error.message:'✅ Klart! Statistiken är återställd.');
 }

 /* ---------- Inställningar ---------- */
 function card(){
  const box=el('div','history-card kopior'),list=el('div','kopia-lista','Hämtar…');
  box.append(el('h2','','💾 Säkerhetskopior'),el('p','muted','En kopia av all statistik sparas av sig själv varje gång ni avslutar en spelkväll. De 20 senaste kvällarna finns kvar.'),list);
  const file=el('input');file.type='file';file.accept='application/json';file.id='kopiaFil';file.onchange=()=>importData(file);
  const fileLabel=el('label','','Läs in en egen kopia');fileLabel.htmlFor=file.id;
  box.append(el('h2','','Egen kopia'),el('p','muted','De automatiska kopiorna ligger i samma databas som statistiken. Ladda därför ner en egen ungefär en gång i månaden.'+(state.lastExportAt?' Senast: '+date(state.lastExportAt,true)+'.':'')),
   button('btn green','Ladda ner en egen kopia',()=>{exportData();go('settings');}),fileLabel,file);
  call('babyboys_backups?select=id,created_at,kind,evening_date,matches&order=id.desc').then(rows=>{
   if(!rows.length){list.textContent='Inga kopior än. Den första kommer när ni avslutar nästa spelkväll.';return;}
   list.replaceChildren(...rows.map(c=>{
    const l=label(c),row=el('div','kopia'),text=el('div');text.append(el('b','',l.title),el('small','',l.note));
    const b=button('btn','Återställ',()=>askRestore(c));b.setAttribute('aria-label','Återställ '+l.title);
    row.append(text,b);return row;
   }));
  }).catch(e=>{console.error(e);list.textContent='Kopiorna kunde inte hämtas. Ladda om sidan och försök igen.';});
  return box;
 }
 const drawSettings=root.renderSettings;
 root.renderSettings=function(...a){
  const r=drawSettings.apply(this,a);
  if(state.admin&&!testMode())document.querySelector('#sideBody .history-card')?.after(card());
  return r;
 };

 /* ---------- Påminnelsen på startsidan ---------- */
 const snoozed=()=>{try{return Number(localStorage.getItem(SNOOZE_KEY))||0;}catch{return 0;}};
 function remind(){
  const hero=document.querySelector('.bb-vila .bb-hem-hero');document.querySelector('.kopia-tips')?.remove();
  if(!hero||!state.admin||testMode()||!due(state.lastExportAt||0,snoozed()))return;
  const tip=el('div','kopia-tips'),row=el('div','kopia-knappar');
  row.append(button('btn green','Ladda ner',()=>{exportData();remind();}),button('btn','Senare',()=>{try{localStorage.setItem(SNOOZE_KEY,Date.now());}catch{}tip.remove();}));
  tip.append(el('span','','💾 Dags att ladda ner en egen kopia av statistiken.'),row);hero.after(tip);
 }
 const drawAll=root.render;
 root.render=function(...a){const r=drawAll.apply(this,a);try{remind();}catch(e){console.error('Säkerhetskopior:',e);}return r;};

 const css=el('style');
 css.textContent='.kopia{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid #2c5c9c}.kopia b,.kopia small{display:block;line-height:1.4}.kopia b{font-size:17px}.kopia small{color:#bcd6ff}.kopia .btn{flex:none;min-height:44px}.kopia-lista{max-height:430px;overflow:auto;margin-bottom:18px;padding-right:6px}.kopior label{display:block;margin-top:14px}.kopia-val{font-size:20px;font-weight:800;color:#ffdb42}.kopia-tips{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 20px;margin-top:14px;padding:12px 18px;border:2px solid #57c7ff;border-radius:14px;background:#0b1c46;font-weight:700;line-height:1.35}.kopia-knappar{display:flex;gap:10px}.kopia-knappar .btn{min-height:44px}@media(max-width:700px){.kopia-tips{padding:10px 12px;margin-top:9px}}';
 document.head.append(css);
 render();
})(typeof window==='undefined'?globalThis:window);

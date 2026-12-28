/* Inloggning för admin, August och Jonatan (Marlin 2026-12-25). Används av huvudsidan och nyhetsarkivet.
   Skärmen visar bara rätt knappar. Vad var och en får göra avgörs av servern och databasens regler. */
(function(root){
 'use strict';
 const SB='https://xcdbglfngfcmjsgkwntd.supabase.co',KEY='sb_publishable_IOazYDDTUjSxnp08fsJ4EQ_INUvrf2r',STORE='babyboys-v8-test-session';
 const PLAYERS=['August','Jonatan'];
 const headers=token=>({apikey:KEY,Authorization:'Bearer '+(token||KEY),'Content-Type':'application/json'});

 /* ---------- Sparad inloggning ----------
    localStorage om man valt att vara kvar, annars sessionStorage (försvinner när sidan stängs). */
 function stored(){
  for(const box of ['localStorage','sessionStorage'])try{const s=JSON.parse(root[box].getItem(STORE)||'null');if(s?.access_token)return {box,s};}catch{}
  return null;
 }
 function store(s,box){clear();try{root[box].setItem(STORE,JSON.stringify(s));}catch{}}
 function clear(){for(const box of ['localStorage','sessionStorage'])try{root[box].removeItem(STORE);}catch{}}

 // Förnyar inloggningen. Flikarna delar den, så bara en förnyar åt gången och de andra tar den nya.
 // Ger null om inloggningen inte gäller längre. Vid nätfel behålls den gamla.
 async function renew(old){
  const now=stored();
  if(now&&now.s.access_token!==old?.access_token&&now.s.expires_at>Date.now()/1000+60)return now.s;
  const current=now?.s||old;
  if(!current?.refresh_token)return null;
  let r;
  try{r=await fetch(SB+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:headers(),body:JSON.stringify({refresh_token:current.refresh_token})});}catch{return current;}
  if(r.status>=500||r.status===429)return current;
  if(!r.ok){clear();return null;}
  const fresh=await r.json();
  store(fresh,now?.box||'sessionStorage');
  return fresh;
 }
 const refresh=old=>root.navigator?.locks?navigator.locks.request('bb-konto',()=>renew(old)):renew(old);

 // {admin:true}, {player,temp} eller null. Kastar vid nätfel.
 async function roleOf(s){
  if(!s?.user?.id)return null;
  const r=await fetch(SB+'/rest/v1/babyboys_admins?select=user_id&user_id=eq.'+encodeURIComponent(s.user.id),{headers:headers(s.access_token)});
  if(!r.ok)throw Error('HTTP '+r.status);
  if((await r.json()).length===1)return {admin:true};
  const meta=s.user.app_metadata||{};
  return PLAYERS.includes(meta.babyboys_player)?{player:meta.babyboys_player,temp:meta.babyboys_temp===true}:null;
 }
 async function restore(){
  let s=stored()?.s||null;
  if(s&&!(s.expires_at>Date.now()/1000+90))s=await refresh(s);
  if(!s)return {session:null,role:null};
  try{
   const role=await roleOf(s);
   if(role&&!role.temp)return {session:s,role};
   clear();
  }catch(e){console.warn('Inloggning:',e.message);}
  return {session:null,role:null};
 }
 async function signIn(email,password){
  let r;try{r=await fetch(SB+'/auth/v1/token?grant_type=password',{method:'POST',headers:headers(),body:JSON.stringify({email,password})});}catch{throw Error('Ingen kontakt med servern. Försök igen.');}
  if(r.status===429)throw Error('För många försök. Vänta en stund.');
  if(!r.ok)throw Error('Fel mejl eller lösenord.');
  const s=await r.json(),role=await roleOf(s);
  if(!role)throw Error('Kontot har inte tillgång till sidan.');
  return {session:s,role};
 }
 // Loggar bara ut den här enheten.
 async function logout(s){
  try{if(s)await fetch(SB+'/auth/v1/logout?scope=local',{method:'POST',headers:headers(s.access_token)});}catch{}
  clear();
 }
 async function api(s,body){
  let r;try{r=await fetch('/api/konto',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.access_token},body:JSON.stringify(body)});}catch{throw Error('Ingen kontakt med servern. Försök igen.');}
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(Error(d.error||'Serverfel ('+r.status+')'),{status:r.status});
  return d;
 }
 root.BB_KONTO={refresh,restore,logout,loginForm,passwordForm,characterForm,adminCard,caller:getSession=>caller(getSession)};

 /* ---------- Formulär ---------- */
 const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;};
 function field(form,label,type,autocomplete){
  const l=el('label','',label),i=el('input');i.type=type;i.autocomplete=autocomplete;i.required=true;i.setAttribute('aria-label',label);
  form.append(l,i);return i;
 }
 function check(form,label,checked){
  const l=el('label','konto-check'),i=el('input');i.type='checkbox';i.checked=checked;l.append(i,label);form.append(l);return i;
 }
 // Ett formulär som visar fel under knappen och inte går att skicka två gånger.
 function submit(form,label,run){
  const b=el('button','btn green',label),msg=el('p','konto-msg');msg.setAttribute('role','alert');b.style.marginTop='12px';form.append(b,msg);
  form.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;msg.textContent='';try{await run();}catch(err){msg.textContent=err.message;}finally{b.disabled=false;}};
 }
 function loginForm(box,done){
  const form=el('form','konto-form'),email=field(form,'Mejladress','email','username'),password=field(form,'Lösenord','password','current-password');
  // Förvalt på mobilen men inte på en dator som flera använder.
  const stay=check(form,'Håll mig inloggad på den här enheten',matchMedia('(pointer:coarse)').matches);
  submit(form,'Logga in',async()=>{
   const next=await signIn(email.value.trim(),password.value),where=stay.checked?'localStorage':'sessionStorage';
   if(next.role.temp)return passwordForm(box,next.session,done,where); // sparas först när lösenordet är bytt
   store(next.session,where);await done(next);
  });
  box.replaceChildren(form);
 }
 // first: var inloggningen ska sparas vid första inloggningen. Utelämnat när man byter senare.
 function passwordForm(box,s,done,first){
  const form=el('form','konto-form');
  form.append(el('p','',first?'Välkommen '+s.user.app_metadata.babyboys_player+'! Välj ett eget lösenord. Det tillfälliga slutar gälla.':'Välj ett nytt lösenord.'));
  const user=el('input');user.type='email';user.autocomplete='username';user.value=s.user.email;user.hidden=true;form.append(user); // så att mobilen sparar rätt konto
  const one=field(form,'Nytt lösenord (minst 8 tecken)','password','new-password'),two=field(form,'Samma lösenord igen','password','new-password');
  one.minLength=two.minLength=8;
  submit(form,'Spara lösenordet',async()=>{
   if(one.value!==two.value)throw Error('Lösenorden är inte likadana.');
   const where=first||stored()?.box||'sessionStorage';
   try{await api(s,{action:'password',password:one.value});}
   catch(e){if(e.status!==401||first)throw e;s=await refresh(s);if(!s)throw Error('Logga in igen.');await api(s,{action:'password',password:one.value});}
   const next=await signIn(s.user.email,one.value); // bytet avslutar de gamla inloggningarna
   store(next.session,where);await done(next);
  });
  box.replaceChildren(form);one.focus();
 }

 // Huvudsidans anrop: förnyar inloggningen en gång om den har gått ut.
 const caller=getSession=>async body=>{try{return await api(getSession(),body);}catch(e){if(e.status!==401||!await root.refreshSession())throw e;return api(getSession(),body);}};

 /* ---------- Min karaktär: berätta mer om sin egen AI-figur ---------- */
 const TIPS=['Smeknamn och vad du absolut inte vill bli kallad','Favoritlag, idoler och hatobjekt','Vanor och ritualer under spelkvällarna','Gamla historier som alltid kommer upp','Hur du låter när du vinner och när du förlorar','Sådant du vill bli retad för'];
 function characterForm(box,getSession){
  const call=caller(getSession),form=el('form','konto-form'),tips=el('ul','konto-tips'),list=el('div','','Hämtar…');
  tips.append(...TIPS.map(t=>el('li','',t)));
  const text=el('textarea');text.rows=5;text.maxLength=500;text.required=true;text.placeholder='Till exempel: Jag skyller alltid på handkontrollen när jag missar.';
  const label=el('label','','Nytt om dig (högst 500 tecken)');label.append(text);
  const fix=el('button','btn','Rätta något gammalt');fix.type='button';
  fix.onclick=()=>{if(!text.value)text.value='Det här stämmer inte längre: \nSå här är det nu: ';text.focus();};
  form.append(el('p','','Det du skriver används av Olof, podden, studion och de andra när de pratar om dig. Bara du ser det här, inte de andra två.'),el('p','muted','Tips på vad du kan skriva:'),tips,label,fix);
  const show=d=>list.replaceChildren(el('h3','','Det här har du lagt till'),...(d.entries.length?d.entries.slice().reverse().map(x=>{const p=el('p','konto-own',x.text);p.prepend(el('small','',new Date(x.at).toLocaleDateString('sv-SE')));return p;}):[el('p','muted','Inget än.')]),el('p','muted','Plats kvar: '+d.left+' tecken.'));
  submit(form,'Spara',async()=>{const d=await call({action:'about_add',text:text.value});text.value='';show(d);root.notify?.('✅ Sparat');});
  form.append(el('p','muted','Det som är sparat går inte att ändra eller ta bort. Blev något fel skriver du en rättelse, så gäller den i stället.'));
  box.replaceChildren(form,list);
  call({action:'about'}).then(show).catch(e=>{list.textContent=e.message;});
 }

 /* ---------- Inställningar, bara admin ---------- */
 function adminCard(parent,getSession){
  const card=el('div','history-card');card.append(el('h2','','🔐 Inlogg för August och Jonatan'),el('p','muted','Skriv personens mejl och tryck på knappen. Du får ett tillfälligt lösenord att skicka vidare. Vid första inloggningen väljer personen ett eget.'));
  const rows=el('div','','Hämtar…');card.append(rows);parent.append(card);
  const call=caller(getSession);
  function row(a){
   const box=el('form','konto-form konto-row'),email=field(box,a.player,'email','off');email.value=a.email||'';email.placeholder='mejladress';
   const info=el('p','muted',!a.email?'Har inget inlogg än.':a.temp?'Väntar på första inloggningen.':'Inlogget är klart och används.');box.append(info);
   if(a.added)box.append(el('p','muted','Har lagt till '+a.added+(a.added===1?' sak':' saker')+' om sig själv under Min karaktär.'));
   const result=el('div');
   submit(box,a.email?'Nytt tillfälligt lösenord':'Skapa inlogg',async()=>{
    if(a.email&&!a.temp&&!confirm('Ge '+a.player+' ett nytt tillfälligt lösenord? Det gamla slutar gälla.'))return;
    const d=await call({action:'create',player:a.player,email:email.value});
    a={player:a.player,email:d.email,temp:true};info.textContent='Väntar på första inloggningen.';
    const code=el('b','konto-code',d.temporary),copy=el('button','btn','Kopiera');copy.type='button';
    copy.onclick=async()=>{try{await navigator.clipboard.writeText(d.temporary);copy.textContent='Kopierat';}catch{getSelection().selectAllChildren(code);}};
    result.replaceChildren(el('p','','Tillfälligt lösenord till '+a.player+' (visas bara nu):'),code,copy);
   });
   box.append(result);return box;
  }
  call({action:'list'}).then(d=>rows.replaceChildren(...d.accounts.map(row))).catch(e=>{rows.textContent=e.message;});
 }
 if(typeof document!=='undefined'){const css=el('style');css.textContent='.konto-form label{display:block;margin-top:10px}.konto-form .konto-check{display:flex;gap:10px;align-items:center;min-height:44px}.konto-form .konto-check input{width:22px;height:22px;flex:none}.konto-form button{margin-right:10px}.konto-row input[type=email]{width:100%;max-width:420px;padding:12px;font:16px system-ui;border-radius:7px;border:2px solid #3179c6;background:#04122e;color:#fff}.konto-form textarea{display:block;width:100%;margin-top:6px;font:16px system-ui;padding:10px;border-radius:7px}.konto-tips{margin:4px 0 8px;padding-left:22px}.konto-tips li{margin:3px 0}.konto-own{border-left:4px solid #ffdb42;padding-left:10px;overflow-wrap:anywhere}.konto-own small{display:block;opacity:.75}.konto-msg{color:#ffdb42;font-weight:700;margin:8px 0 0}.konto-msg:empty{display:none}.konto-row{border-top:1px solid #3179c6;padding:6px 0 14px;margin-top:10px}.konto-code{display:inline-block;background:#fff;color:#111a35;font:700 20px monospace;padding:8px 14px;border-radius:6px;margin-right:10px;user-select:all}';document.head.append(css);}
})(typeof window==='undefined'?globalThis:window);

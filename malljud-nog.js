/* Nog med målljud (Marlin 2026-12-28). När någons målljud har spelats 30 gånger under en spelkväll får de andra två nog:
   de lyfter honom i kragen, håller fast honom, klipper till honom och tejpar igen munnen. Sedan är hans målljud tyst till
   nästa spelkväll. Räkningen görs i malljud.js. Replikerna är färdigskrivna, så det kostar inget. Visas bara på datorn.
   Bilder: /ai/nog/<namn>-<scen>-<1..6>.webp, klippta med klipp.py i projektmappen malljud. */
(function(root){
'use strict';
const N=['Isak','Jonatan','August'],SLUG=['isak','jonatan','august'];
// Den som står till vänster, till höger och den som slår, för var och en som får stryk. Samma som i bilderna.
const CAST={0:{left:2,right:1,hits:2},1:{left:2,right:0,hits:0},2:{left:1,right:0,hits:0}};
// Hoten. {n} är den som låter för mycket.
const HOT=[
 'Nu räcker det! Säg det en gång till och vi byter ut dig!',
 'Håll käften, {n}! Du låter som en måsunge i en mixer!',
 'Trettio gånger, {n}! TRETTIO! Vi har räknat!',
 'En gång till och du får spela i motståndarlaget!',
 'Låter du så där en gång till sover du i trapphuset!',
 'Jag hör det där ljudet när jag blundar, {n}!',
 'Vi har redan ringt Volendam. De ville inte ha dig ens gratis!',
 'Ett pip till och handkontrollen åker upp där solen aldrig skiner!',
 'Grannarna har flyttat, {n}! Hela trappuppgången!',
 'Gör hur många mål du vill, men gör dem TYST!',
 'Till och med domaren har bett om öronproppar!',
 'Vi röstade nyss, {n}. Det blev två mot en!',
 'Du är utbytt! Vi sätter in en kon. Den håller i alla fall käften!',
 'En gång till och du är avstängd i tre matcher!',
 'Så lät min gamla moped, och den skrotade vi!',
 'Vem har lärt dig det där, {n}? En brunstig älg?',
 'Det där är inget målljud, det är ett nödsamtal!',
 'Jag svär, {n}, nästa gång får du äta upp din egen strumpa!',
 'En gång till och du bjuder på pizza resten av året!',
 'Du får välja, {n}: käften eller bänken!'
];
const VRAL=['MEN HÅLL KÄFTEN!','TYST FÖR FAN!','NU ÄR DET NOG!','STÄNG AV HONOM!','INTE EN GÅNG TILL!'];
const JA=[['Absolut!','Självklart!'],['Självklart!','Absolut!'],['Absolut, absolut!','Självklart. Verkligen.'],['Självklart, killar!','Absolut. Hundra procent.']]; // svaren från den som får stryk (Marlin)
const SLAG=['Det här är för mina öron!','Säg godnatt!','Den här kommer från grannarna!','Nu blir det mitt målljud!','Håll i honom!'];
const SLUT=['Hör ni? Precis. Ingenting.','Äntligen. Vi ses nästa spelkväll, {n}.','Så ska det låta när {n} gör mål.','Tejpen sitter kvar till nästa spelkväll.','Vackraste ljudet i kväll.'];

// Drar repliker. recent är de hot som har hörts senast, så att de inte kommer igen på länge.
function script(player,recent=[],random=Math.random){
 const any=l=>l[Math.floor(random()*l.length)],fill=t=>t.replaceAll('{n}',N[player]);
 const fresh=HOT.map((_,i)=>i).filter(i=>!recent.includes(i)),one=any(fresh),two=any(fresh.filter(i=>i!==one));
 return {used:[one,two],nog:{player,vral:any(VRAL),hot:[fill(HOT[one]),fill(HOT[two])],ja:any(JA),slag:any(SLAG),slut:fill(any(SLUT))}};
}
// Filmen: [scen, bild, millisekunder, vem som säger något, vad, eget ljud]. Vem: left, right, hits eller victim. Pratbubblan ligger kvar tills nästa.
const readMs=t=>Math.max(1900,900+t.length*50);
function film(n){
 const talk=(scene,frames,who,text)=>{const total=readMs(text),step=total/Math.max(frames.length,Math.round(total/260)),out=[];for(let t=0,i=0;t<total-1;t+=step,i++)out.push([scene,frames[i%frames.length],step,who,text]);return out;};
 return [
  ['1-trott',1,420],['1-trott',2,420],['1-trott',1,320],['1-trott',2,420],['1-trott',3,650],['1-trott',4,650],['1-trott',5,450],['1-trott',6,1300,'right',n.vral],
  ['2-kragen',1,320],['2-kragen',2,260],
  ...talk('2-kragen',[3,4,3,5],'left',n.hot[0]),['2-kragen',6,1200,'victim',n.ja[0]],...talk('2-kragen',[4,3,5,3],'right',n.hot[1]),['2-kragen',6,1400,'victim',n.ja[1]],
  ['3-smallen',1,readMs(n.slag),'hits',n.slag],['3-smallen',2,650],['3-smallen',3,110],['3-smallen',4,520],['3-smallen',5,600],['3-smallen',6,900],
  ['4-tyst',1,650],['4-tyst',2,750],['4-tyst',3,800],['4-tyst',4,850],['4-tyst',5,1500,null,null,'mummel'],['4-tyst',6,1300,null,null,'syrsor'],['4-tyst',6,readMs(n.slut)+300,'left',n.slut]
 ];
}
root.BB_NOG={HOT,script,film,CAST};
if(typeof document==='undefined')return;

const el=(tag,cls,parent)=>{const x=document.createElement(tag);if(cls)x.className=cls;parent?.append(x);return x;};
const src=(p,scene,k)=>'/ai/nog/'+SLUG[p]+'-'+scene+'-'+k+'.webp';
const SCENES=['1-trott','2-kragen','3-smallen','4-tyst'];
const kept={};
// Hämtas i förväg när det närmar sig 30, så att filmen inte hackar.
const load=p=>kept[p]??=Promise.all(SCENES.flatMap(s=>[1,2,3,4,5,6].map(k=>{const i=new Image();i.src=src(p,s,k);return i.decode().then(()=>i);}))).catch(e=>{delete kept[p];throw e;});
// Ljudeffekterna (malljud-effekter.js). Tyst på mobilen, när megafonen är av och om webbläsaren inte släpper fram ljud.
function speaker(){
 const S=root.BB_NOG_LJUD,Ctx=root.AudioContext||root.webkitAudioContext;let c=null,out=null;
 const silent=()=>!c||root.bbVoicesMuted?.();
 try{if(S&&Ctx&&!root.bbVoicesMuted?.()){c=new Ctx();out=c.createGain();out.gain.value=.55;const press=c.createDynamicsCompressor();out.connect(press).connect(c.destination);c.resume?.().catch(()=>{});}}catch(e){console.warn('Ljudeffekter:',e.message);c=null;}
 const mute=()=>{if(out)out.gain.value=root.bbVoicesMuted?.()?0:.55;};root.addEventListener('bb-mute-change',mute);
 const run=fn=>{if(silent()||c.state!=='running')return;try{fn(c.currentTime+.01);}catch(e){console.warn('Ljudeffekt:',e.message);}};
 return {
  frame:(scene,k,own)=>run(t=>S.fx(c,out,own||S.AT[scene+'/'+k],t)),
  talk:(p,text)=>run(t=>S.talk(c,out,t,p,text)),
  close:()=>{root.removeEventListener('bb-mute-change',mute);c?.close().catch(()=>{});}
 };
}
let showing=null;
async function play(n){
 if(showing||!CAST[n?.player]||!Array.isArray(n.hot))return;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 showing={};
 try{
  try{await Promise.race([load(n.player),wait(6000).then(()=>{throw Error('för långsamt');})]);}
  catch(e){console.warn('Nog med målljud: bilderna saknas.',e.message);root.notify?.('🤐 '+N[n.player]+' har låtit klart för i kväll.');return;}
  const box=el('div','bb-nog',document.body);box.setAttribute('role','dialog');box.setAttribute('aria-label',N[n.player]+' får inte låta mer i kväll');
  const stage=el('div','bb-nog-scen',box);el('div','bb-nog-skugga',stage);
  const img=el('img','',stage);img.alt='';
  const bubble=el('div','bb-nog-prat',stage),name=el('small','',bubble),text=el('span','',bubble);
  const cross=el('button','bb-nog-kryss',box);cross.type='button';cross.textContent='×';cross.setAttribute('aria-label','Stäng');
  let closed=false,wake=null;const sound=speaker();
  const close=()=>{closed=true;wake?.();},key=e=>{if(e.key==='Escape')close();};
  cross.onclick=close;document.addEventListener('keydown',key);
  const cast=CAST[n.player];let said=null;
  for(const [scene,k,ms,who,line,own] of film(n)){
   if(closed)break;
   img.src=src(n.player,scene,k);sound.frame(scene,k,own);
   if((line||null)!==said){
    said=line||null;bubble.classList.toggle('visa',!!line);
    if(line){
     const p=who==='victim'?n.player:cast[who],side=who==='victim'?'mitt':who==='left'?'vanster':'hoger';
     bubble.className='bb-nog-prat visa '+side;name.textContent=N[p].toUpperCase();text.textContent=line;sound.talk(p,line);
    }
   }
   stage.classList.toggle('small',scene==='3-smallen'&&k===4);
   await new Promise(r=>{const t=setTimeout(r,ms);wake=()=>{clearTimeout(t);r();};});
  }
  document.removeEventListener('keydown',key);box.remove();sound.close();
 }finally{showing=null;}
}
Object.assign(root.BB_NOG,{play,load:p=>load(p).catch(()=>{}),busy:()=>!!showing});
})(typeof window==='undefined'?globalThis:window);

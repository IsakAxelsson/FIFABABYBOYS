/* Rörliga porträtt i matchkorten. Första bilden är grundbilden, resten är korta gester.
   Lägg bilderna i mappen portratt/ och skriv filnamnen här. Tom lista = det gamla porträttet. */
(()=>{
 'use strict';
 const PORTRAITS=window.BB_PORTRAITS||{
  Jonatan:['jonatan-1.webp','jonatan-2.webp','jonatan-3.webp','jonatan-4.webp','jonatan-5.webp'],
  August:['august-1.webp','august-2.webp','august-3.webp','august-4.webp','august-5.webp','august-6.webp'],
  Isak:['isak-1.webp','isak-2.webp','isak-3.webp','isak-4.webp','isak-5.webp','isak-6.webp']
 };
 const WAIT=[10,90],SHOW=[2,5]; // sekunder mellan gesterna, och hur länge en gest visas
 const between=([a,b])=>(a+Math.random()*(b-a))*1000;
 const load=src=>new Promise(ok=>{const i=new Image();i.onload=()=>(i.decode?i.decode():Promise.resolve()).then(()=>ok(i),()=>ok(i));i.onerror=()=>ok(null);i.src=src;});
 // Matchkläder medan en match pågår, luvtröja annars. Samma filnamn i båda mapparna.
 const HOODIE='/portratt/',KIT='/ai/match/';
 const playing=()=>{try{const m=activeM();return !!m&&!m.finished;}catch(e){return false;}};
 async function start(name,files){
  const img=document.querySelector(`.pcard .portrait-v9[alt="Originalkaraktären ${name}"]`);
  if(!img||!files.length)return;
  const [hoodie,kit]=await Promise.all([HOODIE,KIT].map(dir=>load(dir+files[0])));
  if(!hoodie)return; // saknas grundbilden behålls det gamla porträttet
  let now=files[0];
  const folder=()=>kit&&playing()?KIT:HOODIE;
  const show=file=>{now=file;const src=folder()+file;if(img.getAttribute('src')!==src)img.src=src;};
  img.onerror=()=>{if(now!==files[0])show(files[0]);};
  img.classList.add('bb-portrait');show(files[0]);
  dress.push(()=>show(now));
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  // En gest används bara om den finns i båda klädslarna, så att bytet mitt i en gest alltid går.
  const both=await Promise.all(files.slice(1).map(async f=>{const got=await Promise.all([load(HOODIE+f),kit&&load(KIT+f)]);return got[0]&&(got[1]||!kit)?f:null;}));
  const keep=both.filter(Boolean);
  if(!keep.length)return;
  let last=null;
  const rest=()=>{show(files[0]);setTimeout(gesture,between(WAIT));};
  const gesture=()=>{
   if(document.hidden)return rest();
   const pool=keep.length>1?keep.filter(k=>k!==last):keep;
   last=pool[Math.floor(Math.random()*pool.length)];
   show(last);setTimeout(rest,between(SHOW));
  };
  setTimeout(gesture,between(WAIT));
 }
 const dress=[];
 const drawAll=window.render;
 if(drawAll)window.render=function(...a){const r=drawAll.apply(this,a);for(const f of dress)f();return r;};
 Object.entries(PORTRAITS).forEach(([name,files])=>start(name,files));
})();

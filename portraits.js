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
 async function start(name,files){
  const img=document.querySelector(`.pcard .portrait-v9[alt="Originalkaraktären ${name}"]`);
  if(!img||!files.length)return;
  const base='/portratt/'+files[0];
  if(!await load(base))return; // saknas grundbilden behålls det gamla porträttet
  img.src=base;img.classList.add('bb-portrait');
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const keep=(await Promise.all(files.slice(1).map(f=>load('/portratt/'+f)))).filter(Boolean);
  if(!keep.length)return;
  let last=null;
  const rest=()=>{img.src=base;setTimeout(gesture,between(WAIT));};
  const gesture=()=>{
   if(document.hidden)return rest();
   const pool=keep.length>1?keep.filter(k=>k!==last):keep;
   last=pool[Math.floor(Math.random()*pool.length)];
   img.src=last.src;setTimeout(rest,between(SHOW));
  };
  setTimeout(gesture,between(WAIT));
 }
 Object.entries(PORTRAITS).forEach(([name,files])=>start(name,files));
})();

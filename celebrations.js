/* Extra målfiranden. Lägg bilden i mappen firanden/ och skriv filnamnet här. */
(()=>{
 'use strict';
 const EXTRA={
  Isak:['isak-6.webp','isak-7.webp','isak-8.webp','isak-9.webp'],
  Jonatan:['jonatan-6.webp','jonatan-7.webp','jonatan-8.webp','jonatan-9.webp'],
  August:['august-6.webp','august-7.webp','august-8.webp','august-9.webp']
 };
 const originals=POSES.map(p=>p.length);
 PEOPLE.forEach((name,i)=>POSES[i].push(...(EXTRA[name]||[]).map(f=>'/firanden/'+f)));
 // Hämta bilderna i förväg så att firandet syns direkt vid mål.
 const keep=[];
 const preload=()=>POSES.flat().filter(p=>p.startsWith('/firanden/')).forEach(src=>{const img=new Image();img.src=src;keep.push(img);});
 if(document.readyState==='complete')preload();else addEventListener('load',preload,{once:true});
 // Alla bilder visas en gång i slumpad ordning innan någon kommer igen.
 const bags={},last={};
 window.bbNextPose=i=>{
  if(!bags[i]?.length){
   const bag=POSES[i].map((_,n)=>n);
   for(let n=bag.length-1;n>0;n--){const k=Math.floor(Math.random()*(n+1));[bag[n],bag[k]]=[bag[k],bag[n]];}
   if(bag.length>1&&bag[bag.length-1]===last[i])bag.unshift(bag.pop());
   bags[i]=bag;
  }
  return last[i]=bags[i].pop();
 };
 // Går en bild inte att hämta visas en av originalen i stället.
 window.bbPoseFallback=i=>POSES[i][Math.floor(Math.random()*originals[i])];
})();

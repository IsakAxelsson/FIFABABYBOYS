/* Extra målfiranden. Lägg bilden i mappen firanden/ och skriv filnamnet här. */
(()=>{
 'use strict';
 const EXTRA={
  Isak:['isak-6.webp','isak-7.webp','isak-8.webp','isak-9.webp'],
  Jonatan:['jonatan-6.webp','jonatan-7.webp','jonatan-8.webp','jonatan-9.webp'],
  August:['august-6.webp','august-7.webp','august-8.webp','august-9.webp']
 };
 // Duobilder vid mål på assist.
 // Bara åt ett håll:   {mal:'Jonatan',assist:'August',bild:'duo-1.webp'}
 // Åt båda hållen:     {par:['Jonatan','August'],bild:'duo-2.webp'}
 const DUOS=[
  {par:['August','Isak'],bild:'duo-august-isak-1.webp'},
  {par:['August','Isak'],bild:'duo-august-isak-2.webp'},
  {par:['August','Isak'],bild:'duo-august-isak-3.webp'},
  {par:['August','Isak'],bild:'duo-august-isak-4.webp'},
  {par:['Isak','Jonatan'],bild:'duo-isak-jonatan-1.webp'},
  {par:['Isak','Jonatan'],bild:'duo-isak-jonatan-2.webp'},
  {par:['Isak','Jonatan'],bild:'duo-isak-jonatan-3.webp'},
  {par:['Isak','Jonatan'],bild:'duo-isak-jonatan-4.webp'},
  {mal:'August',assist:'Isak',bild:'duo-august-mal-isak-assist-1.webp'},
  {mal:'Jonatan',assist:'August',bild:'duo-jonatan-mal-august-assist-1.webp'},
  {mal:'Jonatan',assist:'August',bild:'duo-jonatan-mal-august-assist-2.webp'},
  {mal:'Jonatan',assist:'Isak',bild:'duo-jonatan-mal-isak-assist-1.webp'},
  {par:['August','Jonatan'],bild:'duo-august-jonatan-1.webp'},
  {par:['August','Jonatan'],bild:'duo-august-jonatan-2.webp'},
  {par:['August','Jonatan'],bild:'duo-august-jonatan-3.webp'},
  {par:['August','Jonatan'],bild:'duo-august-jonatan-4.webp'},
  {par:['August','Jonatan'],bild:'duo-august-jonatan-5.webp'},
 ];
 const DUO_CHANCE=0.5; // hur ofta duobilden visas när det finns en som passar
 const originals=POSES.map(p=>p.length);
 PEOPLE.forEach((name,i)=>POSES[i].push(...(EXTRA[name]||[]).map(f=>'/firanden/'+f)));
 // Hämta bilderna i förväg så att firandet syns direkt vid mål.
 const keep=[];
 const preload=()=>[...POSES.flat().filter(p=>p.startsWith('/firanden/')),...DUOS.map(d=>'/firanden/'+d.bild)].forEach(src=>{const img=new Image();img.src=src;keep.push(img);});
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
 const fits=(d,scorer,assister)=>d.par?d.par.includes(scorer)&&d.par.includes(assister):d.mal===scorer&&d.assist===assister;
 const shown=[];
 // Returnerar filnamnet på en duobild, eller null för den vanliga målbilden.
 window.bbNextDuo=(i,assister)=>{
  if(assister===null||assister===undefined||assister===i)return null;
  const match=DUOS.filter(d=>fits(d,PEOPLE[i],PEOPLE[assister])).map(d=>d.bild);
  if(!match.length||Math.random()>=DUO_CHANCE)return null;
  // Den som visades för längst sedan (eller aldrig) först, slumpat vid lika.
  const age=b=>shown.lastIndexOf(b),oldest=Math.min(...match.map(age));
  const pool=match.filter(b=>age(b)===oldest),pick=pool[Math.floor(Math.random()*pool.length)];
  shown.push(pick);return pick;
 };
 window.bbDuoSrc=name=>DUOS.some(d=>d.bild===name)?'/firanden/'+name:null;
 window.BB_DUOS=DUOS;
 // Går en bild inte att hämta visas en av originalen i stället.
 window.bbPoseFallback=i=>POSES[i][Math.floor(Math.random()*originals[i])];
})();

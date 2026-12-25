/* Målfiranden, i matchkläder. Lägg bilden i mappen firanden/match/ och skriv filnamnet här. */
(()=>{
 'use strict';
 const DIR='/firanden/match/';
 const SOLO=10; // bilder per person: isak-1.webp till isak-10.webp och så vidare
 // Målfirandena har egna listor. POSES (luvtröjorna) används fortfarande på startsidan och i statistiken.
 const GOALS=PEOPLE.map(name=>Array.from({length:SOLO},(_,n)=>DIR+name.toLowerCase()+'-'+(n+1)+'.webp'));
 window.bbGoalPoses=GOALS;
 // Duobilder vid mål på assist, tio per par.
 // Bara åt ett håll:   {mal:'Jonatan',assist:'August',bild:'duo-1.webp'}
 // Åt båda hållen:     {par:['Jonatan','August'],bild:'duo-2.webp'}
 const both=(a,b,count)=>Array.from({length:count},(_,n)=>({par:[a,b],bild:`duo-${a}-${b}-${n+1}.webp`.toLowerCase()}));
 const oneWay=(mal,assist,count)=>Array.from({length:count},(_,n)=>({mal,assist,bild:`duo-${mal}-mal-${assist}-assist-${n+1}.webp`.toLowerCase()}));
 const DUOS=[
  ...both('August','Isak',8),...oneWay('August','Isak',1),...oneWay('Isak','August',1),
  ...both('Isak','Jonatan',8),...oneWay('Jonatan','Isak',1),...oneWay('Isak','Jonatan',1),
  ...both('August','Jonatan',6),...oneWay('Jonatan','August',2),...oneWay('August','Jonatan',2)
 ];
 const DUO_CHANCE=0.5; // hur ofta duobilden visas när det finns en som passar
 // Hämta bilderna i förväg så att firandet syns direkt vid mål.
 const keep=[];
 const preload=()=>[...GOALS.flat(),...DUOS.map(d=>DIR+d.bild)].forEach(src=>{const img=new Image();img.src=src;keep.push(img);});
 if(document.readyState==='complete')preload();else addEventListener('load',preload,{once:true});
 // Alla bilder visas en gång i slumpad ordning innan någon kommer igen.
 const bags={},last={};
 window.bbNextPose=i=>{
  if(!bags[i]?.length){
   const bag=GOALS[i].map((_,n)=>n);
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
 window.bbDuoSrc=name=>DUOS.some(d=>d.bild===name)?DIR+name:null;
 window.BB_DUOS=DUOS;
 // Går en bild inte att hämta visas en av originalen i stället.
 window.bbPoseFallback=i=>POSES[i][Math.floor(Math.random()*POSES[i].length)];
})();

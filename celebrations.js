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
 // Hemliga filmgester, väldigt sällsynta. En bild visas bara när alla på den var med om målet:
 // {mal:'Isak',...} kräver att Isak gjorde målet, {par:[...],...} att den ena gjorde mål och den andra assisterade.
 // Varje filmgest är fyra rörelsebilder: <film>-1.webp till <film>-4.webp. takt = [bild, millisekunder], den sista takten ligger kvar.
 const FILM_DIR='/firanden/film/',FILM_CHANCE=0.005; // chans för var och en av dem, vid varje mål där den passar
 const matrix=[[1,500],[2,350],[3,450],[4,450],[3,450],[4,450],[3,450],[4,900]];
 const FILMS=[
  {mal:'Isak',film:'film-matrix-isak',takt:matrix},{mal:'Jonatan',film:'film-matrix-jonatan',takt:matrix},{mal:'August',film:'film-matrix-august',takt:matrix},
  {mal:'August',film:'film-hajen',takt:[[1,900],[2,700],[3,500],[4,350],[3,350],[4,1200]]},
  {par:['August','Jonatan'],film:'film-svanbaten',takt:[[1,450],[2,450],[3,450],[4,450],[1,450],[2,450],[3,450],[4,850]]},
  {par:['August','Jonatan'],film:'film-lejonet',takt:[[1,700],[2,500],[3,700],[4,300],[3,300],[4,300],[3,300],[4,900]]},
  {par:['Isak','Jonatan'],film:'film-cykeln',takt:[[1,700],[2,700],[3,900],[4,1700]]},
  {par:['August','Isak'],film:'film-danslyftet',takt:[[1,650],[2,450],[3,1100],[4,300],[3,300],[4,300],[3,300],[4,600]]}
 ];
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
 const nextFilm=(scorer,assister)=>{
  const match=FILMS.filter(f=>f.par?assister&&assister!==scorer&&fits(f,scorer,assister):f.mal===scorer);
  return match[Math.floor(Math.random()/FILM_CHANCE)]?.film||null;
 };
 const shown=[];
 // Returnerar filnamnet på en filmgest eller duobild, eller null för den vanliga målbilden.
 window.bbNextDuo=(i,assister)=>{
  const film=nextFilm(PEOPLE[i],PEOPLE[assister]);if(film)return film;
  if(assister===null||assister===undefined||assister===i)return null;
  const match=DUOS.filter(d=>fits(d,PEOPLE[i],PEOPLE[assister])).map(d=>d.bild);
  if(!match.length||Math.random()>=DUO_CHANCE)return null;
  // Den som visades för längst sedan (eller aldrig) först, slumpat vid lika.
  const age=b=>shown.lastIndexOf(b),oldest=Math.min(...match.map(age));
  const pool=match.filter(b=>age(b)===oldest),pick=pool[Math.floor(Math.random()*pool.length)];
  shown.push(pick);return pick;
 };
 window.bbDuoSrc=name=>DUOS.some(d=>d.bild===name)?DIR+name:null;
 // Spelar upp filmgesten i bilden. Returnerar hur länge den ska synas, eller null om det inte är någon filmgest.
 window.bbPlayFilm=(img,name)=>{
  const f=FILMS.find(x=>x.film===name);if(!f)return null;
  const src=n=>FILM_DIR+name+'-'+n+'.webp',frames=[1,2,3,4].map(n=>{const x=new Image();x.src=src(n);return x;});
  const length=f.takt.reduce((sum,[,ms])=>sum+ms,0),WAIT=1500; // bilderna hämtas först när de behövs, högst så här länge väntar filmen på dem
  let started=false;
  const start=()=>{if(started)return;started=true;let at=0;for(const [n,ms] of f.takt){setTimeout(()=>{if(img.isConnected&&!img.dataset.reserv)img.src=src(n);},at);at+=ms;}};
  img.src=src(1);
  Promise.all(frames.map(x=>x.decode())).then(start,()=>{}); // saknas en bild tar bildens egen reserv över
  setTimeout(start,WAIT);
  return length+400;
 };
 window.BB_DUOS=DUOS;window.BB_FILMS=FILMS;
 // Går en bild inte att hämta visas en av originalen i stället.
 window.bbPoseFallback=i=>POSES[i][0];
})();

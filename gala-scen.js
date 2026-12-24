// Ballon d'Baby-galan som scenshow (Marlin 2026-12-24): Pixel-Zidane står vid pelaren, vinnaren går upp för trappan,
// tar emot priset, håller tacktal mot kameran och går ner igen med priset i händerna.
// Bilderna är Marlins egna från ChatGPT, utklippta till ai/gala/. ai-scenes.js sköter bubblor, knappar och ordning.
(function(){
'use strict';
const DIR='/ai/gala/',SLUG=['isak','jonatan','august'];
// Mått i scenbildens pixlar (1536x1024). Alla figurer har fötterna 10 px från underkanten och kroppen i mitten av en 512 px bred bild.
const W=1536,H=1024,SCALE=.92,FRAME=512*SCALE,FOOT=10*SCALE;
const CENTER=768,ZIDANE_X=1042,FLOOR=790,STEP_MS=140,STEP_PX=52,START=-170;
const PATH=[[START,1005],[270,1005],[330,965],[400,920],[480,868],[CENTER,FLOOR]]; // golvet, tre trappsteg, scenen
const POSES={zidane:['star','pratar','kuvert','kuvert-pratar','ger','valkomnar','klapp1','klapp2'],player:['ga1','ga2','ga3','ga4','pris1','pris2','pris3','pris4','tar','haller','talar','jublar']};
const src=(who,pose)=>DIR+who+'-'+pose+'.webp';
const images=()=>[DIR+'pelare-tom.webp',...POSES.zidane.map(p=>src('zidane',p)),...SLUG.flatMap(s=>POSES.player.map(p=>src(s,p)))];
function footY(x){for(let i=1;i<PATH.length;i++){const [x0,y0]=PATH[i-1],[x1,y1]=PATH[i];if(x<=x1)return y0+(y1-y0)*(x-x0)/(x1-x0);}return FLOOR;}

function create({stage,reveal,dim,spot,sleep,isClosed,names}){
 const img=(cls,z)=>{const i=document.createElement('img');i.className=cls;i.alt='';i.style.zIndex=z;stage.appendChild(i);return i;};
 // Allt laddas in i förväg och hålls kvar, så att figurerna inte blinkar vid bildbyte.
 const keep=images().map(u=>{const i=new Image();i.src=u;return i;});
 const empty=img('gala-pelare',3);empty.src=DIR+'pelare-tom.webp';empty.style.opacity=0;
 const zidane=img('gala-figur',6),player=img('gala-figur',7);player.style.display='none';
 const pose=(node,who,p)=>{node.src=src(who,p);};
 const put=(node,x,y,flip)=>{node.style.left=(x-FRAME/2)/W*100+'%';node.style.bottom=(H-y-FOOT)/H*100+'%';node.style.transform=flip?'scaleX(-1)':'';};
 pose(zidane,'zidane','star');put(zidane,ZIDANE_X,FLOOR);
 let envelope=false,clapTimer=0;
 const stopClap=()=>{clearInterval(clapTimer);clapTimer=0;};
 const zid=p=>{stopClap();pose(zidane,'zidane',p);};
 const clap=()=>{stopClap();let o=false;const f=()=>{o=!o;pose(zidane,'zidane',o?'klapp1':'klapp2');};f();clapTimer=setInterval(f,190);};
 // Nästa under en rörelse hoppar till slutet av den.
 const pause=async ms=>{const t=performance.now();await sleep(ms);return performance.now()-t<ms*.7;};
 async function walk(w,up){
  const total=CENTER-START,steps=Math.round(total/STEP_PX);
  player.style.transition='none';
  for(let i=0;i<=steps&&!isClosed();i++){
   const x=up?START+total*i/steps:CENTER-total*i/steps;
   pose(player,SLUG[w],(up?'ga':'pris')+(i%4+1));put(player,x,footY(x),!up);
   if(i===0){player.style.display='block';void player.offsetWidth;player.style.transition=`left ${STEP_MS}ms linear,bottom ${STEP_MS}ms linear`;}
   if(up&&i===Math.floor(steps*.55))clap();
   if(await pause(STEP_MS))break;
  }
  player.style.transition='none';
 }
 function confetti(n){
  const colors=['#ffd93d','#fff4c0','#2f93fa','#f04458'];
  for(let i=0;i<n;i++){const c=document.createElement('i');c.className='gala-konfetti';c.style.cssText=`left:${20+Math.random()*60}%;background:${colors[i%4]};animation-delay:${Math.random()*.7}s;animation-duration:${1.8+Math.random()*1.4}s`;c.onanimationend=()=>c.remove();stage.appendChild(c);}
 }
 function card(title,rows){reveal.innerHTML='';const t=document.createElement('span');t.textContent=title;reveal.appendChild(t);for(const [cls,text] of rows){const s=document.createElement('span');s.className=cls;s.textContent=text;reveal.appendChild(s);}reveal.classList.add('show');}
 let award=null;
 const winnerText=()=>award.winners.map(i=>names[i]).join(' & ');
 const valueText=()=>award.value+' '+(award.unit==='röda kort'&&award.value===1?'rött kort':award.unit)+(award.winners.length>1?' · delat pris':'');
 return {
  async step(ln){
   if(ln.type==='award'){award=ln;envelope=false;zid('star');empty.style.opacity=0;card(ln.title,[]);await pause(1300);}
   else if(ln.type==='drum'){envelope=true;zid('kuvert');dim.classList.add('on');card(ln.title+' går till…',[['ai-drum','🥁 ▪ ▪ ▪']]);await pause(2800);}
   else if(ln.type==='enter'){
    const w=ln.winners[0];envelope=false;reveal.classList.remove('show');spot.classList.add('on');empty.style.opacity=0;zid('valkomnar');
    await walk(w,true);if(isClosed())return;
    // Zidane tar bollen från pelaren och räcker över den.
    put(player,CENTER,FLOOR);pose(player,SLUG[w],'tar');zid('ger');empty.style.opacity=1;await pause(1500);if(isClosed())return;
    pose(player,SLUG[w],'haller');clap();confetti(ln.key==='main'?90:36);await pause(1300);zid('klapp2');
   }
   else if(ln.type==='exit'){
    const w=ln.winners[0];pose(player,SLUG[w],'jublar');clap();await pause(1600);if(isClosed())return;
    await walk(w,false);player.style.display='none';spot.classList.remove('on');zid('star');await pause(300);
   }
  },
  // Körs när en replik börjar: namnet visas i rutan samtidigt som Zidane säger det.
  line(ln){
   if(ln.who!=='zidane')return;
   if(ln.cue==='name'&&award){dim.classList.remove('on');card(award.title,[['ai-winner',winnerText()],['gala-varde',valueText()]]);}
   if(ln.cue==='bye'){reveal.classList.remove('show');envelope=false;confetti(60);}
   zid(envelope?'kuvert':'star');
  },
  mouth(who,open){
   if(who==='zidane')pose(zidane,'zidane',envelope?(open?'kuvert-pratar':'kuvert'):(open?'pratar':'star'));
   else pose(player,SLUG[who],open?'talar':'haller');
  },
  destroy(){stopClap();keep.length=0;}
 };
}
window.BB_GALA_STAGE={create,images,anchor:who=>(who==='zidane'?ZIDANE_X:CENTER)/W*100};
})();

/* Lagens matchställ och motståndarnas spelare (Marlin 2026-12-24). Används av VS-skärmen och lagalbumet.
   ikoner/matchstall.png: en ruta per lag i samma ordning som lagalbum-lag.js, förenklad efter lagens hemmaställ på Wikipedia.
   ikoner/spelare.png: påhittade spelare som Marlin gjort i ChatGPT. Tröjan är sparad i markörfärger (R=255, B=255, G=del*80+ljus)
   som byts mot lagets matchställ här. */
(function(root){
 'use strict';
 const W=38,H=54,COLS=26,SIZE=376,TALL=560;
 // Spelarna i bilden i ordning: l ljus, m mörk, g asiatisk, b brun, s solbränd.
 const LOOKS='lmgb';
 // Landslagen: ungefär som trupperna brukar se ut. Klubblagen blandas fritt.
 const NATIONS={Argentina:'lss',Australien:'llb',Belgien:'lmb',Brasilien:'smb',Chile:'ssl',Colombia:'smb',Danmark:'llm','DR Kongo':'mmm',Egypten:'bbs',England:'lmb',Finland:'lll',Frankrike:'mlb',Ghana:'mmm',Grekland:'lss',Indien:'bbb',Indonesien:'ggg',Irland:'llm',Island:'lll',Italien:'lss',Japan:'ggg',Kamerun:'mmm',Kroatien:'lls',Marocko:'bbs',Mexiko:'ssb','Nederländerna':'lmb',Nordirland:'lll',Norge:'llm','Nya Zeeland':'llb',Paraguay:'ssl',Peru:'sbm',Polen:'lll',Portugal:'slm',Qatar:'bbm','Rumänien':'lls',Saudiarabien:'bbm',Schweiz:'lms',Skottland:'lll',Spanien:'slm',Sverige:'llm',Sydkorea:'ggg',Tjeckien:'lll',Turkiet:'ssl',Tyskland:'llm',Ukraina:'lll',Ungern:'lll',Uruguay:'ssl',USA:'lmg',Venezuela:'smb',Vietnam:'ggg',Wales:'llm','Österrike':'lls'};
 const hash=s=>[...String(s)].reduce((h,c)=>Math.imul(h^c.codePointAt(0),16777619)>>>0,2166136261);
 // Tre olika spelare. Samma lag får alltid samma tre.
 function squad(team){
  let h=hash(team);const next=n=>{h=Math.imul(h^h>>>13,1540483477)>>>0;return (h>>>8)%n;};
  const mix=[...'lmgbs'],kinds=NATIONS[team]?[...NATIONS[team]]:[0,1,2].map(()=>mix.splice(next(mix.length),1)[0]),used=[];
  for(const k of kinds){const left=[...LOOKS].map((_,i)=>i).filter(i=>!used.includes(i)),same=left.filter(i=>LOOKS[i]===k),free=same.length?same:left;used.push(free[next(free.length)]);}
  return used;
 }
 const order=new Map(root.BB_ALBUM_PAGES.flatMap(p=>p.teams).map((t,i)=>[t.name,i]));
 root.BB_KITS={squad,order,looks:LOOKS};
 if(typeof document==='undefined')return;

 let kits=null,crew=null,loading=null;
 const read=(src)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);ok(g);};i.onerror=no;i.src=src;});
 const load=()=>loading||=Promise.all([read('/ikoner/matchstall.png'),read('/ikoner/spelare.png')]).then(([a,b])=>{kits=a;crew=b;}).catch(e=>{loading=null;throw e;});
 // Lagets tröja: tyg(x,y) och huvudfärgerna. Egna lag som inte finns i listan får ett neutralt ställ.
 function kit(team){
  const i=order.get(team);
  if(i===undefined||!kits)return {main:[70,84,120],second:[225,230,240],sleeve:[70,84,120],collar:[225,230,240],cloth:()=>[70,84,120]};
  const d=kits.getImageData(i%COLS*W,Math.floor(i/COLS)*(H+1),W,H+1).data,at=(x,y)=>{const k=(y*W+x)*4;return [d[k],d[k+1],d[k+2]];};
  return {main:at(1,0),second:at(5,0),sleeve:at(9,0),collar:at(13,0),cloth:(x,y)=>at(Math.max(0,Math.min(W-1,x)),1+Math.max(0,Math.min(H-1,y)))};
 }
 const dim=(c,f)=>c.map(v=>Math.round(Math.max(v,26)*f)); // helt svarta tröjor blir mörkgrå så att konturen syns
 function canvas(w,h,zoom,paint){
  const small=document.createElement('canvas');small.width=w;small.height=h;paint(small.getContext('2d'));
  const c=document.createElement('canvas');c.width=w*zoom;c.height=h*zoom;c.setAttribute('aria-hidden','true');
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(small,0,0,c.width,c.height);return c;
 }
 // En av spelarna i lagets matchställ.
 function player(index,team){
  const k=kit(team);
  return canvas(SIZE,TALL,1,g=>{
   const img=crew.getImageData(index*SIZE,0,SIZE,TALL),d=img.data;
   for(let y=0;y<TALL;y++)for(let x=0;x<SIZE;x++){
    const p=(y*SIZE+x)*4;if(!d[p+3]||d[p]!==255||d[p+2]!==255||d[p+1]>230)continue;
    const part=Math.floor(d[p+1]/80);
    const c=part===0?k.cloth(Math.floor((x-200)/7+W/2),Math.floor((y-355)/7)):part===1?k.sleeve:k.collar;
    [d[p],d[p+1],d[p+2]]=dim(c,d[p+1]%80/70);
   }
   g.putImageData(img,0,0);
  });
 }
 // Hela tröjan, till albumet. dark=true ger en mörk siluett.
 function shirt(team,dark){
  const k=dark?null:kit(team),w=66,h=58,L=14,R=51; // kroppen ligger mellan L och R
  const inside=(x,y)=>{
   if(y<0||y>55)return false;
   const neck=y<5&&Math.abs(x-32.5)<9-y*1.3;if(neck)return false;
   if(x>=L&&x<=R)return y>=Math.max(0,2-Math.min(x-L,R-x)/4);
   const out=x<L?L-x:x-R;return out<=13&&y>=2+out*.75&&y<=21+out*.55-(out>11?2:0);
  };
  return canvas(w,h,2,g=>{
   for(let y=-1;y<57;y++)for(let x=-1;x<w;x++){
    const on=inside(x,y);
    if(!on&&!inside(x-1,y)&&!inside(x+1,y)&&!inside(x,y-1)&&!inside(x,y+1))continue;
    let c;
    if(!on)c=dark?[52,79,130]:[10,8,14];
    else if(dark)c=[16,29,60];
    else{
     const arm=x<L||x>R,rim=y<7&&Math.abs(x-32.5)<11.5-y*1.3;
     c=rim?k.collar:arm?k.sleeve:k.cloth(x-L,y-1);
     if(arm&&(x===L-1||x===R+1))c=[10,8,14].map((v,i)=>Math.round(v*.55+k.sleeve[i]*.45));
     else if(x>R-5&&x<=R||x>R+9)c=dim(c,.72);
    }
    g.fillStyle='rgb('+c+')';g.fillRect(x,y+1,1,1);
   }
  });
 }
 Object.assign(root.BB_KITS,{load,kit,player,shirt});
})(window);

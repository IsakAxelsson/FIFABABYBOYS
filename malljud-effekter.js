/* Ljudeffekter till "Nog med målljud" (Marlin 2026-12-28): små tv-spelsljud som räknas fram i webbläsaren.
   Inga filer och ingen kostnad. fx(ljudkort, utgång, namn, starttid) spelar en effekt. */
(function(root){
'use strict';
function tone(c,out,t,{type='square',from,to=from,len,vol=.2,wobble=0,rate=0,cut=0}){
 const o=c.createOscillator(),g=c.createGain();o.type=type;
 o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
 if(wobble){const l=c.createOscillator(),d=c.createGain();l.frequency.value=rate;d.gain.value=wobble;l.connect(d).connect(o.frequency);l.start(t);l.stop(t+len);}
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.012,len/4));g.gain.setValueAtTime(vol,t+len*.6);g.gain.linearRampToValueAtTime(.0001,t+len);
 let end=o;if(cut){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;o.connect(f);end=f;}
 end.connect(g).connect(out);o.start(t);o.stop(t+len+.01);
}
function noise(c,out,t,{len,vol=.3,freq=1500,to=freq,q=.8,type='bandpass',flutter=0}){
 const n=Math.ceil(len*c.sampleRate),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(flutter?(.35+.65*(Math.sin(i/c.sampleRate*Math.PI*2*flutter)>0)):1);
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type=type;f.Q.value=q;
 f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(to,t+len);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
 s.connect(f).connect(g).connect(out);s.start(t);
}
const row=(c,out,t,notes,step,o)=>notes.forEach((from,i)=>from&&tone(c,out,t+i*step,{from,len:step*.9,...o}));
const FX={
 megafon:(c,o,t)=>{tone(c,o,t,{type:'sawtooth',from:430,to:620,len:.34,vol:.13,wobble:45,rate:24,cut:2200});}, // vrålet i megafonen
 blick:(c,o,t)=>row(c,o,t,[196,0,185],.17,{vol:.12}),
 ilska:(c,o,t)=>tone(c,o,t,{type:'sawtooth',from:70,to:130,len:.55,vol:.2,wobble:14,rate:22,cut:900}),
 steg:(c,o,t)=>{for(const d of [0,.2])noise(c,o,t+d,{len:.12,vol:.8,freq:160,to:60,type:'lowpass'});},
 vral:(c,o,t)=>{for(const [d,f] of [[0,190],[.04,240]])tone(c,o,t+d,{type:'sawtooth',from:f*1.3,to:f,len:.5,vol:.14,wobble:30,rate:31,cut:2600});},
 grepp:(c,o,t)=>{noise(c,o,t,{len:.1,vol:.6,freq:900,to:300});tone(c,o,t+.05,{from:500,to:980,len:.16,vol:.12});},
 lyft:(c,o,t)=>tone(c,o,t,{type:'triangle',from:260,to:1150,len:.42,vol:.3}), // visselpipan som glider uppåt
 skakV:(c,o,t)=>tone(c,o,t,{type:'triangle',from:300,to:180,len:.2,vol:.22,wobble:40,rate:26}),
 skakH:(c,o,t)=>tone(c,o,t,{type:'triangle',from:180,to:300,len:.2,vol:.22,wobble:40,rate:26}),
 knogar:(c,o,t)=>{for(const d of [0,.13,.26])noise(c,o,t+d,{len:.05,vol:.7,freq:2600,to:1200,q:2});},
 sats:(c,o,t)=>tone(c,o,t,{from:170,to:760,len:.62,vol:.11,wobble:22,rate:14}),
 svisch:(c,o,t)=>noise(c,o,t,{len:.17,vol:.7,freq:700,to:3800,q:1.4}),
 smack:(c,o,t)=>{noise(c,o,t,{len:.3,vol:1.3,freq:2400,to:180,q:.5});tone(c,o,t,{type:'sine',from:190,to:42,len:.4,vol:.75});row(c,o,t+.03,[1318,988],.06,{vol:.14});},
 yr:(c,o,t)=>row(c,o,t,[1568,1865,2093,1865,1568,1865,2093,1865],.085,{type:'triangle',vol:.16}), // stjärnorna
 blas:(c,o,t)=>noise(c,o,t,{len:.55,vol:.22,freq:1100,to:700,q:1}),
 duns:(c,o,t)=>{tone(c,o,t,{type:'sine',from:120,to:45,len:.22,vol:.7});noise(c,o,t,{len:.1,vol:.5,freq:300,type:'lowpass'});},
 tejp:(c,o,t)=>noise(c,o,t,{len:.62,vol:.75,freq:1900,to:4600,q:.7,flutter:52}),
 fast:(c,o,t)=>noise(c,o,t,{len:.12,vol:.9,freq:1000,to:350}),
 highfive:(c,o,t)=>{noise(c,o,t,{len:.14,vol:1.2,freq:2200,to:1100});row(c,o,t+.12,[523,659,784,1047],.085,{vol:.13});},
 mummel:(c,o,t)=>{for(const [d,f] of [[0,150],[.3,175],[.55,140]])tone(c,o,t+d,{type:'sawtooth',from:f,to:f*.85,len:.22,vol:.3,wobble:12,rate:18,cut:420});},
 syrsor:(c,o,t)=>{for(const s of [0,.75])for(let i=0;i<4;i++)tone(c,o,t+s+i*.06,{type:'sine',from:4300,len:.035,vol:.09});} // tystnaden
};
// Pratbubblans pip, en ton för var och en: Isak, Jonatan, August.
function talk(c,out,t,player,text){const base=[260,330,205][player]||260,n=Math.min(12,Math.ceil(text.length/5));for(let i=0;i<n;i++)tone(c,out,t+i*.075,{from:base*(1+((text.charCodeAt(i*3%text.length)%7)-3)*.045),len:.05,vol:.085,cut:1800});}
// Vilket ljud som hör till vilken bild.
const AT={
 '1-trott/2':'megafon','1-trott/3':'blick','1-trott/4':'ilska','1-trott/5':'steg','1-trott/6':'vral',
 '2-kragen/1':'grepp','2-kragen/2':'lyft','2-kragen/4':'skakV','2-kragen/5':'skakH',
 '3-smallen/1':'knogar','3-smallen/2':'sats','3-smallen/3':'svisch','3-smallen/4':'smack','3-smallen/5':'yr','3-smallen/6':'blas',
 '4-tyst/1':'duns','4-tyst/2':'tejp','4-tyst/3':'fast','4-tyst/4':'highfive'
};
root.BB_NOG_LJUD={fx:(c,out,name,t)=>FX[name]?.(c,out,t),talk,AT,NAMES:Object.keys(FX)};
})(typeof window==='undefined'?globalThis:window);

/* Mobilen och datorn följs åt (Marlin 2026-12-27): "Nästa", "Hoppa över" och stängda nyheter gäller på båda skärmarna.
   Skickas direkt mellan skärmarna och sparas inte. Fungerar inte direktkanalen skickar admin samma sak som en händelse i
   databasen, och går inte det heller klickar man på varje skärm som förut.
   Meddelanden: {kind:'scene',id,done} rader som är klara, {kind:'scene',id,end:true} stängd, {kind:'news',id} stängd tidning. */
(function(root){
 'use strict';
 const handlers={};let channel=null,ready=false;
 function receive(msg){
  if(!msg||typeof msg.id!=='string'||msg.id.length>200)return;
  try{handlers[msg.kind]?.(msg);}catch(e){console.error('Samspel:',e);}
 }
 function start(client,name){
  if(!client||channel)return;
  channel=client.channel(name,{config:{broadcast:{ack:true,self:false}}})
   .on('broadcast',{event:'bb'},m=>receive(m.payload))
   .subscribe(status=>{ready=status==='SUBSCRIBED';});
 }
 async function send(msg){
  let ok=false;
  if(ready)try{ok=await channel.send({type:'broadcast',event:'bb',payload:msg})==='ok';}catch{}
  if(!ok)root.bbSendEvent?.({kind:'bbSync',msg});
 }
 root.BB_SYNC={start,send,receive,on:(kind,fn)=>{handlers[kind]=fn;}};
})(window);

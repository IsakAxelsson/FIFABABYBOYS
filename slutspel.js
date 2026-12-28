/* Slutspelets regler på ett ställe (Marlin 2026-12-27): dubbelmöten i Champions League, en match per omgång i VM,
   och straffar när det är lika. Matchen får pens:'win' eller 'loss' när straffarna avgjorde. */
(function(root){
 'use strict';
 const TWO_LEGS=['Sextondelsfinal','Åttondelsfinal','Kvartsfinal','Semifinal'];
 const LADDER=[...TWO_LEGS,'Final'];
 const isWorldCup=t=>/^vm/i.test(t?.type||'');
 const goalsOf=m=>(m.s||[]).reduce((a,x)=>a+(x[0]||0),0);
 const nameOf=m=>String(m.opponent||'').trim().toLowerCase();
 const sameTie=(a,b)=>!!a&&!!b&&a.phase===b.phase&&nameOf(a)===nameOf(b);
 const hasReturn=(t,phase)=>!isWorldCup(t)&&TWO_LEGS.includes(phase);
 // Första mötet när m är returen i ett dubbelmöte, annars null.
 function firstLeg(t,m){
  if(!m||!hasReturn(t,m.phase))return null;
  const all=t?.matches||[],at=all.indexOf(m),before=all.slice(0,at<0?all.length:at).filter(x=>x.finished);
  let legs=0;for(let i=before.length-1;i>=0&&sameTie(before[i],m);i--)legs++;
  return legs%2===1?before.at(-1):null;
 }
 // Presskonferens före matchen m? (Marlin 2026-12-28) I ett dubbelmöte kommer den exakt en gång: lotten avgör om det blir
 // före första matchen eller före returen. Lotten räknas fram ur turneringen och omgången, så båda matcherna får samma svar
 // utan att något sparas. Matcherna räknas per omgång, så ett felstavat lagnamn i returen spelar ingen roll.
 function lot(text){
  let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);
  h=Math.imul(h^h>>>15,2246822507);return (h^h>>>13)>>>16&1;
 }
 function pressBefore(t,m){
  if(!m||!TWO_LEGS.includes(m.phase))return false;
  if(!hasReturn(t,m.phase))return true;
  const all=t?.matches||[],at=all.indexOf(m),earlier=all.slice(0,at<0?all.length:at).filter(x=>x.phase===m.phase).length;
  return earlier===lot((t?.id||'')+'|'+m.phase);
 }
 // Avgörs matchen på straffar om den slutar our–opp? I ett dubbelmöte räknas det sammanlagda resultatet i returen.
 function needsPens(t,m,our,opp){
  if(!m||!LADDER.includes(m.phase))return false;
  if(!hasReturn(t,m.phase))return our===opp;
  const first=firstLeg(t,m);
  return !!first&&our+goalsOf(first)===opp+(first.oppGoals??0);
 }
 // Slutspelets omgångar med resultat i ord. decided är falskt så länge returen eller straffarna saknas.
 function ties(t){
  const ms=(t?.matches||[]).filter(m=>m.finished&&LADDER.includes(m.phase)),out=[],won=t?.outcome==='winner'||!!t?.won;
  for(let k=0;k<ms.length;k++){
   const a=ms[k],two=hasReturn(t,a.phase),legs=two&&sameTie(a,ms[k+1])?[a,ms[k+1]]:[a];k+=legs.length-1;
   const our=legs.reduce((x,m)=>x+goalsOf(m),0),opp=legs.reduce((x,m)=>x+(m.oppGoals??0),0);
   const later=k+1<ms.length,pens=our===opp?legs.at(-1).pens||null:null,final=a.phase==='Final';
   const yes=final?'VANN FINALEN':'VIDARE',no=final?'FÖRLORADE FINALEN':'UTSLAGNA';
   let decided=true,res;
   if(two&&legs.length===1&&!later&&!t.closed){decided=false;res='INTE AVGJORT, returen återstår ('+(our>opp?'laget leder':our<opp?'laget ligger under':'lika')+' efter första mötet)';}
   else if(our!==opp)res=our>opp?yes:no;
   else if(pens)res=(pens==='win'?yes:no)+' på straffar';
   else if(later)res=yes+' (avgjort efter lika)';
   else if(t.closed)res=(won?yes:no)+' (avgjort efter lika)';
   else{decided=false;res='slutade lika, vem som vann är inte registrerat (påstå inget om det)';}
   out.push({phase:a.phase,opponent:a.opponent||'okänt lag',legs:legs.map(m=>goalsOf(m)+'–'+(m.oppGoals??0)),two,our,opp,res,decided,pens,ids:legs.map(m=>m.id)});
  }
  return out;
 }
 // Faktaraden till AI:n. m är matchen som scenen handlar om.
 function tieText(t,m){
  const list=ties(t);if(!list.length)return '';
  let s=(isWorldCup(t)?'SLUTSPELET (VM: en enda match per omgång, det finns inga returer):\n':'SLUTSPELET (dubbelmöten som i Champions League, sammanlagt resultat avgör; finalen är en match):\n')+
   list.map(x=>`- ${x.phase} mot ${x.opponent}: ${x.legs.length>1?'match 1 '+x.legs[0]+', match 2 '+x.legs[1]+', sammanlagt '+x.our+'–'+x.opp:x.legs[0]} → ${x.res}`).join('\n');
  const cur=m&&list.find(x=>x.ids.includes(m.id));if(!cur)return s;
  if(cur.legs.length>1&&cur.ids[1]===m.id)s+=`\nDen här matchen var RETURMÖTET i ${cur.phase} mot ${cur.opponent}. Prata om dubbelmötet och det sammanlagda resultatet (${cur.our}–${cur.opp}, ${cur.res}), inte om att "förlora/vinna igen". Åkte laget ut, säg det rakt: "ni åkte ut mot ${cur.opponent}".`;
  else if(cur.two&&!cur.decided)s+=`\nDen här matchen var första mötet i ${cur.phase} mot ${cur.opponent}; returen återstår, så laget är varken vidare eller utslaget.`;
  if(cur.pens)s+='\nDet avgjordes på STRAFFAR. Vem som satte eller missade straffar är okänt, så hitta inte på det.';
  return s;
 }
 root.BB_SLUTSPEL={firstLeg,pressBefore,needsPens,ties,tieText,goalsOf};
})(window);

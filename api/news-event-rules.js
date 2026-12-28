// Pure, side-effect-free Breaking News event evaluator. No database writes here.
// Players follow the game state order: Isak, Jonatan, August.
'use strict';
const PLAYERS=['Isak','Jonatan','August'];
const HIST=require('./news-historical-stats');
const zero=()=>PLAYERS.map(()=>[0,0,0]);
function add(dst,match){for(let i=0;i<3;i++)for(let j=0;j<3;j++)dst[i][j]+=Math.max(0,Number(match?.s?.[i]?.[j])||0);}
function aggregate(matches){const out=zero();for(const m of matches)add(out,m);return out;}
function matchesFor(e){return (e?.tournaments||[]).flatMap(t=>t.matches||[]);}
function snapshot(state,eveningId,matchId){
 const e=(state?.evenings||[]).find(x=>x.id===eveningId);
 if(!e)return null;
 const matches=matchesFor(e);
 const index=matches.findIndex(m=>m.id===matchId);
 if(index<0)return null;
 const current=matches[index];
 // Include only previously finished matches, never an in-progress match.
 const before=aggregate(matches.slice(0,index).filter(m=>m.finished));
 const after=aggregate([...matches.slice(0,index).filter(m=>m.finished),current]);
 // Evenings are stored newest first; earlier evenings follow the current one.
 const eveningIndex=(state.evenings||[]).findIndex(ev=>ev.id===eveningId);
 const previousEvenings=(state.evenings||[]).slice(eveningIndex+1).flatMap(ev=>matchesFor(ev));
 // Match the All Time statistics view: it includes every recorded match, even if a test match was left unfinished.
 // Exclude only the match whose milestone is being evaluated.
 const careerBefore=aggregate([...previousEvenings,...matches.slice(0,index),...matches.slice(index+1)]);
 // Historic 2025-2026 nights are stored separately in HIST and may be corrected in histOverrides.
 HIST.forEach((h,i)=>{
  const override=state.histOverrides?.[i];
  const scores=override?.s||h[2];
  for(let player=0;player<3;player++)for(let stat=0;stat<2;stat++)careerBefore[player][stat]+=Math.max(0,Number(scores?.[player]?.[stat])||0);
 });
 const careerAfter=careerBefore.map((a,i)=>a.map((n,j)=>n+Math.max(0,Number(current?.s?.[i]?.[j])||0)));
 const played=[...matches.slice(0,index).filter(m=>m.finished),current];
 return {e,current,before,after,careerBefore,careerAfter,played};
}
// Types that depend on the final table stay at match end; everything else may fire live.
const END_ONLY=new Set(['leader','last','match_win','match_loss','win_streak','loss_streak','match_blank','goal_drought']);
const RANDOM_LIVE_CHANCE=0.12;
function longestRun(log,idx){let best=0,run=0;for(const p of Array.isArray(log)?log:[]){run=p===idx?run+1:0;best=Math.max(best,run);}return best;}
const ourGoals=m=>(m.s||[]).reduce((sum,p)=>sum+(Number(p?.[0])||0),0);
// Positive = win, negative = loss, null = the opponent's goals were never entered.
const margin=m=>m.oppGoals===null||m.oppGoals===undefined?null:ourGoals(m)-Number(m.oppGoals);
// How many of the latest matches in a row satisfy the test.
function tailRun(matches,ok){let n=0;for(let i=matches.length-1;i>=0&&ok(matches[i]);i--)n++;return n;}
// Same ranking as "Kvällens Babyboy" on the site: points first, then goals; ties share the prize.
function babyboys(e){
 const t=aggregate(matchesFor(e)),pts=t.map(x=>x[0]+x[1]),top=Math.max(...pts);
 if(top<=0)return [];
 const goals=Math.max(...t.filter((_,i)=>pts[i]===top).map(x=>x[0]));
 return PLAYERS.filter((_,i)=>pts[i]===top&&t[i][0]===goals);
}
const assistsTo=(m,from,to)=>(m.assistLog||[]).filter((a,i)=>a===from&&m.goalLog?.[i]===to).length;
// Events outside a match in progress.
function qualifiesOther(n,ctx,phase){
 const type=n.trigger_type;
 switch(phase){
 case 'evening_end':return ctx.e.closed===true&&(type==='evening_end'||(type==='evening_babyboy'&&babyboys(ctx.e).includes(n.trigger_player)));
 case 'match_start':return (type==='final_start'&&ctx.match.phase==='Final')||(type==='friday_start'&&isFriday(ctx.e?.date));
 case 'tournament_end':return ctx.t.closed===true&&((type==='tournament_win'&&ctx.t.outcome==='winner')||(type==='tournament_loss'&&ctx.t.outcome==='loser'));
 case 'derby':return (type==='derby_ifk'&&ctx.derby.ifk>ctx.derby.hacken)||(type==='derby_hacken'&&ctx.derby.hacken>ctx.derby.ifk);
 default:return false;
 }
}
// Marlin 2026-12-21: fredagsmys. Datumet är spelkvällens datum (ÅÅÅÅ-MM-DD).
const isFriday=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d||''))&&new Date(d+'T12:00:00Z').getUTCDay()===5;
const teamGoals=arr=>arr.reduce((sum,p)=>sum+(Number(p?.[0])||0),0);
const OTHER_PHASES=['evening_end','match_start','tournament_end','derby'];
function qualifies(n,ctx,phase){
 const type=n.trigger_type,idx=PLAYERS.indexOf(n.trigger_player),other=PLAYERS.indexOf(n.trigger_other_player),threshold=Number(n.trigger_threshold);
 const {current,before,after,careerAfter,played}=ctx;
 if(OTHER_PHASES.includes(phase))return qualifiesOther(n,ctx,phase);
 if(!['live','match_end'].includes(phase)||type==='match_start'||type==='evening_end')return false;
 if(phase==='match_end'?!current.finished:(current.finished||END_ONLY.has(type)))return false;
 const count=(arr,i,j)=>Number(arr[i]?.[j])||0;
 const points=(arr,i)=>count(arr,i,0)+count(arr,i,1);
 // "Reached", not "just crossed". plan() decides whether it happened right now, and
 // eventKey() makes sure the same trigger only fires once per match/evening.
 const reached=value=>Number.isInteger(threshold)&&threshold>0&&value>=threshold;
 // Types about the whole team
 switch(type){
 case 'random':return true;
 case 'all_score':return PLAYERS.every((_,i)=>count(current.s,i,0)>0);
 case 'team_goals_match':return reached(ourGoals(current));
 case 'team_goals_evening':return reached(after.reduce((sum,p)=>sum+p[0],0));
 case 'team_goals_career':return reached(teamGoals(careerAfter));
 case 'match_win':return margin(current)!==null&&reached(margin(current));
 case 'match_loss':return margin(current)!==null&&reached(-margin(current));
 case 'win_streak':return reached(tailRun(played,m=>margin(m)>0));
 case 'loss_streak':return reached(tailRun(played,m=>margin(m)<0));
 }
 if(idx<0)return false;
 switch(type){
 case 'assist_to':return other>=0&&assistsTo(current,idx,other)>0;
 case 'match_blank':return points(current.s,idx)===0;
 case 'goal_drought':return reached(tailRun(played,m=>count(m.s,idx,0)===0));
 case 'evening_goals':return reached(count(after,idx,0));
 case 'evening_assists':return reached(count(after,idx,1));
 case 'evening_points':return reached(points(after,idx));
 case 'match_goals':return reached(count(current.s,idx,0));
 case 'match_assists':return reached(count(current.s,idx,1));
 case 'red_card':return count(current.s,idx,2)>0;
 case 'evening_reds':return reached(count(after,idx,2));
 case 'career_goals':return reached(count(careerAfter,idx,0));
 case 'career_assists':return reached(count(careerAfter,idx,1));
 // Matches the newsroom label: the player's own first goal of the evening.
 case 'first_goal':return count(before,idx,0)===0&&count(current.s,idx,0)>0;
 case 'leader':return points(after,idx)>0&&PLAYERS.every((_,i)=>i===idx||points(after,idx)>points(after,i))&&!PLAYERS.every((_,i)=>i===idx||points(before,idx)>points(before,i));
 case 'last':return PLAYERS.every((_,i)=>i===idx||points(after,idx)<points(after,i))&&!PLAYERS.every((_,i)=>i===idx||points(before,idx)<points(before,i));
 case 'overtake':return other>=0&&(phase==='match_end'||points(before,other)>0)&&points(before,idx)<=points(before,other)&&points(after,idx)>points(after,other);
 case 'points_gap':return other>=0&&reached(points(after,other)-points(after,idx));
 case 'consecutive_goals':return reached(longestRun(current.goalLog,idx));
 default:return false;
 }
}
// One article per key. The database enforces that each key is used only once.
function eventKey(n,ctx,phase,matchId){
 const type=n.trigger_type,evening=ctx.e?.id;
 const sig=[type,n.trigger_player,n.trigger_other_player,n.trigger_threshold].map(x=>x??'').join('|');
 if(type==='evening_end')return 'evening_end:'+evening;
 if(type==='evening_babyboy')return 'babyboy:'+evening+':'+n.trigger_player;
 if(type==='final_start')return 'final:'+matchId;
 if(type==='friday_start')return 'friday:'+evening;
 if(type==='team_goals_career')return 'career:'+n.id;
 if(type==='tournament_win'||type==='tournament_loss')return 'tournament:'+ctx.t.id;
 if(type==='derby_ifk'||type==='derby_hacken')return 'derby:'+ctx.derby.id;
 if(type==='random')return 'random:'+matchId;
 if(type==='career_goals'||type==='career_assists')return 'career:'+n.id;
 if(type==='red_card'){const i=PLAYERS.indexOf(n.trigger_player);return 'm:'+matchId+':'+sig+'|'+(Number(ctx.current.s[i][2])||0);}
 if(type==='assist_to')return 'm:'+matchId+':'+sig+'|'+assistsTo(ctx.current,PLAYERS.indexOf(n.trigger_player),PLAYERS.indexOf(n.trigger_other_player));
 if(['match_goals','match_assists','all_score','team_goals_match','match_win','match_loss','match_blank','consecutive_goals','leader','last','overtake'].includes(type))return 'm:'+matchId+':'+sig;
 return 'e:'+evening+':'+sig;
}
// Milestones through all time are reached once and never again.
const ONCE=new Set(['career_goals','career_assists','team_goals_career']);
// Evening totals are passed once per evening. If another article won that event, this one must not be lost.
const EVENING_TOTALS=new Set(['evening_goals','evening_assists','evening_points','evening_reds','team_goals_evening']);
function reachedEarlier(n,ctx){
 const total=n.trigger_type==='team_goals_career'?teamGoals(ctx.careerBefore):ctx.careerBefore[PLAYERS.indexOf(n.trigger_player)][n.trigger_type==='career_goals'?0:1];
 return total>=Number(n.trigger_threshold);
}
// The match as it stood before the latest goal or red card. Assists are pressed just before their goal and belong to it.
function beforeLastAct(ctx){
 const m=ctx.current;
 if(!m.acts?.length)return null;
 const s=m.s.map(p=>[...p]),acts=[...m.acts],goalLog=[...(m.goalLog||[])],assistLog=[...(m.assistLog||[])];
 const undo=()=>{const act=acts.pop(),p=s[Number(act[1])],stat='gar'.indexOf(act[0]);if(p&&stat>=0)p[stat]=Math.max(0,p[stat]-1);if(act[0]==='g'){goalLog.pop();assistLog.pop();}};
 undo();while(acts.at(-1)?.[0]==='a')undo();
 const current={...m,s,acts,goalLog,assistLog},plus=base=>base.map((p,i)=>p.map((n,j)=>n+(Number(s[i]?.[j])||0)));
 return {...ctx,current,after:plus(ctx.before),careerAfter:plus(ctx.careerBefore),played:[...ctx.played.slice(0,-1),current]};
}
// Did it happen right now, or was it already true earlier in the match?
function justHappened(n,ctx,phase,matchId,previous){
 if(phase==='match_end')return !qualifies(n,{...ctx,current:{...ctx.current,finished:false}},'live');
 return !previous||!qualifies(n,previous,phase)||eventKey(n,previous,phase,matchId)!==eventKey(n,ctx,phase,matchId);
}
// The group's own articles win over the AI ones when both fit the same event (Marlin 2026-12-28).
const ownFirst=items=>[...items].sort((a,b)=>(a.source==='ai')-(b.source==='ai'));
// Returns [{id,key}] in display order. `items` must be oldest first and exclude shown articles.
// Marlin 2026-12-27: one article per event. The others wait until the same thing happens again.
// Only what can never happen again (ONCE) is shown all together, and then without any other article.
function plan(items,ctx,phase,matchId,usedKeys=new Set(),rnd=Math.random){
 const keys=new Set(usedKeys),once=[],specific=[],overdue=[],random=[];
 const previous=phase==='live'?beforeLastAct(ctx):null;
 for(const n of ownFirst(items)){
  if(!qualifies(n,ctx,phase))continue;
  const key=eventKey(n,ctx,phase,matchId);
  if(keys.has(key))continue;
  let list=specific;
  if(n.trigger_type==='random')list=random;
  else if(ONCE.has(n.trigger_type))list=reachedEarlier(n,ctx)?overdue:once;
  else if(!OTHER_PHASES.includes(phase)&&!justHappened(n,ctx,phase,matchId,previous)){
   if(!EVENING_TOTALS.has(n.trigger_type))continue;
   list=overdue;
  }
  keys.add(key);list.push({id:n.id,key});
 }
 if(once.length)return once;
 if(specific.length)return specific.slice(0,1);
 // Milestones and evening totals passed earlier go before random articles, since nothing else brings them back.
 const rest=[...overdue,...random].slice(0,1);
 return phase==='live'&&rest.length&&rnd()>=RANDOM_LIVE_CHANCE?[]:rest;
}
module.exports={PLAYERS,snapshot,qualifies,eventKey,plan};

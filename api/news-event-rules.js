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
 return {e,current,before,after,careerBefore,careerAfter};
}
// Types that depend on the final table stay at match end; everything else may fire live.
const END_ONLY=new Set(['leader','last']);
const RANDOM_LIVE_CHANCE=0.12;
function longestRun(log,idx){let best=0,run=0;for(const p of Array.isArray(log)?log:[]){run=p===idx?run+1:0;best=Math.max(best,run);}return best;}
function qualifies(n,ctx,phase){
 const type=n.trigger_type,idx=PLAYERS.indexOf(n.trigger_player),other=PLAYERS.indexOf(n.trigger_other_player),threshold=Number(n.trigger_threshold);
 const {current,before,after,careerAfter,e}=ctx;
 if(phase==='evening_end')return type==='evening_end'&&e.closed===true;
 if(!['live','match_end'].includes(phase)||type==='match_start'||type==='evening_end')return false;
 if(phase==='match_end'?!current.finished:(current.finished||END_ONLY.has(type)))return false;
 if(type==='random')return true;
 if(idx<0)return false;
 const count=(arr,i,j)=>Number(arr[i]?.[j])||0;
 const points=(arr,i)=>count(arr,i,0)+count(arr,i,1);
 // "Reached", not "just crossed": a missed or outcompeted article gets a new chance at the next event.
 // eventKey() below makes sure the same trigger still only fires once per match/evening.
 const reached=value=>Number.isInteger(threshold)&&threshold>0&&value>=threshold;
 switch(type){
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
 const type=n.trigger_type,evening=ctx.e.id;
 const sig=[type,n.trigger_player,n.trigger_other_player,n.trigger_threshold].map(x=>x??'').join('|');
 if(type==='evening_end')return 'evening_end:'+evening;
 if(type==='random')return 'random:'+matchId;
 if(type==='career_goals'||type==='career_assists')return 'career:'+n.id;
 if(type==='red_card'){const i=PLAYERS.indexOf(n.trigger_player);return 'm:'+matchId+':'+sig+'|'+(Number(ctx.current.s[i][2])||0);}
 if(['match_goals','match_assists','consecutive_goals','leader','last','overtake'].includes(type))return 'm:'+matchId+':'+sig;
 return 'e:'+evening+':'+sig;
}
// Returns [{id,key}] in display order. `items` must be oldest first and exclude shown articles.
// At most one article per live event and three at match end; the rest stay queued for the next event.
function plan(items,ctx,phase,matchId,usedKeys=new Set(),rnd=Math.random){
 const keys=new Set(usedKeys),specific=[],overdue=[],random=[];
 for(const n of items){
  if(!qualifies(n,ctx,phase))continue;
  const key=eventKey(n,ctx,phase,matchId);
  if(keys.has(key))continue;
  keys.add(key);
  const stat=n.trigger_type==='career_goals'?0:n.trigger_type==='career_assists'?1:-1;
  const old=stat>=0&&ctx.careerBefore[PLAYERS.indexOf(n.trigger_player)][stat]>=Number(n.trigger_threshold);
  (n.trigger_type==='random'?random:old?overdue:specific).push({id:n.id,key});
 }
 if(phase==='evening_end')return specific.slice(0,1);
 if(phase==='live'){
  if(specific.length)return specific.slice(0,1);
  const rest=[...random,...overdue];
  return rest.length&&rnd()<RANDOM_LIVE_CHANCE?rest.slice(0,1):[];
 }
 // The random article has its own slot, so milestones can no longer crowd it out.
 const picked=specific.slice(0,random.length?2:3).concat(random);
 return picked.concat(overdue.slice(0,Math.max(0,3-picked.length)));
}
module.exports={PLAYERS,snapshot,qualifies,eventKey,plan};

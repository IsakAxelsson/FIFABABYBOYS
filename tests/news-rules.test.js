// Kör: node --test tests/news-rules.test.js
'use strict';
const test=require('node:test'),assert=require('node:assert');
const {snapshot,qualifies,plan}=require('../api/news-event-rules');
const M=(id,s,finished,goalLog)=>({id,s,finished,goalLog});
const st=(matches,closed=false)=>({evenings:[{id:'E1',closed,tournaments:[{matches}]}]});
const N=(id,trigger_type,p=null,t=null,o=null)=>({id,trigger_type,trigger_player:p,trigger_other_player:o,trigger_threshold:t});
const Z=()=>[[0,0,0],[0,0,0],[0,0,0]];
const ctx=(ms,id)=>snapshot(st(ms),'E1',id);
test('mål under pågående match triggar live',()=>{
 const c=ctx([M('m1',[[3,0,0],[0,0,0],[0,0,0]],false)],'m1');
 assert.equal(plan([N('a','match_goals','Isak',3)],c,'live','m1').length,1);
 assert.equal(plan([N('a','match_goals','Isak',4)],c,'live','m1').length,0);
});
test('ledare/sist avgörs först när matchen är slut',()=>{
 const c=ctx([M('m1',[[3,0,0],[1,0,0],[2,0,0]],false)],'m1');
 for(const t of ['leader','last'])assert.equal(qualifies(N('a',t,'Isak'),c,'live'),false);
 const d=ctx([M('m1',[[3,0,0],[1,0,0],[2,0,0]],true)],'m1');
 assert.ok(qualifies(N('a','leader','Isak'),d,'match_end'));assert.ok(qualifies(N('a','last','Jonatan'),d,'match_end'));
});
const A=(id,acts,finished=false)=>{ // match uppbyggd av knapptryck, som på sidan
 const m={id,finished,s:Z(),acts,goalLog:[],assistLog:[]};
 for(const [i,x] of acts.entries()){const p=Number(x[1]);m.s[p]['gar'.indexOf(x[0])]++;if(x[0]==='g'){m.goalLog.push(p);m.assistLog.push(acts[i-1]?.[0]==='a'?Number(acts[i-1][1]):null);}}
 return m;
};
const ids=p=>p.map(x=>x.id);
test('en nyhet per händelse, resten väntar tills det händer igen (Marlin 2026-12-27)',()=>{
 const q=[N('a','match_goals','Isak',2),N('b','team_goals_match',null,2),N('c','evening_goals','Isak',2)];
 const at=(id,acts,items,phase='live',done=false)=>ids(plan(items,ctx([A(id,acts,done)],id),phase,id,new Set(),()=>1));
 assert.deepEqual(at('m1',['g0','g0'],q),['a']);
 assert.deepEqual(at('m1',['g0','g0','g1'],q.slice(1)),[]); // hände vid förra målet, inte nu
 assert.deepEqual(at('m1',['g0','g0','g1'],q.slice(1,2),'match_end',true),[]);
 assert.deepEqual(at('m2',['g1','g0'],q.slice(1)),['b']);
 assert.deepEqual(at('m3',['g0','g0'],q.slice(2)),['c']);
});
test('kvällssiffra som krockade med en annan nyhet kommer efter matchen (Marlin 2026-12-28)',()=>{
 const q=[N('hat','match_goals','Jonatan',3),N('kväll','evening_goals','Jonatan',3),N('slump','random')];
 const live=ctx([A('m',['g1','g1','g1'])],'m');
 assert.deepEqual(ids(plan(q,live,'live','m')),['hat']);
 assert.deepEqual(ids(plan(q.slice(1),ctx([A('m',['g1','g1','g1'],true)],'m'),'match_end','m')),['kväll']);
 const used=new Set(['e:E1:evening_goals|Jonatan||3']); // en lika nyhet har redan visats i kväll
 assert.deepEqual(ids(plan(q.slice(1),ctx([A('m',['g1','g1','g1'],true)],'m'),'match_end','m',used)),['slump']);
});
test('egna nyheter går före AI-nyheter vid samma händelse (Marlin 2026-12-28)',()=>{
 const q=[{...N('ai','match_goals','Jonatan',3),source:'ai'},{...N('egen','evening_goals','Jonatan',3),source:'redaktionen'}];
 assert.deepEqual(ids(plan(q,ctx([A('m',['g1','g1','g1'])],'m'),'live','m')),['egen']);
});
test('milstolpar genom tiderna visas alla på en gång, även under match, och ensamma',()=>{
 const c=ctx([A('m',['a1','g0'])],'m'),goals=c.careerAfter[0][0],assists=c.careerAfter[1][1],team=c.careerAfter.reduce((x,p)=>x+p[0],0);
 const q=[N('f','first_goal','Isak'),N('k1','career_goals','Isak',goals),N('k2','career_goals','Isak',goals),N('k3','career_goals','Isak',goals),N('k4','career_goals','Isak',goals),N('p','career_assists','Jonatan',assists),N('t','team_goals_career',null,team)];
 assert.deepEqual(ids(plan(q,c,'live','m')),['k1','k2','k3','k4','p','t']);
 assert.deepEqual(ids(plan(q.slice(0,1),c,'live','m')),['f']);
});
test('assist hör till målet efter',()=>{
 const c=ctx([A('m',['g2','a1','g0'])],'m');
 assert.deepEqual(ids(plan([N('x','evening_assists','Jonatan',1)],c,'live','m')),['x']);
 const again=ctx([A('m',['a1','g0','a1','g0'])],'m'),q=[N('y','assist_to','Jonatan',null,'Isak')];
 assert.deepEqual(ids(plan(q,again,'live','m')),['y']); // andra assisten är en ny händelse
 assert.deepEqual(ids(plan(q,ctx([A('m',['a1','g0','r2'])],'m'),'live','m')),[]);
});
test('högst en efter match, turnering, kväll, start och derby; slumpnyhet bara när inget annat hände',()=>{
 const c=ctx([A('m1',['g0','g0'],true)],'m1');
 assert.deepEqual(ids(plan([N('r','random'),N('d','match_blank','August'),N('l','leader','Isak')],c,'match_end','m1')),['d']);
 assert.deepEqual(ids(plan([N('r','random'),N('g','match_goals','Isak',2)],c,'match_end','m1')),['r']);
 const e={id:'E1',date:'2026-12-25',closed:true,tournaments:[{matches:[A('m1',['g0'],true)]}]};
 assert.equal(plan([N('a','evening_end'),N('b','evening_babyboy','Isak')],{e},'evening_end').length,1);
 assert.equal(plan([N('a','final_start'),N('b','friday_start')],{e,match:{phase:'Final'}},'match_start','m1').length,1);
});
test('äldsta slumpnyheten först, högst en per match',()=>{
 const c=ctx([M('m1',Z(),true)],'m1');
 const p=plan([N('gammal','random'),N('ny','random')],c,'match_end','m1');
 assert.deepEqual(p.map(x=>x.id),['gammal']);
 assert.equal(plan([N('ny','random')],c,'match_end','m1',new Set(['random:m1'])).length,0);
});
test('missad milstolpe fastnar inte för alltid',()=>{
 const c=ctx([M('m1',[[3,0,0],[0,0,0],[0,0,0]],true)],'m1');
 assert.ok(c.careerBefore[0][0]>500);
 assert.deepEqual(plan([N('k','career_goals','Isak',500)],c,'match_end','m1').map(x=>x.id),['k']);
 assert.equal(plan([N('k','career_goals','Isak',99999)],c,'match_end','m1').length,0);
});
test('mål i rad',()=>{
 const s=[[3,0,0],[1,0,0],[0,0,0]];
 assert.ok(qualifies(N('a','consecutive_goals','Isak',3),ctx([M('m',s,false,[1,0,0,0])],'m'),'live'));
 assert.ok(!qualifies(N('a','consecutive_goals','Isak',3),ctx([M('m',s,false,[0,1,0,0])],'m'),'live'));
 assert.ok(!qualifies(N('a','consecutive_goals','Isak',3),ctx([M('m',s,false)],'m'),'live'));
});
test('spelarens eget första mål, även om andra redan har gjort mål',()=>{
 const c=ctx([M('m1',[[2,0,0],[0,0,0],[0,0,0]],true),M('m2',[[0,0,0],[1,0,0],[0,0,0]],false)],'m2');
 assert.ok(qualifies(N('a','first_goal','Jonatan'),c,'live'));assert.ok(!qualifies(N('a','first_goal','Isak'),c,'live'));
});
test('två lika nyheter delar inte händelse; nytt rött kort ger nästa',()=>{
 const q=[N('a','red_card','August'),N('b','red_card','August')],used=new Set();
 let p=plan(q,ctx([M('m',[[0,0,0],[0,0,0],[0,0,1]],false)],'m'),'live','m',used);
 assert.deepEqual(p.map(x=>x.id),['a']);used.add(p[0].key);
 assert.equal(plan([q[1]],ctx([M('m',[[0,0,0],[0,0,0],[0,0,1]],false)],'m'),'live','m',used).length,0);
 assert.equal(plan([q[1]],ctx([M('m',[[0,0,0],[0,0,0],[0,0,2]],false)],'m'),'live','m',used)[0].id,'b');
});
test('omkörning triggar inte live på kvällens första mål',()=>{
 const c=ctx([M('m',[[1,0,0],[0,0,0],[0,0,0]],false)],'m');
 assert.ok(!qualifies(N('a','overtake','Isak',null,'August'),c,'live'));
});
test('nya typer: marginal, sviter, assist till spelare, babyboy och derby',()=>{
 const W=(id,o,s=[[1,0,0],[0,0,0],[0,0,0]])=>({id,s,finished:true,oppGoals:o});
 const c=ctx([W('a',0),W('b',0)],'b');
 assert.ok(qualifies(N('x','win_streak',null,2),c,'match_end'));assert.ok(!qualifies(N('x','win_streak',null,3),c,'match_end'));
 assert.ok(qualifies(N('x','goal_drought','August',2),c,'match_end'));assert.ok(!qualifies(N('x','goal_drought','Isak',1),c,'match_end'));
 assert.ok(!qualifies(N('x','match_win',null,1),ctx([{...W('a',null)}],'a'),'match_end'));
 const live=ctx([{id:'m',finished:false,s:[[0,0,0],[0,1,0],[1,0,0]],goalLog:[2],assistLog:[1]}],'m');
 assert.ok(qualifies(N('x','assist_to','Jonatan',null,'August'),live,'live'));assert.ok(!qualifies(N('x','assist_to','August',null,'Jonatan'),live,'live'));
 const e={e:{id:'E',closed:true,tournaments:[{matches:[W('a',0)]}]}};
 assert.ok(qualifies(N('x','evening_babyboy','Isak'),e,'evening_end'));assert.ok(!qualifies(N('x','evening_babyboy','August'),e,'evening_end'));
 const d={derby:{id:'d',ifk:1,hacken:1}};for(const t of ['derby_ifk','derby_hacken'])assert.ok(!qualifies(N('x',t),d,'derby'));
});
test('laget når X mål genom tiderna (Marlin 2026-12-21)',()=>{
 const c=ctx([M('m1',[[3,0,0],[2,0,0],[1,0,0]],true)],'m1');
 const before=c.careerBefore.reduce((a,p)=>a+p[0],0);
 assert.deepEqual(plan([N('t','team_goals_career',null,before+6)],c,'match_end','m1').map(x=>x.id),['t']);
 assert.equal(plan([N('t','team_goals_career',null,before+7)],c,'match_end','m1').length,0);
 assert.equal(plan([N('t','team_goals_career',null,before+6)],c,'live','m1').length,0); // matchen är slut, live gäller inte
});
test('fredagsmys vid matchstart en fredag',()=>{
 const fri={e:{id:'E1',date:'2026-12-25'},match:{id:'m1',phase:'Gruppspel'}},mon={e:{id:'E1',date:'2026-12-21'},match:{id:'m1',phase:'Gruppspel'}};
 assert.equal(plan([N('f','friday_start')],fri,'match_start','m1').length,1);
 assert.equal(plan([N('f','friday_start')],mon,'match_start','m1').length,0);
 assert.equal(plan([N('f','friday_start')],fri,'match_start','m2',new Set(['friday:E1'])).length,0);
});

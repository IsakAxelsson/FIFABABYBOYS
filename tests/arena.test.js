const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['opponent-teams','opponent-suggest','ai-lines','arena'])require('../'+f+'.js');
const {teamName,games,meetings,record,records,lastAct,passes,passEvening,undoLast}=window.BB_ARENA;
const match=(id,opponent,our,oppGoals,extra={})=>({id,opponent,oppGoals,finished:true,phase:'Gruppspel',date:'2026-11-07T12:00:0'+id+'Z',s:[[our,0,0],[0,0,0],[0,0,0]],...extra});
const evening=(date,team,matches)=>({id:date,date,tournaments:[{type:'Champions League',team,matches}]});

test('gamla felstavningar hamnar på rätt lag',()=>{
 for(const [from,to] of [['Man City','Manchester City'],['Sporting l','Sporting Lissabon'],['Fetenord','Feyenoord'],['Shaktar Donetsk ','Shakhtar Donetsk'],['Barcelona (andra halvlek)','Barcelona'],['bayern munchen','Bayern München'],['',''],[undefined,'']])assert.equal(teamName(from),to);
});
test('förkortning tolkas bara när den passar ett enda lag',()=>{
 assert.equal(teamName('Bayern'),'Bayern München');assert.equal(teamName('Man U'),'Manchester United');
 assert.equal(teamName('Real'),'Real');assert.equal(teamName('Korpen FC'),'Korpen FC');
});
test('möten: senaste först, med vårt lag, utan pågående match och 2+2 halvlekar som en match',()=>{
 const E=[evening('2026-12-18','Celtic',[{...match('9','manchester united',1,4),date:'2026-12-18T20:00:00Z'},match('8','Roma',2,2)]),
  evening('2026-11-07','Sassulo',[match('1','Barcelona',2,0),match('2','Barcelona (andra halvlek)',1,0),match('3','Manchester United',2,3),{...match('4','Manchester United',0,null),finished:false}])];
 assert.deepEqual(meetings(E,'Manchester United').map(x=>[x.our,x.opp,x.team]),[[1,4,'Celtic'],[2,3,'Sassuolo']]);
 assert.equal(meetings(E,'Manchester United','9').length,1);
 assert.deepEqual(meetings(E,'Barcelona').map(x=>[x.our,x.opp]),[[3,0]]);
 assert.deepEqual(meetings(E,''),[]);
 assert.deepEqual(record(meetings(E,'Manchester United')),{win:0,draw:0,loss:2,our:3,opp:7});
});
test('ångra mål tar även bort assisten till just det målet',()=>{
 const m={s:[[1,0,1],[0,2,0],[1,0,0]],goalLog:[0,2],assistLog:[1,1],acts:['a1','g0','a1','g2','r0']};
 assert.deepEqual(undoLast(m),{kind:'r',player:0,assister:null});
 assert.deepEqual(lastAct(m),{kind:'g',player:2,assister:1});
 undoLast(m);assert.deepEqual([m.s,m.goalLog,m.assistLog,m.acts],[[[1,0,0],[0,1,0],[0,0,0]],[0],[1],['a1','g0']]);
 undoLast(m);assert.deepEqual([m.s,m.acts],[[[0,0,0],[0,0,0],[0,0,0]],[]]);
 assert.equal(undoLast(m),null);assert.equal(undoLast({s:[]}),null);
});
test('ångra mål utan assist rör inte en assist som väntar',()=>{
 const m={s:[[1,0,0],[0,1,0],[0,0,0]],goalLog:[0],assistLog:[null],acts:['a1','g0']};
 undoLast(m);assert.deepEqual([m.s,m.acts],[[[0,0,0],[0,1,0],[0,0,0]],['a1']]);
});
test('rekordboken: största seger, flest mål, finaler och ärkefiende',()=>{
 const E=[{...evening('2026-11-07','Celtic',[match('1','Roma',5,1),match('2','Barcelona',3,0),match('3','Barcelona (andra halvlek)',2,0),match('4','Juventus',0,1),match('5','Juventus',1,2),{...match('6','Lyon',1,1),phase:'Final'}])}];
 E[0].tournaments[0].won=true;const r=records(games(E));
 assert.deepEqual([r.win.our,r.win.opp,r.win.rival],[5,0,'Barcelona']);
 assert.deepEqual([r.most.n,r.most.player],[5,0]);
 assert.deepEqual(r.finals,{played:1,won:1}); // vunnen på straffar
 assert.deepEqual([r.foe.name,r.foe.win,r.foe.games],['Juventus',0,2]);
 assert.deepEqual(records([]),{win:null,most:null,finals:{played:0,won:0},foe:null});
});
test('vem passar vem: flest först, och senaste kvällen när ingen pågår',()=>{
 const m={goalLog:[1,1,0,2],assistLog:[0,0,1,null]};
 assert.deepEqual(passes([m]).slice(0,3),[[0,1,2],[1,0,1],[0,2,0]]);
 const old={...evening('2026-11-07','x',[{}])},last=evening('2026-12-18','y',[m]),now={...evening('2026-12-26','z',[]),closed:false};
 assert.equal(passEvening([old,last],null),last);assert.equal(passEvening([now,last],now.id),now);assert.equal(passEvening([],null),null);
});

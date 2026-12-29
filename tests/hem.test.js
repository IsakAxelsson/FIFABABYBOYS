const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['opponent-teams','opponent-suggest','ai-lines','arena','pokaler','lagalbum-lag','matchstall','hem'])require('../'+f+'.js');
const {home,versus,lastDecision}=window.BB_HEM;
const m=(s,opp,phase='Gruppspel')=>({id:'m',phase,opponent:'Roma',oppGoals:opp,finished:true,s});
const night=(date,tournaments)=>({date,closed:true,tournaments});
const hist=[['2026-08-29','CL 4 – Nantes 🏆',[[10,1],[5,2],[3,3]]]];

test('senaste kvällen, babyboyen och den sista pokalen',()=>{
 const e=[night('2026-12-18',[{type:'Champions League',team:'Celtic',won:true,matches:[m([[2,0,0],[0,2,0],[0,0,0]],1)]},{type:'VM',team:'Sverige',won:true,matches:[m([[0,0,0],[1,0,0],[0,1,0]],3,'Final')]},{type:'VM',team:'Italien',matches:[]}]),night('2026-11-07',[{type:'VM',team:'England',won:true,matches:[m([[9,9,0],[0,0,0],[0,0,0]],0)]}])];
 const h=home(e,hist,{},'2026-12-24');
 assert.deepEqual([h.date,h.days,h.babyboys,h.points,h.goals,h.assists,h.matches,h.wins,h.cups,h.trophy.team],['2026-12-18',6,[1],3,1,2,2,1,2,'Sverige']);
});
test('delad seger, och flest mål går före vid lika poäng',()=>{
 assert.deepEqual(home([night('2026-12-18',[{matches:[m([[1,1,0],[1,1,0],[0,2,0]],0)]}])],[],{},'2026-12-19').babyboys,[0,1]);
 assert.deepEqual(home([night('2026-12-18',[{matches:[m([[1,1,0],[0,2,0],[0,0,0]],0)]}])],[],{},'2026-12-18').babyboys,[0]);
});
test('bara gamla kvällar, eller inga alls',()=>{
 const h=home([night('2026-12-01',[])],hist,{},'2026-09-01');
 assert.deepEqual([h.date,h.days,h.babyboys,h.matches,h.trophy.team],['2026-08-29',3,[0],0,'Nantes']);
 assert.equal(home([],[],{},'2026-09-01'),null);
});
test('dagarna räknas rätt över sommartid och nyår',()=>{
 assert.equal(home([],[['2026-03-28','VM',[[1,0],[0,0],[0,0]]]],{},'2026-03-30').days,2);
 assert.equal(home([],[['2026-12-31','VM',[[1,0],[0,0],[0,0]]]],{},'2027-01-01').days,1);
});
test('VS-skärmens text',()=>{
 assert.deepEqual(versus({type:'Champions League',team:'barcelona',stars:'5'},{phase:'Semifinal',opponent:'Real Madrid'}),{cup:'cl',type:'Champions League',phase:'Semifinal',own:'Barcelona',rival:'Real Madrid',stars:'5'});
 assert.deepEqual([versus({type:'VM',team:''},{phase:'Final',opponent:''})].map(v=>[v.cup,v.own,v.rival])[0],['vm','Babyboys','Okänt lag']);
});
test('kaptenens senaste beslut om titlarna',()=>{
 assert.equal(lastDecision(undefined),null);
 assert.deepEqual(lastDecision([{date:'2026-11-01',text:'A.',approved:false},{date:'2026-12-28',text:'Jonatan och Isak byter titel.',approved:true}]),{date:'2026-12-28',text:'August godkände: Jonatan och Isak byter titel'});
 assert.equal(lastDecision([{date:'2026-11-01',text:'A.',approved:false}]).text,'August sa nej till: A');
 assert.equal(lastDecision([{date:'2026-11-01',text:'A.',approved:false,undone:true}]).text,'August ångrade sig om förslaget: A');
});

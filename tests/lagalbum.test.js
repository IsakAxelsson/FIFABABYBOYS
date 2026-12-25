const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['opponent-teams','opponent-suggest','ai-lines','arena','pokaler','lagalbum-lag','matchstall','lagalbum'])require('../'+f+'.js');
const {album}=window.BB_ALBUM,m=(opponent,our,oppGoals,date)=>({id:'m',date,phase:'Gruppspel',opponent,oppGoals,finished:oppGoals!=null,s:[[our,0,0],[0,0,0],[0,0,0]]});
const night=(date,...matches)=>({date,tournaments:[{type:'VM',team:'Sverige',matches}]});
const find=(a,name)=>a.pages.flatMap(p=>p.teams).find(t=>t.name===name);

test('albumet har exakt lagen i laglistan, ett ställe var',()=>{
 const all=BB_ALBUM_PAGES.flatMap(p=>p.teams);
 assert.deepEqual(all.map(t=>t.name).sort(),[...BB_TEAMS].sort());
 assert.deepEqual(BB_ALBUM_PAGES.at(-1).teams.map(t=>t.name).sort(),[...BB_NATIONAL_TEAMS].sort());
});
test('första vinsten gäller, inte förlust, oavgjort eller pågående',()=>{
 const a=album([night('2026-12-18',m('Roma',5,0,'2026-12-18T20'),m('Lazio',1,1,'2026-12-18T21'),m('Inter',0,1,'2026-12-18T22'),m('Milan',2,null,'2026-12-18T23')),night('2026-11-07',m('roma',2,1,'2026-11-07T20'))]);
 assert.deepEqual([a.done,a.total,a.latest],[1,BB_TEAMS.length,'Roma']);
 assert.deepEqual([find(a,'Roma').win.our,find(a,'Roma').win.date],[2,'2026-11-07']);
 for(const n of ['Lazio','Inter','Milan'])assert.equal(find(a,n).win,null);
 assert.equal(a.pages.find(p=>p.name==='Italien').done,1);
});
test('mötta men inte slagna lag, och vilket lag ni var',()=>{
 const a=album([night('2026-12-18',m('Lazio',1,1,'2026-12-18T21'),m('Inter',0,1,'2026-12-18T22'),m('Inter',3,1,'2026-12-18T23'),m('Milan',2,null,'2026-12-18T23'))]);
 assert.deepEqual([a.done,a.unbeaten],[1,1]);
 assert.deepEqual([find(a,'Lazio').games.length,find(a,'Lazio').win],[1,null]);
 assert.deepEqual(find(a,'Inter').games.map(x=>[x.team,x.our]),[['Sverige',0],['Sverige',3]]);
 assert.equal(find(a,'Milan').games.length,0);
 assert.deepEqual([find(a,'Inter').games[1].scored,find(a,'Inter').games[1].assists],[[3,0,0],[0,0,0]]);
});
test('våra lag: facit per eget lag, och pokaler från kvällar utan matcher',()=>{
 const e=[night('2026-12-18',m('Lazio',1,1,'2026-12-18T21'),m('Inter',3,1,'2026-12-18T23'),m('Milan',2,null,'2026-12-19T00'))];
 const [a,b]=BB_ALBUM.ownTeams(e,[{team:'Nantes',cup:'cl'},{team:'Sverige',cup:'vm'}]);
 assert.deepEqual([a.name,a.games.length,a.win,a.draw,a.loss,a.our,a.opp,a.cups.length],['Sverige',2,1,1,0,4,2,1]);
 assert.deepEqual([b.name,b.games.length,b.cups.length],['Nantes',0,1]);
 assert.equal(BB_ARENA.who([1,2,0]),'Jonatan 2, Isak 1');
});
test('egna lag får en sida sist',()=>{
 const a=album([night('2026-12-18',m('Kvarterslaget',1,0,'2026-12-18T20'))]);
 assert.deepEqual([a.pages.at(-1).name,a.pages.at(-1).done,a.total],['Egna lag',1,BB_TEAMS.length+1]);
 assert.equal(album([]).pages.at(-1).name,'Landslag');
});
test('tre olika spelare per match, och varje landslag är med',()=>{
 for(const t of BB_TEAMS)for(let n=0;n<20;n++){const s=BB_KITS.squad(t);assert.equal(new Set(s).size,3,t);assert.ok(s.every(i=>i>=0&&i<32),t);}
 assert.ok(BB_KITS.squad('Japan').every(i=>BB_KITS.looks[i]==='g'));
 assert.equal(BB_KITS.looks.length,32);
 assert.equal(BB_KITS.order.size,BB_TEAMS.length);
});
test('lag ni har varit men som saknas i FC27 har ställ utan att räknas i albumet',()=>{
 for(const n of ['Volendam','Nantes']){assert.ok(BB_KITS.extra.has(n),n);assert.equal(BB_TEAMS.includes(n),false);}
 assert.equal(Math.min(...BB_KITS.extra.values()),BB_KITS.order.size);
 // Varje gammal pokal har ett lag med ställ.
 const labels=[...require('node:fs').readFileSync(__dirname+'/../index.html','utf8').matchAll(/\['\d{4}-\d\d-\d\d','([^']*🏆)'/g)].map(m=>m[1]);
 assert.ok(labels.length>0);
 for(const {team} of BB_POKALER.trophies([],labels.map(l=>['2026-01-01',l,[[0,0],[0,0],[0,0]]])))assert.ok(BB_KITS.order.has(team)||BB_KITS.extra.has(team),team);
});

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
test('egna lag får en sida sist',()=>{
 const a=album([night('2026-12-18',m('Kvarterslaget',1,0,'2026-12-18T20'))]);
 assert.deepEqual([a.pages.at(-1).name,a.pages.at(-1).done,a.total],['Egna lag',1,BB_TEAMS.length+1]);
 assert.equal(album([]).pages.at(-1).name,'Landslag');
});
test('tre olika spelare per lag, alltid samma, och varje landslag är med',()=>{
 for(const t of BB_TEAMS){const s=BB_KITS.squad(t);assert.equal(new Set(s).size,3,t);assert.ok(s.every(i=>i>=0&&i<14));assert.deepEqual(BB_KITS.squad(t),s);}
 assert.deepEqual(BB_KITS.squad('Japan').slice().sort((a,b)=>a-b),[2,8,12]);
 assert.equal(BB_KITS.order.size,BB_TEAMS.length);
 const clubs=BB_TEAMS.filter(t=>!BB_NATIONAL_TEAMS.includes(t)).map(t=>BB_KITS.squad(t).join());assert.ok(new Set(clubs).size>100);
});

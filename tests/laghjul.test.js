const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
for(const f of ['opponent-teams','opponent-suggest','ai-lines','arena','pokaler','lagalbum-lag','lag-styrka','laghjul'])require('../'+f+'.js');
const {stars,played,pool,draw,league}=window.BB_LAGHJUL,nations=new Set(BB_NATIONAL_TEAMS);
const UNRATED=['Arka Gdynia','Polonia Warszawa','Röda Stjärnan','Sabah','Slovan Bratislava'];

test('alla lag har betyg utom de fem som saknas i källan, och inga okända lag finns med',()=>{
 assert.deepEqual(BB_TEAMS.filter(n=>!BB_OVR.has(n)).sort(),UNRATED);
 assert.deepEqual([...BB_OVR.keys()].filter(n=>!BB_TEAMS.includes(n)),[]);
 const names=require('fs').readFileSync(__dirname+'/../lag-styrka.js','utf8').match(/\d\d:(['"]).*?\1/g).flatMap(x=>x.slice(4,-1).split('|'));
 assert.equal(names.length,new Set(names).size);
});
test('stjärnorna stämmer med dem ni själva har skrivit in i FC27',()=>{
 const own={Spanien:5,Brasilien:5,Frankrike:5,Portugal:5,England:5,Barcelona:5,Argentina:4.5,Chelsea:4.5,'Sporting Lissabon':4,Sverige:4,Celtic:3.5,Sassuolo:3.5};
 for(const [team,n] of Object.entries(own))assert.equal(stars(team),n,team);
 assert.equal(stars('Sabah'),null);
});
test('VM ger bara landslag, Champions League bara klubblag',()=>{
 assert.ok(pool({cup:'VM'}).every(n=>nations.has(n)));assert.equal(pool({cup:'VM'}).length,BB_NATIONAL_TEAMS.length);
 assert.ok(pool({cup:'Champions League'}).every(n=>!nations.has(n)));
 assert.equal(pool({cup:'Champions League'}).length,BB_TEAMS.length-BB_NATIONAL_TEAMS.length-UNRATED.length);
});
test('stjärnnivå och lag ni redan har varit väljs bort',()=>{
 const skip=played([{tournaments:[{team:'SPORTING Lissabon'},{team:'Sassulo'},{team:''}]}],[{team:'Nantes'}]);
 assert.deepEqual([...skip],['Sporting Lissabon','Sassuolo','Nantes']);
 const four=pool({cup:'Champions League',star:4,skip});
 assert.ok(four.length&&four.every(n=>stars(n)===4)&&!four.includes('Sporting Lissabon'));
});
test('pilen pekar alltid på laget som lottades, och varje lag tar lika stor plats',()=>{
 for(const n of [1,2,5,7,12,40])for(let i=0;i<200;i++){
  const teams=BB_TEAMS.slice(0,n),d=draw(teams);
  assert.equal(d.slices[d.index],d.winner);assert.ok(d.slices.length<=12);
  const counts=new Set([...new Set(d.slices)].map(t=>d.slices.filter(x=>x===t).length));
  assert.equal(counts.size,1);assert.equal(new Set(d.slices).size,Math.min(n,12));
 }
});
test('alla lag har samma chans',()=>{
 const teams=BB_TEAMS.slice(0,20),wins=new Map(teams.map(t=>[t,0]));
 for(let i=0;i<40000;i++){const w=draw(teams).winner;wins.set(w,wins.get(w)+1);}
 for(const n of wins.values())assert.ok(Math.abs(n-2000)<300,String(n));
});
test('varje klubb i hjulet har en liga, och landslag har ingen',()=>{
 for(const n of pool({cup:'Champions League'}))assert.ok(league(n)?.name,n);
 for(const n of BB_NATIONAL_TEAMS)assert.equal(league(n),null,n);
 assert.deepEqual(league('Viking'),{name:'Eliteserien',country:'Norge',alias:''});
 assert.deepEqual(league('Olympiakos'),{name:'Rest of World',country:'',alias:''});
 assert.equal(league('Leicester').name,'EFL League One');assert.equal(league('Inter').alias,'Lombardia FC');
});

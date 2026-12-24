// Kontrollerar namnförslagen för motståndarlag.
const test=require('node:test');const assert=require('node:assert');
const fs=require('fs');const vm=require('vm');const path=require('path');
const ctx={window:{}};vm.createContext(ctx);
for(const f of ['opponent-teams.js','opponent-suggest.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx);
const O=ctx.window.BB_OPPONENTS,T=ctx.window.BB_TEAMS;
const ev=(...m)=>[{tournaments:[{matches:m.map(([opponent,date])=>({opponent,date}))}]}];
const list=(text,e=[])=>[...O.suggest(e,text)];
const OLD='2026-12-18T21:00:00.000Z',NEW='2026-12-26T20:00:00.000Z',NEWER='2027-01-02T20:00:00.000Z';
test('listan har inga dubbletter',()=>assert.strictEqual(O.teams([]).length,T.length));
test('"juv" ger Juventus och "man" ger Manchester-lagen',()=>{assert.deepStrictEqual(list('juv'),['Juventus']);assert.deepStrictEqual(list('man'),['Manchester City','Manchester United','Le Mans']);});
test('stor eller liten bokstav spelar ingen roll',()=>{for(const q of ['MAN','Man'])assert.deepStrictEqual(list(q),list('man'));});
test('senare ord, flera ord och smeknamn fungerar',()=>{assert.ok(list('unit').includes('Manchester United'));assert.deepStrictEqual(list('man c'),['Manchester City']);assert.deepStrictEqual(list('paris sa'),['PSG']);assert.deepStrictEqual(list('boru'),['Dortmund','Mönchengladbach']);});
test('specialtecken behövs inte',()=>{assert.deepStrictEqual(list('bodo'),['Bodø/Glimt']);assert.deepStrictEqual(list('wisla k'),['Wisła Kraków']);assert.deepStrictEqual(list('kasim'),['Kasımpaşa']);assert.deepStrictEqual(list('besik'),['Beşiktaş']);});
test('namn från gamla matcher föreslås inte',()=>assert.deepStrictEqual(list('fet',ev(['Fetenord',OLD])),[]));
test('nytt handskrivet lag föreslås nästa gång med första stavningen',()=>{const e=ev(['wrexham',NEWER],['Wrexham',NEW]);assert.deepStrictEqual(list('wre',e),['Wrexham']);assert.strictEqual(O.spelling(e,'WREXHAM'),'Wrexham');});
test('listans stavning sparas, okända namn behålls',()=>{assert.strictEqual(O.spelling([],' psg '),'PSG');assert.strictEqual(O.spelling([],'bayern munchen'),'Bayern München');assert.strictEqual(O.spelling([],'  AC  Test '),'AC Test');assert.strictEqual(O.spelling([],''),'');});
test('inget förslag för tomt, okänt eller färdigskrivet namn',()=>{for(const q of [' ','xyz','Juventus'])assert.deepStrictEqual(list(q),[]);});
test('klarar tom statistik',()=>{assert.deepStrictEqual(list('juv',undefined),['Juventus']);assert.deepStrictEqual(list('juv',[{}]),['Juventus']);});
test('högst sex förslag åt gången',()=>{for(const q of 'abcdefghijklmnopqrstuvwxyzåäö')assert.ok(list(q).length<=6);assert.strictEqual(list('s').length,6);});
const m=(phase,opponent,finished=true)=>({phase,opponent,finished});
const back=(type,phase,...matches)=>O.returnOpponent([],{type,matches},phase);
test('dubbelmöte: förra laget föreslås i Champions League',()=>{
 assert.strictEqual(back('Champions League','Kvartsfinal',m('Kvartsfinal','manchester united')),'Manchester United');
 assert.deepStrictEqual([...O.suggest([],'','Roma')],['Roma']);
 assert.strictEqual(O.suggest([],'r','Roma')[0],'Roma');
});
test('inget returmöte i VM, gruppspel, final, ny fas eller efter två matcher',()=>{
 assert.strictEqual(back('VM','Kvartsfinal',m('Kvartsfinal','Brasilien')),'');
 assert.strictEqual(back('Champions League','Gruppspel',m('Gruppspel','Roma')),'');
 assert.strictEqual(back('Champions League','Final',m('Final','Roma')),'');
 assert.strictEqual(back('Champions League','Semifinal',m('Kvartsfinal','Roma')),'');
 assert.strictEqual(back('Champions League','Kvartsfinal',m('Kvartsfinal','PSG'),m('Kvartsfinal','psg')),'');
 assert.strictEqual(back('Champions League','Kvartsfinal'),'');
});
test('smeknamn hamnar efter lag som själva börjar på bokstaven',()=>assert.ok(!list('s').includes('Tottenham')&&list('spurs').includes('Tottenham')));
test('vårt eget handskrivna lag föreslås nästa gång, men inte från gamla turneringar',()=>{
 const own=(team,date)=>[{date,tournaments:[{team,matches:[]}]}];
 assert.deepStrictEqual(list('wre',own('Wrexham','2026-12-26')),['Wrexham']);
 assert.deepStrictEqual(list('wre',own('Wrexham','2026-12-18')),[]);
});
test('VM föreslår bara landslag, Champions League bara klubblag',()=>{
 const N=new Set(ctx.window.BB_NATIONAL_TEAMS),names=(q,type,e=[])=>[...O.suggest(e,q,'',type)];
 for(const q of 'abcdefghijklmnopqrstuvwxyzåäö'){
  assert.ok(names(q,'VM').every(n=>N.has(n)),q);assert.ok(names(q,'Champions League').every(n=>!N.has(n)),q);
 }
 assert.deepStrictEqual(names('sver','VM'),['Sverige']);assert.deepStrictEqual(names('sver','Champions League'),[]);
 assert.deepStrictEqual(names('juv','VM'),[]);assert.deepStrictEqual(names('juv','Champions League'),['Juventus']);
});
test('handskrivet lag följer turneringen det skrevs in i',()=>{
 const e=[{tournaments:[{type:'VM',team:'Sverige',matches:[{opponent:'Wakanda',date:NEW}]}]}];
 assert.deepStrictEqual([...O.suggest(e,'waka','','VM')],['Wakanda']);assert.deepStrictEqual([...O.suggest(e,'waka','','Champions League')],[]);
});
const next=(type,...phases)=>O.nextPhase({type,matches:phases.map(p=>m(p,''))});
test('VM: nästa fas fylls i efter varje slutspelsmatch',()=>{
 const steps=['Sextondelsfinal','Åttondelsfinal','Kvartsfinal','Semifinal','Final'];
 for(let i=0;i<4;i++)assert.strictEqual(next('VM','Gruppspel',...steps.slice(0,i+1)),steps[i+1]);
});
test('Champions League: samma fas till returen, sedan nästa, och finalen är en match',()=>{
 assert.strictEqual(next('Champions League','Gruppspel','Kvartsfinal'),'Kvartsfinal');
 assert.strictEqual(next('Champions League','Gruppspel','Kvartsfinal','Kvartsfinal'),'Semifinal');
 assert.strictEqual(next('Champions League','Kvartsfinal','Kvartsfinal','Semifinal'),'Semifinal');
 assert.strictEqual(next('Champions League','Semifinal','Semifinal'),'Final');
});
test('ny turnering och gruppspel ger Gruppspel, Annat räknas inte',()=>{
 for(const t of ['VM','Champions League']){assert.strictEqual(next(t),'Gruppspel');assert.strictEqual(next(t,'Gruppspel','Gruppspel'),'Gruppspel');assert.strictEqual(next(t,'Final'),'Final');}
 assert.strictEqual(next('VM','Kvartsfinal','Annat'),'Semifinal');
 assert.strictEqual(O.nextPhase(null),'Gruppspel');
});
test('Dundee FC och Dundee United är två lag, och "Dundee" sparas som Dundee FC',()=>{
 assert.deepStrictEqual(list('dund').filter(n=>n.startsWith('Dundee')),['Dundee FC','Dundee United']);
 assert.strictEqual(O.spelling([],'dundee'),'Dundee FC');assert.strictEqual(O.spelling([],'Dundee United'),'Dundee United');
 assert.strictEqual(O.spelling([],'Paris Saint-Germain'),'PSG');
});

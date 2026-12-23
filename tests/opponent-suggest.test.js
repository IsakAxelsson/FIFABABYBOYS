// Kontrollerar namnförslagen för motståndarlag.
const test=require('node:test');const assert=require('node:assert');
const fs=require('fs');const vm=require('vm');const path=require('path');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','opponent-suggest.js'),'utf8'),ctx);
const O=ctx.window.BB_OPPONENTS;
const ev=(...names)=>[{tournaments:[{matches:names.map(opponent=>({opponent}))}]}];
const saved=ev('Man City','Manchester city','manchester united','Manchester United','manchester united','Psg','PSG','Barcelona ','Barcelona (andra halvlek)','bayern munchen','Röda stjärnan','',undefined);
const list=(text,e=saved)=>[...O.suggest(e,text)];
test('"man" ger alla lag som börjar så, vanligast först',()=>assert.deepStrictEqual(list('man'),['Manchester United','Man City','Manchester City']));
test('senare ord och accenter fungerar',()=>{assert.deepStrictEqual(list('unit'),['Manchester United']);assert.deepStrictEqual(list('MÜN'),['Bayern Munchen']);assert.deepStrictEqual(list('roda'),['Röda Stjärnan']);});
test('samma lag visas en gång',()=>{assert.deepStrictEqual(list('ps'),['PSG']);assert.deepStrictEqual(list('bar'),['Barcelona']);});
test('inget förslag för tomt, okänt eller färdigskrivet namn',()=>{assert.deepStrictEqual(list(' '),[]);assert.deepStrictEqual(list('xyz'),[]);assert.deepStrictEqual(list('PSG'),[]);});
test('ett nytt lag föreslås nästa gång',()=>assert.deepStrictEqual(list('mal',ev('Malmö FF')),['Malmö FF']));
test('känt lag får rätt stavning, nytt lag behålls som det skrevs',()=>{assert.strictEqual(O.spelling(saved,' psg '),'PSG');assert.strictEqual(O.spelling(saved,'  AC Milan '),'AC Milan');assert.strictEqual(O.spelling(saved,''),'');});
test('klarar tom statistik',()=>{assert.deepStrictEqual(list('a',undefined),[]);assert.deepStrictEqual(list('a',[{}]),[]);});

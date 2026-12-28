'use strict';
// Glenn och Niklas ska inte upprepa sig under kvällen (Marlin 2026-12-28).
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const Module=require('module'),load=Module._load;Module._load=(r,...a)=>r==='@anthropic-ai/sdk'?class{}:load(r,...a);
const {readSaid,saveSaid,saidText}=require('../api/ai-scene.js');Module._load=load;
test('sparar de 30 senaste, glömmer gårdagen och skickar med dem',async()=>{
 let row='[]';const now=Date.now();
 const read=async()=>[{content:row}],write=async(_,o)=>{const b=JSON.parse(o.body);assert.equal(b.key,'commentary_said');row=b.content;};
 row=JSON.stringify([{at:now-20*3600*1000,who:'glenn',text:'i går'}]);
 for(let i=0;i<35;i++)await saveSaid(await readSaid(read),[{who:'holmgren',text:'Replik '+i}],write,now);
 const said=await readSaid(read);
 assert.equal(said.length,30);assert.equal(said.at(-1).text,'Replik 34');
 assert.match(saidText(said),/Pixel-Holmgren: Replik 34$/);assert.equal(saidText([]),'');
});
test('om databasen krånglar används minnet i servern, och inget kastas',async()=>{
 await saveSaid([],[{who:'glenn',text:'Kvar'}],async()=>{throw Error('nere');});
 assert.deepEqual((await readSaid(async()=>{throw Error('nere');})).map(x=>x.text),['Kvar']);
});
test('inget Jösses i färdiga repliker',()=>{for(const f of ['commentator-bank-claude.js','commentator-bank.js'])assert.doesNotMatch(fs.readFileSync(f,'utf8'),/jösses/i);});

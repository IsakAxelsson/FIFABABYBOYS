'use strict';
const test=require('node:test'),assert=require('node:assert');
global.window={};require('../commentator-bank.js');const B=window.BB_BANK;
const all=[];(function walk(x){if(Array.isArray(x))all.push(...x);else Object.values(x).forEach(walk)})(B);
test('minst 500 unika och korta repliker',()=>{
 console.log('repliker:',all.length);
 assert.ok(all.length>=500,String(all.length));assert.deepEqual(all.filter((x,i)=>all.indexOf(x)!==i),[]);
 assert.deepEqual(all.filter(x=>x.length>90),[]);
});
test('bara kända platshållare',()=>assert.deepEqual(all.filter(x=>/\{(?!n\}|matchN\})/.test(x)),[]));
test('dialoger har två delar',()=>assert.ok(B.dialog.every(x=>x.split(' | ').length===2)));
test('inga verkliga karriärer',()=>assert.ok(!all.some(x=>/Atalanta|Benfica|Bergamo|Strömberg|Premier League/.test(x))));
// Claudes nyaste omgång (commentator-bank-claude.js)
require('../commentator-bank-claude.js');const C=window.BB_CLAUDE_LINES;
const nya=[];(function walk(x){if(Array.isArray(x))nya.push(...x);else if(x&&typeof x==='object')Object.values(x).forEach(walk)})({s:C.sets,p:C.players,d:C.dialog,w:C.welcome});
test('nya repliker: unika, lagom korta, bara kända platshållare',()=>{
 console.log('nya repliker:',nya.length);
 assert.deepEqual(nya.filter((x,i)=>nya.indexOf(x)!==i||all.includes(x)),[]);
 assert.deepEqual(nya.filter(x=>x.length>150),[]);
 assert.deepEqual(nya.filter(x=>/\{(?!n\}|matchN\})/.test(x)),[]);
 for(const [k,v] of Object.entries(C.sets)){assert.ok(B[k],k);for(const w of ['H','G']){assert.ok(v[w].length>=4,k+w);
  if(['newEvening','newTournament','newMatch','finishMatch','winTournament','loseTournament'].includes(k))assert.deepEqual(v[w].filter(x=>x.includes('{')),[]);
  if(k!=='goalRush')assert.deepEqual(v[w].filter(x=>x.includes('{matchN}')),[]);}}
 for(const p of Object.values(C.players))for(const k of ['goal','assist'])assert.ok(p[k].H.length&&p[k].G.length);
 assert.ok(C.dialog.every(x=>x.split(' | ').length===2));assert.ok(C.welcome.every(x=>/^(HOLMGREN|GLENN): /.test(x)&&!x.includes('{')));
});
test('nya repliker: inga verkliga karriärer och ingen ställning',()=>assert.deepEqual(nya.filter(x=>/Atalanta|Benfica|Bergamo|Strömberg|Premier League|\d\s*[–-]\s*\d|kvitter|underläge/i.test(x)),[]));

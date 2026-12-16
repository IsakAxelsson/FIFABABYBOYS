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

const test=require('node:test'),assert=require('node:assert/strict');
require('../kopior.js');
const {label,due}=globalThis.BB_KOPIOR,now=new Date(2026,11,25,17).getTime(),D=864e5;
const at=(...a)=>new Date(...a).toISOString();
test('kvällskopian får spelkvällens datum, även när den avslutas efter midnatt',()=>{
 assert.deepEqual(label({kind:'kvall',evening_date:'2026-12-18',created_at:at(2026,11,19,0,40),matches:104},now),{title:'18 december, 104\u00a0matcher',note:'Spelkväll. Sparad 19 december kl. 00:40.'});
 assert.match(label({kind:'kvall',evening_date:'2025-12-18',created_at:at(2025,11,18,23),matches:1},now).title,/2025, 1\smatch$/);
});
test('kopior före återställning och borttagning går att skilja åt',()=>{
 const a=label({kind:'fore_aterstallning',created_at:at(2026,11,25,17,5),matches:9},now),b=label({kind:'fore_borttagning',created_at:at(2026,11,25,17,5),matches:9},now);
 assert.equal(a.title,'25 december kl. 17:05, 9\u00a0matcher');assert.match(a.note,/före en återställning/);assert.match(b.note,/togs bort/);
});
test('påminnelsen kommer en gång i månaden och går att skjuta upp en vecka',()=>{
 assert.equal(due(0,0,now),true);assert.equal(due(now-29*D,0,now),false);assert.equal(due(now-31*D,0,now),true);
 assert.equal(due(now-31*D,now-6*D,now),false);assert.equal(due(now-31*D,now-8*D,now),true);
});

'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
let muted=false,made=[];
globalThis.bbVoicesMuted=()=>muted;
globalThis.Audio=class{constructor(src){this.src=src;this.volume=1;this.plays=0;this.paused=true;made.push(this);}play(){this.plays++;this.paused=false;return Promise.resolve();}pause(){this.paused=true;}};
require('../introlatar.js');
const I=globalThis.BB_INTRO,tick=ms=>new Promise(r=>setTimeout(r,ms));
test('bara studion och podden har låt, och filerna finns',()=>{
 for(const t of ['interview','press','gala','meeting','constructor'])assert.equal(I.play(t),false);
 for(const f of ['studio','podd'])assert.ok(fs.statSync(__dirname+'/../ljud/intro-'+f+'.mp3').size>50000);
});
test('spelas en gång, sänks när någon pratar och stoppas med rätt scen',async()=>{
 made=[];let talk=false;assert.ok(I.play('studio',{talking:()=>talk}));const a=made[0];assert.equal(a.plays,1);assert.equal(a.volume,.8);
 talk=true;await tick(900);assert.ok(a.volume<.3);assert.equal(a.plays,1);
 I.stop('podcast');assert.equal(I.playing(),'studio');I.stop('studio');assert.equal(I.playing(),null);assert.ok(a.paused);
});
test('väntar ut annat, och megafonen tystar',async()=>{
 made=[];let busy=true;I.play('podcast',{wait:()=>busy});await tick(250);assert.equal(made[0].plays,0);
 busy=false;await tick(250);assert.equal(made[0].plays,1);
 muted=true;await tick(250);assert.equal(I.playing(),null);assert.ok(made[0].paused);assert.equal(I.play('studio'),false);muted=false;
});

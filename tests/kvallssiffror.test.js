'use strict';
// Glenn och Niklas ska få rätt siffror för både matchen och kvällen, även när totalen är dold på skärmen (Marlin 2026-12-28).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),src=read('ai-scenes.js');
const between=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
function facts(e,m,ev,hidden=true){
 const box={window:{},HIST:[],state:{hidden,evenings:[e],titles:{}},activeE:()=>e,activeM:()=>m,titleFacts:()=>'Titlar: kapten, assisterande, materialare.',BB_SLUTSPEL:{tieText:()=>''}};
 box.window=box;vm.createContext(box);vm.runInContext(read('ai-lines.js'),box);
 vm.runInContext("const L=window.BB_AI_LINES,N=['Isak','Jonatan','August'];\n"+between('const allMatches=','// Marlin 2026-12-27: varje scen')+between('const fmtS=','function makeInterview')+between('function commentFacts','async function liveComment')+';out=commentFacts',box);
 return box.out(ev);
}
const match=(s,finished=true,i=0)=>({id:'m'+i,s,phase:'Gruppspel',opponent:'Motståndare med långt namn '+i,finished,oppGoals:finished?1:null,goalLog:[0,1,2,0,1,2],assistLog:[1,2,0,1,2,0]});
// Kvällen när felet hördes: Jonatan hade två assist i matchen men tre på kvällen.
const live=match([[2,0,0],[0,2,0],[1,0,0]],false,9);
const night=ms=>({id:'e',date:'2026-12-28',tournaments:[{type:'Champions League',team:'Celtic',matches:ms}]});
const goal={kind:'goal',player:0,assister:1};
test('kvällens och matchens siffror står var för sig, dold total eller inte',()=>{
 const e=night([match([[0,2,0],[0,0,0],[2,0,0]],true,1),match([[0,0,0],[2,1,0],[1,0,0]],true,2),live]);
 const out=facts(e,live,goal);
 assert.match(out,/JONATAN: i den här matchen 0 mål, 2 assist\. I kväll \(alla matcher\) 2 mål, 3 assist\./);
 assert.match(out,/ISAK: i den här matchen 2 mål, 0 assist\. I kväll \(alla matcher\) 2 mål, 2 assist\./);
 assert.equal(facts(e,live,goal,false),out);
 assert.doesNotMatch(facts(e,live,{kind:'goal',player:2,assister:null}),/JONATAN:/);
});
test('kvällens total ryms även sent på en lång kväll',()=>{
 const out=facts(night([...Array.from({length:17},(_,i)=>match([[2,1,0],[2,2,0],[2,3,0]],true,i)),live]),live,goal);
 assert.ok(out.length>3000,'testet ska vara längre än den gamla gränsen');
 assert.ok(out.indexOf('Karriären totalt')<3000&&out.indexOf('Kvällen hittills')<1500);
 assert.match(out,/JONATAN: .*I kväll \(alla matcher\) 34 mål, 36 assist/);
});

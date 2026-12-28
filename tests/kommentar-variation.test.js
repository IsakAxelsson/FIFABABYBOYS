'use strict';
// Marlin 2026-12-28: mindre statistik och befordran, mer göteborgshumor hos Glenn och Niklas.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {plan,underlag,regler,bryter}=require('../api/_kommentar.js');
const F=`HÄNDELSE: MÅL av Isak efter assist från Jonatan. Siffrorna nedan är redan uppdaterade med målet.
ISAK: i den här matchen 2 mål, 0 assist. I kväll (alla matcher) 14 mål, 13 assist.
JONATAN: i den här matchen 0 mål, 2 assist. I kväll (alla matcher) 9 mål, 25 assist.

Datum: 2026-12-28.

MATCHEN: Kvartsfinal mot Ukraina: pågår. Laget har gjort 2 mål hittills. Isak 2 mål.

Kvällen hittills: 14 spelade matcher. Assist (från→till): Jonatan→Isak 17

Matchtyp: Kvartsfinal mot Ukraina.
MILSTOLPAR (karriären): Isak, mål i karriären: 4 kvar till 700.

SLUTSPELET (VM: en enda match per omgång):
- Åttondelsfinal mot Ghana: 3–1

TITLAR JUST NU (registrerade): Jonatan – materialaren.

Karriären totalt (30 spelkvällar): Isak 696 mål

Turnering: VM.
- Match`;
const nej={siffra:false,befordran:false};
test('utan siffra skickas varken kvällens, karriärens eller turneringens siffror',()=>{
 const u=underlag(F,nej);
 assert.doesNotMatch(u,/kväll|karriär|700|696|SLUTSPELET|TITLAR|Turnering:/i);assert.match(u,/MÅL av Isak efter assist från Jonatan/);assert.match(u,/Matchtyp: Kvartsfinal mot Ukraina/);
 assert.equal(underlag(F,{siffra:true}),F);
});
test('siffra ungefär var sjätte replik och aldrig två i rad, befordran nästan aldrig, vinklarna växlar',()=>{
 const said=[];for(let i=0;i<4000;i++){const p=plan(said,F);if(said.length){assert.ok(!(p.siffra&&said.at(-1).siffra));assert.ok(!said.slice(-13).some(x=>x.vinkel===p.vinkel));}said.push(p);}
 const n=k=>said.filter(x=>x[k]).length/4000;
 assert.ok(n('siffra')>.12&&n('siffra')<.21,n('siffra'));assert.ok(n('befordran')<.04);assert.ok(n('gbg')>.38&&n('gbg')<.52);
});
test('en nådd milstolpe får alltid sägas, och hattrick får firas',()=>{
 assert.ok(plan([{siffra:1}],F.replace('4 kvar till 700.','nådde just 700 med det här målet'),()=>.99).siffra);
 const p=plan([],F.replace('ISAK: i den här matchen 2','ISAK: i den här matchen 3'),()=>.99);
 assert.ok(p.hattrick&&!p.siffra);assert.match(regler(p),/hattrick/);assert.equal(bryter('Tre mål av Isak!',p),null);
 assert.equal(plan([],F.replace('JONATAN: i den här matchen 0','JONATAN: i den här matchen 3')).hattrick,false);
});
test('kvällens tjatiga repliker stoppas, vanliga släpps igenom',()=>{
 for(const t of ['Sexton gånger i kväll har Jonatan hittat Isak.','Materialaren med sin tjugofemte assist i kväll!','Andra målet i matchen för Jonatan!','Isak hittar honom för trettonde gången i kväll','Elfte bollen till honom'])assert.equal(bryter(t,nej),'siffra',t);
 assert.equal(bryter('Nu ringer vi befordringsnämnden!',nej),'befordran');assert.equal(bryter('Vispgrädde på Västerbron!',{siffra:true,befordran:true}),'stockholm');
 for(const t of ['Vilket mål av Isak, som en spårvagn utan bromsar!','Än en gång är de två överens.','De andra två jublar så att måsarna lyfter.'])assert.equal(bryter(t,nej),null,t);
});

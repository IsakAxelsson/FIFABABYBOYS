'use strict';
// Karaktärerna får bara prata om nyheter som redan har visats (Marlin 2026-12-27).
const {test}=require('node:test'),assert=require('node:assert/strict');
const Module=require('module'),load=Module._load;Module._load=(r,...a)=>r==='@anthropic-ai/sdk'?class{}:load(r,...a);
const {shownNews,newsText}=require('../api/ai-scene.js');Module._load=load;
const now=Date.parse('2026-12-27T20:00:00Z'),ago=s=>new Date(now-s*1000).toISOString();
function fake(news,shown){
 return async path=>{
  const u=new URL('https://x'+path),q=u.searchParams;
  if(u.pathname.endsWith('_shown')){
   assert.equal(q.get('order'),'shown_at.desc');
   return shown.filter(s=>s.shown_at<q.get('shown_at').slice(3)).sort((a,b)=>b.shown_at.localeCompare(a.shown_at)).slice(0,+q.get('limit')).map(({news_id})=>({news_id}));
  }
  assert.equal(q.get('is_active'),'eq.true');
  const ids=q.get('id').slice(4,-1).split(',');
  return news.filter(n=>n.is_active&&ids.includes(n.id));
 };
}
const n=(id,is_active=true)=>({id,headline:'Rubrik '+id,article:'Text '+id,is_active});
test('bara visade nyheter, senast visade först, och inte den som precis lottats fram',async()=>{
 const news=[n('gammal'),n('hemlig'),n('visad'),n('nyss'),n('dold',false)];
 const shown=[{news_id:'gammal',shown_at:ago(9000)},{news_id:'visad',shown_at:ago(600)},{news_id:'nyss',shown_at:ago(5)},{news_id:'dold',shown_at:ago(700)}];
 assert.deepEqual((await shownNews(fake(news,shown),now)).map(x=>x.id),['visad','gammal']);
});
test('högst tolv, och inga alls när inget har visats',async()=>{
 const news=Array.from({length:20},(_,i)=>n('n'+i));
 assert.equal((await shownNews(fake(news,news.map((x,i)=>({news_id:x.id,shown_at:ago(1000+i)}))),now)).length,12);
 assert.deepEqual(await shownNews(fake(news,[]),now),[]);
});
test('hela texten följer med rubriken',()=>{
 const article='a'.repeat(249)+'b';
 assert.equal(newsText([{headline:'H',article},{headline:'Utan text',article:''}]),'- H: '+article+'\n- Utan text');
 assert.equal(newsText([]),'(inga)');
});

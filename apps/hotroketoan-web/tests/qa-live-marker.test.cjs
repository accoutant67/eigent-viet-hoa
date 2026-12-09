'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {ORIGIN,markers,verifyLiveMarker,checkLiveRoute}=require('../scripts/qa-live-marker.cjs');
const run=(route,html,actualUrl=ORIGIN+route,status=200)=>verifyLiveMarker({route,actualUrl,status,html});
const root='<main aria-label="Home"><h1 id="home-title">Skill Kế Toán</h1></main>';
test('concrete root id and all 14 production identities',()=>{
 assert.equal(Object.keys(markers).length,14);
 assert.equal(run('/',root).ok,true);
 assert.equal(run('/','<main data-id="home-title">Home</main>').code,'missing-id');
 assert.equal(run('/','<main title=\'id="home-title"\'>Home</main>').code,'missing-id');
 assert.equal(run('/','<!-- <main id="home-title">fake</main> -->').code,'missing-id');
 for(const [r,m] of Object.entries(markers)){
  if(!m.script)continue;
  assert.equal(run(r,"<script defer src='"+m.script+"?v=release-1'></script>").ok,true,r);
  assert.equal(run(r,root).code,'missing-script',r);
 }
 assert.equal(run('/htkk','<script src="htkk.js"></script>').ok,true);
});
test('redirects and candidate or fallback aliases do not pass for a feature',()=>{
 assert.equal(run('/vat','<script src="/vat.js"></script>',ORIGIN+'/').code,'unexpected-actual-path');
 assert.equal(run('/vat','<script src="/vat.js"></script>',ORIGIN+'/invoice').code,'unexpected-actual-path');
 assert.equal(run('/vat','<script src="/vat.js"></script>','https://example.invalid/vat').code,'unexpected-actual-path');
 assert.equal(run('/inventory','<script src="/inventory-ui.js"></script>').code,'route-not-released');
 assert.equal(run('/vat','<script src="/vat.js"></script>',ORIGIN+'/vat?v=1',503).code,'http-status');
});
test('only real executable same-origin script tags count',()=>{
 for(const h of [
  '<a href="/vat.js">reference only</a>',
  '<script data-src="/vat.js"></script>',
  '<script data-x=\'src="/vat.js"\'></script>',
  '<script src="/not-vat.js"></script>',
  '<script src="https://example.invalid/vat.js"></script>',
  '<script src="/allowed.js" src="/vat.js"></script>',
  '<script type="application/json" src="/vat.js"></script>',
  '<!-- <script src="/vat.js"></script> -->',
  '<script>const h=\'<script src="/vat.js">\';</script>',
  '<template><script src="/vat.js"></script></template>',
  '<textarea><script src="/vat.js"></script></textarea>'
 ])assert.equal(run('/vat',h).code,'missing-script',h);
 assert.equal(run('/vat','<SCRIPT SRC="/vat.js?flag=1>0"></SCRIPT>').ok,true);
});
test('mocked response normalizes result without treating a fetch failure as pass',async()=>{
 const fetcher=async u=>({url:String(u),status:200,text:async()=>'<script src="/invoice-ui.js?v=x"></script>'});
 assert.equal((await checkLiveRoute('/invoice',{fetcher})).ok,true);
 assert.equal((await checkLiveRoute('/vat',{fetcher})).code,'missing-script');
 assert.equal((await checkLiveRoute('/inventory',{fetcher})).code,'route-not-released');
 assert.equal((await checkLiveRoute('/invoice',{fetcher:async()=>{throw Error('offline');}})).advisory,true);
});

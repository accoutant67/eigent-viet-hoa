'use strict';
const assert=require('node:assert/strict'), test=require('node:test'), fs=require('node:fs'), path=require('node:path');
const frames=require('../dist/verified-accounting-frames.js');
const root=path.join(__dirname,'../dist');
const ready={workflow:'to-khai',authority:'HTKK',form:'01/GTGT',regime:'TT80',nativeVersion:'2.8.3',periodKind:'quarter',period:'2025-Q1',filing:'initial',format:'xlsx'};
test('all 38 catalog identities classified exactly once; declaration gate is not a coverage claim',()=>{
 const code=fs.readFileSync(path.join(root,'workflow-registry.js'),'utf8');
 const rows=JSON.parse(code.match(/const records=(\[[^\n]+\]);/)[1]);
 assert.equal(rows.length,38);
 assert.deepEqual(Object.keys(frames.workflows).sort(),rows.map(x=>x.id).sort());
 assert.equal(frames.workflows['ngan-hang'],'review');assert.equal(frames.workflows['bctc'],'official');
 assert.equal(frames.workflows['van-ban'],'documents');
});
test('only exact Q1 initial Excel is attachable; report is not approved for filing',()=>{
 const rec=frames.find(ready);
 assert.equal(rec.nativeCode,'842');assert.equal(rec.canSubmit,false);
 assert.ok(fs.statSync(path.join(root,rec.asset)).size>0);
 for (const [key,value] of Object.entries({workflow:'quyet-toan',authority:'VNPT',form:'05/QTT-TNCN',regime:'TT89',nativeVersion:'3.0.9',periodKind:'month',period:'2025-03',filing:'amended',format:'xml'})){
  assert.equal(frames.find({...ready,[key]:value}),null,key);
  const absent={...ready};delete absent[key];assert.equal(frames.find(absent),null,key);
 }
 assert.equal(frames.find(Object.create(ready)),null);
});
test('stop before GET for unsupported forms and reject 404',async()=>{
 let calls=0;
 const fetcher=async(url,options)=>{calls++;assert.match(url,/^\/htkk-templates\//);assert.deepEqual(options,{credentials:'omit',redirect:'error'});return {ok:false};};
 await assert.rejects(frames.load({...ready,format:'xml'},fetcher),/Chưa xác minh/);
 assert.equal(calls,0);
 await assert.rejects(frames.load(ready,fetcher),/Chưa xuất/);
 assert.equal(calls,1);
});

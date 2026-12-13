const {resolve}=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const I=require(process.env.INVOICE_CORE?resolve(process.env.INVOICE_CORE):'../dist/invoice-core.js');
const row=(model,total='550000',no='000007',series='C25TAA')=>({
 source:'synthetic.xml',line:1,ngay:'2025-11-10',so:no,ky_hieu:series,mau_so:model,mst_ban:'0123456789',
 mst_mua:'0987654321',tien_te:'VND',tien_hang:total,tien_thue:'0',tong:total
});
const review=rows=>I.analyze(rows,'2025-11','0987654321');
for(const ordered of [[row('1'),row('2','750000')],[row('2','750000'),row('1')]]){
 test('same seller, series and number are separate only when both supported XML model values are distinct',()=>{
  const out=review(ordered), ready=out.filter(x=>!x.flags.length);
  assert.equal(ready.reduce((s,x)=>s+Number(x.tong),0),1300000);
  const table=I.exportRows(out), c=table[0].indexOf('mau_so');
  assert.ok(c>=0); assert.deepEqual(table.slice(1).map(r=>r[c]),ordered.map(r=>r.mau_so));
 });
}
test('duplicates within same model hold both lines, preserving leading-zero variant as duplicate',()=>{
 const out=review([row('1'),row('1','550000','7','c25taa'),row('2','750000')]);
 assert.deepEqual(out.map(r=>r.flags.map(f=>f.code)),[['TRUNG'],['TRUNG'],[]]);
});
test('unknown and unsupported models leave the collision in review, not silently dropped',()=>{
 for(const ambiguous of ['',undefined,'9','01']){
  const out=review([row('1'),row('2','750000'),row(ambiguous,'200000')]);
  assert.equal(out.length,3);
  assert.ok(out.every(r=>r.flags.some(f=>f.code==='TRUNG'&&f.info.includes('chưa xác minh mẫu số'))));
 }
});

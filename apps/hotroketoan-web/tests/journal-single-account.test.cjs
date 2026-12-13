const {resolve}=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const J=require(process.env.JOURNAL_CORE?resolve(process.env.JOURNAL_CORE):'../dist/journal-engine.js');
const base=['156','156.01','156.02','331','642'].map((tai_khoan,i)=>({tai_khoan,du_no_dau:'0',du_co_dau:'0',line:i+2}));
const r=(line,chung_tu,dong,tai_khoan,ben,so_tien)=>({line,ngay:'2026-11-09',chung_tu,dong,tai_khoan,ben,so_tien});
const normal=[r(2,'CT-0007','1','156','NO','500000'),r(3,'CT-0007','2','642','NO','300000'),r(4,'CT-0007','3','331','CO','800000')];
const same=[r(5,'CT-0008','1','156','NO','200000'),r(6,'CT-0008','2','156','NO','300000'),r(7,'CT-0008','3','156','CO','500000')];
for(const rows of [[...normal,...same],[...normal,...same.slice().reverse()]]){
 test('same account on both sides lacks evidence for a distinct counterpart',()=>{
  const x=J.review(rows,base,'2026-11',true);
  assert.equal(x.out,false);assert.equal(x.accepted,3);assert.deepEqual(x.totals.slice(3,5),[800000n,800000n]);
  assert.match(x.issues[0].reason,/một tài khoản 156/);
  for(const d of [5,6,7])assert.ok(x.issues[0].reason.includes(String(d)));
  assert.throws(()=>J.resultRows(x),/xử lý lỗi/);
 });
}
test('different explicit detail accounts under same prefix remain distinct',()=>{
 const rows=[r(5,'CT-0008','1','156.01','NO','500000'),r(6,'CT-0008','2','156.02','CO','500000')];
 const x=J.review([...normal,...rows],base,'2026-11',true);
 assert.equal(x.out,true);assert.equal(x.accepted,5);assert.deepEqual(x.totals.slice(3,5),[1300000n,1300000n]);
});

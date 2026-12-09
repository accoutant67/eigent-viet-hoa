const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const test=require('node:test');
const B=require(process.env.BANK_CORE?resolve(process.env.BANK_CORE):'../dist/bank-engine.js');
const read=(titles,source,side,money='270000')=>B.parse([...titles.map(x=>[x]),B.headers,[side==='bank'?'0007':'HD07','CK-0007',money]],null,source,side);
test('explicit different workbook labels block same-reference same-sum match',()=>{
 const r=B.reconcile(read(['Sao kê dòng thu','Kỳ: 2025-03'],'Sao kê','bank'),read(['Kỳ: 2025-04'],'Hóa đơn','invoice'));
 assert.equal(r.ok,false);
 assert.equal(r.errors.length,1);
 assert.match(r.errors[0].reason,/2025-03 tại dòng Excel 2.*2025-04 tại dòng Excel 1/);
 assert.throws(()=>B.report(r),/lỗi/);
});
test('conflicting explicit periods inside one source cannot be inferred',()=>{
 assert.throws(()=>read(['Kỳ: 2025-Q1','Kỳ: 2025-04'],'Sao kê','bank'),/mâu thuẫn.*2025-Q1 \(dòng 1\).*2025-04 \(dòng 2\)/);
});
test('legacy absent or handwritten labels are not guessed; matching normalized quarters remain valid',()=>{
 for(const [a,b] of [[[],[]],[['Kỳ: 2025-03'],['Kỳ tháng 4/2025']],[['Kỳ: 2025-q1'],['Kỳ: 2025-Q1']]]){
  const r=B.reconcile(read(a,'Sao kê','bank'),read(b,'Hóa đơn','invoice'));
  assert.equal(r.ok,true);assert.equal(r.totals.exact,270000n);
 }
});
test('scope check preserves partial receipt one-dong difference',()=>{
 const r=B.reconcile(read(['Kỳ: 2025-03'],'Sao kê','bank','269999'),read(['Kỳ: 2025-03'],'Hóa đơn','invoice'));
 assert.equal(r.ok,true);assert.equal(r.counts.partial,1);assert.equal(r.totals.exact,0n);
});

test('invalid structured months and quarters cannot silently lose their declared scope',()=>{
 for(const label of ['Kỳ: 2026-00','Kỳ: 2026-13','Kỳ: 2026-Q0','Kỳ: 2026-q5','Kỳ: 2026-9'])
  assert.throws(()=>read(['Sao kê','',label],'Sao kê','bank'),/dòng Excel 3: kỳ .* không hợp lệ/);
});

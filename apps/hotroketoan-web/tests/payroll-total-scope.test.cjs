const {resolve}=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require(process.env.PAYROLL_CORE?resolve(process.env.PAYROLL_CORE):'../dist/payroll-reconcile.js');
const period='2026-11';
const r=(employeeId, vals)=>({
 employeeId, period,
 ...Object.fromEntries(['basePay','benefits','insurance','withholdingTax','otherWithholdings','declaredNet'].map((k,i)=>[k,String(vals[i])]))
});
const first=[10000000,350000,950000,125000,5000,9270000];
const second=[8000000,0,800000,0,10000,7190000];
const subtotal=first.map((v,i)=>v+second[i]);
for(const totalLabel of ['TỔNG:','Total','Subtotal','Cộng:','Tổng cộng']){
 test('subtotal '+totalLabel+' is not a third employee',()=>{
  const x=P.reconcile([r('0007',first),r('TOTAL-001',second),r(totalLabel,subtotal)],{period});
  assert.deepEqual(x.counts,{input:3,matched:2,mismatch:0,invalid:1});
  assert.equal(x.totals.computedNet,'16460000');
  assert.deepEqual(x.rows.map(y=>y.employeeId),['0007','TOTAL-001']);
  assert.equal(x.invalid[0].rowNumber,3);
  assert.match(x.invalid[0].issues[0],/dòng tổng/);
 });
}

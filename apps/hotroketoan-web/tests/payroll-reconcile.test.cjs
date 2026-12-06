'use strict';
const {test}=require('node:test'), a=require('node:assert/strict');
const {reconcile}=require('../dist/payroll-reconcile.js');
const period='2026-11';
const row=(employeeId, attrs={})=>({employeeId,period,basePay:'10000001',benefits:'350001',insurance:'950000',
 withholdingTax:'125000',otherWithholdings:'5000',declaredNet:'9270002',...attrs});
test('separate confirmed benefits, insurance, tax and other withholdings exactly',()=>{
 const r=reconcile([row('001')],{period});
 a.equal(r.ok,true); a.equal(r.scope,'all');
 a.deepEqual(r.counts,{input:1,matched:1,mismatch:0,invalid:0});
 a.deepEqual(r.totals,{basePay:'10000001',benefits:'350001',insurance:'950000',withholdingTax:'125000',
  otherWithholdings:'5000',declaredNet:'9270002',gross:'10350002',deductions:'1080000',computedNet:'9270002',difference:'0'});
 a.equal(r.rows[0].employeeId,'001');
});
test('opposite differences do not reconcile just because total difference is zero',()=>{
 const r=reconcile([row('001',{declaredNet:'9270003'}),row('1',{declaredNet:'9270001'})],{period});
 a.equal(r.ok,false); a.equal(r.scope,'all');
 a.equal(r.totals.difference,'0'); a.equal(r.counts.mismatch,2);
 a.deepEqual(r.rows.map(x=>[x.employeeId,x.difference]),[['001','1'],['1','-1']]);
});
test('reject required blank, formatted, fractional and unsafe numeric inputs instead of treating as zero',()=>{
 const r=reconcile([row('001',{benefits:''}),row('002',{insurance:'1,000'}),row('003',{withholdingTax:'0.25'}),
  row('004',{basePay:Number.MAX_SAFE_INTEGER+1}),row(5),row('006',{benefits:0,declaredNet:'8920001'})],{period});
 a.deepEqual(r.counts,{input:6,matched:1,mismatch:0,invalid:5});
 a.equal(r.scope,'partial'); a.equal(r.totals.computedNet,'8920001');
 a.deepEqual(r.invalid.map(x=>x.rowNumber),[1,2,3,4,5]);
 a.match(r.invalid[0].issues[0],/ghi 0/);
});
test('do not double count duplicates or include invalid/out-of-period rows',()=>{
 const r=reconcile([row('001'),row('001'),row('002',{period:'2026-10'}),
  row('003',{period:'2026-13'}),row('004',{insurance:'12000000'})],{period});
 a.equal(r.ok,false); a.equal(r.totals,null);
 a.deepEqual(r.counts,{input:5,matched:0,mismatch:0,invalid:5});
 a.match(r.invalid[1].issues[0],/1, 2/);
 a.match(r.invalid[2].issues[0],/không khớp/);
 a.match(r.invalid[4].issues[0],/vượt/);
 a.throws(()=>reconcile([row('001')],{period:'2026-00'}),/kỳ lương/);
});
test('sums beyond floating-point precision without rounding or coerced values',()=>{
 const large={basePay:'9007199254740993',benefits:'0',insurance:'0',withholdingTax:'0',otherWithholdings:'0',declaredNet:'9007199254740993'};
 const r=reconcile([row('001',large),row('002',large)],{period});
 a.equal(r.ok,true); a.equal(r.totals.computedNet,'18014398509481986');
 a.doesNotThrow(()=>JSON.stringify(r));
});

require('node:test')('Canonical Unicode duplicates block both payroll rows, without changing IDs or equivalent-looking codes',()=>{
 const assert=require('node:assert/strict'),{reconcile}=require('../dist/payroll-reconcile.js');
 const nfC='NV-H\u00d2A-001',nfD='NV-HO\u0300A-001',period='2026-11';
 const r=(employeeId,basePay='10000000',insurance='1000000',declaredNet='9000000')=>({employeeId,period,basePay,insurance,declaredNet,benefits:'0',withholdingTax:'0',otherWithholdings:'0'});
 const good=r('NV-002','4000000','0','4000000');
 const q=reconcile([r(nfC),r(nfD),good],{period});
 assert.deepEqual(q.counts,{input:3,matched:1,mismatch:0,invalid:2});
 assert.equal(q.totals.computedNet,'4000000');
 assert.deepEqual(q.invalid.map(x=>[x.rowNumber,x.employeeId]),[[1,nfC],[2,nfD]]);
 assert.equal(reconcile([r(nfC),good],{period}).totals.computedNet,'13000000');
 const control=reconcile(['001','1','NV-A','NV-a','ＮＶ-A'].map(x=>r(x)),{period});
 assert.equal(control.counts.matched,5);
});

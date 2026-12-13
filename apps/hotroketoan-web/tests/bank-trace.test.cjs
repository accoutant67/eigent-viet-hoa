'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const B=require('../dist/bank-engine');
const input=(records,side)=>B.parse([B.headers,...records],null,side==='bank'?'Sao kê':'Hóa đơn',side);
const rec=B.reconcile(input([['0001',' cK  0001 ','700000'],['0002','','5000']],'bank'),input([['INV1','CK 0001','700000']],'invoice'));
const sources=()=>({
 SAO_KE:{file:'sao-ke.xlsx',sheet:'Tiền vào',references:new Map([[2,{address:'B2',value:' cK  0001 '}],[3,{address:'B3',value:''}]])},
 HOA_DON:{file:'cong-no.xlsx',sheet:'Công nợ',references:new Map([[2,{address:'B2',value:'CK 0001'}]])}
});
test('Trace one row per imported source line; raw reference retains whitespace and zeroes',()=>{
 const [_,...rows]=B.traceReport(rec,sources());
 a.deepEqual(rows,[[1,'SAO_KE','sao-ke.xlsx','Tiền vào',2,'B2',' cK  0001 ','CK 0001'],
  [1,'HOA_DON','cong-no.xlsx','Công nợ',2,'B2','CK 0001','CK 0001'],
  [2,'SAO_KE','sao-ke.xlsx','Tiền vào',3,'B3','','']]);
 a.deepEqual(rec.totals,{bank:705000n,invoices:700000n,exact:700000n});
});
test('Reject missing native evidence or different source reference without producing a report',()=>{
 const missing=sources();missing.SAO_KE.references.delete(3);
 a.throws(()=>B.traceReport(rec,missing),/ô Excel gốc/);
 const stale=sources();stale.SAO_KE.references.set(2,{address:'B2',value:'CK 001'});
 a.throws(()=>B.traceReport(rec,stale),/ô Excel gốc/);
 const bad=B.reconcile(input([['0001',' cK  0001 ','0']],'bank'),input([['INV1','CK 0001','700000']],'invoice'));
 a.throws(()=>B.traceReport(bad,sources()),/dòng nguồn lỗi/);
});

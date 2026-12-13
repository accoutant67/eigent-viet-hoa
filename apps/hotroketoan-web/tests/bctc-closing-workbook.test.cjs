'use strict';
const t=require('node:test'),a=require('node:assert/strict'),W=require('../dist/bctc-closing-workbook'),C=require('../dist/bctc-closing-check');
const keys=['b02','postings','balance'];
const fixture=()=>keys.map(k=>W.toRecords(W.demo()[k]));
t('XLSX adapter keeps scope and source identity and exports only when matched',()=>{
 const data=fixture(), input=W.toInput(...data,true),o=C.verify(input);
 a.equal(o.difference,0n);a.equal(o.posted,1020n);
 a.deepEqual(Object.keys(W.report(input,o,true)),['Doi chieu','Dong ket chuyen']);
 data[2][0].ref=data[0][0].ref;
 const bad=C.verify(W.toInput(...data,true));a.equal(bad.issues[0].code,'SOURCE_NOT_INDEPENDENT');
 a.throws(()=>W.report(input,bad,true),/khớp/);
});
t('Reject mixed scope, missing approvals or implicit no-transfer claims',()=>{
 let q=fixture();q[1][1].scope='Khác';a.throws(()=>W.toInput(...q,true),/phạm vi/);
 q=fixture();a.throws(()=>W.toInput(...q,false),/xác nhận/);
 q[1]=[];a.throws(()=>W.toInput(...q,true),/nhật ký/);
});
t('Only an explicit empty register matches a genuine zero; reject stale cells',()=>{
 const q=fixture(),r=q[1][0];q[0][0].profit_after_tax='0';
 q[1]=[{...r,kind:'NONE',id:'',date:'',debit:'',credit:'',amount:''}];
 a.equal(C.verify(W.toInput(...q,true)).ok,true);
 q[1][0].amount='1';a.throws(()=>W.toInput(...q,true),/POSTED/);
});

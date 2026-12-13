'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {verify}=require('../dist/tndn-2025-prepay-check');
function spec(date='2026-01-30'){
 const profile={approved:true,entityRef:'DEMO',obligationRef:'CIT-2025',taxYear:2025,start:'2025-01-01',end:'2025-12-31',currency:'VND',asOf:'2026-02-03',standardDueDateConfirmed:true};
 const payment=(id,amount,effectiveDate)=>({id,amount,effectiveDate,obligationRef:profile.obligationRef,taxYear:2025,status:'credited',paymentEvidenceRef:id+'-RECEIPT'});
 return {profile,assessment:{...profile,ref:'TAX-REVIEW',finalTax:'100000000'},treasury:{...profile,ref:'PAID-RECORD',complete:true,rows:[
  payment('Q1','20000000','2025-04-28'),payment('Q2','20000000','2025-07-29'),payment('Q3','20000000','2025-10-30'),payment('Q4','20000000',date)
 ]}};
}
test('FY2025 payments effective on cutoff reach the 80% target, separate from final balance',()=>{
 const r=verify(spec());a.equal(r.ok,true);
 a.deepEqual([r.cutoff,r.timely,r.after,r.threshold,r.cutoffShortfall,r.annualRemaining],['2026-01-30',80000000n,0n,80000000n,0n,20000000n]);
});
test('payment instruction made January 30 does not count if effective February 2',()=>{
 const x=spec('2026-02-02');x.treasury.rows[3].instructionDate='2026-01-30';
 const r=verify(x);a.equal(r.ok,true);
 a.deepEqual([r.timely,r.after,r.cutoffShortfall,r.annualRemaining],[60000000n,20000000n,20000000n,20000000n]);
});
test('pending or rejected rows are not eligible payments',()=>{
 const x=spec();x.treasury.rows[3].status='pending';delete x.treasury.rows[3].effectiveDate;
 let r=verify(x);a.equal(r.ok,true);a.deepEqual([r.pending,r.rejected,r.cutoffShortfall,r.annualRemaining],[1,0,20000000n,40000000n]);
 x.treasury.rows[3].status='rejected';r=verify(x);a.deepEqual([r.pending,r.rejected,r.cutoffShortfall],[0,1,20000000n]);
});
test('empty expressly complete zero coverage differs from missing evidence and minimum whole VND',()=>{
 const x=spec();x.assessment.finalTax='101';x.treasury.rows=[];
 const r=verify(x);a.equal(r.threshold,81n);a.equal(r.cutoffShortfall,81n);
 x.treasury.complete=false;a.equal(verify(x).errors[0].code,'EVIDENCE');
});
test('unmatched scope, nonstandard calendar, duplicate and missing date block',()=>{
 for(const [mutate,code] of [[x=>x.profile.standardDueDateConfirmed=false,'SCOPE'],[x=>x.treasury.ref='TAX-REVIEW','EVIDENCE'],[x=>x.treasury.rows[0].taxYear=2024,'PAYMENT'],[x=>x.treasury.rows.push(x.treasury.rows[0]),'PAYMENT'],[x=>delete x.treasury.rows[0].effectiveDate,'PAYMENT_DATE'],[x=>x.treasury.rows[0].effectiveDate='2026-02-04','PAYMENT_DATE'],[x=>x.treasury.rows[1].paymentEvidenceRef=x.treasury.rows[0].paymentEvidenceRef,'DUPLICATE_EVIDENCE']]){
  const x=spec();mutate(x);const r=verify(x);a.equal(r.ok,false);a.equal(r.errors[0].code,code);a.equal(r.annualRemaining,undefined);
 }
});

module.exports={spec};

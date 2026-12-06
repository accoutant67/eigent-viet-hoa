'use strict';
const {test}=require('node:test'),A=require('node:assert/strict');
const {verify}=require('../dist/tt133-b03-interest-cash-check'),X=require('../dist/xlsx-workflow');
const XLSX=require('../dist/mst-vendor/xlsx.full.min');
const fs=require('node:fs');
const amt=n=>String(n*1000000);
const p={approved:true,entityRef:'DEMO',start:'2025-01-01',end:'2025-12-31',currency:'VND',form:'B03-DNN-TT133-DIRECT'};
function fixture(){
 // Independent vouchers and approved allocation: 12m settlement = 7m operating + 5m investing.
 // Another 3m interest paid entirely operating. Accrued but unpaid 4m never enters the bank evidence.
 const row=(id,paid)=>({id,paid:amt(paid),date:'2025-12-19',account:'112',direction:'OUT',kind:'INTEREST_ONLY'});
 const a=row('PMT-1',12),b=row('PMT-2',3);
 const e=(r,op,cap)=>({id:r.id,paid:r.paid,bankDate:r.date,account:r.account,loanRef:'LOAN-1',
   interestReceiptRef:'BANK-FEE-'+r.id,allocationEvidenceRef:'REVIEW-'+r.id,basisEffective:'2025-12-01',
   projectRef:cap?'CIP-1':null,eligibleCapitalizationReviewed:!!cap,expensedPaid:amt(op),capitalizedPaid:amt(cap)});
 const v=(r,op,cap)=>({id:r.id,date:r.date,account:r.account,paidOperating04:amt(op),paidInvesting21:amt(cap)});
 return {profile:{...p},bank:{...p,ref:'BANK',rows:[a,b]},proof:{...p,ref:'INTEREST',reviewedCashInterestOnly:true,rows:[e(a,7,5),e(b,3,0)]},allocation:{...p,ref:'B03-CONTROL',rows:[v(a,7,5),v(b,3,0)]}};
}
test('matches 15m actual mixed outflow without reporting accrual, and emits two signed review components',()=>{
 const v=verify(fixture());
 A.equal(v.ok,true);A.equal(v.scope,'LOAN-INTEREST-SUBSET-ONLY');A.equal(v.statutoryReady,false);
 A.deepEqual(v.components,{'04':-10000000n,'21':-5000000n});
 if(process.env.QA_INTEREST_XLSX){
  const rows=[['Mã','Lãi đã trả theo phần đã rà (VND)','Phạm vi'],
   ['04',v.components['04'],'Phần tiền lãi; không phải toàn chỉ tiêu'],
   ['21',v.components['21'],'Phần tiền lãi; không phải toàn chỉ tiêu']];
  fs.writeFileSync(process.env.QA_INTEREST_XLSX,XLSX.write(X.workbook({"B03 lai vay":rows},XLSX),{type:"buffer",bookType:"xlsx"}));
 }
});
test('same total with wrong buckets or one-line offset goes to review',()=>{
 for(const [op,cap] of [[12,0],[0,12],[5,7]]){
  const x=fixture();Object.assign(x.allocation.rows[0],{paidOperating04:amt(op),paidInvesting21:amt(cap)});
  A.deepEqual(verify(x),{ok:false,errors:[{code:'ALLOCATION',ref:'PMT-1'}]});
 }
});
test('reject combined principal, accrued totals, future evidence, repeated IDs and missing splits',()=>{
 for(const [mutate,code] of [
  [x=>x.bank.rows[0].kind='PRINCIPAL_AND_INTEREST','BANK'],
  [x=>x.proof.rows[0].capitalizedPaid=amt(9),'PROOF'],
  [x=>x.proof.rows[0].basisEffective='2025-12-20','PROOF'],
  [x=>x.proof.rows[0].eligibleCapitalizationReviewed=false,'PROOF'],
  [x=>x.proof.rows[0].allocationEvidenceRef=x.proof.rows[0].interestReceiptRef,'PROOF'],
  [x=>x.proof.ref=x.bank.ref,'SOURCE'],
  [x=>x.allocation.rows.push(x.allocation.rows[0]),'ALLOCATION'],
  [x=>x.allocation.rows.pop(),'MISSING_ALLOCATION'],
  [x=>x.proof.rows.pop(),'MISSING_PROOF'],
  [x=>delete x.proof.rows[1].capitalizedPaid,'PROOF'],
  [x=>x.proof.currency='USD','SOURCE']
 ]) { const x=fixture();mutate(x); A.equal(verify(x).errors[0]?.code,code); }
});

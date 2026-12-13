'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {verify}=require('../dist/tt133-b01b-customer-advance-check');
const p={approved:true,entityRef:'DEMO',start:'2025-01-01',end:'2025-12-31',currency:'VND',form:'B01B-DNN-TT133',goingConcern:true,cycleMonths:9};
// Frozen independent QA fixture: advances, upcoming delivery, no relationship to debit customers.
const m=n=>String(n*1000000), at1='2024-12-31',at2='2025-12-31';
const listed=[['OPEN-S',2,'2025-12-31'],['OPEN-L',10,'2026-01-01'],['CLOSE-S',6,'2026-12-31'],['CLOSE-L',4,'2027-01-01']];
function input(){
 const s=(i,at)=>({at,completeGrossCustomerAdvances:true,grossCustomerAdvances:m(i?10:12),rows:listed.slice(i,i+2).map(([id,v])=>({id,customer:'C-'+id,account:'131',balanceSide:'C',kind:'CUSTOMER_ADVANCE',outstanding:m(v)}))});
 const c=(i,at)=>({at,completeAsOfSnapshot:true,rows:listed.slice(i,i+2).map(([id,,deliveryDue])=>({id,customer:'C-'+id,kind:'GOODS_OR_SERVICES_PENDING',effectiveAt:at,verifiedAt:at,deliveryDue,evidenceRef:'DOC-'+id}))});
 return {profile:{...p},ledger:{...p,ref:'GL-C',snapshots:[s(0,at1),s(2,at2)]},
 commitments:{...p,ref:'DELIVERY-HISTORY',snapshots:[c(0,at1),c(2,at2)]},report:{...p,ref:'B01B',snapshots:[
 {at:at1,indicators:{'412':m(2),'422':m(10)}},{at:at2,indicators:{'412':m(6),'422':m(4)}}]}};
}
test('balances before and after 12-month boundary agree with independent fixture',()=>{
 a.deepEqual(verify(input()),{ok:true,errors:[],amounts:{[at1]:{'412':2000000n,'422':10000000n},[at2]:{'412':6000000n,'422':4000000n}}});
});
test('independent credit check rejects equal-total swaps',()=>{
 const x=input();
 for(const [s,l] of [[4,6],[10,0],[2,8]]){
   const bad={'412':m(s),'422':m(l)};
   x.report.snapshots[1].indicators=bad;
   a.deepEqual(verify(x).errors,[{code:'INDICATOR',at:at2,detail:'412'}]);
 }
});
test('excludes deferred revenue and rejects netting, wrong scope and post-date amendments',()=>{
 for(const [change,code] of [
  [x=>x.commitments.snapshots[0].rows[0].kind='DEFERRED_REVENUE','COMMITMENT'],
  [x=>x.ledger.snapshots[0].rows[0].account='3387','LEDGER'],
  [x=>x.commitments.snapshots[0].rows[0].effectiveAt='2025-01-01','COMMITMENT'],
  [x=>x.commitments.snapshots[1].rows[0].deliveryDue='2026-02-30','COMMITMENT'],
  [x=>x.ledger.snapshots[0].grossCustomerAdvances=m(31),'GROSS_ADVANCES'],
  [x=>x.commitments.entityRef='UNRELATED','SOURCE'],
  [x=>x.commitments.snapshots[0].rows[1].id='OPEN-S','COMMITMENT'],
  [x=>x.ledger.snapshots[0].rows[1].customer='WRONG','LEDGER'],
  [x=>x.report.ref=x.ledger.ref,'SOURCE'],
  [x=>x.profile.cycleMonths=18,'SCOPE'],
  [x=>x.commitments.snapshots[0].completeAsOfSnapshot=false,'SNAPSHOT'],
  [x=>x.report.snapshots[1].at=at1,'SNAPSHOT']
 ]) { const x=input();change(x);a.equal(verify(x).errors[0]?.code,code); }
});
test('explicit confirmed zero is distinguished from missing [422] or incomplete sources',()=>{
 const x=input();
 x.ledger.snapshots[1].rows.pop();x.commitments.snapshots[1].rows.pop();
 x.ledger.snapshots[1].grossCustomerAdvances=m(6);x.report.snapshots[1].indicators['422']='0';
 a.equal(verify(x).ok,true);
 delete x.report.snapshots[1].indicators['422'];
 a.deepEqual(verify(x).errors,[{code:'INDICATOR',at:at2,detail:'422'}]);
});

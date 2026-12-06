'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {verify}=require('../dist/tt133-b01b-ar-maturity-check');
const profile={approved:true,entityRef:'DEMO',start:'2025-01-01',end:'2025-12-31',form:'B01B-DNN-TT133',goingConcern:true,currency:'VND',cycleMonths:9};
const m=n=>String(n*1000000);
const at1='2024-12-31',at2='2025-12-31';
const refs=['INV-OLD/1','INV-TERM/2','INV-TERM/3'];
function input(){
 const ledgerRows=values=>values.map((n,i)=>({id:refs[i],customer:i===0?'OLD-CUSTOMER':'TERM-CUSTOMER',account:'131',balanceSide:'D',outstanding:m(n)}));
 const termsRows=at=>[
  {id:refs[0],customer:'OLD-CUSTOMER',due:'2025-11-30',verifiedEffective:'2024-12-01',evidenceRef:'C-OLD'},
  {id:refs[1],customer:'TERM-CUSTOMER',due:'2026-12-31',verifiedEffective:'2024-12-01',evidenceRef:'C-A'},
  ...(at===at2?[{id:refs[2],customer:'TERM-CUSTOMER',due:'2027-01-01',verifiedEffective:'2025-08-01',evidenceRef:'C-B'}]:[])
 ];
 return {profile:{...profile},
  ledger:{...profile,ref:'TB-AR',snapshots:[
   {at:at1,completeGrossDebit:true,grossDebit:m(43),rows:ledgerRows([15,28])},
   {at:at2,completeGrossDebit:true,grossDebit:m(48),rows:ledgerRows([8,20,20])}]},
  terms:{...profile,ref:'CREDIT-CONTRACTS',snapshots:[{at:at1,rows:termsRows(at1)},{at:at2,rows:termsRows(at2)}]},
  report:{...profile,ref:'REPORT',snapshots:[
   {at:at1,indicators:{'131':m(15),'211':m(28)}},{at:at2,indicators:{'131':m(28),'211':m(20)}}]}
 };
}
test('Remaining term uses each snapshot; exactly 12 months is short and same customer may have both buckets',()=>{
 const r=verify(input());a.equal(r.ok,true);
 a.deepEqual(r.amounts,{[at1]:{'131':15000000n,'211':28000000n},[at2]:{'131':28000000n,'211':20000000n}});
});
test('reject equal-sum reclassifying both terms or switching opening and closing breakdowns',()=>{
 for(const indicators of [{'131':m(48),'211':m(0)},{'131':m(20),'211':m(28)},{'131':m(8),'211':m(40)}]){
  const v=input();v.report.snapshots[1].indicators=indicators;const r=verify(v);a.equal(r.ok,false);a.equal(r.errors[0].code,'INDICATOR');
 }
});
test('blocks current terms applied retroactively, same source, net balances and unknown scope',()=>{
 for(const [mutate,code] of [
  [x=>x.terms.snapshots[0].rows[1].verifiedEffective='2025-01-01','TERM'],
  [x=>x.terms.ref=x.ledger.ref,'SOURCE'],
  [x=>x.ledger.snapshots[0].rows[0].balanceSide='C','LEDGER'],
  [x=>x.ledger.snapshots[0].grossDebit=m(40),'LEDGER_TOTAL'],
  [x=>x.profile.cycleMonths=18,'SCOPE'],
  [x=>delete x.report.snapshots[1].indicators['211'],'INDICATOR']
 ]){const x=input();mutate(x);const r=verify(x);a.equal(r.ok,false);a.equal(r.errors[0].code,code);}
});
module.exports={input};

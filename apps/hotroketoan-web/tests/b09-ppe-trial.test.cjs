'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const P=require('../dist/b09-ppe-trial.js'), S=require('../dist/annual-book-sample.js'), A=require('../dist/annual-book.js');
const X=require('../dist/xlsx-workflow.js'), XL=require('../dist/mst-vendor/xlsx.full.min.js');
// Manual independent fixture, not derived from AnnualBook or CĐKT formulas.
function make(){
 const book=A.build(S.input());
 const scope={entityRef:'DEMO-COMPANY',policyRef:'TT133-SYNTHETIC',start:'2025-01-01',end:'2025-12-31',
  currency:'VND',reporting:'annual-separate',goingConcern:true};
 const register={scope:{...scope},approved:true,ref:'DEMO-TSCD-REGISTER',lines:Object.fromEntries(
  [['openingCost',800000000,'DEMO-OPEN-COST'],['capitalised',300000000,'CT12-REVIEW-NET-VAT'],
   ['disposedCost',0,'DEMO-NO-DISPOSAL-CHECK'],['closingCost',1100000000,'DEMO-CLOSE-COST'],
   ['openingDep',200000000,'DEMO-OPEN-DEP'],['depreciated',100000000,'CT13-REVIEW-DEP'],
   ['disposedDep',0,'DEMO-NO-DISPOSAL-CHECK'],['closingDep',300000000,'DEMO-CLOSE-DEP']]
  .map(([k,amount,ref])=>[k,{amount,ref}]))};
 const balance={scope:{...scope},approved:true,ref:'DEMO-REOPENED-CDKT',lines:{
  '221':{opening:600000000,closing:800000000},'222':{opening:800000000,closing:1100000000},
  '223':{opening:-200000000,closing:-300000000}}};
 return {book,register,balance};
}
test('three-source synthetic PPE schedule round trips real XLSX with signed B01 tie and evidence',()=>{
 const bytes=XL.write(X.workbook(P.review(make()),XL),{type:'buffer',bookType:'xlsx'});
 const w=XL.read(bytes,{type:'buffer'}), s=w.Sheets['Doi chieu TSCD'], b=w.Sheets['Cau noi CDKT'];
 a.equal(s.E2.v,1100000000);a.equal(s.E3.v,300000000);a.equal(s.E4.v,800000000);
 a.equal(s.D2.v,0);a.equal(s.D2.t,'n');a.equal(s.C4.v,'');
 a.equal(b.C3.v,-300000000);a.equal(b.C3.t,'n');a.equal(w.Sheets['Dau vet'].C3.v,'CT12-REVIEW-NET-VAT');
 if(process.env.SKILL_TEST_PPE_OUTPUT)require('node:fs').writeFileSync(process.env.SKILL_TEST_PPE_OUTPUT,bytes);
});
test('B01 same net cannot hide one dong gross/contra errors',()=>{
 const x=make();x.balance.lines['222'].closing++;x.balance.lines['223'].closing--;
 a.equal(x.balance.lines['222'].closing+x.balance.lines['223'].closing,800000000);
 a.throws(()=>P.review(x),/CĐKT \[222\]/);
 const y=make();y.balance.lines['223'].closing=300000000;
 a.throws(()=>P.review(y),/CĐKT \[223\]/);
});
test('identical opening and closing cannot hide inflated movements',()=>{
 const x=make();
 x.register.lines.capitalised.amount++;x.register.lines.disposedCost.amount++;
 a.throws(()=>P.review(x),/Sổ tài khoản 2111 lệch/);
 const y=make();
 // Close unchanged; no disposal claim. Contra opening and depreciation movement shift in opposite directions.
 y.register.lines.openingDep.amount--;y.register.lines.depreciated.amount++;
 a.throws(()=>P.review(y),/Sổ tài khoản 2141 lệch c/);
});
test('must have independent reviewed sources and matched scenario',()=>{
 for(const [prop,val] of Object.entries({entityRef:'DEMO-OTHER',start:'2025-04-01',currency:'triệu đồng',
   policyRef:'TT99',reporting:'consolidated',goingConcern:false})){
  const x=make();x.register.scope[prop]=val;
  a.throws(()=>P.review(x),/Không khớp/);
 }
 const x=make();x.register.ref=x.book.scope.journalRef;
 a.throws(()=>P.review(x),/tham chiếu độc lập/);
 const y=make();y.balance.approved=false;
 a.throws(()=>P.review(y),/đã xác nhận/);
});
test('blank is never zero, B03 total payment is not acquisition cost',()=>{
 const x=make();x.register.lines.disposedCost.amount='';
 a.throws(()=>P.review(x),/disposedCost/);
 const y=make();delete y.register.lines.disposedDep.ref;
 a.throws(()=>P.review(y),/disposedDep/);
 const z=make();z.register.lines.capitalised.amount=330000000;z.register.lines.closingCost.amount=1130000000;
 a.throws(()=>P.review(z),/2111 lệch d/);
});

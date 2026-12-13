'use strict';
const {test}=require('node:test'), a=require('node:assert/strict');
const X=require('../dist/mst-vendor/xlsx.full.min.js');
const {reconcile}=require('../dist/cashflow-reconcile.js');
const FEE='30000', AMOUNT='40000000', DATE='2025-11-21';
const span={start:'2025-01-01',end:'2025-12-31'};
const scope={...span,approved:true,currency:'VND',cashScopeRef:'SYNTH-CASH-01'};
const fieldNames=['id','category','direction','amount','date','cashAccount','evidenceRef','approved','transferId','transferGroup'];
const raw=(id,category,direction,amount,cashAccount,extra={})=>({id,category,direction,amount,cashAccount,date:DATE,evidenceRef:'V-'+id,approved:true,...extra});
const posted=[
 raw('A-OUT','internal','out',AMOUNT,'112-A',{transferId:'P1'}),
 raw('A-IN','internal','in',AMOUNT,'112-B',{transferId:'P1'}),
 raw('B-OUT','internal','out',AMOUNT,'112-C',{transferId:'P2'}),
 raw('B-IN','internal','in',AMOUNT,'112-D',{transferId:'P2'}),
 raw('FEE','operating','out',FEE,'112-A'),
];
// Independent bank instruction references are not the ledger's pair IDs.
const checked=[
 raw('B-IN','internal','in',AMOUNT,'112-D',{transferGroup:'BANK-INSTRUCTION-88'}),
 raw('A-OUT','internal','out',AMOUNT,'112-A',{transferGroup:'BANK-INSTRUCTION-73'}),
 raw('FEE','operating','out',FEE,'112-A'),
 raw('B-OUT','internal','out',AMOUNT,'112-C',{transferGroup:'BANK-INSTRUCTION-88'}),
 raw('A-IN','internal','in',AMOUNT,'112-B',{transferGroup:'BANK-INSTRUCTION-73'}),
];
function roundtrip(rows){
 const wb=X.utils.book_new();
 X.utils.book_append_sheet(wb,X.utils.json_to_sheet(rows,{header:[...fieldNames]}),'DuLieu');
 return X.utils.sheet_to_json(X.read(X.write(wb,{type:'buffer',bookType:'xlsx'}),{type:'buffer'}).Sheets.DuLieu);
}
const base=()=>({period:span,sourceRef:'JOURNAL',cashScopeRef:scope.cashScopeRef,complete:true,rows:roundtrip(posted),
 b01:{...scope,sourceRef:'FINANCIAL-STATEMENT',opening:'200000000',closing:'199970000'},
 register:{...scope,sourceRef:'BANK-STATEMENTS',categoriesReviewed:true,classificationRef:'CLASS-REVIEW',
 transferPairsReviewed:true,transferProofRef:'PAIR-ORDERS',rows:roundtrip(checked)}});
const has=(q,code)=>a.ok(q.errors.some(x=>x.code===code),JSON.stringify(q.errors));

test('Independent pairing survives two actual XLSX round trips, excludes 4 legs but not the bank fee',()=>{
 const x=base(),r=reconcile(x);
 a.ok(r.ok);a.equal(r.transferPairsVerified,true);a.equal(r.excluded.internal,4);
 a.deepEqual(r.totals.operating,{in:0n,out:30000n,net:-30000n});a.equal(r.calculatedClosing,199970000n);
 const wb=X.utils.book_new();
 X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['Chỉ tiêu soát xét','VND'],['Kinh doanh',Number(r.totals.operating.net)],
 ['Đầu kỳ',Number(r.opening)],['Cuối kỳ',Number(r.calculatedClosing)]]),'SoatXet');
 const again=X.read(X.write(wb,{bookType:'xlsx',type:'buffer'}),{type:'buffer'}).Sheets.SoatXet;
 a.deepEqual([again.B2.t,again.B2.v,again.B4.t,again.B4.v],['n',-30000,'n',199970000]);
});
test('Same-day equal amounts match both bank legs individually but mismatched pairing is refused',()=>{
 const x=base();
 x.rows.find(x=>x.id==='A-IN').transferId='P2';
 x.rows.find(x=>x.id==='B-IN').transferId='P1';
 const q=reconcile(x);
 a.equal(q.ok,false);a.equal(q.difference,0n);a.equal(q.transferPairsVerified,false);
 a.equal(q.errors.filter(e=>e.code==='TRANSFER_PROOF_MISMATCH').length,2);
});
test('A forged balance instead of two same-day evidenced legs is refused',()=>{
 const x=base();
 for(const list of [x.rows,x.register.rows])list.find(x=>x.id==='A-IN').date='2025-11-22';
 has(reconcile(x),'TRANSFER_PROOF_SCOPE');
});
test('One transfer-group not assigned leaves the independent control incomplete',()=>{
 const x=base();delete x.register.rows.find(x=>x.id==='A-OUT').transferGroup;
 const q=reconcile(x);has(q,'TRANSFER_PROOF_MISSING');a.equal(q.transferPairsVerified,false);
});
test('Bank fee cannot be covered by an internal transfer group and must remain in cash flow',()=>{
 const x=base();x.register.rows.find(x=>x.id==='FEE').transferGroup='BANK-INSTRUCTION-73';
 has(reconcile(x),'TRANSFER_PROOF_EXTRA');
});
test('Independent proof must have a distinct reference and confirmed classification',()=>{
 for(const field of ['sourceRef','classificationRef']){
  const x=base();x.register.transferProofRef=x.register[field].toLowerCase();
  has(reconcile(x),'TRANSFER_PROOF_SOURCE');
 }
 const y=base();delete y.register.categoriesReviewed;
 has(reconcile(y),'TRANSFER_PROOF_SOURCE');
});
test('Legacy register can still reconcile amounts and categories but cannot claim paired-proof status',()=>{
 const x=base();delete x.register.transferPairsReviewed;delete x.register.transferProofRef;
 for(const row of x.register.rows)delete row.transferGroup;
 const q=reconcile(x);a.ok(q.ok);a.equal(q.registerVerified,true);a.equal(q.transferPairsVerified,false);
});

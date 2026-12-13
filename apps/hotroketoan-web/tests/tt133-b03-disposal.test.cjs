'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs');
const B=require('../dist/annual-book'),S=require('../dist/annual-book-sample'),X=require('../dist/xlsx-workflow'),L=require('../dist/mst-vendor/xlsx.full.min.js');
// Independent scenario: signed cash gross 90m less paid 6m; the same disposal's accrual gain is 30m.
const amt=n=>String(n*1000000), m=n=>BigInt(n)*1000000n;
function fixture(received=90){
 const p={...S.input().profile,entityRef:'DEMO-DISPOSAL',journalRef:'LEDGER'};
 const scope={entityRef:p.entityRef,start:p.start,end:p.end,currency:p.currency,approved:true};
 const accounts=S.input().accounts.map(x=>({...x,debit:'0',credit:'0'}));
 for(const [id,side,n] of [['112','debit',300],['2111','debit',200],['2141','credit',120],['131','debit',50],['4111','credit',430]])
  accounts.find(a=>a.id===id)[side]=amt(n);
 for(const [id,kind] of [['711','otherIncome'],['811','otherCost'],['1388','receivable'],['3388','otherLiability']])
  accounts.push({id,kind,debit:'0',credit:'0'});
 const Lg=(account,side,n)=>({account,side,amount:amt(n)});
 const v=(id,phase,flow,cashCode,...legs)=>({id,date:'2025-12-30',phase,flow,cashCode,legs});
 const journal=[
  v('CUSTOMER','regular','operating','01',Lg('112','D',50),Lg('131','C',50)),
  v('SALE','regular',null,null,Lg('1388','D',120),Lg('711','C',120)),
  v('ASSET','regular',null,null,Lg('2141','D',120),Lg('811','D',80),Lg('2111','C',200)),
  v('FEES','regular',null,null,Lg('811','D',10),Lg('3388','C',10)),
  ...(received?[v('DEP','regular','investing','22',Lg('112','D',received),Lg('1388','C',received))]:[]),
  v('FEE-PAID','regular','investing','22',Lg('112','C',6),Lg('3388','D',6)),
  v('KC1','closing',null,null,Lg('711','D',120),Lg('911','C',120)),
  v('KC2','closing',null,null,Lg('911','D',90),Lg('811','C',90)),
  v('KC3','closing',null,null,Lg('911','D',30),Lg('4212','C',30))
 ];
 const bank=(id,side,n,cashCode)=>({id,date:'2025-12-30',account:'112',side,amount:amt(n),cashCode});
 const rows=[bank('CUSTOMER/1','D',50,'01'),...(received?[bank('DEP/1','D',received,'22')]:[]),bank('FEE-PAID/1','C',6,'22')];
 const proof=[...(received?[{id:'DEP/1',date:'2025-12-30',account:'112',kind:'receipt',amount:amt(received),evidenceRef:'PAID-RECEIPT'}]:[]),
 {id:'FEE-PAID/1',date:'2025-12-30',account:'112',kind:'paidCost',amount:amt(6),evidenceRef:'PAID-SUPPLIER'}];
 return {profile:p,accounts,journal,cashRegister:{...scope,ref:'BANK-STATEMENT',rows},disposalCash:{...scope,form:'B03-DNN-TT133-DIRECT',ref:'DISPOSAL-REVIEW',rows:proof}};
}
test('paid disposal costs offset actual proceeds, not net book value or accrual gain',()=>{
 const x=fixture(),r=B.build(x);assert.equal(r.ok,true,JSON.stringify(r.issues));
 assert.deepEqual([r.cash.indicators['22'],r.cash.operating,r.cash.investing,r.cash.move,r.cash.ending,r.income.pretax],[84,50,84,134,434,30].map(m));
 const w=L.write(X.workbook(S.workbook(x,r),L),{type:'buffer',bookType:'xlsx'});
 if(process.env.DISPOSAL_QA_XLSX)fs.writeFileSync(process.env.DISPOSAL_QA_XLSX,w);
 const book=L.read(w,{type:'buffer'}),rows=L.utils.sheet_to_json(book.Sheets['B03 soat xet'],{header:1});
 assert.ok(rows.some(r=>r[0]==='22'&&r[1]===84000000));
});
test('only paid costs with no cash receipt gives a negative [22], not zero or OPEX',()=>{
 const r=B.build(fixture(0));assert.equal(r.ok,true,JSON.stringify(r.issues));
 assert.deepEqual([r.cash.indicators['22'],r.cash.investing,r.cash.ending,r.income.pretax],[-6,-6,344,30].map(m));
});
test('mirrored classification changes still fail if net cash would stay the same',()=>{
 for(const [id,flow,code] of [['FEE-PAID','operating','02'],['DEP','investing','24']]){
  const x=fixture();
  Object.assign(x.journal.find(v=>v.id===id),{flow,cashCode:code});
  x.cashRegister.rows.find(v=>v.id===id+'/1').cashCode=code;
  const r=B.build(x);assert.equal(r.ok,false);assert.equal(r.issues[0].code,'DISPOSAL_CASH');assert.equal(r.issues[0].ref,id+'/1');
  assert.throws(()=>S.workbook(x,r));
 }
});
test('unreviewed, duplicate, altered, wrong source and wrong year evidence do not unlock [22]',()=>{
 for(const [change,code] of [
  [x=>delete x.disposalCash,'DISPOSAL_CASH'],
  [x=>x.disposalCash.rows.push({...x.disposalCash.rows[0]}),'DISPOSAL_PROOF'],
  [x=>x.disposalCash.rows[0].amount='30000000','DISPOSAL_CASH'],
  [x=>x.disposalCash.rows[0].date='2025-12-29','DISPOSAL_CASH'],
  [x=>x.disposalCash.ref=x.cashRegister.ref,'DISPOSAL_SCOPE'],
  [x=>x.disposalCash.start='2024-01-01','DISPOSAL_SCOPE'],
  [x=>x.disposalCash.rows.push({...x.disposalCash.rows[0],id:'MISSING/1'}),'DISPOSAL_CASH']
 ]){
  const x=fixture(); change(x); const r=B.build(x);
  assert.equal(r.ok,false);assert.equal(r.issues[0].code,code);
 }
});

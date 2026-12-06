'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const X=require('../dist/mst-vendor/xlsx.full.min.js');
const {verify}=require('../dist/tt133-b02-discount-check.js');
function data(){
 const entity='DEMO',period={start:'2025-01-01',end:'2025-12-31'};
 const common={...period,entity,reviewed:true,regime:'TT133-DNN',currency:'VND'};
 // Separate synthetic signed-purpose vouchers and accounting legs. Both discounts reduce the same receivable.
 const date='2025-12-20';
 return {period,entity,ledger:{...common,ref:'JOURNAL',basis:'POSTED_PRE_CLOSE',rows:[
  {id:'SALE',date,debit:'131',credit:'5111',amount:'12000000'},
  {id:'TRADE',date,debit:'5111',credit:'131',amount:'1000000'},
  {id:'EARLY',date,debit:'635',credit:'131',amount:'500000'}
 ]},vouchers:{...common,ref:'VOUCHERS',coverageConfirmed:true,rows:[
  {id:'SALE',date,purpose:'SALES',evidenceRef:'DELIVERY-1',amount:'12000000'},
  {id:'TRADE',date,purpose:'TRADE',evidenceRef:'TRADE-1',amount:'1000000'},
  {id:'EARLY',date,purpose:'EARLY',evidenceRef:'EARLY-1',amount:'500000'}
 ]},b02:{...common,ref:'DRAFT-REPORT',indicators:{'01':'12000000','02':'1000000','10':'11000000','22':'500000'}}};
}
test('Two directions of 511 stay separate after reopening real XLSX; early pay uses expense',()=>{
 const x=data();
 const b=X.utils.book_new();
 X.utils.book_append_sheet(b,X.utils.json_to_sheet(x.ledger.rows),'So chi tiet');
 X.utils.book_append_sheet(b,X.utils.json_to_sheet(x.vouchers.rows),'Chung tu gia');
 const parsed=X.read(X.write(b,{type:'buffer',bookType:'xlsx'}),{type:'buffer'});
 x.ledger.rows=X.utils.sheet_to_json(parsed.Sheets['So chi tiet'],{raw:true});
 x.vouchers.rows=X.utils.sheet_to_json(parsed.Sheets['Chung tu gia'],{raw:true});
 a.equal(parsed.Sheets['So chi tiet'].E2.t,'s');
 a.deepEqual(verify(x).verified,{'01':12000000n,'02':1000000n,'10':11000000n,'22':500000n});
});
test('Same [30]/[50] when 500k is moved, but independent evidence rejects it',()=>{
 const x=data();x.ledger.rows[2].debit='511';
 x.b02.indicators={'01':'12000000','02':'1500000','10':'10500000','22':'0'};
 a.equal(11000000-6000000-500000-1000000,10500000-6000000-1000000);
 a.deepEqual(verify(x).issues,[{code:'PURPOSE_ACCOUNT_MISMATCH',ref:'EARLY'}]);
});
test('Correct book but wrong report [02]/[10]/[22] blocks',()=>{
 const x=data();Object.assign(x.b02.indicators,{'02':'1500000','10':'10500000','22':'0'});
 a.deepEqual(verify(x).issues.map(r=>r.ref),['02','10','22']);
});
test('Matching account/date, unique separate evidence, raw integer inputs and coverage required',()=>{
 for(const edit of [
  x=>{x.vouchers.rows.pop();},x=>{x.ledger.rows.pop();},x=>{x.vouchers.rows[2].evidenceRef='TRADE-1';},
  x=>{x.ledger.rows[2].amount=500000;},x=>{x.ledger.rows[2].date='2025-12-21';},
  x=>{x.b02.ref='journal';},x=>{x.ledger.basis='POST_CLOSE';},x=>{x.vouchers.coverageConfirmed=false;},
  x=>{x.vouchers.rows[2].purpose='INDIRECT-TAX';},x=>{x.b02.indicators['22']='';}
 ]){const x=data();edit(x);a.equal(verify(x).ok,false);a.equal(verify(x).verified,undefined);}
});

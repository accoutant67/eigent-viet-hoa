'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const {verify}=require('../dist/cashflow-allocation-check.js');
function fixture(){
 const period={start:'2025-01-01',end:'2025-12-31'},cashScopeRef='VND-ONLY';
 const scope={...period,cashScopeRef,currency:'VND',approved:true};
 const details={date:'2025-12-15',direction:'out',account:'112'};
 // Independent remittance: 15m of 40m inventory invoice and 30m of 75m PPE invoice.
 const approved=[
  {...details,parentId:'PAY',id:'INV',amount:'15000000',category:'operating',indicator:'02',evidenceRef:'REMIT-1'},
  {...details,parentId:'PAY',id:'PPE',amount:'30000000',category:'investing',indicator:'21',evidenceRef:'REMIT-2'}
 ];
 return {period,cashScopeRef,bank:{...scope,sourceRef:'BANK',rows:[{...details,id:'PAY',amount:'45000000'}]},
 proof:{...scope,sourceRef:'REMIT',form:'B03-DNN-TT133-DIRECT',rows:approved},
 journal:{...scope,sourceRef:'JOURNAL',rows:approved.map(({evidenceRef,...r})=>r)}};
}
test('Correct partial supplier settlement ties both B03 indicators to one raw bank debit',()=>{
 const q=verify(fixture());assert.equal(q.ok,true);
 assert.deepEqual(q.verifiedOutflow,{'02':-15000000n,'21':-30000000n});
 assert.equal(100000000n+Object.values(q.verifiedOutflow).reduce((s,x)=>s+x,0n),55000000n);
});
test('Changing only [21] to [23] keeps group and total equal, but fails independent verification',()=>{
 const x=fixture();x.journal.rows[1].indicator='23';
 const q=verify(x);assert.equal(q.ok,false);assert.equal(q.verifiedOutflow,undefined);
 assert.equal(q.errors[0].code,'ALLOCATION_MISMATCH');
});
test('Both mirrors can agree while their combined amount misses the raw bank debit',()=>{
 const x=fixture();x.journal.rows[1].amount=x.proof.rows[1].amount='29000000';
 const q=verify(x);assert.equal(q.ok,false);assert.deepEqual(q.errors.map(e=>e.code),['BANK_SPLIT_TOTAL']);
});
test('Aggregate supplier code, orphan, same source, and duplicate allocation are not evidence',()=>{
 for(const [change,code] of [
  [x=>{x.journal.rows=[{...x.journal.rows[0],amount:'45000000'}];},'MISSING_ALLOCATION'],
  [x=>{x.journal.rows[0].parentId='NOT-IN-BANK';},'JOURNAL_ROW'],
  [x=>{x.proof.sourceRef='bank';},'SCOPE_OR_SOURCE'],
  [x=>{x.proof.rows.push({...x.proof.rows[0]});},'PROOF_ROW'],
  [x=>{x.journal.rows[1].date='2025-12-14';},'JOURNAL_ROW'],
  [x=>{x.journal.rows[1].direction='in';},'JOURNAL_ROW']
 ]){const x=fixture();change(x);const q=verify(x);assert.equal(q.ok,false);assert.ok(q.errors.some(e=>e.code===code));}
});

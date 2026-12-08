'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {compareQttTt80Khbs: compare} = require('./fixtures/qtt-tt80-khbs-compare.cjs');

function fixture() {
  const scope = {form:'05/QTT-TNCN', menuId:'B9', formCode:'953', formVersion:'2.9.3',
    periodKind:'Y', year:2025, taxpayerKey:'SYN-TAXPAYER-A'};
  const accepted = (sequence, suffix, field31) => ({scope:{...scope}, sequence, status:'accepted',
    transactionId:'SYN-RECEIPT-'+suffix, field31});
  return {synthetic:true, scope,
    original:accepted(0,'O','2800000'),
    history:[accepted(1,'S1','2900000')],
    proposal:{scope:{...scope}, sequence:2, status:'draft', originalTransactionId:'SYN-RECEIPT-O', field31:'2850000'}};
}
test('supplement #2 references original but computes minus 50,000 against accepted #1', () => {
  assert.deepEqual(compare(fixture()), {ok:true, canExport:false, comparisonOnly:true,
    header02:'SYN-RECEIPT-O', header04:2, compareTo:'SYN-RECEIPT-S1', field:'[31]',
    column4:'2900000', column5:'2850000', column6:'-50000', obligationStatus:'unverified'});
});
test('supplement #1 compares against original and permits explicit zero', () => {
  const x = fixture(); x.history=[]; x.original.field31='0'; x.proposal.sequence=1; x.proposal.field31='0';
  const r = compare(x);
  assert.equal(r.compareTo,'SYN-RECEIPT-O'); assert.equal(r.column6,'0'); assert.equal(r.canExport,false);
});
test('receipt confusion, missing sequence, duplicates and unaccepted evidence are rejected', () => {
  const cases = [
    ['ORIGINAL_REFERENCE', x=>x.proposal.originalTransactionId='SYN-RECEIPT-S1'],
    ['SEQUENCE', x=>x.history=[]],
    ['SEQUENCE', x=>{x.proposal.sequence=3; x.history[0].sequence=2; x.history.push({...x.history[0],sequence:2});}],
    ['RECEIPT', x=>x.history[0].transactionId=x.original.transactionId],
    ['NOT_ACCEPTED', x=>x.history[0].status='pending'],
    ['NOT_ACCEPTED', x=>x.history[0].status='rejected'],
    ['PROPOSAL_STATUS', x=>x.proposal.status='accepted'],
  ];
  for (const [code, mutate] of cases) {
    const x=fixture(); mutate(x); assert.deepEqual(compare(x),{ok:false,code,canExport:false});
  }
});
test('wrong year, taxpayer, form version, period and non-synthetic receipt are rejected', () => {
  const cases = [
    ['RECORD_SCOPE', x=>x.history[0].scope.year=2024],
    ['RECORD_SCOPE', x=>delete x.history[0]],
    ['RECORD_SCOPE', x=>x.proposal.scope.taxpayerKey='SYN-TAXPAYER-B'],
    ['RECORD_SCOPE', x=>x.original.scope.formCode='2075'],
    ['RECORD_SCOPE', x=>x.history[0].scope.periodKind='Q'],
    ['SYNTHETIC_SCOPE', x=>x.synthetic=false],
    ['RECEIPT', x=>x.original.transactionId='0123456789'],
  ];
  for (const [code, mutate] of cases) {
    const x=fixture(); mutate(x); assert.deepEqual(compare(x),{ok:false,code,canExport:false});
  }
});
test('integer VND strings only, exact beyond JS safe integers; latest sequence not array position', () => {
  for (const bad of ['',null,'-1','1.0','012','1e6',2850000,'1000000000000000000']) {
    const x=fixture(); x.proposal.field31=bad; assert.equal(compare(x).code,'FIELD31');
  }
  const x=fixture(); x.history.unshift({...x.history[0],sequence:2,
    transactionId:'SYN-RECEIPT-S2',field31:'123456789012345678'});
  x.proposal.sequence=3; x.proposal.field31='123456789012345679';
  assert.equal(compare(x).column6,'1');
  assert.equal(compare(x).compareTo,'SYN-RECEIPT-S2');
});

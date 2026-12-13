'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {header,amountColumns,fromRows,review,exportSummary,exportTrace}=require('../dist/tncn-core.js');

const baseline=['2025-01','000000000001','Người giả A','L01','10000000','200000','9800000'];
const other=['2025-02','000000000001','Người giả A','L02','11000000','45000','10955000'];

test('one native amount style error labels exact cell, holds whole row and keeps person conflict visible',()=>{
 for(const [i,col] of amountColumns.entries()){
  const rows=fromRows([header,baseline,other],'THU.xlsx');
  rows[1].nativeAmountDateCells={[col]:['E3','F3','G3'][i]};
  const r=review(rows,'2025');
  assert.deepEqual(r.summary,{taxable:10000000n,withheld:200000n,include:1});
  assert.equal(r.totals[0].hasHeld,1);
  assert.deepEqual(exportSummary(r)[1].slice(3,9),[10000000n,200000n,9800000n,1,1,1]);
  const trace=exportTrace(r)[2];
  assert.equal(trace[1],3);
  assert.equal(trace[9],'CAN_RA');
  assert.equal(trace[10],'SO');
  assert.match(trace[11],new RegExp('ô Excel '+['E3','F3','G3'][i]));
 }
});

test('ordinary integer values, including identical 45000, stay eligible without date metadata',()=>{
 const r=review(fromRows([header,baseline,other],'THU.xlsx'),'2025');
 assert.deepEqual(r.summary,{taxable:21000000n,withheld:245000n,include:2});
 assert.equal(r.exceptions,0);
});

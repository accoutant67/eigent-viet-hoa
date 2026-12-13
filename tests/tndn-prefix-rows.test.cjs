'use strict';
const assert=require('node:assert/strict');
const {test:f}=require('node:test');
const T=require('../dist/tndn-core.js'), K=T.keys;
const sample=require('./tndn-fixture.cjs');
f('pre-header source rows held at original Excel line without counting or hiding them',()=>{
 const extra=['2026-01-03','DT-EXTRA',K[0],'20000000','CT-EXTRA'];
 const prefix=[[],['Bảng nguồn năm 2026'],extra,T.header,...sample.slice(0,6)];
 const bad=T.review(T.fromRows(prefix,'test.xlsx'),'2026',true);
 assert.equal(bad.held,1);
 assert.equal(bad.ledger[0].line,3);
 assert.match(bad.ledger[0].flags[0].msg,/trước dòng tiêu đề/);
 assert.equal(bad.adjusted,null);assert.equal(bad.after,null);
 const fixed=T.review(T.fromRows([[],['Bảng nguồn năm 2026'],T.header,extra,...sample.slice(0,6)],'test.xlsx'),'2026',true);
 assert.equal(fixed.held,0);assert.equal(fixed.accept[K[0]],120000000n);
 assert.equal(fixed.adjusted,63000000n);assert.equal(fixed.after,53000000n);
 for(const row of [['2026-01-03'],[20000000],[K[0]]])
   assert(T.fromRows([row,T.header,...sample],'test.xlsx')[0].fileError);
});

'use strict';
const assert=require('node:assert/strict');
const C=require('../dist/tncn-core.js');
const E=require('../dist/engine.js');
const enc=r=>E.csv(r.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'));
const source=(r)=>C.fromCsv(enc([C.header,...r]),'test.csv');
const go=(r,year='2026')=>C.review(source(r),year);
const test=(n,f)=>{f();console.log('PASS '+n);};
test('golden payroll cohort, withheld/taxable/net separate and exact',()=>{
 const x=go(C.sample);
 assert.equal(x.ledger.length,7);assert.equal(x.exceptions,5);
 assert.equal(x.totals[0].cccd,'000000000001');assert.equal(x.summary.include,2);
 assert.equal(x.summary.taxable,22000000n);assert.equal(x.summary.withheld,1150000n);
 assert.equal(x.totals[0].net,20100000n);assert.equal(x.totals[0].months.size,2);
});
test('net cannot substitute missing taxable or withheld, zero is explicit',()=>{
 const r=C.sample[0], x=go([[...r.slice(0,4),'','0','9000000'],[...r.slice(0,3),'TEST-02',r[4],'',r[6]],[...r.slice(0,3),'TEST-03','0','0','9000000']]);
 assert.equal(x.summary.include,1);assert.equal(x.summary.taxable,0n);
 assert.equal(x.ledger[0].flags[0].code,'SO');assert.equal(x.ledger[1].flags[0].code,'SO');
});
test('duplicates quarantine across source files and case normalization',()=>{
 const a=source([C.sample[0]])[0], b={...a,source:'second.csv',ma_bang_luong:'test-01'};
 const x=C.review([a,b],'2026');assert.equal(x.summary.include,0);
 for(const d of x.ledger)assert.match(d.flags[0].code,/TRUNG/);
});
test('identity conflicts hold every record for ID but same name on distinct IDs remains separate',()=>{
 const x=go([C.sample[0],C.sample[5],C.sample[6],[...C.sample[0].slice(0,1),'000000000006',...C.sample[0].slice(2)]]);
 assert.equal(x.totals.length,2);assert(x.ledger[1].flags.some(f=>f.code==='XUNG_DOT_TEN'));assert(x.ledger[2].flags.some(f=>f.code==='XUNG_DOT_TEN'));
});
test('wrong year, invalid month / IDs held without auto correction',()=>{
 const r=C.sample[0], x=go([['2025-01',...r.slice(1)],['2026-00',...r.slice(1)],[r[0],'123',...r.slice(2)]]);
 assert.deepEqual(x.ledger.map(r=>r.flags[0].code),['KY','KY','CCCD']);
 assert.equal(x.summary.include,0);
});
test('negative net stays separate; missing net does not fail verified tax values, report stays blank',()=>{
 const r=C.sample[0], x=go([[...r.slice(0,6),'-2500'],[...r.slice(0,3),'TEST-02',r[4],r[5],'']]);
 assert.equal(x.summary.include,2);assert.equal(x.totals[0].net,-2500n);
 assert.equal(C.exportSummary(x)[1][5],'');
});
test('source provenance, bad shape are flagged and exports escape formula-looking text',()=>{
 const x=go([['2026-01','000000000001','=1+1','TEST-01','123','0',''],['bad']]);
 assert.equal(x.ledger[1].source,'test.csv');assert.equal(x.ledger[1].line,3);assert.equal(x.ledger[1].flags[0].code,'TEP');
 assert.match(E.safeCsv(C.exportSummary(x)),/"'=1\+1"/);
});
test('large sums stay exact, signed tax / decimals / scientific notation rejected',()=>{
 const r=C.sample[0], x=go([[...r.slice(0,4),'9999999999999999','0',''],[...r.slice(0,3),'TEST-02','9999999999999999','0','']]);
 assert.equal(x.summary.taxable,19999999999999998n);
 for(const v of ['-1','10.5','1e5','12,030','=1+1'])assert.throws(()=>C.amount(v),/số nguyên/);
});

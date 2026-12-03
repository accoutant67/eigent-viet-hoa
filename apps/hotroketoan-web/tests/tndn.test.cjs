'use strict';
const assert=require('node:assert/strict');
const T=require('../dist/tndn-core.js');
const E=require('../dist/engine.js');
const K=T.keys;
const csv=rows=>E.csv(rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n'));
const source=(rows)=>T.fromCsv(csv([T.header,...rows]),'test.csv');
const run=(rows,ok=true,year='2026')=>T.review(source(rows),year,ok);
const f=(name,fn)=>{fn();console.log('PASS '+name);};
f('golden accounting result, bridge, loss and independently tracked advance',()=>{
 const s=run(T.sample);
 assert.equal(s.ledger.length,7);assert.equal(s.held,1);assert.equal(s.accepted,6);
 assert.equal(s.accounting,40000000n);assert.equal(s.adjusted,43000000n);assert.equal(s.after,33000000n);
 assert.equal(s.accept[K[5]],4500000n);assert.deepEqual(s.ledger[6].flags.map(x=>x.code),['CHUNG_TU']);
});
f('without evidence confirmation no special claims are counted or bridge shown',()=>{
 const s=run(T.sample,false);assert.equal(s.accounting,40000000n);
 assert.equal(s.accepted,2);assert.equal(s.adjusted,null);assert.equal(s.after,null);
 assert(s.ledger[4].flags.some(x=>x.code==='XAC_NHAN'));
});
f('duplicate IDs held across files, different categories and case',()=>{
 const a=source([T.sample[0]])[0];
 const st=T.review([a,{...a,source:'other.csv',ma_ban_ghi:'dt-01',nhom:K[1]}],'2026',true);
 assert.equal(st.accepted,0);assert(st.ledger.every(r=>r.flags.some(f=>f.code==='TRUNG')));
});
f('missing source groups do not default to zero, but explicit 0 with source is valid',()=>{
 const s=run([T.sample[0]]);
 assert.equal(s.accounting,null);assert(s.gaps.some(x=>x.includes('Thiếu dòng chi phí')));
 const d=[...T.sample[1]];d[3]='0';
 assert.equal(run([T.sample[0],d]).accounting,100000000n);
 assert.equal(run([T.sample[0],d]).after,null);
});
f('out-of-year and impossible ISO date cannot contribute, record IDs required',()=>{
 const a=T.sample[0], s=run([['2025-01-01',...a.slice(1)],['2026-02-31',...a.slice(1)],[a[0],'',...a.slice(2)]]);
 assert.deepEqual(s.ledger.map(r=>r.flags[0].code),['KY','KY','MA']);
 assert.throws(()=>T.validYear('2026-Q3'),/Nhập năm/);
});
f('unsupported category and negative/formula/decimal VND all held',()=>{
 const a=T.sample[0],rows=['-1','=1+1','1e6','20.5','99,000'].map((n,i)=>[a[0],i+1,'nhom_khac',n,a[4]]);
 const s=run(rows);assert.equal(s.accepted,0);assert(s.ledger.every(r=>r.flags.some(g=>g.code==='SO')&&r.flags.some(g=>g.code==='NHOM')));
});
f('loss above positive bridge is not silently capped or inferred',()=>{
 const a=[...T.sample[4]];a[3]='9999999999999999';const s=run([T.sample[0],T.sample[1],a]);
 assert.equal(s.after,null);assert(s.gaps.some(x=>x.includes('Lỗ đã nhập vượt')));
});
f('safe CSV, source row provenance, short row flags and BigInt summation',()=>{
 const a=['2026-03-01','100',K[0],'9999999999999999','=nguon'];
 const s=run([a,['2026-03-02','101',K[0],'9999999999999999','bang'],['bad']]);
 assert.equal(s.accept[K[0]],19999999999999998n);assert.equal(s.ledger[2].source,'test.csv');assert.equal(s.ledger[2].line,4);
 assert.match(E.safeCsv(T.traceRows(s)),/"'=nguon"/);assert.equal(s.ledger[2].flags[0].code,'TEP');
});

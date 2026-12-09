'use strict';
const assert=require('node:assert/strict');
const T=require('../dist/tndn-core.js');
const sample=require('./tndn-fixture.cjs');
const K=T.keys;
const source=(rows)=>T.fromRows([T.header,...rows],'test.xlsx');
const run=(rows,ok=true,year='2026')=>T.review(source(rows),year,ok);
const f=(name,fn)=>{fn();console.log('PASS '+name);};
f('golden accounting result, bridge, loss and independently tracked advance',()=>{
 const s=run(sample.slice(0,6));
 assert.equal(s.ledger.length,6);assert.equal(s.held,0);assert.equal(s.accepted,6);
 assert.equal(s.accounting,40000000n);assert.equal(s.adjusted,43000000n);assert.equal(s.after,33000000n);
 assert.equal(s.accept[K[5]],4500000n);
});
f('without evidence confirmation no special claims are counted or bridge shown',()=>{
 const s=run(sample,false);assert.equal(s.accounting,40000000n);
 assert.equal(s.accepted,2);assert.equal(s.adjusted,null);assert.equal(s.after,null);
 assert(s.ledger[4].flags.some(x=>x.code==='XAC_NHAN'));
});
f('duplicate IDs held across files, different categories and case',()=>{
 const a=source([sample[0]])[0];
 const st=T.review([a,{...a,source:'other.xlsx',ma_ban_ghi:'dt-01',nhom:K[1]}],'2026',true);
 assert.equal(st.accepted,0);assert(st.ledger.every(r=>r.flags.some(f=>f.code==='TRUNG')));
});
f('missing source groups do not default to zero, but explicit 0 with source is valid',()=>{
 const s=run([sample[0]]);
 assert.equal(s.accounting,null);assert(s.gaps.some(x=>x.includes('Thiếu dòng chi phí')));
 const d=[...sample[1]];d[3]='0';
 assert.equal(run([sample[0],d]).accounting,100000000n);
 assert.equal(run([sample[0],d]).after,null);
});
f('out-of-year and impossible ISO date cannot contribute, record IDs required',()=>{
 const a=sample[0], s=run([['2025-01-01',...a.slice(1)],['2026-02-31',...a.slice(1)],[a[0],'',...a.slice(2)]]);
 assert.deepEqual(s.ledger.map(r=>r.flags[0].code),['KY','KY','MA']);
 assert.throws(()=>T.validYear('2026-Q3'),/Nhập năm/);
});
f('unsupported category and negative/formula/decimal VND all held',()=>{
 const a=sample[0],rows=['-1','=1+1','1e6','20.5','99,000'].map((n,i)=>[a[0],i+1,'nhom_khac',n,a[4]]);
 const s=run(rows);assert.equal(s.accepted,0);assert(s.ledger.every(r=>r.flags.some(g=>g.code==='SO')&&r.flags.some(g=>g.code==='NHOM')));
});
f('loss above positive bridge is not silently capped or inferred',()=>{
 const a=[...sample[4]];a[3]='9999999999999999';const s=run([...sample.slice(0,4),a]);
 assert.equal(s.after,null);assert(s.gaps.some(x=>x.includes('Lỗ đã nhập vượt')));
});
f('source row provenance, short row flags and BigInt summation',()=>{
 const a=['2026-03-01','100',K[0],'9999999999999999','=nguon'];
 const s=run([a,['2026-03-02','101',K[0],'9999999999999999','bang'],['bad']]);
 assert.equal(s.accept[K[0]],19999999999999998n);assert.equal(s.ledger[2].source,'test.xlsx');assert.equal(s.ledger[2].line,4);
 assert.equal(T.traceRows(s)[1][6],'=nguon');assert.equal(s.ledger[2].flags[0].code,'TEP');
});

f('held rows and unreadable files suppress derived bridge and Excel shows a blank, not zero',()=>{
 const s=run(sample);
 assert.equal(s.held,1);assert.equal(s.accounting,40000000n);
 assert.deepEqual(s.ledger[6].flags.map(x=>x.code),['CHUNG_TU']);
 assert.equal(s.adjusted,null);assert.equal(s.after,null);
 assert.match(T.summaryRows(s)[7][3],/Tổng tạm/);
 assert.equal(T.summaryRows(s)[8][1],'');assert.equal(T.summaryRows(s)[9][1],'');
 const fileError=T.review([...source(sample.slice(0,6)),{source:'invalid.xlsx',line:0,fileError:'Không đọc được'}],'2026',true);
 assert.equal(fileError.adjusted,null);assert.equal(fileError.after,null);
 assert(fileError.ledger.at(-1).flags.some(x=>x.code==='TEP'));
});
f('omitted adjustment direction is unknown, verified zero restores exact output',()=>{
 const missing=sample.slice(0,6).filter(r=>r[2]!==K[3]);
 const a=run(missing);assert.equal(a.adjusted,null);assert.equal(a.after,null);
 assert(a.gaps.some(x=>x.includes('Thiếu điều chỉnh giảm')));
 const ok=run([...missing,['2026-12-31','DC-0',K[3],'0','CONTROL-ZERO']]);
 assert.equal(ok.adjusted,45000000n);assert.equal(ok.after,35000000n);
 assert.equal(T.summaryRows(ok)[8][1],45000000n);assert.equal(T.summaryRows(ok)[9][1],35000000n);
});

f('XLSX trace keeps a reference that starts with an equals sign as literal text',()=>{
 const X=require('../dist/mst-vendor/xlsx.full.min.js'),W=require('../dist/xlsx-workflow.js');
 const row=['2026-03-01','100',K[0],'9999999999999999','=literal-reference'];
 const r=run([row]), b=W.workbook({KetQua:T.traceRows(r)},X);
 const check=X.read(X.write(b,{type:'buffer',bookType:'xlsx'}),{type:'buffer'}).Sheets.KetQua;
 assert.equal(check.G2.t,'s');assert.equal(check.G2.v,'=literal-reference');assert.equal(check.G2.f,undefined);
});

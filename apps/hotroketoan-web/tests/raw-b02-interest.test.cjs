'use strict';
const A=require('node:assert/strict'), test=require('node:test'), r=require('../dist/kiem-bo-raw-core.js');
const m=1000000n, scope={den_ngay:'2025-12-31',mst:'0123456701'};
const manual=[['2025','01',100],['2025','02',4],['2025','11',65],['2025','23',3],['2024','01',80],['2024','02',5],['2024','11',70],['2024','23',0]];
const rows=manual.map(([nam,ma_b02,v],i)=>({loc:'SoDoiChieuB02!'+(i+2),mst:scope.mst,nam,ma_b02,so_vnd:String(BigInt(v)*m),che_do:'TT133',tien_te:'VND',tham_chieu_so:'LEDGER-'+i,nguoi_ra_soat:'KT1'}));
const asReported=interest=>({amounts:Object.fromEntries([
 ['01',100,80,22],['02',4,5,23],['10',96,75,24],['11',65,70,25],['20',31,5,26],['23',interest,0,29]
].map(([code,c,p,addr])=>[code,{current:BigInt(c)*m,prior:BigInt(p)*m,currentCell:'J'+addr,priorCell:'K'+addr}]))});
test('reviewed interest increases independent comparison to 12 while explicit zero still matches',()=>{
 const out=r.ledgerB02(asReported(3),scope,rows);
 A.equal(out.length,12);A.ok(out.every(x=>x.ok));
 A.equal(out.find(x=>x.name==='2024 · B02 [23]').expected,0n);
});
test('wrong 8 million instead of 3 million flags only native interest J29 and ledger row 5',()=>{
 const out=r.ledgerB02(asReported(8),scope,rows).filter(x=>!x.ok);
 A.equal(out.length,1);A.equal(out[0].delta,5n*m);
 A.equal(out[0].source,'01-1!J29 · SoDoiChieuB02!5 (LEDGER-3; KT1)');
});
test('a missing interest year cannot silently be read as zero',()=>{
 A.throws(()=>r.ledgerB02(asReported(3),scope,rows.slice(0,-1)),/cả hai năm/);
 A.throws(()=>r.ledgerB02(asReported(3),scope,rows.map(x=>x.ma_b02==='23'?{...x,ma_b02:'25'}:x)),/không thuộc/);
});
test('not opting in preserves existing 10 comparisons, no interest assurance',()=>{
 const out=r.ledgerB02(asReported(8),scope,rows.filter(x=>x.ma_b02!=='23'));
 A.equal(out.length,10);A.ok(out.every(x=>x.ok));A.ok(!out.some(x=>x.name.endsWith('[23]')));
});

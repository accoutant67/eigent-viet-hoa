'use strict';
const a=require('node:assert/strict'),{test}=require('node:test'),Q=require('../dist/qtt-2025-core');
const X=require('../dist/mst-vendor/xlsx.full.min.js');
test('Independently calculated, 13 IDs across two months exclude the duplicate summary sheet',()=>{
 const d=Q.demo();d['CÔNG& LƯƠNG T01'].push(['TỔNG','TỔNG THANH TOÁN','','','','',45000000]);
 const r=Q.read(d);
 a.equal(r.people.length,13);a.equal(r.months,2);a.equal(r.issues,0);a.equal(r.log.length,26);
 a.equal(r.people.reduce((sum,p)=>sum+p.net,0n),30810000000000n);
 a.equal(r.people[0].net,2250000000000n);a.equal(r.people[12].net,2490000000000n);
});
test('Nonempty rows without STT are retained by CCCD, a repeated ID within a month holds that entire person',()=>{
 const d=Q.demo(),rows=d['CÔNG& LƯƠNG T01'];rows[2][0]='';a.equal(Q.read(d).people[0].months,2);
 rows.push([...rows[2]]);
 const r=Q.read(d);a.equal(r.issues,2);a.equal(r.people[0].net,null);
});
test('Keep a leading zero and separate review columns; real .xlsx round trip supports decimal net values',()=>{
 const d=Q.demo();d['CÔNG& LƯƠNG T01'][2][6]=1000000.25;
 const b=X.utils.book_new();
 for(const [n,r] of Object.entries(Q.workbook(Q.read(d))))X.utils.book_append_sheet(b,X.utils.aoa_to_sheet(r),n);
 const s=X.read(X.write(b,{type:'buffer',bookType:'xlsx'}),{type:'buffer'}).Sheets['Tong hop soat xet'];
 a.equal(s.B2.v,'000000000001');a.equal(s.E2.v,2250000.25);a.ok(!s.F2||s.F2.v==='');a.ok(!s.G2||s.G2.v==='');
});
test('Known supplement version is recognized; wrong year or shifted indicator is rejected',()=>{
 const s=['Header','Tờ khai điều chỉnh','05-1__BK-TNCN','05-2__BK-TNCN','05-3__BK-TNCN'];
 const fields={V48:2025,V29:1,M22:'[12]',AA22:'[19]',AG22:'[22]'};
 a.equal(Q.form((_,c)=>fields[c],s).canWrite,false);
 a.throws(()=>Q.form((_,c)=>c==='V48'?2026:fields[c],s),/kỳ 2025/);
 a.throws(()=>Q.form((_,c)=>c==='AG22'?'[23]':fields[c],s),/chỉ tiêu/);
});

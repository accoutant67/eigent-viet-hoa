'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const X=require('../dist/mst-vendor/xlsx.full.min.js');
const Q=require('../dist/qtt-main-review.js'),P=require('../dist/qtt-051.js'),R=require('../dist/qtt-052.js');
function fixture(){
 const book=X.utils.book_new();
 const sheet={B1:{t:'s',v:'TỜ KHAI QUYẾT TOÁN THUẾ THU NHẬP CÁ NHÂN - MẪU 05/QTT-TNCN'},'!ref':'B1:U75'};
 const values=[[23,60,43100000],[24,61,35100000],[25,62,8000000],[31,73,3710000],[32,74,2110000],[33,75,1600000]];
 for(const [id,row,n] of values){sheet['R'+row]={t:'s',v:'['+id+']'};sheet['U'+row]={t:'n',v:n};}
 X.utils.book_append_sheet(book,sheet,'05');
 X.utils.book_append_sheet(book,X.utils.aoa_to_sheet([['đối chứng giả']]),'05-1');
 X.utils.book_append_sheet(book,X.utils.aoa_to_sheet([['đối chứng giả']]),'05-2');
 X.utils.book_append_sheet(book,{'!ref':'U28:V48',U28:{t:'s',v:'loaiTKhai'},U29:{t:'s',v:'soLan'},U48:{t:'s',v:'nam'},V48:{t:'s',v:'2025'}},'Header');
 return book;
}
const bridge=()=>R.bridge(R.review(R.demo()),P.review(P.demo()));
test('QTT compares exact saved TT80 figures from BIFF8 and XLSX with independent 13+6 source',()=>{
 for(const bookType of ['biff8','xlsx']){
  const bytes=X.write(fixture(),{type:'array',bookType});
  const r=Q.compare(Q.workbook(X,bytes),bridge());
  assert.equal(r.matched,true);assert.equal(r.items[0].actual,43100000n);assert.equal(r.items[0].expected,43100000n);
 }
});
test('reports exact 1 VND discrepancy without repairing the main form',()=>{
 const b=fixture();b.Sheets['05'].U74.v++;
 const r=Q.compare(b,bridge());
 assert.equal(r.matched,false);assert.deepEqual(r.items.filter(x=>x.difference!==0n).map(x=>[x.id,x.difference]),[['32',1n]]);
 assert.equal(b.Sheets['05'].U74.v,2110001);
});
test('blocks nonnumeric/blank amount, wrong year, wrong codes and amended/special cases',()=>{
 const n=fixture();delete n.Sheets['05'].U75;assert.throws(()=>Q.compare(n,bridge()),/\[33\].*thiếu/);
 const y=fixture();y.Sheets.Header.V48.v='2026';assert.throws(()=>Q.compare(y,bridge()),/2025/);
 const t=fixture();t.Sheets['05'].R74.v='[34]';assert.throws(()=>Q.compare(t,bridge()),/bố cục/);
 const a=fixture();a.Sheets.Header.V29={t:'n',v:1};assert.throws(()=>Q.compare(a,bridge()),/bổ sung/);
 const f=fixture();f.Sheets['05-1'].AI26={t:'n',v:1};assert.throws(()=>Q.compare(f,bridge()),/điều chuyển/);
});
test('blocks one source, overlapping identity and non-Excel payload',()=>{
 const q=R.demo();q[1][3]='000000000001';
 const overlap=R.bridge(R.review(q),P.review(P.demo()));
 assert.throws(()=>Q.compare(fixture(),overlap),/mã trùng/);
 assert.throws(()=>Q.compare(fixture(),R.bridge(R.review(R.demo()))),/hai nguồn/);
 assert.throws(()=>Q.workbook(X,new TextEncoder().encode('a,b,c')),/đổi đuôi/);
});
module.exports=fixture;

test('checks filing type independently from amendment count and blocks detail transfer despite cached zero',()=>{
 const a=fixture();a.Sheets.Header.V28={t:'s',v:'B'};a.Sheets.Header.V29={t:'s',v:'0'};
 assert.throws(()=>Q.compare(a,bridge()),/bổ sung/);
 a.Sheets.Header.V28.v='C';assert.equal(Q.compare(a,bridge()).matched,true);
 const b=fixture();b.Sheets['05-1'].O26={t:'n',v:0,f:'SUM(O23:P25)'};
 b.Sheets['05-1'].P24={t:'n',v:100};
 assert.throws(()=>Q.compare(b,bridge()),/điều chuyển/);
});
test('separate source requires real xlsx and does not take formula results as confirmed values',()=>{
 const b=X.utils.book_new();
 const sheet=X.utils.aoa_to_sheet(P.demo());
 X.utils.book_append_sheet(b,sheet,'Nguon');
 assert.throws(()=>Q.source(X,X.write(b,{type:'array',bookType:'biff8'}),7),/đổi đuôi/);
 sheet.D2={t:'n',v:1100000,f:'1000000+100000'};
 assert.throws(()=>Q.source(X,X.write(b,{type:'array',bookType:'xlsx'}),7),/công thức/);
});

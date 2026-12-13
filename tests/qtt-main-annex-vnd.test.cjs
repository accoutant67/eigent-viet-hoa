'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const X=require('../dist/mst-vendor/xlsx.full.min.js'),Q=require('../dist/qtt-main-review.js');
const one=['Người Mẫu Một','0000000001','',35000000,12000000,2000000,1100000];
const two=['Người Mẫu Hai','Cư trú','CCCD','000000000022',65000000,2200000];
function data(row,addr,format){
 const b=X.utils.book_new(),s=X.utils.aoa_to_sheet([row.map((_,i)=>'H'+i),row]);
 if(addr)s[addr].z=format;
 X.utils.book_append_sheet(b,s,'Nguon');
 return X.write(b,{type:'array',bookType:'xlsx'});
}
test('05-1 annex source cannot use a percentage or a foreign amount as raw integral VND',()=>{
 a.throws(()=>Q.source(X,data(one,'D2','0%'),7),/Nguon!D2.*phần trăm/);
 a.throws(()=>Q.source(X,data(one,'G2','[$USD-409]#,##0'),7),/Nguon!G2.*ngoại tệ/);
});
test('05-2 annex source checks both amount columns, preserving exact coordinates',()=>{
 a.throws(()=>Q.source(X,data(two,'E2','#,##0 "EUR"'),6),/Nguon!E2.*ngoại tệ/);
 a.throws(()=>Q.source(X,data(two,'F2','0.0%'),6),/Nguon!F2.*phần trăm/);
 a.throws(()=>Q.source(X,data(two,'F2','yyyy-mm-dd'),6),/Nguon!F2.*ngày\/giờ/);
});
test('VND and grouping formats preserve the exact raw VND and text IDs',()=>{
 a.deepEqual(Q.source(X,data(one,'D2','[$VND-42A]#,##0'),7)[1],one);
 a.deepEqual(Q.source(X,data(two,'F2','#,##0'),6)[1],two);
});

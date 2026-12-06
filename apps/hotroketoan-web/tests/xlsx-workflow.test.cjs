'use strict';
const t=require('node:test'),a=require('node:assert/strict'),X=require('../dist/mst-vendor/xlsx.full.min.js'),W=require('../dist/xlsx-workflow');
t('native output preserves literal formula-like text, integer amounts and long IDs when reopened',()=>{
 const wb=W.workbook({Data:[['id','note','amount'],['00001','=1+2',-12n],['00002','ghi chú',1000000000000000n]]},X);
 const x=X.read(X.write(wb,{type:'buffer',bookType:'xlsx'}),{type:'buffer'}).Sheets.Data;
 a.deepEqual([x.A2.t,x.A2.v,x.B2.t,x.B2.v,x.C2.t,x.C2.v,x.C3.t,x.C3.v],['s','00001','s','=1+2','n',-12,'s','1000000000000000']);
 a.equal(x.B2.f,undefined);a.throws(()=>W.save('khong-hop-le.csv',{A:[]},X),/đuôi .xlsx/);
});
t('nonnative sources decline before service parser; column order and physical empty row remain intact',async()=>{
 const file=(name,b)=>({name,size:b.byteLength,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});
 const bad=file('fake.xlsx',new Uint8Array([1,2,3,4]));await a.rejects(()=>W.readRows(bad),/không phải Excel/);
 await a.rejects(()=>W.readRows(file('fake.csv',new Uint8Array([80,75,3,4]))),/Excel .xlsx/);
 const reader={zipReader:async()=>({entries:[]}),getSheets:async()=>[{name:'One',rows:[['note','id'],[],['x','0001'],['y']]}]};
 const wb=file('source.xlsx',new Uint8Array([80,75,3,4]));
 const out=await W.read(wb,{columns:['id','note'],reader});
 a.deepEqual(out,[{line:3,id:'0001',note:'x'},{line:4,id:'',note:'y'}]);
 await a.rejects(()=>W.readRows(wb,{reader:{...reader,zipReader:async()=>({entries:['xl/externalLinks/foo.xml']})}}),/liên kết dữ liệu ngoài/);
});

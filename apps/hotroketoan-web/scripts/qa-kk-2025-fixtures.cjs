'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto'),assert=require('node:assert/strict');
const K=require('../dist/kk-2025'),X=require('../dist/mst-vendor/xlsx.full.min.js');
const [ref,out]=process.argv.slice(2);
const pins={
 tt80:['_5_kk_tncn_tt80_293.xls','3ce979a51388f872d4e881ffef944961f18c86cdd3ac6f5f8c61b7f4b5897f8f'],
 tt89:['_5_kk_tncn_tt89_309.xls','316a2c02e2d93ed254583775e5b8db2ab8909460b932a565f9a27c5d1a1b6c91']
};
function original(k){
 const [name,hash]=pins[k],buf=fs.readFileSync(path.join(ref,name));
 assert.equal(createHash('sha256').update(buf).digest('hex'),hash);
 return K.load(X,buf);
}
const orders=['16','17','18','19','20','21','22','23','24','25','25.1','26','27','28','29','30','31','32'];
const oracle=[3,2,2,1,1,50000000,42000000,8000000,0,0,0,38000000,30000000,8000000,3100000,1500000,1600000,0];
const sourceFor=p=>[K.HEAD,[p,'DEMO-KK','SO-KHAU-TRU-GIA','NO',3,2,1,1,42000000,8000000,0,0,0,30000000,8000000,1500000,1600000,0]];
function synthetic(kind,delta=0){
 const frame=original('tt80'),s=frame.Sheets['01'],h=frame.Sheets.Header,asForm={},asHead={};
 const put=(o,k,v)=>{o[k]={t:typeof v==='number'?'n':'s',v}};
 ['B1','V34'].forEach(cell=>put(asForm,cell,s[cell].v));
 ['U24','U27','U28','U29','U30','U46','U47','U48'].forEach(cell=>put(asHead,cell,h[cell].v));
 const year={V24:864,V27:'2.9.3',V28:'C',V29:0,V30:kind,V46:kind==='M'?3:0,V47:kind==='Q'?1:0,V48:2025};
 for(const [k,v] of Object.entries(year))put(asHead,k,v);
 orders.forEach((k,i)=>{
  const l='R'+(38+i),v='U'+(38+i);
  assert.equal(s[l].v,'['+k+']');
  put(asForm,l,s[l].v);put(asForm,v,oracle[i]+(k==='29'?delta:0));
  if(s[v].f)asForm[v].f=s[v].f;
 });
 asForm['!ref']='B1:V55';asHead['!ref']='U24:V48';
 const b=X.utils.book_new();
 X.utils.book_append_sheet(b,asForm,'01');
 X.utils.book_append_sheet(b,X.utils.aoa_to_sheet([['Phụ lục giả, không phát sinh phân bổ']]),'01-1');
 X.utils.book_append_sheet(b,asHead,'Header');return b;
}
fs.mkdirSync(out,{recursive:true});
for(const [kind,period] of [['M','2025-M03'],['Q','2025-Q1']]){
 const b=synthetic(kind),r=K.compare(b,sourceFor(period),period,true);
 assert.deepEqual(r.rows.map(x=>x.actual),oracle.map(BigInt));assert.ok(r.matched);
 const type=kind==='M'?'xlsx':'biff8';
 fs.writeFileSync(path.join(out,'main-'+kind+(kind==='M'?'.xlsx':'.xls')),X.write(b,{type:'buffer',bookType:type}));
}
const off=synthetic('Q',-1);
fs.writeFileSync(path.join(out,'off-Q.xls'),X.write(off,{type:'buffer',bookType:'biff8'}));
assert.throws(()=>K.parseForm(original('tt89'),'2025-Q1'),/khung/);
console.log('Pinned TT80 (18 rows) and TT89 rejection; synthetic Q1 .xls, March .xlsx written.');

'use strict';
const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const [library,blank,out]=process.argv.slice(2), X=require(p.resolve(library));
const raw=fs.readFileSync(blank);
assert.equal(createHash('sha256').update(raw).digest('hex'),'eb948994ab364965b6545cda88294e011605a643a88bb9c5cf5412bdd6008e11');
const h1=['Họ và tên','MST','CCCD','Thu nhập chịu thuế','Giảm trừ gia cảnh','Bảo hiểm được trừ','Thuế TNCN đã khấu trừ'];
const h2=['Họ và tên','Cư trú','Loại giấy tờ','Số giấy tờ','Thu nhập chịu thuế','Thuế TNCN đã khấu trừ'];
const one=[h1,['Người Thử Một','0000000001','',35000000,12000000,2000000,1100000]];
const two=[h2,['Người Thử Hai','Cư trú','CCCD','000000000022',65000000,2200000],['Người Thử Ba','Không cư trú','Hộ chiếu','P0000023',40000000,1900000]];
const tnct=[35000000+65000000+40000000,35000000+65000000,40000000];
const held=[1100000+2200000+1900000,1100000+2200000,1900000];
const money=[...tnct,...held], cells=['U60','U61','U62','U73','U74','U75'];
assert.deepEqual(money,[140000000,100000000,40000000,5200000,3300000,1900000]);
function saveSource(name,rows){
 const w=X.utils.book_new(),s=X.utils.aoa_to_sheet(rows);
 X.utils.book_append_sheet(w,s,'Nguon');
 fs.writeFileSync(p.join(out,name),X.write(w,{type:'buffer',bookType:'xlsx'}));
 assert.deepEqual(X.utils.sheet_to_json(X.read(fs.readFileSync(p.join(out,name)),{type:'buffer'}).Sheets.Nguon,{header:1,defval:''}),rows);
}
saveSource('one.xlsx',one); saveSource('two.xlsx',two);
const disguised=X.utils.book_new();
X.utils.book_append_sheet(disguised,X.utils.aoa_to_sheet(one),'Nguon');
fs.writeFileSync(p.join(out,'disguised.xlsx'),X.write(disguised,{type:'buffer',bookType:'biff8'}));
for(const [name,fmt,addr,mut] of [
 ['valid','[$VND-42A]#,##0','U74',0],['usd','[$USD-409]#,##0','U61',0],
 ['percent','0%','U60',0],['date','dd/mm/yyyy','U75',0],
 ['minus-one','#,##0','U74',-1], ['amendment-b','#,##0','U74',0],
 ['transfer-data','#,##0','U74',0],['first-string0','#,##0','U74',0],
]){
 const form=X.read(raw,{type:'buffer',cellNF:true}), s=form.Sheets['05'];
 form.Sheets.Header.V48={t:'n',v:2025};
 assert.ok([undefined,0,''].includes(form.Sheets.Header.V29?.v));
 if(name==='amendment-b')form.Sheets.Header.V28={t:'s',v:'B'};
 if(name==='first-string0'){
  form.Sheets.Header.V28={t:'s',v:'C'};
  form.Sheets.Header.V29={t:'s',v:'0'};
 }
 if(name==='transfer-data')form.Sheets['05-1'].P24={t:'n',v:1000000};
 for(const [i,c] of cells.entries()){
  assert.equal(s[c.replace(/^U/,'R')].v,'['+[23,24,25,31,32,33][i]+']');
  s[c]={...s[c],t:'n',v:money[i]+(c===addr?mut:0)};
  if(c===addr)s[c].z=fmt;
 }
 for(const [extension,bookType] of [['xls','biff8'],['xlsx','xlsx']]){
  const path=p.join(out,name+'.'+extension);
  fs.writeFileSync(path,X.write(form,{type:'buffer',bookType}));
  const reread=X.read(fs.readFileSync(path),{type:'buffer',cellNF:true}).Sheets['05'][addr];
  assert.equal(reread.v,money[cells.indexOf(addr)]+mut);
  assert.equal(reread.z,fmt);
 }
}

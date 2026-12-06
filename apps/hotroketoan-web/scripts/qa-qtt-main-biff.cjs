'use strict';
// Six selected indicators in the official installer workbook. Read only. No Excel formula eval.
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const X=require('../dist/mst-vendor/xlsx.full.min.js');
const pin='eb948994ab364965b6545cda88294e011605a643a88bb9c5cf5412bdd6008e11';
const cells={23:'U60',24:'U61',25:'U62',31:'U73',32:'U74',33:'U75'};
const formulas={
 '05':{U60:'U61+U62',U61:"'05-1'!M26-'05-1'!O26+'05-2'!AK5",U62:"'05-2'!AL5",U73:'U74+U75',U74:"'05-1'!AG26-'05-1'!AI26+'05-2'!AO5",U75:"'05-2'!AP5"},
 '05-1':{M26:'SUM(M23:M25)',O26:'SUM(O23:P25)',AG26:'SUM(AG23:AH25)',AI26:'SUM(AI23:AJ25)'},
 '05-2':{AK5:'SUM(AK23:AK25)',AL5:'SUM(AL23:AL25)',AO5:'SUM(AO23:AO25)',AP5:'SUM(AP23:AP25)'}
};
for(const [dest,amount,on] of [['AK','K',false],['AL','K',true],['AO','T',false],['AP','T',true]]){
 formulas['05-2'][dest+'24']='IF('+(on?'OR(I24=TRUE,I24="x",I24="X")':'OR(I24=FALSE,I24="")')+','+amount+'24,0)';
}
function certify(book){
 for(const [id,addr] of Object.entries(cells))assert.equal(book.Sheets['05']?.[addr.replace('U','R')]?.v,'['+id+']','Sai mã chỉ tiêu '+id);
 for(const [sheet, entries] of Object.entries(formulas)){
  for(const [cell,f] of Object.entries(entries)){
   assert.equal(book.Sheets[sheet]?.[cell]?.f,f,`Sai công thức ${sheet}:${cell}`);
  }
 }
 for(const [sheet, headers] of Object.entries({'05-1':{M22:'[12]',O22:'[13]',AG22:'[22]',AI22:'[23]'},'05-2':{I22:'[10]',K22:'[11]',T22:'[15]'}}))
  for(const [address,caption] of Object.entries(headers))assert.equal(book.Sheets[sheet]?.[address]?.v,caption);
}
function evaluate(book, source){
 certify(book);
 for(const [table, addresses] of Object.entries({'05-1':['M24','AG24'],'05-2':['I24','K24','T24','AK23','AO23']}))
  for(const key of addresses)assert.ok(Object.hasOwn(source[table]??{},key),'Thiếu nguồn đối chứng '+table+':'+key);
 // Unspecified scenario leaves are the known blank cells of this synthetic oracle only.
 const val=(table,address)=>{
  if(Object.hasOwn(source[table]??{},address))return source[table][address];
  const f=book.Sheets[table][address]?.f;
  if(!f)return 0;
  assert.equal(f,formulas[table][address],'Công thức chưa kiểm');
  const sum=/^SUM\(([A-Z]+\d+):([A-Z]+\d+)\)$/.exec(f);
  if(sum){
   const start=X.utils.decode_cell(sum[1]),end=X.utils.decode_cell(sum[2]);let v=0;
   for(let r=start.r;r<=end.r;r++)for(let c=start.c;c<=end.c;c++)v+=val(table,X.utils.encode_cell({r,c}));
   return v;
  }
  const group=/^IF\(OR\(I24=(TRUE|FALSE),I24="(x|)"(?:,I24="X")?\),(K24|T24),0\)$/.exec(f);
  if(group){
   const flag=source[table].I24;
   if(![true,false,'','x','X'].includes(flag))throw Error('Cờ cư trú không hợp lệ.');
   const isNonresident=[true,'x','X'].includes(flag);
   return isNonresident===(group[1]==='TRUE')?val(table,group[3]):0;
  }
  assert.match(f,/^(?:'05-[12]'!)?[A-Z]+\d+(?:[+-](?:'05-[12]'!)?[A-Z]+\d+)*$/);
  return [...f.matchAll(/([+-]?)(?:'(05-[12])'!)?([A-Z]+\d+)/g)]
      .reduce((acc,[,op,scope,p])=>acc+(op==='-'?-1:1)*val(scope??table,p),0);
 };
 return Object.fromEntries(Object.entries(cells).map(([id,addr])=>[id,val('05',addr)]));
}
// Scenario amounts are independent of address mappings, no personal data.
const source=()=>({'05-1':{M24:12000000,AG24:1200000},'05-2':{I24:true,K24:7000000,T24:1400000,AK23:5000000,AO23:500000}});
const expected=[
 {'23':24000000,'24':17000000,'25':7000000,'31':3100000,'32':1700000,'33':1400000},
 {'23':23000000,'24':16000000,'25':7000000,'31':3000000,'32':1600000,'33':1400000},
 {'23':24000000,'24':24000000,'25':0,'31':3100000,'32':3100000,'33':0}
];
function verify(book){
 const base=source(), transfer=source(), flip=source();
 Object.assign(transfer['05-1'],{O24:1000000,AI24:100000});
 flip['05-2'].I24=false;
 return [base,transfer,flip].map((data,i)=>{
  const observed=evaluate(book,data);assert.deepEqual(observed,expected[i]);return observed;
 });
}
if(require.main===module){
 const p=process.argv[2];if(!p)throw Error('Cần đường dẫn workbook HTKK 5.8.6 nguyên gốc đã ghim.');
 const bytes=fs.readFileSync(p);assert.equal(createHash('sha256').update(bytes).digest('hex'),pin,'Sai dấu vân tay workbook gốc.');
 const book=X.read(bytes,{type:'buffer',cellFormula:true});
 const scenarios=verify(book);
 const missing=source();delete missing['05-1'].AG24;
 assert.throws(()=>evaluate(book,missing),/Thiếu nguồn đối chứng/);
 const invalid=source();invalid['05-2'].I24='không rõ';
 assert.throws(()=>evaluate(book,invalid),/Cờ cư trú/);
 const cell=book.Sheets['05'].U61, original=cell.f;
 try{cell.f="'"+"05-1'!M26+"+"'05-2'!AK5";assert.throws(()=>verify(book),/Sai công thức 05:U61/)}
 finally{cell.f=original}
 console.log(JSON.stringify({scope:'installer_biff_formula_audit_only',scenarios,negativeCases:3,nativeImport:false},null,2));
}
module.exports={certify,evaluate,verify,source};

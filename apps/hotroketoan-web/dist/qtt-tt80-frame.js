'use strict';
const QttTT80Frame=(()=>{
 const hash='4387bed3977dfd8a1b2ee59e1c0ffabd64c498cbe261248b0824e09f5255c494';
 const keys=['residentIncome','residentTax','nonresidentIncome','nonresidentTax'];
 const bogus='GIA LAP - KHONG NOP', encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
 function calc(x){
  if(!x||keys.some(k=>typeof x[k]!=='string'||!/^(0|[1-9][0-9]{0,11})$/.test(x[k])))throw Error('Điền đủ 4 số VND nguyên; số 0 phải ghi rõ.');
  const [a,b,c,d]=keys.map(k=>Number(x[k]));
  if(!a||!c||b>a||d>c)throw Error('Mỗi người thử phải có thu nhập dương; số giữ lại không được vượt thu nhập.');
  // Fixed fictional roster: one resident employee with contract and one nonresident worker.
  const hasResident=Number(b>0),hasNonresident=Number(d>0);
  return {'16':2,'17':1,'18':hasResident+hasNonresident,'19':hasResident,'20':hasNonresident,
   '23':a+c,'24':a,'25':c,'28':a*hasResident+c*hasNonresident,'29':a*hasResident,'30':c*hasNonresident,
   '31':b+d,'32':b,'33':d};
 }
 const err='Tệp không đúng vị trí hoặc công thức của khung đã kiểm.';
 function patches(source,ops){
  const seen=new Set();
  const out=source.replace(/<c\b([^>]*?)(?:\s*\/>|>([\s\S]*?)<\/c>)/g,(whole,attr,inside)=>{
   const k=attr.match(/\br="([A-Z]+\d+)"/)?.[1];
   if(!Object.hasOwn(ops,k))return whole;
   if(seen.has(k))throw Error(err);seen.add(k);return ops[k](attr.trimEnd(),inside);
  });
  if(seen.size!==Object.keys(ops).length)throw Error(err);
  return out;
 }
 const slot=(v,s)=>(attr,inside)=>{
  if(inside?.trim()||attr.match(/\bs="(\d+)"/)?.[1]!==s||/\bt=/.test(attr))throw Error(err);
  return typeof v==='string'?'<c'+attr+' t="inlineStr"><is><t>'+v+'</t></is></c>':'<c'+attr+'><v>'+v+'</v></c>';
 };
 const cache=(v,f)=>(attr,inside)=>{
  if(inside!=='<f>'+f+'</f>')throw Error(err);
  const text=typeof v==='string';
  if(text!==/\bt="s"/.test(attr))throw Error(err);
  return '<c'+(text?attr.replace(/\bt="s"/,'t="str"'):attr)+'>'+inside+'<v>'+v+'</v></c>';
 };
 async function fill(file,raw){
  const s=calc(raw);
  if(!file||!/\.xlsx$/i.test(file.name)||file.size<4||file.size>1048576)throw Error('Chọn bản Excel trắng 05/QTT TT80 đã kiểm.');
  const bytes=await file.arrayBuffer();
  const sig=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
  if(sig!==hash)throw Error('Mẫu không trùng bản trắng 05/QTT TT80 đã kiểm; không thay bằng mẫu khác.');
  const reader=await VatInput.zipReader(new File([bytes],file.name)),entries=Object.create(null);
  for(const path of reader.entries)entries[path]=await reader.take(path);
  const patch=(sheet,op)=>{
   const p='xl/worksheets/sheet'+sheet+'.xml';
   if(!entries[p])throw Error(err);
   entries[p]=encoder.encode(patches(decoder.decode(entries[p]),op));
  };
  patch(7,{C3:slot(bogus,'461'),V48:slot(2025,'458')});
  patch(2,{D24:slot('GIA LAP A','195'),E24:slot('0000000091','196'),M24:slot(s['24'],'201'),AG24:slot(s['32'],'77'),
   AW24:cache(s['19'],'IF(AG24&gt;0,1,0)'),AW3:cache(s['19'],'SUM(AW23:AW25)'),
   AY24:cache(s['29'],'IF(AG24&gt;0,M24,0)'),AY3:cache(s['29'],'SUM(AY23:AY25)'),
   M26:cache(s['24'],'SUM(M23:M25)'),AG26:cache(s['32'],'SUM(AG23:AH25)')});
  patch(3,{D24:slot('GIA LAP B','234'),E24:slot('0000000092','196'),I24:slot('X','237'),K24:slot(s['25'],'77'),T24:slot(s['33'],'242'),
   K26:cache(s['25'],'SUM(K23:L25)'),T26:cache(s['33'],'SUM(T23:U25)'),
   AK24:cache(0,'IF(OR(I24=FALSE,UPPER(I24)=""),K24,0)'),AL24:cache(s['25'],'IF(OR(I24=TRUE,UPPER(I24)="X"),K24,0)'),
   AO24:cache(0,'IF(OR(I24=FALSE,UPPER(I24)=""),T24,0)'),AP24:cache(s['33'],'IF(OR(I24=TRUE,UPPER(I24)="X"),T24,0)'),
   AG24:cache(s['20'],'IF(AND(T24&gt;0,OR(I24=TRUE,UPPER(I24)="X")),1,0)'),
   AH24:cache(0,'IF(AND(T24&gt;0,OR(I24=FALSE,UPPER(I24)="")),1,0)'),
   AG5:cache(s['20'],'SUM(AG23:AG25)'),AH5:cache(0,'SUM(AH23:AH25)'),
   AM24:cache(0,'IF(AND(OR(I24=FALSE,UPPER(I24)=""),T24&gt;0),K24,0)'),
   AN24:cache(s['30'],'IF(AND(OR(I24=TRUE,UPPER(I24)="X"),T24&gt;0),K24,0)'),
   AM5:cache(0,'SUM(AM23:AM25)'),AN5:cache(s['30'],'SUM(AN23:AN25)'),
   AK5:cache(0,'SUM(AK23:AK25)'),AL5:cache(s['25'],'SUM(AL23:AL25)'),AO5:cache(0,'SUM(AO23:AO25)'),AP5:cache(s['33'],'SUM(AP23:AP25)')});
  patch(1,{U48:slot(s['16'],'77'),U49:slot(s['17'],'81'),
   U50:cache(s['18'],'U51+U52'),U51:cache(s['19'],"'05-1__BK-TNCN'!AW3+'05-2__BK-TNCN'!AH5"),
   U52:cache(s['20'],"'05-2__BK-TNCN'!AG5"),I10:cache(bogus,'TRIM(Header!C3)'),U60:cache(s['23'],'U61+U62'),
   U61:cache(s['24'],"'05-1__BK-TNCN'!M26-'05-1__BK-TNCN'!O26+'05-2__BK-TNCN'!AK5"),
   U62:cache(s['25'],"'05-2__BK-TNCN'!AL5"),U70:cache(s['28'],'U71+U72'),
   U71:cache(s['29'],"'05-1__BK-TNCN'!AY3+'05-2__BK-TNCN'!AM5"),U72:cache(s['30'],"'05-2__BK-TNCN'!AN5"),U73:cache(s['31'],'U74+U75'),
   U74:cache(s['32'],"'05-1__BK-TNCN'!AG26-'05-1__BK-TNCN'!AI26+'05-2__BK-TNCN'!AO5"),
   U75:cache(s['33'],"'05-2__BK-TNCN'!AP5")});
  return VatDraft.zip(entries);
 }
 return {calc,keys,fill};
})();
if(typeof module!=='undefined')module.exports=QttTT80Frame;

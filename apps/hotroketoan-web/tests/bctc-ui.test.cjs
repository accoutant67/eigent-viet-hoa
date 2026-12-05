'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const test=require('node:test');
const {TextDecoder,TextEncoder}=require('node:util');
const B=require('../dist/balance-reconcile-engine');
const XLSX=require('../dist/mst-vendor/xlsx.full.min');
let JSDOM;
try{({JSDOM}=require('jsdom'));}catch{}
const opts={skip:!JSDOM&&'Optional jsdom dependency unavailable'};
function load(){
 const {window:w}=new JSDOM(fs.readFileSync('dist/bctc.html','utf8'),{runScripts:'outside-only',url:'https://example.invalid/bctc'});
 const saves=[];let blob;
 Object.assign(w,{TextDecoder,TextEncoder,Blob,File,DecompressionStream});
 w.URL.createObjectURL=b=>{blob=b;return 'blob:repo-test';};
 w.URL.revokeObjectURL=()=>{};
 w.HTMLAnchorElement.prototype.click=function(){saves.push({name:this.download,blob});};
 w.XLSX={...XLSX,writeFile:(wb,name)=>saves.push({name,blob:new Blob([XLSX.write(wb,{type:'array',compression:false,bookType:'xlsx'})])})};
 const files=['vat-engine','vat-input','xlsx-workflow','balance-reconcile-engine','bctc-template','bctc-ui'];
 w.eval(files.map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n')+'\nwindow.createSample=()=>BctcTemplate.demo();window.readZip=f=>VatInput.zipReader(f);');
 const g=k=>w.document.getElementById('bctc-'+k);
 const xlsx=(name,rows,second)=>{
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Data');
  if(second)XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Extra');
  const raw=XLSX.write(wb,{type:'array',compression:false,bookType:'xlsx'});
  return {name,size:raw.byteLength,arrayBuffer:async()=>raw};
 };
 const set=(id,file,byDrop=false)=>{
  if(byDrop){const e=new w.Event('drop',{cancelable:true});e.dataTransfer={files:[file]};g(id+'-drop').dispatchEvent(e);return;}
  const input=g(id);Object.defineProperty(input,'files',{value:[file],configurable:true});input.dispatchEvent(new w.Event('change'));
 };
 return {w,g,xlsx,set,saves};
}
const tr=[B.sourceCols,['001','100','0','25','0','125','0'],['099','0','100','0','25','0','125']];
const mp=[B.mappingCols,['001','TAI_SAN','THONG_THUONG'],['099','VON_CHU_SO_HUU','THONG_THUONG']];
function identify(g){g('business').value='Giả lập A';g('period').value='Năm giả lập';g('confirm').checked=true;}
test('Actual page: demo, drop accepted XLSX, export trace, reject one-dong mismatch',opts,async()=>{
 const {w,g,xlsx,set,saves}=load();
 try{
  await g('demo').onclick();
  assert.match(g('result').textContent,/1\.400/);
  assert.match(g('result').textContent,/KQKD đã kết chuyển/);
  assert.equal(g('download').disabled,false);
  g('download').click();
  const demoBook=XLSX.read(await saves.at(-1).blob.arrayBuffer(),{type:'array'});
  assert.equal(demoBook.Sheets['KQKD da ket chuyen'].A2.v,'642');
  assert.equal(demoBook.Sheets['KQKD da ket chuyen'].D2.v,250);
  assert.equal(demoBook.Sheets['KQKD da ket chuyen'].E2.v,250);
  set('source',xlsx('can-doi.xlsx',tr),true);set('mapping',xlsx('map.xlsx',mp));
  assert.equal(g('download').disabled,true);
  identify(g);await g('run').onclick();
  assert.match(g('status').textContent,/Đã đối chiếu khớp/);
  g('download').click();
  const reviewed=XLSX.read(await saves.at(-1).blob.arrayBuffer(),{type:'array'});
  assert.deepEqual(reviewed.SheetNames,['Soat xet','Truy vet']);
  assert.equal(reviewed.Sheets['Soat xet'].B1.v,'Giả lập A');
  assert.equal(reviewed.Sheets['Truy vet'].A2.v,'001');
  assert.equal(reviewed.Sheets['Truy vet'].G2.v,125);
  const wrong=tr.map(v=>[...v]);wrong[1][5]='124';
  set('source',xlsx('lech.xlsx',wrong));
  g('confirm').checked=true;
  await g('run').onclick();
  assert.equal(g('download').disabled,true);
  assert.match(g('result').textContent,/Dư đầu kỳ cộng phát sinh ròng không khớp/);
  const wrongType=tr.map(v=>[...v]);wrongType[1][2]=false;
  set('source',xlsx('sai-kieu.xlsx',wrongType));
  await g('run').onclick();
  assert.match(g('result').textContent,/Mọi cột số phải/);
  const imprecise=tr.map(v=>[...v]);imprecise[1][2]=9999999999999999;
  set('source',xlsx('qua-do-chinh-xac.xlsx',imprecise));
  await g('run').onclick();
  assert.match(g('status').textContent,/15 chữ số|độ chính xác/);
  set('source',xlsx('hai-sheet.xlsx',tr,true));
  await g('run').onclick();
  assert.match(g('status').textContent,/đúng một sheet/);
 }finally{w.close();}
});
test('Actual template controls pass approved output and selected coordinates only after validation',opts,async()=>{
 const {w,g,xlsx,set,saves}=load();
 try{
  const {file,mapping}=w.createSample();
  const m=[['sheet','group','label_cell','label','opening','closing'],...mapping.map(x=>[x.sheet,x.group,x.labelCell,x.label,x.opening,x.closing])];
  set('template',file);set('cells',xlsx('map-template.xlsx',m));
  assert.equal(g('fill').disabled,true);
  await g('demo').onclick();
  assert.equal(g('confirm').checked,false);
  assert.equal(g('fill').disabled,true);
  assert.equal(g('demo-fill').disabled,false);
  await g('demo-fill').onclick();
  assert.equal(saves.at(-1).name,'BCTC-GIA-LAP-KHONG-NOP.xlsx');
  const read=async()=>XLSX.read(await saves.at(-1).blob.arrayBuffer(),{type:'array',cellFormula:true}).Sheets['Mau thu'];
  const sample=await read();
  assert.equal(sample.C2.v,1400);
  assert.match(await (await w.readZip(saves.at(-1).blob))('xl/worksheets/sheet1.xml'),/<f>C3\+C4<\/f>/);
  set('source',xlsx('trial.xlsx',tr));set('mapping',xlsx('mapping.xlsx',mp));
  assert.equal(g('confirm').checked,false);
  identify(g);await g('run').onclick();
  assert.equal(g('fill').disabled,false);
  assert.equal(g('demo-fill').hidden,true);
  await g('fill').onclick();
  assert.equal(saves.at(-1).name,'BCTC-soat-xet-ban-sao.xlsx');
  const filled=await read();
  assert.equal(filled.C2.v,125);
  assert.equal(filled.C4.v,125);
  assert.match(g('template-status').textContent,/6 ô số/);
  g('confirm').checked=false;g('confirm').dispatchEvent(new w.Event('input'));
  assert.equal(g('fill').disabled,true);
 }finally{w.close();}
});

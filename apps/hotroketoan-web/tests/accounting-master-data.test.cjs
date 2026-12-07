'use strict';
const a=require('node:assert/strict'),t=require('node:test'),{resolve}=require('../dist/accounting-master-data.js');
const p=(name,unit='cái',code)=>({kind:'product',name,unit,code});
const d=(name,taxId,code)=>({kind:'legal-party',name,taxId,code});
t('keeps approved code and never merges near names/different units',()=>{
 const {results:r}=resolve([p(' Vít   thép ','CÁI'),p('Vit thép'),p('Vít thép','hộp'),p('Vít thép')],[p('Vít thép','cái','Da-Duyet_001')]);
 a.deepEqual(r.map(x=>x.status),['approved','proposed','proposed','approved']);a.equal(r[0].code,'Da-Duyet_001');a.notEqual(r[1].code,r[2].code);
});
t('legal entity tax ID remains text; branch is not base ID; personal entity is out of scope',()=>{
 const {results:r}=resolve([d('Công ty A','0000000001-001'),d('Công ty A','0000000001001'),d('Công ty A','0000000001'),d('Công ty A',1001),{kind:'personal-party',name:'A',taxId:'0000000001'}],[d('Công ty A','0000000001001','DT001')]);
 a.deepEqual(r.map(x=>x.status),['approved','approved','proposed','unsupported','unsupported']);a.equal(r[0].taxId,'0000000001-001');a.equal(r[0].code,'DT001');
});
t('tax ID/name and approved-code conflicts stay unresolved',()=>{
 const {results:r}=resolve([d('Công ty A','0000000001'),d('Công ty B','0000000001'),p('Keo','hộp','NEW'),p('Sơn','hộp','USED'),p('Mỡ','hộp','A'),p('Mỡ','hộp','B')],[p('Ống','m','USED')]);
 a.deepEqual(r.map(x=>x.reason),['TAX_ID_NAME_CONFLICT','TAX_ID_NAME_CONFLICT','UNAPPROVED_INPUT_CODE','CODE_USED_BY_OTHER_IDENTITY','INPUT_CODE_CONFLICT','INPUT_CODE_CONFLICT']);
 a.ok(r.every(x=>x.code===''));
});
t('exact duplicate gets same stable proposal; reserved collision does not issue a code',()=>{
 const x=p('Ê-cu'),y=p('E\u0302-cu'),z=p('Ống');
 const r=resolve([x,y,z]).results,reverse=resolve([z,y,x]).results;
 a.equal(r[0].count,2);a.deepEqual(r.map(o=>o.status),['proposed','duplicate','proposed']);a.equal(r[0].code,reverse[1].code);a.equal(r[2].code,reverse[0].code);
 a.deepEqual(resolve([x,y],[p('Đã dùng','cái',r[0].code)]).results.map(o=>o.reason),['PROPOSED_CODE_COLLISION','PROPOSED_CODE_COLLISION']);
});
t('two catalog codes for one identity, or a code shared with a malformed row, are held',()=>{
 const {results:r,catalogIssues}=resolve([p('Ống','m'),p('Kẽm','kg')],[p('Ống','m','A'),p('Ống','m','B'),p('Kẽm','kg','C'),p('Sai đơn vị','','c')]);
 a.deepEqual(r.map(x=>x.reason),['CATALOG_IDENTITY_CONFLICT','CATALOG_CODE_CONFLICT']);a.deepEqual(catalogIssues,[{index:0,reason:'CATALOG_IDENTITY_CONFLICT'},{index:1,reason:'CATALOG_IDENTITY_CONFLICT'},
  {index:2,reason:'CATALOG_CODE_CONFLICT'},{index:3,reason:'MISSING_OR_INVALID_UNIT'}]);
});
t('reports all colliding approved source rows even for an unrelated import',()=>{
 const catalog=[p('Vít thép','cái','00123'),p('Bu lông','cái','00123'),d('Bên A','0000000001','0007')];
 const {results,catalogIssues}=resolve([p('Gioăng'),d('Bên A','0000000001')],catalog);
 a.deepEqual(catalogIssues,[{index:0,reason:'CATALOG_CODE_CONFLICT'},{index:1,reason:'CATALOG_CODE_CONFLICT'}]);
 a.deepEqual(results.map(r=>r.status),['proposed','approved']);a.equal(results[1].code,'0007');
 a.equal(resolve([p('Vít thép')],catalog).results[0].reason,'CATALOG_CODE_CONFLICT');
});
t('page imports synthetic input and approved Excel and exports typed review workbook',{skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM),fs=require('node:fs'),path=require('node:path');
 const X=require('../dist/mst-vendor/xlsx.full.min.js'),read=n=>fs.readFileSync(path.resolve(__dirname,'../dist',n),'utf8');
 const dom=new JSDOM(read('master-data.html'),{runScripts:'outside-only'}),w=dom.window,$=x=>w.document.getElementById('master-'+x);
 try{
  const out=[];
  w.TextDecoder=TextDecoder;
  w.XLSX={...X,writeFile:(book,name)=>out.push({name,bytes:X.write(book,{type:'array',bookType:'xlsx',compression:false})})};
  w.eval(['engine.js','vat-input.js','xlsx-workflow.js','accounting-master-data.js','master-data-ui.js'].map(read).join('\n'));
  $('demo').click();a.match($('status').textContent,/1 đã duyệt · 1 đề xuất · 2 cần rà/);
  $('template').click();$('catalog-template').click();
  a.equal(out[0].name,'ma-hang-doi-tuong-mau.xlsx');
  a.equal(out[1].name,'danh-muc-da-duyet-mau.xlsx');
  const select=(key,file)=>{Object.defineProperty($(key),'files',{configurable:true,value:[{name:file.name,size:file.bytes.byteLength,arrayBuffer:async()=>file.bytes}]});$(key).dispatchEvent(new w.Event('change'));};
  select('input',out[0]);select('approved',out[1]);await $('run').onclick();
  a.match($('status').textContent,/1 đã duyệt · 1 đề xuất · 2 cần rà/);
  $('export').click();a.equal(out[2].name,'ma-hang-doi-tuong-soat-xet.xlsx');
  const report=X.read(out[2].bytes).Sheets.SoatXet;
  a.equal(report.G2.v,'TEST001');a.equal(report.F4.v,'0000000001');a.equal(report.F4.t,'s');
  a.equal(report.I4.v,'TAX_ID_NAME_CONFLICT');a.equal(report.G4.v,'');
  select('input',{...out[0],name:'khong-ho-tro.csv'});await $('run').onclick();
  a.match($('status').textContent,/Chỉ nhận Excel/);a.equal($('export').disabled,true);
 }finally{dom.window.close();}
});

'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const X=require('../dist/mst-vendor/xlsx.full.min.js'), E=require('../dist/excel-xml-core');
const read=n=>fs.readFileSync(path.resolve(__dirname,'../dist',n),'utf8');
const zip=vm.runInNewContext(read('vat-input.js')+'\nVatInput.zipReader',{TextDecoder,DataView,Uint8Array,Map,Blob,DecompressionStream});
const file=(name,buf)=>({name,size:buf.byteLength,arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)});
function fake(format){
 const wb=X.utils.book_new(),one=X.utils.aoa_to_sheet([['00123','Nội dung & <thử>'],[],[true]]);
 one.C3={t:'n',v:12,z:'00000'};
 one.E3={t:'n',v:17,f:'C3+5'};
 one['!ref']='A1:E3';
 X.utils.book_append_sheet(wb,one,'Bảng & thử');
 X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['000']]),'Sheet 2');
 return file('Bảng giả.'+format,X.write(wb,{type:'buffer',bookType:format==='xlsx'?'xlsx':'biff8',compression:true}));
}
for(const format of ['xlsx','xls'])test('real '+format+' workbook: multiple sheets, position and escaped data',async()=>{
 const r=await E.process(fake(format),X,zip);
 a.equal(r.sheets,2);a.equal(r.cells,6);a.equal(r.filename,'Bảng giả-du-lieu.xml');
 a.match(r.content,/name="Bảng &amp; thử"/);a.match(r.content,/<cell ref="A1" type="text"><value>00123<\/value>/);
 a.match(r.content,/<cell ref="C3" type="number"><value>12<\/value><display>00012<\/display>/);
 a.match(r.content,/<value>Nội dung &amp; &lt;thử&gt;<\/value>/);
 if(format==='xlsx')a.match(r.content,/<formula>C3\+5<\/formula><value>17<\/value>/);
});
for(const type of ['column','sheet'])test('BIFF8 legacy '+type+' hidden metadata is held',async()=>{
 const wb=X.utils.book_new(),one=X.utils.aoa_to_sheet([['safe']]);
 X.utils.book_append_sheet(wb,one,'Sổ');
 if(type==='column'){
  one.B1={t:'s',v:'OMIT-FROM-DOWNLOAD'};
  one['!ref']='A1:B1';
  one['!cols']=[{}, {hidden:true}];
 }else{
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['OMIT-FROM-DOWNLOAD']]),'Ẩn');
  X.utils.book_set_sheet_visibility(wb,'Ẩn',2);
 }
 await a.rejects(()=>E.process(file('example.xls',X.write(wb,{type:'buffer',bookType:'biff8'})),X,zip),
  type==='column'?/Sổ.*B1.*vùng ẩn/:/Ẩn.*A1.*vùng ẩn/);
});
test('missing formula cache, bad files, forbidden XML characters are not guessed',async()=>{
 const r=E.convert({SheetNames:['x'],Sheets:{x:{A1:{t:'z',f:'A2+1',v:0,w:'0'},B1:{t:'n',f:'A2-A2',v:0}}}},X);
 a.match(r.content,/cached="false"><formula>A2\+1<\/formula><\/cell>/);a.equal(r.uncached,1);
 a.match(r.content,/<cell ref="B1" type="number" cached="true"><formula>A2-A2<\/formula><value>0<\/value>/);
 await a.rejects(()=>E.process(file('renamed.xlsx',Buffer.from('fake')),X,zip),/đúng định dạng/);
 await a.rejects(()=>E.process({size:E.maxBytes+1},X,zip),/8 MiB/);
 a.throws(()=>E.convert({SheetNames:['x'],Sheets:{x:{A1:{t:'s',v:'x\0y'}}}},X),/XML 1.0/);
});
test('page drop auto downloads XML and manual fallback reparses cleanly',{skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM),dom=new JSDOM(read('excel-xml.html'),{url:'https://example.invalid/excel-xml',runScripts:'outside-only'});
 try{
  const w=dom.window,$=x=>w.document.getElementById('convert-'+x),downloads=[];
  Object.assign(w,{TextEncoder,TextDecoder,Blob,DecompressionStream,XLSX:X});
  let blob=null;w.URL.createObjectURL=x=>{blob=x;return 'blob:mock';};w.URL.revokeObjectURL=()=>{};
  w.HTMLAnchorElement.prototype.click=function(){downloads.push([this.download,blob]);};
  w.setTimeout=()=>1;
  w.eval(['vat-input.js','excel-xml-core.js','excel-xml-ui.js'].map(read).join('\n'));
  $('drop').ondrop({preventDefault(){},dataTransfer:{files:[fake('xlsx')]}});
  for(let i=0;i<50&&!downloads.length;i++)await new Promise(r=>setTimeout(r,13));
  a.equal(downloads.length,1);a.match($('status').textContent,/2 sheet, 6 ô/);
  const xml=new w.DOMParser().parseFromString(await downloads[0][1].text(),'application/xml');
  a.equal(xml.getElementsByTagName('parsererror').length,0);a.equal(xml.documentElement.namespaceURI,'urn:skillketoan:excel-data:1');a.equal(xml.querySelector('sheet[name="Bảng & thử"] cell[ref="A1"] value').textContent,'00123');
  $('download').click();a.equal(downloads.length,2);
  $('drop').ondrop({preventDefault(){},dataTransfer:{files:[fake('xlsx'),fake('xls')]}});
  a.equal($('download').disabled,true);a.match($('status').textContent,/đúng một/);
 }finally{dom.window.close();}
});

'use strict';
// Run with a verified blank VNPT workbook kept outside the repository.
// Node >= 22; JSDOM is optional local QA tooling, never loaded in production.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {JSDOM}=require('jsdom');
const {window}=new JSDOM('');
global.DOMParser=window.DOMParser;
global.XMLSerializer=window.XMLSerializer;
global.VatInput=require('node:vm').runInNewContext(
 fs.readFileSync(require.resolve('../dist/vat-input.js'),'utf8')+'\nVatInput;',
 {DOMParser,TextDecoder,Blob,DecompressionStream}
);
global.VatDraft=require('../dist/vat-engine.js');
const B=require('../dist/bhxh.js');
(async()=>{
 const [blank,out]=process.argv.slice(2);if(!blank||!out)throw Error('Pass a blank 600 source and a separate synthetic output path.');
 if(path.resolve(blank)===path.resolve(out)||fs.existsSync(out))throw Error('Refusing to overwrite a template or existing output.');
 const bytes=fs.readFileSync(blank), load=()=>B.open(new File([bytes],path.basename(blank)),'600');
 const base={TenLoaiKhaiBao:'Tăng lao động',TenPhuongAn:'TM - Tăng mới',TuThang:'11/2026',TienLuong:'6800000'};
 const clean={...base,STT:'1',HoTen:'Lao Động Mẫu Một',MasoBHXH:'0000000000',Ghichu:'Đơn vị giả lập A'};
 const first={...base,STT:'2',HoTen:'Lao Động Mẫu Hai',CMND:'000000000000',NgaySinh:'01/01/2000',Ghichu:'Đơn vị giả lập B'};
 // The workbook exercises linking an optional supplied appendix. This is not
 // a rule that an annex must be universally required by the current VNPT importer.
 const appendix={STT:'2',HoTen:'Lao Động Mẫu Hai',NgaySinh:'01/01/2000',CMND:'000000000000',Ghichu:'Phụ lục đối chiếu giả'};
 const reject=async(groups,re)=>{
  const book=await load();
  await assert.rejects(()=>B.fillData(book,B.formRows(book,groups)),re);
 };
 await reject({'Dữ Liệu':[clean,first],'Phụ lục':[{...appendix,STT:'3'}]},/ID không có/);
 await reject({'Dữ Liệu':[clean,{...first,STT:'1'}]},/trùng ID/);
 await reject({'Dữ Liệu':[clean,{...first,CMND:''}]},/cần giấy tờ và ngày sinh/);
 const book=await load(), outFile=await B.fillData(book,B.formRows(book,{'Dữ Liệu':[clean,first],'Phụ lục':[appendix]}));
 assert.deepEqual(outFile.counts,[['Dữ Liệu',2],['Phụ lục',1],['Bảng kê',0]]);
 fs.writeFileSync(out,outFile.bytes,{flag:'wx'});
 console.log('PASS 4 workbook scenarios: 2 main rows, 1 linked appendix; orphan, duplicate and missing identity rejected.');
 console.log('Synthetic only; VNPT Windows draft import not exercised.');
})().catch(e=>{console.error(e.message);process.exitCode=1;});

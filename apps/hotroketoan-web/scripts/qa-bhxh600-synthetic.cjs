'use strict';
// Offline integration; never reads a worker-data file or a VNPT template.
// node --test scripts/qa-bhxh600-synthetic.cjs (requires local JSDOM).
const t = require('node:test'), a = require('node:assert/strict');
const {JSDOM}=require('jsdom'), {createHash,webcrypto}=require('node:crypto');
const {readFileSync}=require('node:fs'), vm=require('node:vm');
const Excel=require('../dist/mst-vendor/xlsx.full.min.js'), Draft=require('../dist/vat-engine.js');
const {DOMParser,XMLSerializer}=new JSDOM('').window;
const VatInput=vm.runInNewContext(readFileSync(require.resolve('../dist/vat-input.js'),'utf8')+'\nVatInput;', {DOMParser,TextDecoder,Blob,DecompressionStream});
const names=['Dữ Liệu','Phụ lục','Bảng kê','Tổng hợp ','Phiên bản'];
const sigs=[['STT','HoTen','MasoBHXH','TenLoaiKhaiBao','Loai','TenPhuongAn','PhuongAn','CMND','NgaySinh','TuThang','TienLuong'],['STT','HoTen','CMND','NgaySinh'],['STT','HoTen']];
const version='SYNTHETIC TEST ONLY', opts=['Tăng lao động','Tăng mức lương','Giảm lao động','Giảm mức lương','Khác'];
const fingerprint=createHash('sha256').update(JSON.stringify([version,sigs])).digest('hex');
// Inject only the synthetic fingerprint in this isolated VM. Separately assert
// the unchanged production code rejects the unregistered workbook.
const src=readFileSync(require.resolve('../dist/bhxh.js'),'utf8')+'\nBhxh;';
const init=(synthetic)=>vm.runInNewContext(synthetic?src.replace(/const hash600='[a-f0-9]{64}'/, "const hash600='"+fingerprint+"'"):src,
 {DOMParser,XMLSerializer,Blob,File,TextEncoder,crypto:webcrypto,VatInput,VatDraft:Draft});
function fixture(){
 const wb=Excel.utils.book_new();
 sigs.forEach((keys,i)=>{
  const ws=Excel.utils.aoa_to_sheet([[],[],keys]);
  if(i===0){
   ws['!ref']='A3:K5';
   for(const r of [4,5]){
    ws['E'+r]={t:'n',v:0,f:'VLOOKUP(D'+r+',A1:B2,2,FALSE)'};
    ws['G'+r]={t:'n',v:0,f:'VLOOKUP(F'+r+',A1:B2,2,FALSE)'};
   }
  }
  Excel.utils.book_append_sheet(wb,ws,names[i]);
 });
 const lookup=[];
 for(const [i,name] of opts.entries())lookup[24+i]=[null,name,String(i+1)];
 lookup[42]=[null,'TM - Tăng mới','TM','1'];
 // Other catalogue entries are synthetic placeholders unused by the ca tests.
 for(let i=0;i<29;i++){
  const id='Z'+String.fromCharCode(65+i%26);
  lookup[43+i]=[null,id+' - Giả lập',id,String(i<26?2:3)];
 }
 Excel.utils.book_append_sheet(wb,Excel.utils.aoa_to_sheet(lookup),names[3]);
 Excel.utils.book_append_sheet(wb,Excel.utils.aoa_to_sheet([[version]]),names[4]);
 return new File([Excel.write(wb,{type:'buffer',bookType:'xlsx'})],'synthetic-600.xlsx');
}
const bookFile=fixture(), prod=init(false), demo=init(true);
const base={TenLoaiKhaiBao:'Tăng lao động',TenPhuongAn:'TM - Tăng mới',TuThang:'11/2026',TienLuong:'6800000'};
const existing={...base,STT:'1',HoTen:'Người Mẫu Một',MasoBHXH:'0000000000'};
const first={...base,STT:'2',HoTen:'Người Mẫu Hai',CMND:'000000000001',NgaySinh:'29/02/2000'};
async function run(rows, appendix=[]){
 const b=await demo.open(bookFile,'600');
 return demo.fillData(b,demo.formRows(b,{'Dữ Liệu':rows,'Phụ lục':appendix}));
}
t('unchanged production fingerprint rejects synthetic workbook',async()=>{
 await a.rejects(prod.open(bookFile,'600'),/phiên bản hoặc cột mới/);
});
t('XLSX round-trip preserves date text, a blank date, leading zeros and formula caches',async()=>{
 const out=await run([existing,first]);
 const wb=Excel.read(out.bytes,{type:'array'});
 const sh=wb.Sheets['Dữ Liệu'];
 a.deepEqual(JSON.parse(JSON.stringify(out.counts)),[['Dữ Liệu',2],['Phụ lục',0],['Bảng kê',0]]);
 a.equal(sh.C4.t,'s'); a.equal(sh.C4.v,'0000000000');
 a.equal(sh.I4,undefined); a.equal(sh.I5.v,'29/02/2000');
 a.equal(sh.H5.v,'000000000001');
 a.equal(sh.K5.v,6800000);
 a.equal(sh.E4.f,'VLOOKUP(D4,A1:B2,2,FALSE)'); a.equal(sh.E4.v,1);
 a.equal(sh.G5.f,'VLOOKUP(F5,A1:B2,2,FALSE)'); a.equal(sh.G5.v,'TM');
 a.deepEqual(wb.SheetNames,names);
});
t('XLSX export blocks existing code with invalid date',async()=>{
 await a.rejects(run([{...existing,NgaySinh:'29/02/2001'}]),/Dữ Liệu dòng 2: Ngày sinh không hợp lệ/);
});
t('XLSX export blocks first enrolment without a birth date',async()=>{
 await a.rejects(run([{...first,NgaySinh:''}]),/cần giấy tờ và ngày sinh/);
});
t('XLSX export blocks orphan appendix and duplicate row ID',async()=>{
 await a.rejects(run([existing,first],[{...first,STT:'3'}]),/ID không có/);
 await a.rejects(run([existing,{...first,STT:'1'}]),/trùng ID/);
});

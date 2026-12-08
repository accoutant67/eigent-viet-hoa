'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),XLSX=require('../dist/mst-vendor/xlsx.full.min.js');
const fixtures={
 inventory:['inv-', 'inventory-core.js','inventory-ui.js'],
 'cash-forecast':['cash-','cash-forecast-core.js','cash-forecast-ui.js']
};
function open(page){
 const [prefix,core,ui]=fixtures[page];
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM),read=n=>fs.readFileSync(path.resolve(__dirname,'../dist',n),'utf8');
 const dom=new JSDOM(read(page+'.html'),{runScripts:'outside-only'}),w=dom.window,$=id=>w.document.getElementById(prefix+id);
 const files=[];
 Object.assign(w,{TextDecoder,Blob,DecompressionStream});
 w.XLSX={...XLSX,writeFile:(book,filename)=>files.push({bytes:XLSX.write(book,{type:'buffer',bookType:'xlsx'}),filename})};
 w.eval(['vat-input.js','xlsx-workflow.js',core,ui].map(read).join('\n'));
 function upload(id,bytes,name='gia-lap.xlsx'){
  Object.defineProperty($(id),'files',{configurable:true,value:[{name,size:bytes.length,arrayBuffer:async()=>Uint8Array.from(bytes).buffer}]});
  $(id).dispatchEvent(new w.Event('change'));
 }
 const last=()=>{const q=files.at(-1);a.match(q.filename,/\.xlsx$/);return q.bytes;};
 return {$,upload,last,close:()=>dom.window.close()};
}
const workbook=rows=>{
 const book=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),'Nguon');
 return XLSX.write(book,{type:'buffer',bookType:'xlsx',compression:true});
};
const options={skip:!process.env.SKILL_TEST_JSDOM};
// Shift downloads use actual browser Blob files; see scripts/qa-shift-frame.py.
test('inventory accepts both downloaded Excel sample files and reconciles quantity',options,async()=>{
 const {$,upload,last,close}=open('inventory');
 try {
  $('sample').click();a.match($('status').textContent,/2 mã · 2\/2/);
  $('opening-sample').click();upload('opening',last());
  $('moves-sample').click();upload('moves',last());
  await $('run').onclick();$('save').click();
  const s=XLSX.read(last()).Sheets;
  a.equal(s.NhapXuatTon.A2.v,'0001');a.equal(s.NhapXuatTon.F2.v,'13.5');a.equal(s.NhapXuatTon.I2.v,'Khớp');
  a.equal(s.DongDaTinh.A3.v,3);
  upload('moves',Buffer.from('csv-like content'),'gia-danh.xlsx');await $('run').onclick();
  a.match($('status').textContent,/không phải Excel/);a.equal($('save').disabled,true);
 }finally{close();}
});
test('cash projection Excel preserves optional blank scenario, physical source rows and exact totals',options,async()=>{
 const {$,upload,last,close}=open('cash-forecast');
 try {
  $('sample').click();a.match($('status').textContent,/Đã tính 13 tuần/);
  $('sample-file').click();a.equal(XLSX.read(last()).Sheets.DuKien.A2.v,'A');
  upload('files',workbook([['id','ngay','loai','so_tien','ngay_kich_ban'],['A','2026-12-07','THU','500','2026-12-14'],[],['B','2026-12-13','CHI','1200']]));
  await $('run').onclick();$('save').click();
  const s=XLSX.read(last()).Sheets;
  a.equal(s.DuBao13Tuan.G2.v,'300');a.equal(s.DuBao13Tuan.K2.v,'-200');
  a.equal(s.Nguon.A3.v,4);a.equal(s.Nguon.D3.v,'2026-12-13');
 }finally{close();}
});

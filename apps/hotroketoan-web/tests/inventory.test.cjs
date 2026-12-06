'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const I=require('../dist/inventory-core'),{csv}=require('../dist/engine'),XLSX=require('../dist/mst-vendor/xlsx.full.min.js');
const m='ngay,so_ct,dong,ma_hang,don_vi,loai,so_luong\n';
const o='ma_hang,don_vi,ton_dau,ton_cuoi_doi_chieu\n';
const run=(x,y)=>I.report(csv(o+x),csv(m+y),'2026-11');
test('inventory exact decimal, chronology, leading-zero key and isolated units; reopen XLSX',()=>{
 const r=run('0004,cái,4,3.66\n010,hộp,20,\n','2026-11-09,X01,1,0004,cái,XUAT,1.5\n2026-11-04,N01,1,0004,cái,NHAP,1.125\n2026-11-03,N01,2,010,hộp,NHAP,0.5\n');
 a.deepEqual(r.summary,[['0004','cái','4','1.125','1.5','3.625','3.66','-0.035','Chênh'],['010','hộp','20','0.5','0','20.5','','','Chưa có kiểm kê']]);
 a.deepEqual(r.audit.filter(row=>row[4]==='0004').map(row=>[row[0],row[8]]),[[3,'5.125'],[2,'3.625']]);a.equal(r.heldMovements,0);
 const b=XLSX.utils.book_new();for(const [name,t] of I.exportTables(r))XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet(t),name);
 const reopened=XLSX.read(XLSX.write(b,{type:'buffer',bookType:'xlsx'}),{type:'buffer'});
 a.deepEqual(reopened.SheetNames,['NhapXuatTon','DongDaTinh','CanRa','PhamVi']);
 a.equal(reopened.Sheets.NhapXuatTon.A2.v,'0004');a.equal(reopened.Sheets.NhapXuatTon.H2.v,-0.035);a.equal(reopened.Sheets.NhapXuatTon.A2.t,'s');
 a.equal(reopened.Sheets.NhapXuatTon.H2.t,'n');a.equal(reopened.Sheets.DongDaTinh.H2.t,'n');
 a.equal(reopened.Sheets.NhapXuatTon.G3,undefined);

});
test('duplicates, bad date and wrong unit never alter a held item; valid unrelated item survives',()=>{
 const r=run('a,cái,1,1\nb,cái,1,\nc,cái,1,\n','2026-11-02,N01,01,a,cái,NHAP,1\n2026-11-02,N01,1,b,cái,NHAP,1\n2026-11-31,N02,1,a,hộp,NHAP,2\n2026-11-29,N03,1,c,cái,NHAP,1\n');
 a.equal(r.errors.length,3);a.equal(r.heldMovements,3);a.deepEqual(r.summary.map(l=>l[5]),['','','2']);
 a.match(r.errors[2][3],/Ngày.*Đơn vị/);
});
test('tolerance is zero; negative stock and unknown product are held, even if later receipt restores balance',()=>{
 const r=run('M,kg,0,0\n','2026-11-02,S,1,M,kg,XUAT,0.001\n2026-11-03,N,1,M,kg,NHAP,1\n2026-11-04,Q,1,Z,kg,NHAP,1\n');
 a.equal(r.audit.length,0);a.equal(r.heldMovements,3);a.equal(r.unassigned,true);a.match(r.errors[1][3],/Tồn chạy âm/);
});
test('no-activity periods and strict column/number handling',()=>{
 a.equal(run('X,cái,0,0\n','').summary[0][8],'Khớp');
 a.throws(()=>I.report(csv('ma_hang,don_vi\nX,g'),csv(m),'2026-11'),/tiêu đề/);
 a.equal(run('X,cái,0,0\n','2026-11-02,N,1,X,cái,NHAP,0.0001\n').heldMovements,1);
});
test('15-digit numeric limit, exact three decimals, blank, zero and fail-closed precision',()=>{
 const noAudit=[];
 const compiled=(value)=>I.exportTables({summary:[['0001','kg','0','',value,'0','','','Giữ để rà']],audit:noAudit,errors:[]})[0][1][1];
 for(const accepted of ['999999999999.999','0.001','-0.001','0','1000000000000','999999999999999']){
  const row=compiled(accepted);a.equal(row[4],Number(accepted));a.equal(row[3],undefined);a.equal(row[0],'0001');a.equal(row[5],0);
 }
 for(const tooPrecise of ['1000000000000.001','999999999999999.1','10000000000000000'])
  a.throws(()=>compiled(tooPrecise),/NhapXuatTon!E2/);
});
test('Inventory page uploads two Excel workbooks, downloads workbook, and invalidates old result',
 {skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM),fs=require('node:fs'),path=require('node:path');
 const here=path.resolve(__dirname,'../dist');
 const dom=new JSDOM(fs.readFileSync(path.join(here,'inventory.html'),'utf8'),{runScripts:'outside-only'});
 try{
  const w=dom.window,$=id=>w.document.getElementById(id);
  let downloaded=null;Object.assign(w,{TextDecoder,Blob,DecompressionStream});
  w.XLSX={...XLSX,writeFile:(book,name)=>{downloaded={name,bytes:XLSX.write(book,{type:'buffer',bookType:'xlsx'})};}};
  w.eval(['vat-input','xlsx-workflow','inventory-core','inventory-ui'].map(x=>fs.readFileSync(path.join(here,x+'.js'),'utf8')).join('\n'));
  $('inv-sample').click();a.match($('inv-status').textContent,/2\/2 dòng đã tính/);
  function input(id,rows,padded){
   const b=XLSX.utils.book_new(),ctl=$(id), sheet=XLSX.utils.aoa_to_sheet(rows);
   if(padded)sheet[padded].z='0000';
   XLSX.utils.book_append_sheet(b,sheet,'Nguon');
   const data=XLSX.write(b,{type:'buffer',bookType:'xlsx'});
   Object.defineProperty(ctl,'files',{configurable:true,value:[{name:id+'.xlsx',size:data.length,arrayBuffer:async()=>Uint8Array.from(data).buffer}]});ctl.dispatchEvent(new w.Event('change'));
  }
  input('inv-opening',[['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],['0009','cái','1','1.5']]);
  input('inv-moves',[['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong'],['2026-11-07','N1','1','0009','cái','NHAP','0.5']]);
  a.equal($('inv-save').disabled,true);
  await $('inv-run').onclick();a.match($('inv-status').textContent,/1\/1 dòng đã tính/);
  $('inv-save').click();a.equal(downloaded.name,'Doi-chieu-kho-2026-11.xlsx');
  const reopened=XLSX.read(downloaded.bytes,{type:'buffer'});
  a.equal(reopened.Sheets.NhapXuatTon.A2.v,'0009');a.equal(reopened.Sheets.NhapXuatTon.F2.v,1.5);
  input('inv-opening',[['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],[9,'cái','1','1.5']],'A2');
  await $('inv-run').onclick();a.match($('inv-status').textContent,/Tồn đầu.*ma_hang dòng Excel 2.*Văn bản/);a.equal($('inv-save').disabled,true);
  input('inv-opening',[['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],['0009','cái','1','1.5']]);
  input('inv-moves',[['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong'],['2026-11-07',1,'1','0009','cái','NHAP','0.5']],'B2');
  await $('inv-run').onclick();a.match($('inv-status').textContent,/Nhập xuất.*so_ct dòng Excel 2.*Văn bản/);a.equal($('inv-save').disabled,true);
  $('inv-period').value='2026-12';$('inv-period').dispatchEvent(new w.Event('input'));a.equal($('inv-save').disabled,true);
 }finally{dom.window.close();}
});

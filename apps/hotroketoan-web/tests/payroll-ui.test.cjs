'use strict';
const {test}=require('node:test'), a=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const XLSX=require('../dist/mst-vendor/xlsx.full.min.js');
const enabled=!!process.env.SKILL_TEST_JSDOM;
const base=['ma_nv','ky_luong','luong_co_ban','phu_cap','bao_hiem','thue_khau_tru','khau_tru_khac','thuc_nhan_khai_bao'];
function fake(rows,extra){
 const b=XLSX.utils.book_new(), sh=XLSX.utils.aoa_to_sheet(rows);
 if(extra)extra(sh);
 XLSX.utils.book_append_sheet(b,sh,'BangLuong');
 const bytes=XLSX.write(b,{bookType:'xlsx',type:'array'});
 return {name:'gia-lap.xlsx',size:bytes.byteLength,arrayBuffer:async()=>bytes};
}
function env(){
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM);
 const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');
 const dom=new JSDOM(read('payroll.html'),{runScripts:'outside-only'});
 const w=dom.window,$=id=>w.document.getElementById('payroll-'+id), captured={};
 w.TextDecoder=TextDecoder;w.Blob=Blob;w.DecompressionStream=DecompressionStream;
 w.XLSX={...XLSX,writeFile(b,name){captured.name=name;captured.bytes=XLSX.write(b,{bookType:'xlsx',type:'buffer'});}};
 w.eval(['vat-input.js','xlsx-workflow.js','payroll-reconcile.js','payroll-ui.js'].map(read).join('\n'));
 const drop=(...files)=>$('drop').ondrop({preventDefault(){},dataTransfer:{files}});
 const sheets=()=>XLSX.read(captured.bytes,{type:'buffer'}).Sheets;
 return {dom,w,$,captured,drop,sheets};
}
test('offline payroll page downloads synthetic input and signed amount comparison as native XLSX',{skip:!enabled},async()=>{
 const {dom,w,$,captured,sheets}=env();
 try{
  a.match(w.document.querySelector('meta[http-equiv="Content-Security-Policy"]').content,/connect-src 'none'/);
  a.match($('file').accept,/^\.xlsx/);
  $('sample').click();a.equal(captured.name,'bang_luong_gia_lap.xlsx');
  a.deepEqual(XLSX.utils.sheet_to_json(sheets().BangLuong,{header:1})[0],base);
  a.equal(sheets().BangLuong.A2.t,'s');a.equal(sheets().BangLuong.A2.v,'001');
  await $('demo').onclick();a.match($('status').textContent,/Giả lập.*1 khớp.*1 lệch.*1 không tính/);
  a.match($('result').textContent,/Tổng chỉ gồm dòng có thể tính/);
  $('save').click();a.equal(captured.name,'gia_lap_doi_chieu_luong_2026-11.xlsx');
  const sh=sheets().DoiChieu;
  a.equal(sh.B2.v,'001');a.equal(sh.B2.t,'s');a.equal(sh.N3.v,1000);a.equal(sh.N3.t,'n');
  a.equal(sh.D4.v,'Không tính');a.equal(sh.D5.v,'Tổng các dòng tính được');
 }finally{dom.window.close();}
});
test('drop a real XLSX, handle invalid columns/slips, and reject stale output',{skip:!enabled},async()=>{
 const {dom,w,$,drop,sheets}=env();
 try{
  $('period').value='2026-11';
  const source=fake([base,[],['=DEMO','2026-11',1000,0,0,0,0,999]]);
  drop(source);await $('run').onclick();a.match($('status').textContent,/xác nhận/);
  $('confirm').checked=true;await $('run').onclick();$('save').click();
  a.match($('status').textContent,/1 lệch/);
  const sh=sheets().DoiChieu;
  a.deepEqual([sh.A2.v,sh.B2.v,sh.B2.f,sh.N2.v],[3,'=DEMO',undefined,-1]);
  let finish;
  drop({...source,arrayBuffer:()=>new Promise(resolve=>{finish=resolve;})});
  $('confirm').checked=true;const stale=$('run').onclick();
  $('period').value='2026-12';$('period').dispatchEvent(new w.Event('input'));
  finish(await source.arrayBuffer());
  await stale;a.equal($('save').disabled,true);a.match($('status').textContent,/Chưa đối chiếu/);
  drop(fake([[...base,'ho_ten']]));$('confirm').checked=true;await $('run').onclick();
  a.match($('status').textContent,/Tiêu đề Excel cần/);a.equal($('save').disabled,true);
  drop({...source,name:'not-accepted.csv'});$('confirm').checked=true;await $('run').onclick();
  a.match($('status').textContent,/\.xlsx/);a.equal($('save').disabled,true);
 }finally{dom.window.close();}
});
test('formula source is refused; excessive numeric precision stays text in report',{skip:!enabled},async()=>{
 const {dom,$,drop,sheets}=env();
 try{
  $('period').value='2026-11';
  const data=[base,['001','2026-11','9007199254740993',0,0,0,0,'9007199254740993']];
  drop(fake(data,sh=>{sh.C2={t:'n',v:10,f:'5+5'};}));$('confirm').checked=true;await $('run').onclick();
  a.match($('status').textContent,/công thức/);a.equal($('save').disabled,true);
  drop(fake(data));$('confirm').checked=true;await $('run').onclick();$('save').click();
  a.equal(sheets().DoiChieu.M2.v,'9007199254740993');a.equal(sheets().DoiChieu.M2.t,'s');
 }finally{dom.window.close();}
});
test('numeric employee identifiers with zero-padding cannot silently become another person',{skip:!enabled},async()=>{
 const {dom,$,drop,sheets}=env();
 try{
  $('period').value='2026-11';
  // 1 displays as 001, but its original employee ID is ambiguous. Refuse even if the totals balance.
  const input=[base,['001','2026-11',1001,499,125,50,25,1300],[1,'2026-11',901,99,90,10,1,899]];
  drop(fake(input,sh=>{sh.A3.z='000';}));
  $('confirm').checked=true;await $('run').onclick();
  a.match($('status').textContent,/Mã nhân viên.*dòng Excel 3.*Văn bản/);
  a.equal($('save').disabled,true);
  // If explicitly confirmed, text 001 and text 1 are separate identifiers.
  input[2][0]='1';
  drop(fake(input));$('confirm').checked=true;await $('run').onclick();$('save').click();
  a.match($('status').textContent,/2 khớp.*0 lệch.*0 không tính/);
  const sh=sheets().DoiChieu;
  a.deepEqual([sh.B2.v,sh.B3.v,sh.B2.t,sh.B3.t],['001','1','s','s']);
  a.deepEqual([sh.K2.v,sh.L2.v,sh.M2.v,sh.N2.v],[1500,200,1300,0]);
  a.deepEqual([sh.K3.v,sh.L3.v,sh.M3.v,sh.N3.v],[1000,101,899,0]);
  a.deepEqual([sh.K4.v,sh.L4.v,sh.M4.v,sh.N4.v],[2500,301,2199,0]);
 }finally{dom.window.close();}
});
test('changing months clears confirmation and detaches the demo workbook',{skip:!enabled},async()=>{
 const {dom,w,$,drop,captured,sheets}=env();
 function period(value){
  $('period').value=value;$('period').dispatchEvent(new w.Event('input'));
 }
 try{
  await $('demo').onclick();a.equal($('save').disabled,false);
  period('2026-12');a.equal($('confirm').checked,false);a.equal($('save').disabled,true);
  $('confirm').checked=true;await $('run').onclick();a.match($('status').textContent,/Chọn đúng một tệp/);
  a.equal($('save').disabled,true);
  drop(fake([base,['0007','2026-12',1200,100,150,10,0,1141]]));
  $('confirm').checked=true;await $('run').onclick();$('save').click();
  a.equal(captured.name,'doi_chieu_luong_2026-12.xlsx');a.equal(sheets().DoiChieu.N2.v,1);
  period('2026-11');a.equal($('confirm').checked,false);
  await $('run').onclick();a.match($('status').textContent,/xác nhận/);a.equal($('save').disabled,true);
 }finally{dom.window.close();}
});

test('a date-formatted Excel salary cell never silently becomes a VND amount',{skip:!enabled},async()=>{
 const {dom,$,drop,sheets}=env();
 const cols=[base[1],base[0],...base.slice(2)];
 const rows=[[],cols,['2026-11','0007',45000,5000,2000,0,0,48000]];
 try{
  $('period').value='2026-11';
  const attempt=async source=>{drop(source);$('confirm').checked=true;await $('run').onclick();};
  await attempt(fake(rows,sh=>{sh.C3.z='yyyy-mm-dd';}));
  a.match($('status').textContent,/C3.*ngày\/giờ/);
  a.equal($('save').disabled,true);
  await attempt(fake(rows,sh=>{sh.C3.z='#,##0';}));
  a.match($('status').textContent,/1 khớp.*0 lệch.*0 không tính/);
  $('save').click();
  const sh=sheets().DoiChieu;
  a.deepEqual([sh.A2.v,sh.B2.v,sh.B2.t,sh.E2.v,sh.M2.v,sh.N2.v],[3,'0007','s',45000,48000,0]);
  for (const format of ['m/d/yy','hh:mm','[h]:mm:ss']){
   await attempt(fake(rows,sh=>{sh.G3.z=format;}));
   a.match($('status').textContent,/G3.*ngày\/giờ/);
   a.equal($('save').disabled,true);
  }
 }finally{dom.window.close();}
});

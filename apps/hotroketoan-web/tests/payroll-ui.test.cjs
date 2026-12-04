'use strict';
const {test}=require('node:test'), a=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const E=require('../dist/engine.js');
const enabled=!!process.env.SKILL_TEST_JSDOM;
const base='ma_nv,ky_luong,luong_co_ban,phu_cap,bao_hiem,thue_khau_tru,khau_tru_khac,thuc_nhan_khai_bao';
const fake=(content,name='gia-lap.csv')=>{
 const bytes=new TextEncoder().encode(content);
 return {name,size:bytes.length,arrayBuffer:async()=>bytes.buffer};
};
function env(){
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM);
 const read=n=>fs.readFileSync(path.join(__dirname,'../dist',n),'utf8');
 const dom=new JSDOM(read('payroll.html'),{runScripts:'outside-only'});
 const w=dom.window,$=id=>w.document.getElementById('payroll-'+id), captured={};
 w.TextDecoder=TextDecoder; w.Blob=Blob;
 w.URL.createObjectURL=blob=>{captured.blob=blob;return 'blob:test';};
 w.URL.revokeObjectURL=()=>{};
 w.HTMLAnchorElement.prototype.click=function(){captured.name=this.download;};
 w.eval(['engine.js','payroll-reconcile.js','payroll-ui.js'].map(read).join('\n'));
 const drop=(...files)=>$('drop').ondrop({preventDefault(){},dataTransfer:{files}});
 return {dom,w,$,captured,drop};
}
test('payment screen is offline; synthetic sample and detailed discrepancy CSV download',{skip:!enabled},async()=>{
 const {dom,w,$,captured}=env();
 try{
  a.match(w.document.querySelector('meta[http-equiv="Content-Security-Policy"]').content,/connect-src 'none'/);
  $('sample').click();a.equal(captured.name,'bang_luong_gia_lap.csv');
  a.deepEqual(E.csv(await captured.blob.text())[0],base.split(','));
  await $('demo').onclick();a.match($('status').textContent,/Giả lập.*1 khớp.*1 lệch.*1 không tính/);
  a.match($('result').textContent,/Tổng chỉ gồm dòng có thể tính/);
  $('save').click();
  a.equal(captured.name,'gia_lap_doi_chieu_luong_2026-11.csv');
  const csv=E.csv(await captured.blob.text());
  a.deepEqual(csv.slice(1,4).map(r=>[r[0],r[1],r[3],r[13]]),[
   ['2','001','Khớp','0'],['3','002','Lệch','1000'],['4','003','Không tính','']]);
 }finally{dom.window.close();}
});
test('drop a CSV; reject stale output after file or period change and reject excess PII columns',{skip:!enabled},async()=>{
 const {dom,w,$,captured,drop}=env();
 try{
  $('period').value='2026-11';
  drop(fake(base+'\n\n=DEMO,2026-11,1000,0,0,0,0,999'));
  await $('run').onclick();a.match($('status').textContent,/xác nhận/);
  $('confirm').checked=true;
  await $('run').onclick();$('save').click();
  a.match($('status').textContent,/1 lệch/);
  const cells=E.csv(await captured.blob.text());
  a.deepEqual([cells[1][0],cells[1][1],cells[1][13]],['3',"'=DEMO",'-1']);
  let finish;
  drop({name:'old.csv',size:100,arrayBuffer:()=>new Promise(resolve=>{finish=resolve;})});
  $('confirm').checked=true;
  const stale=$('run').onclick();
  $('period').value='2026-12';$('period').dispatchEvent(new w.Event('input'));
  finish(await fake(base+'\n001,2026-11,1000,0,0,0,0,1000').arrayBuffer());
  await stale;a.equal($('save').disabled,true);a.match($('status').textContent,/Chưa đối chiếu/);
  drop(fake(base+',ho_ten'));$('confirm').checked=true;await $('run').onclick();
  a.match($('status').textContent,/đúng 8 cột/);a.equal($('save').disabled,true);
  drop(fake(base),fake(base));a.match($('file-status').textContent,/Chỉ chọn một/);
 }finally{dom.window.close();}
});

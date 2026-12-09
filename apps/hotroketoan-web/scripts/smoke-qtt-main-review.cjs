'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {mkdirSync,writeFileSync}=require('node:fs'),{join}=require('node:path');
const X=require('../dist/mst-vendor/xlsx.full.min.js'),Q=require('../dist/qtt-051.js'),R=require('../dist/qtt-052.js');
const base=process.env.SKILL_TEST_URL;
const mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function source(data){
 const b=X.utils.book_new();
 X.utils.book_append_sheet(b,X.utils.aoa_to_sheet(data),'Giả lập');
 return {name:'Nguon.xlsx',mimeType,buffer:Buffer.from(X.write(b,{type:'array',bookType:'xlsx'}))};
}
function form(year,delta=0,mode='original'){
 const b=X.utils.book_new();
 const s={'!ref':'B1:U75',B1:{t:'s',v:'TỜ KHAI QUYẾT TOÁN THUẾ THU NHẬP CÁ NHÂN - MẪU 05/QTT-TNCN'}};
 for(const [i,r,v] of [[23,60,43100000],[24,61,35100000],[25,62,8000000],[31,73,3710000],[32,74,2110000+delta],[33,75,1600000]]){
  s['R'+r]={t:'s',v:'['+i+']'};s['U'+r]={t:'n',v};
 }
 if(mode==='missing')delete s.U75;
 X.utils.book_append_sheet(b,s,'05');
 X.utils.book_append_sheet(b,X.utils.aoa_to_sheet([['giả lập']]),'05-1');
 X.utils.book_append_sheet(b,X.utils.aoa_to_sheet([['giả lập']]),'05-2');
 X.utils.book_append_sheet(b,{'!ref':'U28:V48',U28:{t:'s',v:'loaiTKhai'},U29:{t:'s',v:'soLan'},U48:{t:'s',v:'nam'},V48:{t:'s',v:year}},'Header');
 return {name:'SOAT-XET-GIA-LAP.xls',mimeType:'application/vnd.ms-excel',buffer:Buffer.from(X.write(b,{type:'array',bookType:'biff8'}))};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--single-process','--disable-gpu']});
 try{
  const p=await b.newPage({viewport:{width:390,height:850}}),errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():(network.push(r.request().url()),r.abort()));
  await p.goto(base+'/tncn.html');
  await p.locator('#qtt-main-panel > summary').click();
  const f=x=>p.locator('#qtt-main-'+x);
  const first=form('2025'),one=source(Q.demo()),two=source(R.demo());
  if(process.env.SKILL_QTT_QA_FILES){
   const dir=process.env.SKILL_QTT_QA_FILES;mkdirSync(dir,{recursive:true});
   for(const [name,input] of [['main.xls',first],['one.xlsx',one],['two.xlsx',two]])writeFileSync(join(dir,name),input.buffer);
  }
  await f('form').setInputFiles(first);await f('one').setInputFiles(one);await f('two').setInputFiles(two);
  await f('run').click();await f('status').filter({hasText:'Cần xác nhận'}).waitFor();
  await f('scope').check();await f('run').click();await f('status').filter({hasText:'Khớp 6/6'}).waitFor();
  assert.equal(await f('rows').locator('dd').count(),6);
  const updated=Q.demo();updated[1][3]+=10;
  await f('one').setInputFiles(source(updated));assert.equal(await f('scope').isChecked(),false);
  await f('scope').check();await f('run').click();
  await f('status').filter({hasText:'2 chỉ tiêu lệch'}).waitFor();
  await f('rows').getByText('Tờ chính 35.100.000 · Đối chứng 35.100.010 · Lệch -10').waitFor();
  const missing=Q.demo();missing[1][6]='';
  await f('one').setInputFiles(source(missing));await f('scope').check();await f('run').click();
  await f('status').filter({hasText:'Thuế đã khấu trừ chưa xác nhận'}).waitFor();
  assert.equal(await f('rows').locator('dd').count(),0);
  await f('one').setInputFiles(one);
  await f('form').setInputFiles(form('2025',1));
  assert.equal(await f('scope').isChecked(),false);assert.equal(await f('rows').locator('dd').count(),0);
  await f('scope').check();await f('run').click();
  await f('status').filter({hasText:'1 chỉ tiêu lệch'}).waitFor();
  await f('rows').getByText('Tờ chính 2.110.001 · Đối chứng 2.110.000 · Lệch 1').waitFor();
  await f('form').setInputFiles(form('2025',0,'missing'));await f('scope').check();await f('run').click();
  await f('status').filter({hasText:'[33] thiếu'}).waitFor();
  assert.equal(await f('rows').locator('dd').count(),0);
  await f('form').setInputFiles(form('2026'));await f('scope').check();await f('run').click();
  await f('status').filter({hasText:'Năm trong Header phải đúng 2025'}).waitFor();
  assert.equal(await f('rows').locator('dd').count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log('Chrome 390px: 6/6 amounts, one VND and source ten VND mismatches, missing values and wrong year blocked, scope reset, zero outbound requests.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});

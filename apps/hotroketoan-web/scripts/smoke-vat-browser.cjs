'use strict';
// Local browser smoke: install Playwright or use the available Playwright runtime.
const {chromium}=require('playwright'),a=require('node:assert/strict'),fs=require('node:fs'),V=require('../dist/vat-engine.js');
const origin=process.env.VAT_SMOKE_ORIGIN||'http://127.0.0.1:8544';
const sample=side=>Buffer.from(V.workbook({'Bảng hóa đơn':[V.header,...(side==='buy'?V.sample.slice(2):V.sample.slice(0,2))]}));
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
  for(const size of [{width:1440,height:900},{width:390,height:820}]){
   const page=await browser.newPage({viewport:size,acceptDownloads:true});
   const failures=[],outbound=[];
   page.on('pageerror',e=>failures.push(e.message));
   page.on('request',req=>{if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('blob:'))outbound.push(req.url());});
   await page.goto(origin+'/vat.html');
   const f=id=>page.locator('#vat-'+id);
   a.equal(await f('file-buy').getAttribute('accept'),'.xlsx');
   await f('file-buy').setInputFiles({name:'legacy.csv',mimeType:'text/csv',buffer:Buffer.from('a,b\n1,2')});
   await page.getByText('Chỉ nhận Excel .xlsx',{exact:false}).waitFor();
   a.equal(await f('export-xlsx').isDisabled(),true);
   const blankPending=page.waitForEvent('download');await f('template-blank').click();
   a.equal((await blankPending).suggestedFilename(),'KHONG_PHAT_SINH_TRANG.xlsx');
   await f('period').fill('2026-07');await f('ver').selectOption('TT89');
   await f('mst').fill('0000000001');await f('opening').fill('120000');await f('deduct').fill('240000');await f('scope').check();
   await f('file-buy').setInputFiles({name:'mua.xlsx',mimeType:'application/octet-stream',buffer:sample('buy')});
   await f('run').click();await page.getByText('Chọn cả hai bảng', {exact:false}).waitFor();
   const data=await page.evaluateHandle(bytes=>{
    const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(bytes)],'ban.xlsx'));return dt;
   },Array.from(sample('sell')));
   await f('drop-sell').dispatchEvent('drop',{dataTransfer:data});await f('run').click();
   await page.getByText('Đã điền bảng kê.',{exact:false}).waitFor();
   a.match(await f('results').innerText(),/660\.000/);
   a.equal(await f('export-xlsx').isDisabled(),true);await f('approve').check();
   const pending=page.waitForEvent('download');await f('export-xlsx').click();const excel=await pending;
   const buffer=await fs.promises.readFile(await excel.path());
   await f('file-convert').setInputFiles({name:excel.suggestedFilename(),mimeType:'application/octet-stream',buffer});
   const pendingXml=page.waitForEvent('download');await f('convert').click();const xml=await pendingXml;
   const content=await fs.promises.readFile(await xml.path(),'utf8');
   const standalone=page.waitForEvent('download');await f('export').click();const directXml=await standalone;
   a.match(directXml.suggestedFilename(),/\.xml$/);
   a.match(await fs.promises.readFile(await directXml.path(),'utf8'),/urn:skill-ke-toan:vat-review:v1/);

   a.match(content,/urn:skill-ke-toan:vat-review:v1/);a.match(content,/<ChiTieu ma="36"> 660000 /);
   if(process.env.VAT_SMOKE_OUTPUT){
    fs.writeFileSync(process.env.VAT_SMOKE_OUTPUT+'/ledger.xlsx',buffer);
    fs.writeFileSync(process.env.VAT_SMOKE_OUTPUT+'/review.xml',content);
   }
   await f('file-sell').setInputFiles({name:'sai-bang.xlsx',mimeType:'application/octet-stream',buffer:sample('buy')});
   await f('run').click();await page.getByText(/sai bảng mua vào\/bán ra/).first().waitFor();
   a.equal(await f('export-xlsx').isDisabled(),true);
   a.deepEqual(failures,[]);a.deepEqual(outbound,[]);
   a.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   if(size.width===390)a.equal(await page.evaluate(()=>document.querySelector('#vat-drop-sell').offsetTop>document.querySelector('#vat-drop-buy').offsetTop),true);
   console.log('PASS Chromium',size.width,'px: select + drop, row checks, download Excel, reimport Excel, download XML, reject wrong side, no upload.');
   await page.close();
  }
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

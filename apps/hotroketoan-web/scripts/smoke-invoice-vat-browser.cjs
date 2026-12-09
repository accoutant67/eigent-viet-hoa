'use strict';
// Local, synthetic workflow handoff. No request reaches a live site.
const {chromium}=require('playwright'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const V=require('../dist/vat-engine.js'),X=require('../dist/mst-vendor/xlsx.full.min.js');
const owner='0000000001',seller='0000000004',series='K26TEST',day='2026-07-02';
const registry=path.resolve(__dirname,'../dist'), origin='http://skill.local';
const invoice='<HDon xmlns="urn:synthetic"><DLHDon><TTChung><NLap>'+day+'</NLap><SHDon>0001</SHDon><KHHDon>'+series+'</KHHDon><DVTTe>VND</DVTTe></TTChung><NDHDon><NBan><MST>'+seller+'</MST></NBan><NMua><MST>'+owner+'</MST></NMua><TToan><TgTCThue>1000000</TgTCThue><TgTThue>100000</TgTThue><TgTTTBSo>1100000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>';
const mime={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const workbook=(header,rows)=>Buffer.from(V.workbook({DuLieu:[header,...rows]}));
const file=(name,buffer)=>({name,buffer,mimeType:name.endsWith('.xml')?'application/xml':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
const getDownload=async(page,button)=>{
 const pending=page.waitForEvent('download');await button.click();const dl=await pending;
 return {name:dl.suggestedFilename(),bytes:await fs.promises.readFile(await dl.path())};
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({acceptDownloads:true}),outbound=[],problems=[];
  page.on('pageerror',e=>problems.push(e.message));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==origin){outbound.push(u.href);return route.abort();}
   const target=path.resolve(registry,'.'+u.pathname);
   if(!target.startsWith(registry+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return route.fulfill({status:404,body:'Not found'});
   return route.fulfill({body:await fs.promises.readFile(target),contentType:mime[path.extname(target)]??'application/octet-stream'});
  });
  await page.goto(origin+'/invoice.html');
  const i=id=>page.locator('#inv-'+id), t=id=>page.locator('#vat-'+id);
  const xmlFile=file('hoa-don-gia-lap.xml',Buffer.from(invoice));
  const head=['ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong','mst_mua'];
  const invoiceXlsx=file('ban-sao-gia-lap.xlsx',workbook(head,[[day,'1',series,seller,'1000000','100000','1100000',owner]]));
  await i('period').fill('2026-07');await i('buyer').fill(owner);
  await i('file').setInputFiles([xmlFile,invoiceXlsx]);await i('run').click();
  await i('summary').getByText(/2 mục · 2 mục cần rà/).waitFor();
  a.equal(await i('rows').getByText(/Cùng MST người bán/).count(),2);
  await i('file').setInputFiles([xmlFile]);await i('run').click();
  await i('summary').getByText(/1 mục · 0 mục cần rà/).waitFor();
  const report=await getDownload(page,i('report'));a.equal(report.name,'SOAT_XET_HOA_DON.xlsx');
  const fromAudit=X.read(report.bytes,{type:'buffer'}).Sheets.SoatXet;
  a.equal(fromAudit.D2.v,'0001');a.equal(fromAudit.D2.t,'s');a.equal(fromAudit.F2.v,seller);a.equal(fromAudit.M2.v,owner);
  const [keys,first]=X.utils.sheet_to_json(fromAudit,{header:1,raw:true,defval:''});
  const source=Object.fromEntries(keys.map((key,index)=>[key,first[index]]));
  await page.goto(origin+'/vat.html');await t('period').fill('2026-07');await t('ver').selectOption('TT89');
  await t('mst').fill(owner);await t('opening').fill('0');await t('deduct').fill('100000');await t('scope').check();
  await t('file-sell').setInputFiles(file('khong-phat-sinh.xlsx',workbook(V.header,[])));
  // Manual review step: status and indicator codes are explicit, never inferred from XML or tax amounts.
  const src=V.header.map(k=>source[k]??'');
  await t('file-buy').setInputFiles(file('mua-chua-phan-loai.xlsx',workbook(V.header,[src])));await t('run').click();
  await t('results').getByText(/Chỉ nhận trạng thái NORMAL/).waitFor();a.equal(await t('approve').isDisabled(),true);
  const classify={...source,trang_thai:'NORMAL',ct_hang:'23',ct_thue:'24'};
  const bought=V.header.map(k=>classify[k]);
  const dup=bought.map((v,index)=>index===1?'1':v);
  await t('file-buy').setInputFiles(file('mua-bi-trung.xlsx',workbook(V.header,[bought,dup])));await t('run').click();
  await t('results').getByText(/Trùng bộ MST người bán/).first().waitFor();
  a.equal(await t('results').getByText(/Trùng bộ MST người bán/).count(),2);
  a.equal(await t('export-xlsx').isDisabled(),true);
  await t('file-buy').setInputFiles(file('mua-da-ra.xlsx',workbook(V.header,[bought])));await t('run').click();
  await t('status').getByText(/Đã điền bảng kê/).waitFor();await t('approve').check();
  const output=await getDownload(page,t('export-xlsx'));
  a.match(output.name,/BANG_KE\.xlsx$/);
  const final=X.read(output.bytes,{type:'buffer'}).Sheets;
  a.equal(final['Mua vào'].B2.v,'0001');a.equal(final['Mua vào'].B2.t,'s');a.equal(final['Mua vào'].E2.v,owner);
  const totals=new Map(X.utils.sheet_to_json(final.ChiTieu,{header:1,raw:true}).slice(1).map(row=>[String(row[0]),row[2]]));
  a.equal(totals.get('23'),1000000);a.equal(totals.get('24'),100000);a.equal(totals.get('25'),100000);
  await t('file-convert').setInputFiles(file(output.name,output.bytes));
  const xml=await getDownload(page,t('convert'));
  a.match(xml.bytes.toString(),/urn:skill-ke-toan:vat-review:v1/);
  a.match(xml.bytes.toString(),/DU_THAO_KHONG_NOP/);
  a.deepEqual(outbound,[]);a.deepEqual(problems,[]);
  console.log('PASS synthetic Chromium: invoice XML + Excel duplicate, review workbook handoff, missing classification/duplicate VAT export blocked, totals and internal XML round-trip, no network.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

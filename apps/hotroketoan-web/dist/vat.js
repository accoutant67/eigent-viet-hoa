'use strict';
(()=>{
 const $=id=>document.getElementById(id), f=id=>$('vat-'+id);
 const xlsxType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 const mk=(tag,label,cls)=>{const n=document.createElement(tag);if(label!=null)n.textContent=label;if(cls)n.className=cls;return n;};
 const inputs=['period','ver','mst','opening','deduct','scope'];
 let file=null,isSample=false,last=null,rev=0,templateFile=null,templateBusy=false;
 const split={buy:null,sell:null};let savedSource=null,convertFile=null,convertBusy=false;
 const sampleInputs={period:'2026-07',version:'TT89',taxpayer:'0000000001',opening:'120000',deductible:'240000',scope:true};
 function download(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type}));const a=mk('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 function invalidate(msg=''){
  rev++;last=null;savedSource=null;f('export-xlsx').disabled=true;f('approve').checked=false;f('approve').disabled=true;f('export').disabled=true;f('export-template').disabled=true;
  f('results').replaceChildren(mk('p','Chưa có kết quả mới.','hint'));f('status').textContent=msg;
 }
 function clear(side){
  if(side)split[side]=null;else file=null;
  const su=side?'-'+side:'';
  f('file'+su).value='';globalThis.WorkDraftFiles?.note('vat-file'+su,[]);f('filename'+su).textContent='Chưa chọn tệp.';
 }
 function validFile(x){return Boolean(x&&/\.xlsx$/i.test(x.name)&&x.size>0&&x.size<=15*1024*1024);}
 async function readExcel(x){
  if(!validFile(x))throw Error('Chỉ nhận Excel .xlsx, tối đa 15 MiB mỗi tệp.');
  try{return await VatInput.getSheets(x);}
  catch(e){if(/CSV|TSV/i.test(e.message||''))throw Error('Không đọc được gói Excel. Hãy lưu lại dưới dạng Excel .xlsx rồi thử lại.');throw e;}
 }
 function setFile(x,side=''){
  const fromDemo=isSample, wasReviewed=Boolean(last), wasCombined=Boolean(file);
  const replaced=Boolean(file||(side?split[side]:split.buy||split.sell));
  if(fromDemo){
   for(const source of ['', 'buy','sell'])clear(source);
   for(const id of ['mst','opening','deduct'])f(id).value='';
   f('scope').checked=false;
  }else{
   if(!side){clear('buy');clear('sell');}else clear('');
   if(replaced||wasReviewed){
    f('scope').checked=false;
    // The confirmed deductible input tax depends on the reviewed invoice set.
    if(side!=='sell'||wasCombined)f('deduct').value='';
   }
  }
  isSample=false;invalidate(
   fromDemo?'Đã bỏ số và mã số thuế giả lập. Nhập thông tin hồ sơ đang rà soát.':
   (replaced||wasReviewed)?'Nguồn đã đổi. Kiểm lại phạm vi và các số cần xác nhận.':''
  );const su=side?'-'+side:'';
  if(side)split[side]=null;else file=null;
  if(!x){f('filename'+su).textContent='Chưa chọn tệp.';return;}
  if(!validFile(x)){
   clear(side);f('status').textContent='Chỉ nhận Excel .xlsx, tối đa 15 MiB mỗi tệp.';return;
  }
  globalThis.WorkDraftFiles?.note('vat-file'+su,[x]);
  if(side)split[side]=x;else{file=x;f('combined').open=true;}
  f('filename'+su).textContent=x.name;
 }
 function fillSample(){
  for(const side of ['', 'buy','sell'])clear(side);
  isSample=true;f('filename-buy').textContent='2 hóa đơn mua vào giả lập.';
  f('filename-sell').textContent='2 hóa đơn bán ra giả lập.';
  f('period').value=sampleInputs.period;f('ver').value=sampleInputs.version;f('mst').value=sampleInputs.taxpayer;f('opening').value=sampleInputs.opening;f('deduct').value=sampleInputs.deductible;f('scope').checked=true;
  invalidate('Đã nạp dữ liệu giả.');void run();
 }
 function draw(x){
  const format=new Intl.NumberFormat('vi-VN'), stats=mk('div',null,'stats');
  for(const [v,t] of [[x.lineCount,'Dòng đầu vào'],[x.rows.length,'Qua bước rà'],[x.errors.length,'Ngoại lệ']]){
   const block=mk('div');block.append(mk('b',v),mk('span',t));stats.append(block);
  }
  const area=f('results');area.replaceChildren(stats);
  if(x.errors.length){
   const warn=mk('div',null,'notice'),list=mk('ul');
   warn.append(mk('b','Chưa xuất tệp: còn ngoại lệ.'));
   for(const a of x.errors.slice(0,30))list.append(mk('li',a.ref+': '+a.reason));
   warn.append(list);if(x.errors.length>30)warn.append(mk('p','Chỉ hiển thị 30 lỗi đầu. Sửa các lỗi rồi chạy lại.'));
   area.append(warn);return;
  }
  const wrap=mk('div',null,'vat-table-wrap'),t=mk('table',null,'vat-table'),h=mk('thead'),head=mk('tr'),b=mk('tbody');
  t.append(mk('caption','Chỉ tiêu soát xét · '+x.version+' · '+x.period));
  for(const s of ['Mã','Diễn giải','VND']){const c=mk('th',s);c.scope='col';head.append(c);}h.append(head);
  for(const k of VatDraft.order){const row=mk('tr');row.append(mk('td','['+k+']'),mk('td',VatDraft.labels[k]),mk('td',x.summary[k]===null?'Chưa xác nhận':format.format(x.summary[k]),'amount'));b.append(row);}
  t.append(h,b);wrap.append(t);area.append(wrap);
  if(x.complete)area.append(mk('p','Đã đối chiếu độc lập 18 chỉ tiêu từ các dòng qua rà.','hint'));
  if(x.summary['22']===null||x.summary['25']===null)area.append(mk('p','Có chỉ tiêu chưa xác nhận; số chưa xác nhận để trống trong cặp dự thảo.','hint'));
  f('approve').disabled=!x.complete;
 }
 async function run(){
  invalidate('Đang soát dữ liệu…');const tick=rev;
  const options={period:f('period').value,version:f('ver').value,taxpayer:f('mst').value,opening:f('opening').value,deductible:f('deduct').value,scope:f('scope').checked};
  try{
   const sides=[['buy','Mua',VatDraft.sample.slice(2)],['sell','Bán',VatDraft.sample.slice(0,2)]];
   let sources;
   if(isSample)sources=sides.map(([,side,rows])=>({side,sheets:[{name:'Giả lập',rows:[VatDraft.header,...rows]}]}));
   else if(file)sources=[{sheets:await readExcel(file)}];
   else{
    if(!split.buy||!split.sell)throw Error('Chọn cả hai bảng mua vào và bán ra. Nếu một bên không phát sinh, dùng bảng trống có tiêu đề.');
    sources=await Promise.all(sides.map(async ([k,side])=>({side,sheets:await readExcel(split[k])})));
   }
   if(tick!==rev)return;
   const {x,sourceRows}=VatLedger.review(sources,options);
   if(x.complete&&!file&&!isSample){
    const combinedRate=sourceRows.some(r=>r.declaredRate);
    const merged=VatDraft.workbook({'Bảng kê đã gộp':[[...VatDraft.header,...(combinedRate?['Thuế suất GTGT']:[])],
     ...sourceRows.map(r=>[...VatDraft.header.map(k=>r[k]),...(combinedRate?[r.declaredRate]:[])])]});
    savedSource=new File([merged],'01GTGT_HAI_BANG_DA_GOP.xlsx',{type:xlsxType});
   }
   last=x.complete?x:null;draw(x);f('status').textContent=x.complete?'Đã điền bảng kê. Kiểm chỉ tiêu rồi xác nhận để tải.':'Đã rà dữ liệu; cần xử lý ngoại lệ trước.';
  }catch(e){if(tick===rev)f('status').textContent=e.message||'Không đọc được tệp.';}
 }
 for(const id of inputs)f(id).addEventListener(id==='scope'?'change':'input',()=>{
  if(!['period','ver','mst'].includes(id)){invalidate();return;}
  const hadChecks=f('scope').checked||f('opening').value!==''||f('deduct').value!=='';
  f('scope').checked=false;f('opening').value='';f('deduct').value='';
  invalidate(hadChecks?'Đã đổi mẫu, kỳ hoặc MST. Nhập lại [22], [25] và xác nhận mới.':'');
 });
 function bindDrop(suf,onFile,onInvalid){
  const drop=f('drop'+suf), input=f('file'+suf);
  input.addEventListener('change',e=>onFile(e.target.files?.[0]));
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over');});
  drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
  drop.addEventListener('drop',e=>{
   e.preventDefault();drop.classList.remove('over');input.value='';
   const files=e.dataTransfer.files;
   if(files.length!==1){onFile(null);onInvalid();return;}onFile(files[0]);
  });
 }
 for(const side of ['', 'buy','sell'])bindDrop(side?'-'+side:'',x=>setFile(x,side),()=>{f('status').textContent='Thả đúng một tệp vào mỗi ô.';});
 bindDrop('-convert',x=>{
  convertFile=x&&validFile(x)?x:null;
  f('filename-convert').textContent=convertFile?.name??'Chưa chọn tệp.';
  f('convert').disabled=!convertFile||convertBusy;
  f('convert-status').textContent=x&&!convertFile?'Chọn Excel .xlsx do trang này tạo, tối đa 15 MB.':'';
 },()=>{f('convert-status').textContent='Chỉ thả một Excel bảng kê.';});
 f('convert').onclick=async()=>{
  if(!convertFile||convertBusy)return;
  const chosen=convertFile;convertBusy=true;f('convert').disabled=true;f('convert-status').textContent='Đang kiểm tra Excel…';
  try{
   const result=VatLedger.convert(await readExcel(chosen));
   if(convertFile!==chosen)return;
   download(result.name,result.xml,'application/xml');
   f('convert-status').textContent='Đã tạo XML nội bộ. Không nhập tệp này vào HTKK.';
  }catch(e){if(convertFile===chosen)f('convert-status').textContent=e.message||'Không đọc được Excel.';}
  finally{convertBusy=false;f('convert').disabled=!convertFile;}
 };
 f('run').onclick=run;
 f('example').onclick=fillSample;
 for(const [button,name,sheet,rows] of [
  ['template','MUA_VAO_GIA_LAP.xlsx','Mua vào',VatDraft.sample.slice(2)],
  ['template-sell','BAN_RA_GIA_LAP.xlsx','Bán ra',VatDraft.sample.slice(0,2)],
  ['template-blank','KHONG_PHAT_SINH_TRANG.xlsx','Không phát sinh',[]]
 ])f(button).onclick=()=>download(name,VatDraft.workbook({[sheet]:[VatDraft.header,...rows]}),xlsxType);
 function syncExport(){
  f('export').disabled=f('export-xlsx').disabled=!last||!f('approve').checked;
  f('export-template').disabled=!last||!f('approve').checked||!templateFile||templateBusy;
 }
 f('approve').addEventListener('change',syncExport);
 f('template-file').addEventListener('change',e=>{
  templateFile=e.target.files?.[0]||null;
  syncExport();
 });
 f('export-template').onclick=async()=>{
  if(!last||!f('approve').checked||!templateFile||templateBusy)return;
  const request=last,template=templateFile,tick=rev;
  templateBusy=true;syncExport();
  try{
   VatAudit.verify(request);
   const x=await VatTemplate.fill(template,request);
   if(tick!==rev||template!==templateFile||!f('approve').checked)return;
   download('01GTGT_'+x.version+'_'+request.period+'_BAN_SAO_SOAT_XET.xlsx',x.bytes,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
   f('status').textContent='Đã tải bản sao mẫu với '+x.cellsWritten+' ô chỉ tiêu. Chưa điền thông tin doanh nghiệp và kỳ, không dùng để nộp.';
  }catch(e){if(tick===rev)f('status').textContent=e.message;}finally{templateBusy=false;syncExport();}
 };
 document.addEventListener('vat-session-export',e=>e.detail.provide({source:file||savedSource,sample:isSample,pendingSplit:Boolean((split.buy||split.sell)&&!savedSource)}));
 document.addEventListener('vat-session-import',e=>{
  const {source,sample}=e.detail;
  for(const side of ['', 'buy','sell'])clear(side);
  f('template-file').value='';templateFile=null;
  if(source)setFile(source);
  else if(sample){file=null;isSample=true;f('filename-buy').textContent=f('filename-sell').textContent='Đã mở dữ liệu giả lập.';invalidate();}
  else setFile(null);
 });
 f('export-xlsx').onclick=()=>{
  if(!last||!f('approve').checked)return;
  VatAudit.verify(last);download('01GTGT_'+last.version+'_'+last.period+'_BANG_KE.xlsx',VatDraft.xlsx(last),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
 };
 f('export').onclick=()=>{
  if(!last||!f('approve').checked)return;
  VatAudit.verify(last);download('SOAT_XET_01GTGT_'+last.version+'_'+last.period+'.xml',VatDraft.xml(last),'application/xml');
  f('status').textContent='Đã tải XML soát xét nội bộ. Không nhập tệp này vào HTKK.';
 };
})();

'use strict';
(()=>{
 const $=id=>document.getElementById(id), f=id=>$('vat-'+id);
 const mk=(tag,label,cls)=>{const n=document.createElement(tag);if(label!=null)n.textContent=label;if(cls)n.className=cls;return n;};
 const inputs=['period','ver','mst','opening','deduct','scope'];
 let file=null,isSample=false,last=null,rev=0,templateFile=null,templateBusy=false;
 const sampleInputs={period:'2026-07',version:'TT89',taxpayer:'0000000001',opening:'120000',deductible:'240000',scope:true};
 function download(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type}));const a=mk('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 function invalidate(msg=''){
  rev++;last=null;f('approve').checked=false;f('approve').disabled=true;f('export').disabled=true;f('export-template').disabled=true;
  f('results').replaceChildren(mk('p','Chưa có kết quả mới.','hint'));f('status').textContent=msg;
 }
 function setFile(x){
  isSample=false;file=null;invalidate();
  if(!x){f('filename').textContent='Chưa chọn tệp.';return;}
  if(!/\.(csv|xlsx)$/i.test(x.name)||x.size>15*1024*1024){
   f('filename').textContent='Chưa nhận tệp.';f('status').textContent='Chọn CSV hoặc XLSX, tối đa 15 MB.';return;
  }
  file=x;f('filename').textContent=x.name;
 }
 function fillSample(){
  file=null;isSample=true;f('file').value='';f('filename').textContent='Đang dùng 4 hóa đơn giả lập, không phải hồ sơ thật.';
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
   if(!file&&!isSample)throw Error('Chọn tệp hoặc bấm Nạp dữ liệu giả.');
   const sheets=isSample?[{name:'Giả lập',rows:[VatDraft.header,...VatDraft.sample]}]:await VatInput.getSheets(file);
   if(tick!==rev)return;
   const x=VatDraft.review(VatDraft.fromSheets(sheets),options);if(tick!==rev)return;
   if(x.complete)VatAudit.verify(x);
   last=x.complete?x:null;draw(x);f('status').textContent=x.complete?'Đã rà dữ liệu. Kiểm chỉ tiêu rồi xác nhận để tải.':'Đã rà dữ liệu; cần xử lý ngoại lệ trước.';
  }catch(e){if(tick===rev)f('status').textContent=e.message||'Không đọc được tệp.';}
 }
 for(const id of inputs)f(id).addEventListener(id==='scope'?'change':'input',()=>invalidate());
 f('file').addEventListener('change',e=>setFile(e.target.files?.[0]));
 f('drop').addEventListener('dragover',e=>{e.preventDefault();f('drop').classList.add('over');});
 f('drop').addEventListener('dragleave',()=>f('drop').classList.remove('over'));
 f('drop').addEventListener('drop',e=>{e.preventDefault();f('drop').classList.remove('over');f('file').value='';setFile(e.dataTransfer.files?.[0]);});
 f('run').onclick=run;
 f('example').onclick=fillSample;
 f('template').onclick=()=>download('01GTGT_HOA_DON_GIA_LAP.csv',SkillEngine.safeCsv([VatDraft.header,...VatDraft.sample]),'text/csv;charset=utf-8');
 function syncExport(){
  f('export').disabled=!last||!f('approve').checked;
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
 document.addEventListener('vat-session-export',e=>e.detail.provide({source:file,sample:isSample}));
 document.addEventListener('vat-session-import',e=>{
  const {source,sample}=e.detail;
  f('file').value='';f('template-file').value='';templateFile=null;
  if(source)setFile(source);
  else if(sample){file=null;isSample=true;f('filename').textContent='Đã mở dữ liệu giả lập.';invalidate();}
  else setFile(null);
 });
 f('export').onclick=()=>{
  if(!last||!f('approve').checked)return;
  VatAudit.verify(last);const {name,files}=VatDraft.pair(last);download(name,VatDraft.zip(files),'application/zip');
  f('status').textContent='Đã tạo ZIP Excel + XML soát xét trên máy này. Không gửi lên web.';
 };
})();

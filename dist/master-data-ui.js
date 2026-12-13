'use strict';
(()=>{
 const $=k=>document.getElementById('master-'+k),cols=['loai','ten','don_vi','mst','ma'],files={};
 const status={approved:'Mã đã duyệt',proposed:'Mã đề xuất',duplicate:'Trùng chính xác',conflict:'Cần rà',unsupported:'Chưa hỗ trợ'};
 let result=null,seq=0;
 function clear(){seq++;result=null;$('result').replaceChildren();$('export').disabled=true;$('status').textContent='Chưa đối chiếu.';}
 function source(rows,isCatalog){
  const [header=[],...arr]=rows;
  if(header.length<cols.length||cols.some((c,i)=>String(header[i]??'').trim().toLowerCase()!==c)||header.slice(cols.length).some(x=>String(x??'').trim()))throw Error('Dùng đúng năm cột Excel theo mẫu để tránh nhầm cột.');
  if(arr.length>10000)throw Error('Tối đa 10.000 dòng mỗi tệp.');
  return arr.map((r,i)=>({r,line:i+2})).filter(({r})=>r.some(v=>String(v??'').trim())).map(({r,line})=>{
   if(r.slice(cols.length).some(x=>String(x??'').trim()))throw Error('Dòng '+line+' có dữ liệu ngoài 5 cột mẫu.');
   const [kind,name,unit,taxId,code]=cols.map((_,i)=>String(r[i]??'').trim());
   return {kind:kind==='HANG'?'product':kind==='PHAP_NHAN'?'legal-party':kind,name,unit,taxId,code,line,origin:isCatalog?'Danh mục đã duyệt':'Đầu vào'};
  });
 }
 function show(input,approved){
  if(!input.length)throw Error('Tệp không có mục để rà.');
  result={raw:AccountingMasterData.resolve(input,approved),input,approved};
  const {results,catalogIssues}=result.raw;
  const count=s=>results.filter(r=>r.status===s).length;
  $('status').textContent=results.length+' dòng · '+count('approved')+' đã duyệt · '+count('proposed')+' đề xuất · '+(count('conflict')+count('unsupported'))+' cần rà · '+catalogIssues.length+' lỗi riêng trong danh mục.';
  const t=document.createElement('table');t.className='vat-table';
  for(const [i,line] of [['Dòng','Tên','Mã','Trạng thái'],...results.slice(0,30).map(r=>[input[r.index].line,r.name,r.code,status[r.status]])].entries()){
   const tr=t.insertRow();for(const v of line){const cell=document.createElement(i?'td':'th');cell.textContent=String(v);tr.append(cell);}
  }
  $('result').append(t);$('export').disabled=false;
 }
 const set=(k,f)=>{files[k]=f;$(k+'-name').textContent=f?.name??'Chưa chọn';clear();};
 for(const k of ['input','approved']){
  const c=$(k),label=c.closest('label');
  c.onchange=e=>set(k,e.target.files[0]);
  label.ondragover=e=>e.preventDefault();
  label.ondrop=e=>{e.preventDefault();c.value='';const f=e.dataTransfer.files;set(k,f.length===1?f[0]:null);if(f.length!==1)$('status').textContent='Mỗi ô chỉ nhận một tệp.';};
 }
 $('run').onclick=async()=>{
  clear();const rev=seq;
  try{
   if(!files.input)throw Error('Chọn Excel .xlsx đầu vào.');
   const all=await Promise.all(['input','approved'].map(async k=>{
    if(!files[k])return [];
    if(files[k].size>5*1024*1024||!/\.xlsx$/i.test(files[k].name))throw Error('Chỉ nhận Excel .xlsx tối đa 5 MB.');
    let bytes,sheetName;
   const reader={zipReader:VatInput.zipReader,async getSheets(checked){
    bytes=await checked.arrayBuffer();
    const sheets=await VatInput.getSheets(checked);
    sheetName=sheets[0]?.name;return sheets;
   }};
   const rows=await XlsxWorkflow.readRows(files[k],{maxRows:10001,reader});
   const isCatalog=k==='approved', parsed=source(rows,isCatalog);
   const label=isCatalog?'Danh mục đã duyệt':'Đầu vào', X=globalThis.XLSX;
   const book=X.read(bytes,{type:'array',cellText:false,cellHTML:false,cellFormula:false,cellStyles:true});
   const worksheet=book.Sheets[sheetName];
   if(!worksheet||book.SheetNames.length!==1)throw Error(label+': không xác minh được kiểu ô của tệp.');
   if(book.Workbook?.Sheets?.[0]?.Hidden)throw Error(label+': trang tính đang ẩn. Hãy hiện trang tính và rà lại.');
   for(let col=0;col<cols.length;col++)
    if(worksheet['!cols']?.[col]?.hidden)
     throw Error(label+': cột '+X.utils.encode_col(col)+' đang ẩn. Hãy hiện cột và rà lại.');
   for(const line of [1,...parsed.map(item=>item.line)])
    if(worksheet['!rows']?.[line-1]?.hidden)
     throw Error(label+': dòng '+line+' đang ẩn. Hãy hiện dòng và rà lại.');
   // Hidden Unicode can split an otherwise visually identical catalog key.
   // Test the original text cell, before trimming or normalizing. Never
   // silently strip such characters or guess which identities to merge.
   for(const item of parsed)for(const column of item.kind==='product'?[1,2]:item.kind==='legal-party'?[1]:[]){
    const addr=X.utils.encode_cell({r:item.line-1,c:column}),cell=worksheet[addr];
    if(typeof cell?.v==='string'&&/\p{Default_Ignorable_Code_Point}/u.test(cell.v))
     throw Error(label+': ô '+addr+' ('+cols[column]+') có ký tự ẩn. So lại tên hoặc đơn vị tính trong nguồn gốc trước khi rà; không tự gộp mã.');
   }
   for(const item of parsed)for(const [field,column] of [['taxId',3],['code',4]]){
    if(!item[field])continue;
    const addr=X.utils.encode_cell({r:item.line-1,c:column}),cell=worksheet[addr];
    if(cell?.t!=='s'||typeof cell.v!=='string'||cell.v.trim()!==item[field])
     throw Error(label+': ô '+addr+' ('+cols[column]+') phải lưu dạng Văn bản. Đối chiếu mã gốc và nhập lại đủ số 0 đầu; đổi kiểu ô không khôi phục mã đã mất.');
   }
   return parsed;
   }));
   if(rev===seq)show(...all);
  }catch(e){if(rev===seq)$('status').textContent=e.message;}
 };
 const save=(name,sheet,rows)=>{try{
  if(sheet==='SoatXet')MasterDataFrame.save(name,{[sheet]:rows});
  else MasterDataFrame.blank(name,sheet,cols);
 }catch(e){$('status').textContent=e.message;}};
 $('template').onclick=()=>save('ma-hang-doi-tuong-mau.xlsx','DauVao',[cols]);
 $('catalog-template').onclick=()=>save('danh-muc-da-duyet-mau.xlsx','DanhMuc',[cols]);
 $('export').onclick=()=>{
  if(!result)return;
  const {raw,input,approved}=result;
  const rows=[['Nguồn','Dòng','Loại','Tên','Đơn vị','MST dạng văn bản','Mã','Trạng thái','Lý do'],
   ...raw.results.map(r=>['Đầu vào',input[r.index].line,r.kind,r.name,r.unit,r.taxId,r.code,status[r.status],r.reason]),
   ...raw.catalogIssues.map(r=>['Danh mục đã duyệt',approved[r.index].line,'','','','','','Cần rà',r.reason])];
  save('ma-hang-doi-tuong-soat-xet.xlsx','SoatXet',rows);
 };
})();

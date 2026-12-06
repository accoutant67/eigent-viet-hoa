'use strict';
(()=>{
 const $=k=>document.getElementById('master-'+k),cols=['loai','ten','don_vi','mst','ma'],files={};
 const status={approved:'Mã đã duyệt',proposed:'Mã đề xuất',duplicate:'Trùng chính xác',conflict:'Cần rà',unsupported:'Chưa hỗ trợ'};
 let result=null,seq=0;
 function clear(){seq++;result=null;$('result').replaceChildren();$('export').disabled=true;$('status').textContent='Chưa đối chiếu.';}
 const demoRows=[cols,['HANG','Vít thép','cái','',''],['HANG','Vit thép','cái','',''],
  ['PHAP_NHAN','Đơn vị giả A','','0000000001',''],['PHAP_NHAN','Đơn vị giả B','','0000000001','']];
 const catalogRows=[cols,['HANG','Vít thép','cái','','TEST001']];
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
 async function readMaster(file,isCatalog){
  let raw,sheetName;
  const reader={zipReader:VatInput.zipReader,async getSheets(checked){
   raw=await checked.arrayBuffer();
   const models=await VatInput.getSheets(checked);sheetName=models[0]?.name;return models;
  }};
  const parsed=source(await XlsxWorkflow.readRows(file,{maxRows:10001,reader}),isCatalog);
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellHTML:false,cellText:false,cellFormula:false});
  const sheet=book.Sheets[sheetName];
  if(!sheet||book.SheetNames.length!==1)throw Error('Không đối chiếu được kiểu ô trong '+(isCatalog?'danh mục đã duyệt':'tệp đầu vào')+'.');
  for(const row of parsed)for(const [property,c] of [['taxId',3],['code',4]]){
   if(!row[property])continue;
   const address=XLSX.utils.encode_cell({r:row.line-1,c}),cell=sheet[address];
   if(cell?.t!=='s'||typeof cell.v!=='string'||cell.v.trim()!==row[property])
    throw Error(row.origin+' · ô '+address+' ('+cols[c]+') cần lưu dưới dạng Văn bản. Kiểm tra mã gốc, kể cả số 0 đầu, rồi nhập lại; chỉ đổi định dạng ô không khôi phục mã.');
  }
  return parsed;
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
    return readMaster(files[k],k==='approved');
   }));
   if(rev===seq)show(...all);
  }catch(e){if(rev===seq)$('status').textContent=e.message;}
 };
 $('demo').onclick=()=>{set('input',null);set('approved',null);for(const k of ['input','approved'])$(k).value='';show(source(demoRows,false),source(catalogRows,true));};
 const save=(name,sheet,rows)=>{try{XlsxWorkflow.save(name,{[sheet]:rows});}catch(e){$('status').textContent=e.message;}};
 $('template').onclick=()=>save('ma-hang-doi-tuong-mau.xlsx','DauVao',demoRows);
 $('catalog-template').onclick=()=>save('danh-muc-da-duyet-mau.xlsx','DanhMuc',catalogRows);
 $('export').onclick=()=>{
  if(!result)return;
  const {raw,input,approved}=result;
  const rows=[['Nguồn','Dòng','Loại','Tên','Đơn vị','MST dạng văn bản','Mã','Trạng thái','Lý do'],
   ...raw.results.map(r=>['Đầu vào',input[r.index].line,r.kind,r.name,r.unit,r.taxId,r.code,status[r.status],r.reason]),
   ...raw.catalogIssues.map(r=>['Danh mục đã duyệt',approved[r.index].line,'','','','','','Cần rà',r.reason])];
  save('ma-hang-doi-tuong-soat-xet.xlsx','SoatXet',rows);
 };
})();

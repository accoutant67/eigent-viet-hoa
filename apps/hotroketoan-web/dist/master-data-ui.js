'use strict';
(()=>{
 const $=k=>document.getElementById('master-'+k),cols=['loai','ten','don_vi','mst','ma'],files={};
 const status={approved:'Mã đã duyệt',proposed:'Mã đề xuất',duplicate:'Trùng chính xác',conflict:'Cần rà',unsupported:'Chưa hỗ trợ'};
 let result=null,seq=0;
 function clear(){seq++;result=null;$('result').replaceChildren();$('export').disabled=true;$('status').textContent='Chưa đối chiếu.';}
 function source(text,isCatalog){
  const arr=SkillEngine.csv(text);if((arr.shift()??[]).map(s=>s.trim().toLowerCase()).join(',')!==cols.join(','))throw Error('Dùng đúng tiêu đề CSV để tránh nhầm cột.');
  if(arr.length>10000)throw Error('Tối đa 10.000 dòng mỗi tệp.');
  return arr.map((r,i)=>({r,line:i+2})).filter(({r})=>r.some(v=>v.trim())).map(({r,line})=>{
   if(r.length!==5)throw Error('Dòng '+line+' không đủ 5 cột.');
   const [kind,name,unit,taxId,code]=r.map(x=>x.trim());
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
   if(!files.input)throw Error('Chọn CSV đầu vào.');
   const all=await Promise.all(['input','approved'].map(async k=>{
    if(!files[k])return [];
    if(files[k].size>5*1024*1024||!/\.csv$/i.test(files[k].name))throw Error('Chỉ nhận CSV UTF-8 tối đa 5 MB.');
    return source(new TextDecoder('utf-8',{fatal:true}).decode(await files[k].arrayBuffer()),k==='approved');
   }));
   if(rev===seq)show(...all);
  }catch(e){if(rev===seq)$('status').textContent=e.message;}
 };
 $('demo').onclick=()=>{set('input',null);set('approved',null);for(const k of ['input','approved'])$(k).value='';show(source(cols.join(',')+'\nHANG,Vít thép,cái,,\nHANG,Vit thép,cái,,\nPHAP_NHAN,Đơn vị giả A,,0000000001,\nPHAP_NHAN,Đơn vị giả B,,0000000001,',false),source(cols.join(',')+'\nHANG,Vít thép,cái,,TEST001',true));};
 $('export').onclick=()=>{
  if(!result)return;
  const {raw,input,approved}=result;
  const rows=[['Nguồn','Dòng','Loại','Tên','Đơn vị','MST dạng văn bản','Mã','Trạng thái','Lý do'],
   ...raw.results.map(r=>['Đầu vào',input[r.index].line,r.kind,r.name,r.unit,r.taxId,r.code,status[r.status],r.reason]),
   ...raw.catalogIssues.map(r=>['Danh mục đã duyệt',approved[r.index].line,'','','','','','Cần rà',r.reason])];
  const url=URL.createObjectURL(new Blob([SkillEngine.safeCsv(rows)],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='ma-hang-doi-tuong-soat-xet.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 };
})();

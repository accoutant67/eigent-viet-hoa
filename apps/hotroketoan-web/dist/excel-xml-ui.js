'use strict';
(()=>{
 const $=id=>document.getElementById(id),status=$('convert-status'),download=$('convert-download'),input=$('convert-file'),drop=$('convert-drop');
 let seq=0,result=null;
 function save(r){
  const url=URL.createObjectURL(new Blob([r.content],{type:'application/xml;charset=UTF-8'}));
  const a=document.createElement('a');a.href=url;a.download=r.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 async function start(list){
  const v=++seq;result=null;download.disabled=true;input.value='';
  if(list.length!==1){drop.removeAttribute('aria-busy');status.textContent='Chọn đúng một tệp Excel mỗi lần.';return;}
  status.textContent='Đang đọc và chuyển tệp…';drop.setAttribute('aria-busy','true');
  try{
   const next=await ExcelXml.process(list[0],XLSX,VatInput.zipReader);if(v!==seq)return;
   result=next;download.disabled=false;
   status.textContent='Đã tạo '+next.filename+' · '+next.sheets+' sheet, '+next.cells+' ô.'+(next.uncached?' Có '+next.uncached+' ô công thức chưa lưu kết quả; không tự tính.':'');
   save(next);
  }catch(e){if(v===seq)status.textContent='Chưa chuyển được: '+e.message;}
  finally{if(v===seq)drop.removeAttribute('aria-busy');}
 }
 input.onchange=e=>{if(e.target.files.length)start(Array.from(e.target.files));};
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
 drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');start(Array.from(e.dataTransfer.files));};
 download.onclick=()=>{if(result)save(result);};
})();

'use strict';
(()=>{
 const $=id=>document.getElementById('ic-'+id), L=InvoiceCumulative;
 let revision=0,result=null;
 function clear(){revision++;result=null;$('summary').replaceChildren();$('download').disabled=true;$('run').disabled=false;$('status').textContent='Chưa đối chiếu.';}
 for(const id of ['mst','period','ledger','xml','index'])$(id).addEventListener('change',clear);
 for(const id of ['mst','period'])$(id).addEventListener('input',clear);
 function row(tag, text){const e=document.createElement(tag);e.textContent=text;return e;}
 async function readBook(file){
  if(!file||!file.size||file.size>12*1024*1024||!/\.xlsx$/i.test(file.name))throw Error('Excel tối đa 12 MiB.');
  return VatInput.getSheets(file);
 }
 $('run').onclick=async()=>{
  clear();const gen=revision; $('run').disabled=true;$('status').textContent='Đang kiểm tra trên thiết bị…';
  try{
   const sc=L.scope($('mst').value,$('period').value);
   const prev=$('ledger').files[0], list=$('index').files[0], selected=Array.from($('xml').files);
   if(!prev&&!selected.length)throw Error('Chọn XML hoặc bảng lũy kế trước.');
   let records=prev?L.reopen(await readBook(prev),sc):[];
   let manifest=null;
   if(list){
    const sheets=await readBook(list);
    if(sheets.length!==1)throw Error('Danh sách đối chứng phải có đúng một sheet.');
    manifest=L.readManifest(sheets[0].rows);
   }
   records.push(...await L.readFiles(selected));
   const x=L.review(sc,records,manifest);
   if(gen!==revision)return;
   result=x;
   for(const [dir,name] of [['MUA','Đầu vào'],['BAN','Đầu ra']]){
    const t=x.totals[dir];$('summary').append(row('p',name+': '+t.count+' hóa đơn · trước thuế '+L.bigfmt(t.base)+' VND · thuế trên XML '+L.bigfmt(t.tax)+' VND'));
    const groups=x.buckets.filter(g=>g.dir===dir);
    if(groups.length)$('summary').append(row('p',groups.map(g=>g.code+': '+L.bigfmt(g.base)+' trước thuế / '+L.bigfmt(g.tax)+' thuế VND').join(' · ')));
   }
   $('status').textContent=(x.coverage==='TAM_TINH'?'Tạm tính':'Khớp danh sách đối chứng')+' · '+x.missing.length+' thiếu XML · '+x.problems.length+' dòng cần rà · '+x.repeats+' bản lặp cùng nội dung. '+(x.rateProblems.length?x.rateProblems.length+' hóa đơn chưa được cộng theo nhóm thuế; xem sheet Nhóm cần rà (NhomCanRa).':'Nhóm thuế là số ghi trên các XML đã đọc, chưa dùng để kê khai.');
   $('download').disabled=false;
  }catch(e){if(gen===revision)$('status').textContent=e.message;}
  finally{if(gen===revision)$('run').disabled=false;}
 };
 $('download').onclick=()=>{if(result)XlsxWorkflow.save('Hoa-don-luy-ke-'+result.scope.period+'.xlsx',L.workbook(result));};
 $('template').onclick=()=>XlsxWorkflow.save('Mau-danh-sach-doi-chung-trong.xlsx',{DanhSach:[L.indexCols]});
})();

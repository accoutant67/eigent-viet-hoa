'use strict';
(()=>{
 const $=x=>document.getElementById(x),ids=['inv-opening','inv-moves'], output=$('inv-output'), status=$('inv-status');let result=null, seq=0, files={};
 const demo=[
  [['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],['0001','cái','12','13.5'],['0002','hộp','2','2']],
  [['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong'],['2026-11-02','N001','1','0001','cái','NHAP','5'],['2026-11-05','X001','1','0001','cái','XUAT','3.5']]
 ];
 function reset(){seq++;result=null;$('inv-save').disabled=true;output.replaceChildren();status.textContent='Chưa đối chiếu.';}
 for(const id of ids){$(id).onchange=()=>{files[id]=$(id).files[0];reset();};const drop=$(id).closest('label');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();files[id]=e.dataTransfer.files.length===1?e.dataTransfer.files[0]:null;$(id).value='';reset();$(id+'-name').textContent=files[id]?.name||'Thả từng tệp vào đúng ô.';};$(id).addEventListener('change',()=>{$(id+'-name').textContent=files[id]?.name||'Chưa chọn tệp.';});}
 $('inv-period').oninput=reset;
 function show(inputs,period){const x=Inventory.report(...inputs,period);result=x;
  status.textContent=x.summary.length+' mã · '+x.audit.length+'/'+x.sourceMovements+' dòng đã tính · '+x.errors.length+' lỗi dữ liệu · '+x.differences+' mã chênh kiểm kê.'+(x.unassigned?' Có lỗi chưa xác định được mã; không dùng để chốt kho.':'');
  const t=document.createElement('table');for(const [i,line] of Inventory.tables(x)[0][1].slice(0,16).entries()){const tr=t.insertRow();for(const v of line){const c=document.createElement(i?'td':'th');c.textContent=v;tr.append(c);}}output.append(t);$('inv-save').disabled=false;
 }
 $('inv-run').onclick=async()=>{
  reset();const job=seq, period=$('inv-period').value;status.textContent='Đang đối chiếu…';
  try{const inputs=await Promise.all(ids.map(id=>XlsxWorkflow.readRows(files[id])));if(seq===job)show(inputs,period);}catch(e){if(seq===job)status.textContent=e.message;}
 };
 $('inv-sample').onclick=()=>{files={};for(const id of ids){$(id).value='';$(id+'-name').textContent='Chưa chọn tệp.';}reset();$('inv-period').value='2026-11';show(demo,'2026-11');};
 $('inv-opening-sample').onclick=()=>XlsxWorkflow.save('Mau-kho-ton-dau.xlsx',{TonDau:demo[0]});
 $('inv-moves-sample').onclick=()=>XlsxWorkflow.save('Mau-kho-nhap-xuat.xlsx',{NhapXuat:demo[1]});
 $('inv-save').onclick=()=>{if(!result)return;const book=XLSX.utils.book_new();for(const [name,table] of Inventory.tables(result)){const sheet=XLSX.utils.aoa_to_sheet(table);XLSX.utils.book_append_sheet(book,sheet,name);}XLSX.writeFile(book,'Doi-chieu-kho-'+result.period+'.xlsx');};
})();

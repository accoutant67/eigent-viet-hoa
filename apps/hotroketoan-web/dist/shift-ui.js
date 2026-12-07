'use strict';
(()=>{
 const $=name=>document.getElementById('shift-'+name);
 const headers=['ma_nv','ngay','bat_dau','ket_thuc'];
 const sample=[headers,['001','2026-12-30','22:00','02:00'],['002','2026-12-31','08:00','11:00'],['002','2026-12-31','10:00','12:00']];
 let result=null,job=0;
 function clear(){job++;result=null;$('summary').replaceChildren();$('status').textContent='Chưa đối chiếu.';$('save').disabled=true;}
 function run(input){
  const data=input.slice();
  if((data.shift()??[]).map(x=>x.trim()).join(',')!==headers.join(','))throw Error('Excel cần đúng bốn tiêu đề trong hướng dẫn.');
  if(data.length>10000)throw Error('Tối đa 10.000 dòng Excel.');
  if(!data.length||!data.some(r=>r.some(x=>x.trim())))throw Error('Không có ca làm việc.');
  const rows=data.map((r,i)=>{
   if(!r.some(x=>x.trim()))return null;
   if(r.length!==4)throw Error('Số cột không khớp ở dòng Excel '+(i+2)+'.');
   return {employeeId:r[0],date:r[1],start:r[2],end:r[3]};
  });
  const days=$('holidays').value.trim().split(/[\s,;]+/).filter(Boolean);
  if(days.length>366)throw Error('Tối đa 366 ngày nghỉ nhập riêng.');
  const x=ShiftReconciliation.reconcile(rows,{holidays:days});
  x.invalid=x.invalid.filter(item=>rows[item.rowNumber-1]!==null);
  x.ok=!x.invalid.length&&!x.conflicts.length;
  result=x;
  const held=x.employees.filter(e=>!e.reconciled).length;
  $('status').textContent=x.employees.length+' người · '+held+' giữ để rà · '+x.conflicts.length+' cảnh báo trùng ca'+(x.conflicts.length?' (không liệt kê mọi cặp)':'')+' · '+x.invalid.length+' dòng nhập sai.'+(x.ok?'':' Không dùng báo cáo này để chốt công khi còn ngoại lệ.');
  const table=document.createElement('table');table.className='vat-table';
  for(const [i,row] of groups(x).slice(0,16).entries()){
   const tr=table.insertRow();
   for(const value of row){const el=document.createElement(i?'td':'th');el.textContent=String(value);tr.append(el);}
  }
  $('summary').append(table);$('save').disabled=false;
 }
 const groups=x=>[['Mã NV','Tổng phút','Phút ngày nghỉ đã nhập','Trạng thái'],...x.employees.map(e=>[e.employeeId,e.minutes??'',e.holidayMinutes??'',e.reconciled?'Đối chiếu được':'Giữ để rà'])];
 $('files').onchange=clear;$('holidays').oninput=clear;
 $('demo').onclick=()=>{clear();$('files').value='';$('holidays').value='2026-12-31';run(sample);};
 $('run').onclick=async()=>{clear();const seq=job;try{
  const rows=await XlsxWorkflow.readRows($('files').files[0]);if(seq===job)run(rows);
 }catch(e){if(seq===job)$('status').textContent=e.message;}};
 $('sample-file').onclick=()=>XlsxWorkflow.save('Mau-doi-chieu-ca-lam.xlsx',{CaLam:sample});
 $('save').onclick=()=>{if(!result)return;const x=result,book=XLSX.utils.book_new();
  const audit=[['Dòng Excel','Mã NV','Ngày','Phút','Ngày nghỉ đã nhập','Trùng ca'],...x.shifts.flatMap(s=>s.dayParts.map(p=>[s.rowNumber+1,s.employeeId,p.date,p.minutes,p.holiday?'Có':'Không',s.conflict?'Có':'Không']))];
  const errors=[['Dòng Excel','Mã NV','Lý do'],...x.invalid.map(e=>[e.rowNumber+1,e.employeeId,e.issues.join('; ')]),...x.conflicts.map(e=>[e.rows.map(n=>n+1).join(' và '),e.employeeId,'Trùng '+e.overlapMinutes+' phút (cặp cảnh báo, danh sách không đầy đủ)'])];
  for(const [n,rows] of [['DoiChieu',groups(x)],['ChiTiet',audit],['CanRa',errors]])XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),n);
  XLSX.writeFile(book,x.ok?'Doi-chieu-ca-lam.xlsx':'Doi-chieu-ca-lam-co-ngoai-le.xlsx');
 };
})();

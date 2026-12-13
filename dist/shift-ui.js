'use strict';
(()=>{
 const $=name=>document.getElementById('shift-'+name);
 const headers=['ma_nv','ngay','bat_dau','ket_thuc'];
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
  $('status').textContent=x.employees.length+' người · '+held+' giữ để rà · '+x.conflicts.length+' cặp trùng · '+x.invalid.length+' dòng nhập sai.'+(x.ok?'':' Không dùng báo cáo này để chốt công khi còn ngoại lệ.');
  const table=document.createElement('table');table.className='vat-table';
  for(const [i,row] of groups(x).slice(0,16).entries()){
   const tr=table.insertRow();
   for(const value of row){const el=document.createElement(i?'td':'th');el.textContent=String(value);tr.append(el);}
  }
  $('summary').append(table);$('save').disabled=false;
 }
 const groups=x=>[['Mã NV','Tổng phút','Phút ngày nghỉ đã nhập','Trạng thái'],...x.employees.map(e=>[e.employeeId,e.minutes??'',e.holidayMinutes??'',e.reconciled?'Đối chiếu được':'Giữ để rà'])];
 async function visibleRows(file){
  let raw,name;
  const reader={zipReader:VatInput.zipReader,async getSheets(checkedFile){
   raw=await checkedFile.arrayBuffer();
   const sheets=await VatInput.getSheets(checkedFile);name=sheets[0]?.name;return sheets;
  }};
  const rows=await XlsxWorkflow.readRows(file,{reader});
  // Inspect the same validated workbook without dropping or merging any source rows.
  const book=XLSX.read(raw,{type:'array',raw:true,cellStyles:true,cellHTML:false,cellFormula:false});
  const sheet=book.Sheets[name];
  if(!sheet||book.SheetNames.length!==1)throw Error('Không kiểm tra được phạm vi dòng Excel của bảng ca.');
  const hidden=rows.findIndex((row,i)=>sheet['!rows']?.[i]?.hidden===true&&row.some(v=>v.trim()));
  if(hidden>=0)throw Error(name+' · dòng Excel '+(hidden+1)+': có dữ liệu ở dòng đang ẩn. Hiện lại dòng hoặc lưu riêng các ca cần đối chiếu rồi tải lại.');
  // The input schema puts ma_nv in column A. Inspect the original cell so
  // number formatting cannot hide an ID collision (for example 7 displayed 0007).
  const spellings=new Map();
  if(rows[0]?.map(x=>x.trim()).join(',')===headers.join(','))for(let i=1;i<rows.length;i++){
   const id=rows[i][0]?.trim(),addr='A'+(i+1),cell=sheet[addr];
   // Inspect native text, even when trimming would erase the formatting mark.
   if(cell?.t==='s'&&typeof cell.v==='string'&&/[\p{Cc}\p{Cf}]/u.test(cell.v))
    throw Error(name+'!'+addr+': mã nhân viên có ký tự điều khiển hoặc không nhìn thấy. Kiểm tra mã gốc và nhập lại dạng Văn bản; không tự sửa mã.');
   if(!id)continue;
   if(cell?.t!=='s'||typeof cell.v!=='string'||cell.v.trim()!==id)
    throw Error(name+'!'+addr+': mã nhân viên phải lưu dạng Văn bản. Đối chiếu mã gốc (kể cả số 0 đầu), không chỉ đổi định dạng ô.');
   // Canonical comparison only. A collision needs source confirmation, not a rewritten ID.
   const key=id.normalize('NFC'), first=spellings.get(key);
   if(first&&first.id!==id)
    throw Error(name+'!'+first.addr+', '+addr+': mã nhân viên nhìn giống nhau nhưng có hai cách mã hóa Unicode. Đối chiếu mã gốc và nhập nhất quán; không tự gộp hoặc tách ca.');
   if(!first)spellings.set(key,{id,addr});
  }
  return rows;
 }
 $('files').onchange=clear;$('holidays').oninput=clear;
 $('run').onclick=async()=>{clear();const seq=job;try{
  const rows=await visibleRows($('files').files[0]);if(seq===job)run(rows);
 }catch(e){if(seq===job)$('status').textContent=e.message;}};
 $('sample-file').onclick=()=>{try{ShiftWorkbook.sample(headers);}catch(e){$('status').textContent=e.message;}};
 $('save').onclick=()=>{if(!result)return;const x=result;
  const audit=[['Dòng Excel','Mã NV','Ngày','Phút','Ngày nghỉ đã nhập','Trùng ca'],...x.shifts.flatMap(s=>s.dayParts.map(p=>[s.rowNumber+1,s.employeeId,p.date,p.minutes,p.holiday?'Có':'Không',s.conflict?'Có':'Không']))];
  const errors=[['Dòng Excel','Mã NV','Lý do'],...x.invalid.map(e=>[e.rowNumber+1,e.employeeId,e.issues.join('; ')]),...x.conflicts.map(e=>[e.rows.map(n=>n+1).join(' và '),e.employeeId,'Trùng '+e.overlapMinutes+' phút'])];
  try{ShiftWorkbook.report(x.ok?'Doi-chieu-ca-lam.xlsx':'Doi-chieu-ca-lam-co-ngoai-le.xlsx',[groups(x),audit,errors],x.ok);}
  catch(e){$('status').textContent=e.message;}
 };
})();

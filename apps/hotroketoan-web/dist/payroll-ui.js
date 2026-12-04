'use strict';
(()=>{
 const $=id=>document.getElementById('payroll-'+id), P=PayrollReconcile, E=SkillEngine;
 const keys=['employeeId','period',...P.money];
 const heads=['ma_nv','ky_luong','luong_co_ban','phu_cap','bao_hiem','thue_khau_tru','khau_tru_khac','thuc_nhan_khai_bao'];
 const amounts=[...P.money,'gross','deductions','computedNet','difference'];
 const demoPeriod='2026-11', demoText=E.safeCsv([heads,
  ['001',demoPeriod,'10000000','350000','950000','125000','5000','9270000'],
  ['002',demoPeriod,'8000000','0','800000','0','10000','7191000'],
  ['003',demoPeriod,'7500000','','750000','0','0','6750000']]);
 const fmt=new Intl.NumberFormat('vi-VN');
 const vnd=x=>fmt.format(BigInt(x))+' ₫';
 let revision=0,result=null,demo=false,file=null;
 const clear=()=>{revision++;result=null;$('status').textContent='Chưa đối chiếu.';$('result').replaceChildren();$('save').disabled=true;$('run').disabled=false;};
 function newFile(files){
  demo=false;file=files?.length===1?files[0]:null;$('confirm').checked=false;
  $('file-status').textContent=file?'Đã chọn một tệp.':files?.length>1?'Chỉ chọn một tệp CSV.':'Chưa chọn tệp.';
  clear();
 }
 $('file').onchange=()=>newFile($('file').files);
 $('period').oninput=clear;$('confirm').onchange=clear;
 $('drop').ondragover=e=>e.preventDefault();
 $('drop').ondrop=e=>{e.preventDefault();$('file').value='';newFile(e.dataTransfer.files);};
 function parse(text,period){
  const lines=E.csv(text), columns=lines.shift()??[];
  if(columns.length!==heads.length||columns.some((x,i)=>x.trim()!==heads[i]))throw Error('CSV phải có đúng 8 cột theo thứ tự trong hướng dẫn, không thêm cột thông tin cá nhân.');
  if(lines.length>10000)throw Error('Chỉ nhận tối đa 10.000 dòng dữ liệu.');
  const rowMap=[];
  const rows=lines.flatMap((line,i)=>{
   if(line.length===1&&!line[0].trim())return [];
   if(line.length!==keys.length)throw Error('Dòng CSV '+(i+2)+': số cột không khớp.');
   rowMap.push(i+2);
   return [Object.fromEntries(keys.map((field,j)=>[field,line[j]]))];
  });
  return {data:P.reconcile(rows,{period}),rowMap};
 }
 const issues=(row,map)=>row.issues.map(issue=>issue.replace(/(đối chiếu các dòng )([\d, ]+)/,
  (_,label,rows)=>label+rows.split(',').map(i=>map[Number(i)-1]).join(', '))).join(' ');
 function render(x,map){
  const status=x.period+' · '+x.counts.matched+' khớp · '+x.counts.mismatch+' lệch · '+x.counts.invalid+' không tính.';
  $('status').textContent=(demo?'Giả lập · ':'')+status;
  const p=document.createElement('p');
  p.textContent=x.totals?((x.scope==='partial'?'Tổng chỉ gồm dòng có thể tính: ':'')+'Thực nhận tính lại '+vnd(x.totals.computedNet)+' · Khai báo '+vnd(x.totals.declaredNet)+' · Chênh '+vnd(x.totals.difference)):'Không có dòng đủ dữ liệu để tính tổng.';
  $('result').append(p);
  const problems=[...x.rows.filter(r=>r.status==='mismatch').map(r=>[r.rowNumber,'Thực nhận khai báo trừ tính lại: '+vnd(r.difference)]),...x.invalid.map(r=>[r.rowNumber,issues(r,map)])].sort((a,b)=>a[0]-b[0]);
  if(problems.length){
   const ul=document.createElement('ul');
   for(const [line,issue] of problems.slice(0,20)){
    const li=document.createElement('li');li.textContent='Dòng CSV '+map[line-1]+': '+issue;ul.append(li);
   }
   $('result').append(ul);
   if(problems.length>20){
    const extra=document.createElement('p');extra.textContent='Chỉ hiện 20 ngoại lệ đầu; xem toàn bộ trong báo cáo.';$('result').append(extra);
   }
  }
  $('save').disabled=false;
 }
 async function run(){
  clear();const token=revision,period=$('period').value,isDemo=demo;
  if(!$('confirm').checked){$('status').textContent='Hãy xác nhận các số liệu trước khi đối chiếu.';return;}
  $('run').disabled=true;$('status').textContent='Đang đọc và đối chiếu…';
  try{
   let source=demoText;
   if(!isDemo){
    if(!file||!/\.csv$/i.test(file.name)||!file.size||file.size>5*1024*1024)throw Error('Chọn đúng một tệp CSV UTF-8, tối đa 5 MB.');
    const bytes=await file.arrayBuffer();
    if(token!==revision)return;
    try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
    catch{throw Error('Không đọc được UTF-8. Hãy lưu lại dưới dạng CSV UTF-8.');}
   }
   const local=parse(source,period);
   if(token!==revision)return;
   result={...local,isDemo};render(local.data,local.rowMap);
  }catch(e){if(token===revision)$('status').textContent=e.message;}
  finally{if(token===revision)$('run').disabled=false;}
 }
 $('run').onclick=run;
 $('demo').onclick=()=>{file=null;demo=true;$('file').value='';$('file-status').textContent='Đang dùng CSV giả lập.';$('period').value=demoPeriod;$('confirm').checked=true;return run();};
 const download=(name,csv)=>{
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 $('sample').onclick=()=>download('bang_luong_gia_lap.csv',demoText);
 const reportHead=['dong_csv','ma_nv','ky_luong','trang_thai',...heads.slice(2),'tong_thu_nhap','tong_khau_tru','thuc_nhan_tinh_lai','chenh_khai_bao_tru_tinh_lai','ly_do'];
 function safeReport(rows){
  return '\ufeff'+rows.map(row=>row.map((value,i)=>{
   // Numeric cells are produced by the engine, never copied from user input.
   if(i>=4&&i<=13&&/^-?\d+$/.test(value))return value;
   return String(value??'').replace(/^[\s]*[=+\-@\t\r]/,x=>"'"+x).replace(/"/g,'""').replace(/^[\s\S]*$/,x=>'"'+x+'"');
  }).join(',')).join('\r\n');
 }
 $('save').onclick=()=>{
  if(!result||!$('confirm').checked)return;
  const {data:x,rowMap,isDemo}=result;
  const audited=[...x.rows.map(r=>[r.rowNumber,r.employeeId,r.period,r.status==='matched'?'Khớp':'Lệch',...amounts.map(k=>r[k]),'']),
   ...x.invalid.map(r=>[r.rowNumber,r.employeeId,r.period,'Không tính',...amounts.map(()=>''),issues(r,rowMap)])].sort((a,b)=>a[0]-b[0]);
  for(const line of audited)line[0]=rowMap[line[0]-1];
  if(x.totals)audited.push(['','',x.period,x.scope==='partial'?'Tổng các dòng tính được':'Tổng',...amounts.map(k=>x.totals[k]),'']);
  download((isDemo?'gia_lap_':'')+'doi_chieu_luong_'+x.period+'.csv',safeReport([reportHead,...audited]));
 };
})();

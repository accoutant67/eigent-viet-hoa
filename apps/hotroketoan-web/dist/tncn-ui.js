'use strict';
(()=>{
 const get=id=>document.getElementById('tncn-'+id);
 const mk=(tag,value)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=String(value);return e;};
 let files=[],last=null,rev=0;
 function clear(msg=''){
  rev++;last=null;get('download').disabled=true;get('trace').disabled=true;get('status').textContent=msg;get('rows').replaceChildren();
 }
 function setFiles(list){
  files=Array.from(list);get('file').value='';clear();
  get('name').textContent=files.length?files.length+' tệp đã chọn.':'Chưa chọn tệp.';
 }
 const num=new Intl.NumberFormat('vi-VN');
 function draw(x){
  last=x;get('download').disabled=!x.totals.length;get('trace').disabled=false;
  const total=num.format(x.summary.taxable), tax=num.format(x.summary.withheld);
  get('status').textContent=x.ledger.length+' dòng nguồn · '+x.summary.include+' đã cộng · '+x.exceptions+' cần rà · Thu nhập chịu thuế đã xác minh: '+total+' ₫ · Thuế đã khấu trừ: '+tax+' ₫. '+(x.exceptions?'Tổng tạm tính chỉ từ dòng đã qua kiểm tra. ':'')+'Hiện tối đa 100 người.';
  for(const u of x.totals.slice(0,100)){
   const tr=mk('tr');
   for(const v of [u.cccd,u.name,num.format(u.taxable),num.format(u.withheld),u.netCount===u.count?num.format(u.net):'Chưa đủ nguồn',u.count,u.hasHeld])tr.append(mk('td',v));
   get('rows').append(tr);
  }
 }
 function download(name,data){
  const u=URL.createObjectURL(new Blob([SkillEngine.safeCsv(data)],{type:'text/csv;charset=UTF-8'})),a=mk('a');
  a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 }
 async function run(){
  clear('Đang đọc dữ liệu trên thiết bị…');
  const gen=rev, year=get('year').value, list=files.slice();
  try{
   if(!/^20\d{2}$/.test(year.trim()))throw Error('Nhập năm cần đối chiếu (YYYY).');
   if(!list.length)throw Error('Chọn CSV hoặc nạp dữ liệu giả.');
   if(list.length>30||list.reduce((n,f)=>n+f.size,0)>20*1024*1024)throw Error('Tối đa 30 tệp, tổng 20 MiB.');
   const rows=[];
   for(const f of list){
    try{
     if(!/\.csv$/i.test(f.name)||f.size>5*1024*1024)throw Error('Chỉ đọc CSV tối đa 5 MiB mỗi tệp.');
     const sheet=SkillEngine.csv(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));
     rows.push(...TncnCore.fromCsv(sheet,f.name));
    }catch(e){rows.push({source:f.name,line:0,fileError:e.message||'Không đọc được tệp'});}
    if(gen!==rev)return;
    if(rows.length>20000)throw Error('Quá 20.000 dòng, hãy chia thành nhiều lần đối chiếu.');
   }
   if(gen===rev)draw(TncnCore.review(rows,year));
  }catch(e){if(gen===rev)get('status').textContent=e.message;}
 }
 get('file').addEventListener('change',e=>setFiles(e.target.files));
 get('year').addEventListener('input',()=>clear());
 get('drop').addEventListener('dragover',e=>e.preventDefault());
 get('drop').addEventListener('drop',e=>{e.preventDefault();setFiles(e.dataTransfer.files);});
 get('run').onclick=run;
 get('sample').onclick=()=>{
  setFiles([]);get('name').textContent='Dữ liệu giả lập, không dùng để kê khai.';get('year').value='2026';
  const s=SkillEngine.csv(SkillEngine.safeCsv([TncnCore.header,...TncnCore.sample]));
  draw(TncnCore.review(TncnCore.fromCsv(s,'GIA_LAP_LUONG.csv'),'2026'));
 };
 get('template').onclick=()=>download('TNCN_NGUON_LUONG_GIA_LAP.csv',[TncnCore.header,...TncnCore.sample]);
 get('download').onclick=()=>{if(last&&last.totals.length)download('TNCN_SOAT_XET_'+last.year+'.csv',TncnCore.exportSummary(last));};
 get('trace').onclick=()=>{if(last)download('TNCN_NHAT_KY_DONG_'+last.year+'.csv',TncnCore.exportTrace(last));};
 get('reset').onclick=()=>{setFiles([]);get('year').value='';};
})();

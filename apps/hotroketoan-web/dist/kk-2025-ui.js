'use strict';
(()=>{
 const $=id=>document.getElementById('kk-'+id),K=Kk2025;
 const period=$('period'),fmt=n=>n.toLocaleString('vi-VN');
 for(const kind of ['M','Q'])for(let n=1;n<=(kind==='M'?12:4);n++){
  const id='2025-'+kind+(kind==='M'?String(n).padStart(2,'0'):n);
  period.add(new Option((kind==='M'?'Tháng ':'Quý ')+n+'/2025',id));
 }
 let rev=0,report=null;
 function clear(message){
  rev++;report=null;$('export').disabled=true;$('rows').replaceChildren();$('status').textContent=message;
 }
 for(const k of ['period','form','source'])$(k).onchange=()=>{$('confirm').checked=false;clear('Đã đổi đầu vào; xác nhận lại cùng đơn vị và kỳ.');};
 $('confirm').onchange=()=>clear('Chưa đối chiếu.');
 $('template').onclick=()=>{
  try{K.period(period.value);Kk2025Frame.save('KHUNG_DOI_CHIEU_05KK.xlsx',{Nguon:K.blank(period.value)});}
  catch(e){$('status').textContent=e.message;}
 };
 $('run').onclick=async()=>{
  clear('Đang đọc Excel trên thiết bị…');const generation=rev;
  try{
   const p=period.value;K.period(p);
   if(!$('confirm').checked)throw Error('Hãy xác nhận đã đối chiếu hai nguồn và phạm vi.');
   const form=$('form').files[0],source=$('source').files[0];
   if(!form||!source||form.size>4*1024*1024||! /\.xlsx?$/i.test(form.name))throw Error('Chọn đủ hai Excel; khung tối đa 4 MiB.');
   const [bytes,grid]=await Promise.all([form.arrayBuffer(),XlsxWorkflow.readRows(source,{maxRows:1})]);
   const r=K.compare(K.load(XLSX,bytes),grid,p,true);
   if(rev!==generation)return;
   for(const item of r.rows){
    const tr=document.createElement('tr');for(const cell of ['['+item.id+']',item.cell,fmt(item.expected),fmt(item.actual),fmt(item.difference)]){
     const td=document.createElement('td');td.textContent=cell;tr.append(td);
    }
    $('rows').append(tr);
   }
   $('status').textContent=(r.matched?'Khớp ':'Không khớp ')+'· '+r.rows.length+' chỉ tiêu · '+p+' · Không phải kết luận đủ điều kiện nộp.';
   report=r;$('export').disabled=false;
  }catch(e){if(rev===generation)$('status').textContent=e.message;}
 };
 $('export').onclick=()=>{if(report)Kk2025Frame.save('SOAT_05KK_'+report.period+'.xlsx',K.report(report));};
})();

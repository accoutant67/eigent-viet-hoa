'use strict';
(()=>{
 const g=x=>document.getElementById('qf-'+x),{calc,keys,fill}=QttTT80Frame;
 const names=['05-1 [12] TNCT cư trú','05-1 [22] Thuế đã khấu trừ','05-2 [11] TNCT','05-2 [15] Thuế đã khấu trừ'];
 const sample=['30000000','1200000','8000000','1600000'];let data=null,serial=0;
 const reset=()=>{data=null;serial++;g('choice').disabled=true;g('totals').replaceChildren();g('status').textContent='Chưa tính.';if(g('dialog').open)g('dialog').close();};
 for(const [i,k] of keys.entries()){
  const l=document.createElement('label'),f=document.createElement('input');l.textContent=names[i];
  f.id='qf-'+k;f.inputMode='numeric';f.autocomplete='off';f.maxLength=12;f.oninput=reset;
  l.append(f);g('inputs').append(l);
 }
 g('template').onchange=reset;
 g('flatType').onchange=()=>{g('nonresidentTax').value='';reset();};
 g('demo').onclick=()=>{reset();keys.forEach((k,i)=>g(k).value=sample[i]);if(g('flatType').value==='resident')g('nonresidentTax').value='800000';};
 g('run').onclick=()=>{
  reset();
  try{
   const raw={...Object.fromEntries(keys.map(k=>[k,g(k).value.trim()])),flatType:g('flatType').value},r=calc(raw);
   for(const k of ['16','17','18','19','20','23','24','25','28','29','30','31','32','33']){
    const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent='['+k+']';dd.textContent=new Intl.NumberFormat('vi-VN').format(r[k])+(Number(k)<=20?' người':' VND');g('totals').append(dt,dd);
   }
   data=raw;g('choice').disabled=false;g('status').textContent='Đã tính số giả. Kiểm lại số trong đúng khung Excel.';
  }catch(e){g('status').textContent=e.message;}
 };
 g('choice').onclick=()=>{if(data&&!g('dialog').open){g('error').textContent='';g('dialog').showModal();}};
 g('cancel').onclick=()=>g('dialog').close();
 g('dialog').onclose=()=>{++serial;g('xlsx').disabled=false;};
 g('xlsx').onclick=async()=>{
  if(!data||!g('dialog').open)return;
  const input=data,file=g('template').files[0],req=++serial;
  const ready=()=>req===serial&&data===input&&g('dialog').open&&file===g('template').files[0];
  g('xlsx').disabled=true;g('error').textContent='Đang kiểm mẫu...';
  try{
   const bytes=await fill(file,input);if(!ready())return;
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
   const a=document.createElement('a');a.href=url;a.download='05-QTT-TNCN-TT80-2025-GIA-LAP-KHONG-NOP.xlsx';document.body.append(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);g('dialog').close();
  }catch(e){if(ready())g('error').textContent=e.message;}
  finally{if(ready())g('xlsx').disabled=false;}
 };
})();

'use strict';
(()=>{
 const g=id=>document.getElementById('trial-'+id),{keys,input,xml}=VatTT80Demo;
 const labels={'22':'Thuế còn được khấu trừ kỳ trước','23':'Giá trị mua vào','24':'Thuế mua vào','25':'Thuế mua vào được khấu trừ','26':'Bán ra không chịu thuế','29':'Doanh thu chịu thuế 0%','30':'Doanh thu chịu thuế 5%','31':'Thuế bán ra 5%','32':'Doanh thu chịu thuế 10%','33':'Thuế bán ra 10%','32a':'Doanh thu không phải kê khai, tính nộp'};
 const sample=['1000000','60000000','6000000','6000000','0','20000000','40000000','2000000','100000000','10000000','0'];
 const carries={'2025-03':{source:'2025-02',name:'tháng 02/2025'},'2025-Q1':{source:'2024-Q4',name:'quý IV/2024'}};
 const canExcel=period=>period==='2025-Q1';
 let ready=null;
 function reset(confirm=true){ready=null;g('export').disabled=true;g('status').textContent='Chưa tính.';g('out').replaceChildren();if(confirm)g('confirm').checked=false;if(g('dialog').open)g('dialog').close();}
 for(const k of keys){
  const l=document.createElement('label');l.textContent='['+k+'] '+labels[k];
  const f=document.createElement('input');f.id='trial-'+k;f.inputMode='numeric';f.autocomplete='off';f.maxLength=12;
  f.oninput=()=>reset();l.append(f);g('inputs').append(l);
 }
 function clearCarry(){
  const supported=Object.hasOwn(carries,g('period').value);
  g('carry').hidden=!supported;g('carry').disabled=!supported;
  g('carry-use').checked=false;g('carry-period').value='';g('carry-period').disabled=true;g('carry-43').value='';g('carry-43').disabled=true;
 }
 g('period').onchange=()=>{clearCarry();reset();};
 g('carry-use').onchange=()=>{g('carry-period').value='';g('carry-period').disabled=!g('carry-use').checked;g('carry-43').value='';g('carry-43').disabled=!g('carry-use').checked;reset();};
 g('carry-period').onchange=()=>{g('carry-43').value='';reset();};
 g('carry-43').oninput=()=>reset();
 clearCarry();
 g('confirm').onchange=()=>reset(false);
 g('demo').onclick=()=>{clearCarry();reset();keys.forEach((k,i)=>g(k).value=sample[i]);g('status').textContent='Đã nạp số giả. Chọn kỳ và xác nhận phạm vi.';};
 g('run').onclick=()=>{
  reset(false);
  try{
   if(!g('confirm').checked)throw Error('Xác nhận số giả và phạm vi trước khi tính.');
   const period=g('period').value,raw=Object.fromEntries(keys.map(k=>[k,g(k).value.trim()]));
   const {ct}=input(period,raw),table=document.createElement('table');table.className='vat-table';
   const expected=Object.hasOwn(carries,period)?carries[period]:null,checkedCarry=!!expected&&g('carry-use').checked;
   if(checkedCarry){
    const prior=g('carry-43').value.trim();
    if(g('carry-period').value!==expected.source)throw Error('Kỳ nguồn [43] phải là '+expected.name+'; cùng số tiền không thay được đúng kỳ.');
    if(!/^\d{1,12}$/.test(prior))throw Error('Cần nhập riêng [43] '+expected.name+' bằng số nguyên VND; chưa có số không được coi là 0.');
    if(Number(prior)!==ct['22'])throw Error('[22] không khớp [43] '+expected.name+'. Kiểm tra nguồn hoặc điều chỉnh riêng; hệ thống không tự sửa.');
   }
   for(const row of [['Mã chỉ tiêu','Nguồn','VND'],...[...keys,'27','28','34','35','36','40a','40','41','43'].map(k=>['['+k+']',k==='22'&&checkedCarry?'Nhập · khớp [43] '+expected.name:keys.includes(k)?'Nhập số giả':'Tự tính',new Intl.NumberFormat('vi-VN').format(ct[k])])]){
    const tr=table.insertRow();for(const v of row)tr.insertCell().textContent=v;
   }
   g('out').append(table);g('status').textContent='Giả lập · [40] '+new Intl.NumberFormat('vi-VN').format(ct['40'])+' đồng · [43] '+new Intl.NumberFormat('vi-VN').format(ct['43'])+' đồng.'+(checkedCarry?' Đã so [22] với [43] do bạn nhập.':expected?' Chưa đối chiếu [43] kỳ trước.':'');
   ready={period,raw};g('export').disabled=false;
  }catch(e){g('status').textContent=e.message;}
 };
 g('export').onclick=()=>{
  if(!ready||g('dialog').open)return;
  const supported=canExcel(ready.period);
  g('save-excel').disabled=!supported;
  g('file-status').textContent=supported?'':'Excel chưa mở cho kỳ này: chưa có đúng khung đã kiểm. Chỉ có XML giả lập, không dùng để nộp.';
  g('dialog').showModal();
 };
 g('cancel').onclick=()=>g('dialog').close();
 g('save').onclick=()=>{
  if(!ready||!g('dialog').open)return;
  download(xml(ready.period,ready.raw),'application/xml;charset=utf-8','xml',ready.period);
 };
 function download(bytes,type,ext,period){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([bytes],{type}));
  a.href=url;a.download='01-GTGT-TT80-842-'+period+'-GIA-LAP-KHONG-NOP.'+ext;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);g('dialog').close();
 }
 let serial=0;
 g('dialog').addEventListener('close',()=>{serial++;g('save-excel').disabled=!canExcel(ready?.period);});
 g('save-excel').onclick=async()=>{
  if(!ready||!g('dialog').open)return;
  if(!canExcel(ready.period))return;
  const snapshot=ready, file=g('template').files[0], id=++serial;
  if(!file){g('file-status').textContent='Hủy hộp này và chọn mẫu Excel trắng TT80 đã kiểm trước.';return;}
  g('save-excel').disabled=true;g('file-status').textContent='Đang kiểm mẫu và điền số…';
  const active=()=>id===serial&&g('dialog').open&&ready===snapshot&&g('template').files[0]===file;
  try{
   const bytes=await VatTemplate.fillTrial(file,snapshot.period,snapshot.raw);
   if(active())download(bytes,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','xlsx',snapshot.period);
  }catch(e){if(active())g('file-status').textContent=e.message;}
  finally{if(id===serial)g('save-excel').disabled=false;}
 };
})();

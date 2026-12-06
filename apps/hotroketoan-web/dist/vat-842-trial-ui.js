'use strict';
(()=>{
 const g=id=>document.getElementById('trial-'+id),{keys,input,xml}=VatTT80Demo;
 const labels={'22':'Thuế còn được khấu trừ kỳ trước','23':'Giá trị mua vào','24':'Thuế mua vào','25':'Thuế mua vào được khấu trừ','26':'Bán ra không chịu thuế','29':'Doanh thu chịu thuế 0%','30':'Doanh thu chịu thuế 5%','31':'Thuế bán ra 5%','32':'Doanh thu chịu thuế 10%','33':'Thuế bán ra 10%','32a':'Doanh thu không phải kê khai, tính nộp'};
 const sample=['1000000','60000000','6000000','6000000','0','20000000','40000000','2000000','100000000','10000000','0'];
 let ready=null;
 function reset(confirm=true){ready=null;g('export').disabled=true;g('status').textContent='Chưa tính.';g('out').replaceChildren();if(confirm)g('confirm').checked=false;if(g('dialog').open)g('dialog').close();}
 for(const k of keys){
  const l=document.createElement('label');l.textContent='['+k+'] '+labels[k];
  const f=document.createElement('input');f.id='trial-'+k;f.inputMode='numeric';f.autocomplete='off';f.maxLength=12;
  f.oninput=()=>reset();l.append(f);g('inputs').append(l);
 }
 g('period').onchange=()=>reset();
 g('confirm').onchange=()=>reset(false);
 g('demo').onclick=()=>{reset();keys.forEach((k,i)=>g(k).value=sample[i]);g('status').textContent='Đã nạp số giả. Chọn kỳ và xác nhận phạm vi.';};
 g('run').onclick=()=>{
  reset(false);
  try{
   if(!g('confirm').checked)throw Error('Xác nhận số giả và phạm vi trước khi tính.');
   const period=g('period').value,raw=Object.fromEntries(keys.map(k=>[k,g(k).value.trim()]));
   const {ct}=input(period,raw),table=document.createElement('table');table.className='vat-table';
   for(const row of [['Mã chỉ tiêu','Nguồn','VND'],...[...keys,'27','28','34','35','36','40a','40'].map(k=>['['+k+']',keys.includes(k)?'Nhập số giả':'Tự tính',new Intl.NumberFormat('vi-VN').format(ct[k])])]){
    const tr=table.insertRow();for(const v of row)tr.insertCell().textContent=v;
   }
   g('out').append(table);g('status').textContent='Giả lập · [40] '+new Intl.NumberFormat('vi-VN').format(ct['40'])+' đồng.';
   ready={period,raw};g('export').disabled=false;
  }catch(e){g('status').textContent=e.message;}
 };
 g('export').onclick=()=>{if(ready&&!g('dialog').open)g('dialog').showModal();};
 g('cancel').onclick=()=>g('dialog').close();
 g('save').onclick=()=>{
  if(!ready||!g('dialog').open)return;
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([xml(ready.period,ready.raw)],{type:'application/xml;charset=utf-8'}));
  a.href=url;a.download='01-GTGT-TT80-842-'+ready.period+'-GIA-LAP-KHONG-NOP.xml';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);g('dialog').close();
 };
})();

'use strict';
(()=>{
 const $=id=>document.getElementById('dep-'+id);
 const {columns,compare,tables}=DepreciationReview, company='DV-MAU',period='2026-03';
 // Hand-calculated reference for 100/3, cap 100, and asset not yet started.
 const samples={
  assets:[columns.assets,[company,period,'TS-0001','2026-02',3,100],[company,period,'TS-0002','2025-12',3,90],[company,period,'TS-0003','2026-04',2,240]],
  ledger:[columns.ledger,[company,period,'TS-0001',33,33,66],[company,period,'TS-0002',90,0,90],[company,period,'TS-0003',0,0,0]]
 };
 let revision=0,result=null,synthetic=false;
 function invalidate(clearConfirm=true){
  revision++;result=null;synthetic=false;$('save').disabled=true;$('out').replaceChildren();$('status').textContent='Chưa đối chiếu.';
  if(clearConfirm)$('confirm').checked=false;
 }
 function show(r){
  if(r.blocked){
   $('status').textContent='Chưa thể đối chiếu: '+r.errors.length+' lỗi nguồn.';
   const list=document.createElement('ul');
   for(const e of r.errors.slice(0,30)){const li=document.createElement('li');li.textContent=e.join(' · ');list.append(li);}
   $('out').append(list);return;
  }
  result=r;
  $('status').textContent=r.rows.length+' tài sản, '+r.mismatches+' mã chênh. Chênh = số sổ trừ số tính.';
  const t=document.createElement('table');t.className='vat-table';
  for(const row of tables(r).DoiChieu.slice(0,101)){const tr=t.insertRow();for(const v of row)tr.insertCell().textContent=String(v??'');}
  $('out').append(t);$('save').disabled=false;
 }
 for(const id of ['company','month','assets','ledger'])$(id).oninput=()=>invalidate();
 $('confirm').onchange=()=>invalidate(false);
 $('run').onclick=async()=>{
  invalidate(false);const rev=revision;
  try{
   if(!$('confirm').checked)throw Error('Xác nhận hai nguồn trước khi đối chiếu.');
   const [assets,ledger]=await Promise.all(Object.keys(columns).map(id=>XlsxWorkflow.read($(id).files[0],{columns:columns[id],maxRows:3000})));
   if(rev===revision)show(compare({company:$('company').value.trim(),period:$('month').value,assets,ledger}));
  }catch(e){if(rev===revision)$('status').textContent=e.message;}
 };
 $('sample').onclick=()=>{
  invalidate();$('assets').value=$('ledger').value='';
  show(compare({company,period,...Object.fromEntries(Object.keys(columns).map(k=>[k,samples[k].slice(1).map((r,i)=>({line:i+2,...Object.fromEntries(columns[k].map((h,j)=>[h,String(r[j])]))}))]))}));
  synthetic=true;$('status').textContent+=' Dữ liệu giả, không phải nguồn của đơn vị.';
 };
 for(const k of Object.keys(samples))$('sample-'+k).onclick=()=>XlsxWorkflow.save('Mau-'+(k==='assets'?'danh-muc-tai-san':'so-khau-hao')+'.xlsx',{Mau:samples[k]});
 $('save').onclick=()=>{
  if(result)try{
   const sheets=tables(result);if(synthetic)sheets.PhamVi.unshift(['Dữ liệu giả lập','Không phải số liệu của đơn vị']);
   XlsxWorkflow.save((synthetic?'Gia-lap-':'')+'Doi-chieu-khau-hao-'+result.period+'.xlsx',sheets);
  }catch(e){$('status').textContent=e.message;}
 };
})();

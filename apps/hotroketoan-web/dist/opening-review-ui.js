'use strict';
(()=>{
 const $=id=>document.getElementById('carry-'+id),{columns,compare,tables}=OpeningReview;
 const sample={entity:'DV-MAU',regime:'TT133-2016',priorDate:'2025-12-31',currentDate:'2026-01-01'};
 const rows=[['131','KH-0001',100,0],['131','KH-0002',50,0],['331','NCC-0001',0,150]];
 const sn=(key)=>rows.map((r,i)=>[sample.entity,sample.regime,sample[key+'Date'],...r]);
 const src=key=>sn(key).map((r,i)=>({line:i+2,...Object.fromEntries(columns.map((c,j)=>[c,String(r[j])]))}));
 let tick=0,result=null,isDemo=false;
 function clear(review=true){tick++;result=null;isDemo=false;$('out').replaceChildren();$('save').disabled=true;$('status').textContent='Chưa đối chiếu.';if(review)$('confirm').checked=false;}
 function display(r,demo=false){
  if(r.blocked){
   $('status').textContent='Chưa thể so: '+r.errors.length+' lỗi nguồn.';
   const ul=document.createElement('ul');
   for(const e of r.errors.slice(0,30)){const li=document.createElement('li'); li.textContent=e.filter(x=>x!=='').join(' · ');ul.append(li);} $('out').append(ul);
   return;
  }
  result=r;isDemo=demo;
  $('status').textContent=r.rows.length+' dòng; '+r.mismatches+' dòng chênh.'+(demo?' Dữ liệu giả.':'');
  const t=document.createElement('table');t.className='vat-table';
  for(const [j,row] of tables(r).DoiChieu.slice(0,101).entries()){
   const tr=t.insertRow();for(const v of row){const cell=document.createElement(j?'td':'th');cell.textContent=String(v);tr.append(cell);}
  }
  $('out').append(t);$('save').disabled=false;
 }
 const scope=Object.keys(sample),inputs=['prior','current'];
 for(const id of [...scope,...inputs])$(id).oninput=()=>clear();
 $('regime').onchange=()=>clear();
 $('confirm').onchange=()=>clear(false);
 $('run').onclick=async()=>{
  clear(false);const rev=tick;
  try{
   if(!$('confirm').checked)throw Error('Xác nhận hai nguồn trước khi đối chiếu.');
   const [prior,current]=await Promise.all(inputs.map(id=>XlsxWorkflow.read($(id).files[0],{columns,maxRows:3000})));
   if(tick===rev)display(compare({...Object.fromEntries(scope.map(k=>[k,$(k).value.trim()])),prior,current}));
  }catch(e){if(tick===rev)$('status').textContent=e.message;}
 };
 $('demo').onclick=()=>{clear();for(const k of inputs)$(k).value='';display(compare({...sample,prior:src('prior'),current:src('current')}),true);};
 for(const id of inputs)$('demo-'+id).onclick=()=>XlsxWorkflow.save('Mau-gia-'+id+'.xlsx',{Mau:[columns,...sn(id)]});
 $('save').onclick=()=>{
  if(!result)return;
  try{
   const sheets=tables(result);if(isDemo)sheets.PhamVi.unshift(['Dữ liệu giả','Không phải dữ liệu doanh nghiệp']);
   XlsxWorkflow.save((isDemo?'Gia-lap-':'')+'Doi-chieu-so-du-chuyen-nam.xlsx',sheets);
  }catch(e){$('status').textContent=e.message;}
 };
})();

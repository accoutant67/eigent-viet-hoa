'use strict';
(()=>{
 const get=id=>document.getElementById('tndn-'+id);
 const mk=(tag,v)=>{const n=document.createElement(tag);if(v!==undefined)n.textContent=String(v);return n;};
 let files=[],latest=null,seq=0;
 function clear(message=''){
  seq++;latest=null;get('status').textContent=message;get('rows').replaceChildren();get('gaps').replaceChildren();
  get('summary').disabled=true;get('trace').disabled=true;
 }
 function select(filesInput){
  files=Array.from(filesInput);get('file').value='';clear();
  get('file-count').textContent=files.length?files.length+' tệp đã chọn.':'Chưa chọn tệp.';
 }
 function save(name,rows){
  const u=URL.createObjectURL(new Blob([SkillEngine.safeCsv(rows)],{type:'text/csv;charset=UTF-8'})),a=mk('a');
  a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 }
 const format=new Intl.NumberFormat('vi-VN');
 function display(x){
  latest=x;get('summary').disabled=false;get('trace').disabled=false;
  get('status').textContent=x.ledger.length+' dòng nguồn · '+x.accepted+' đã cộng · '+x.held+' cần rà. '+(x.held?'Kết quả tạm tính trên phần đã kiểm.':'Chưa phải hồ sơ thuế.');
  for(const [n,v,count,desc] of TndnCore.summaryRows(x).slice(1,10)){
   const tr=mk('tr');for(const x of [n,v===''?'Chưa có':format.format(v),count,desc])tr.append(mk('td',x));
   get('rows').append(tr);
  }
  for(const g of x.gaps)get('gaps').append(mk('li',g));
 }
 async function run(){
  clear('Đang kiểm trên thiết bị…');const generation=seq, year=get('year').value, a=files.slice(), confirmed=get('verify').checked;
  try{
   TndnCore.validYear(year);
   if(!a.length)throw Error('Chọn CSV hoặc nạp dữ liệu giả.');
   if(a.length>30||a.reduce((n,f)=>n+f.size,0)>20*1024*1024)throw Error('Tối đa 30 tệp và tổng 20 MiB.');
   const rows=[];
   for(const f of a){
    try{
     if(!/\.csv$/i.test(f.name)||f.size>5*1024*1024)throw Error('Chỉ hỗ trợ CSV tối đa 5 MiB mỗi tệp.');
     const parsed=SkillEngine.csv(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));
     rows.push(...TndnCore.fromCsv(parsed,f.name));
    } catch(e){rows.push({source:f.name,line:0,fileError:e.message||'Không đọc được tệp'});}
    if(generation!==seq)return;
    if(rows.length>20000)throw Error('Vượt 20.000 dòng; chia thành nhiều đợt.');
   }
   if(generation===seq)display(TndnCore.review(rows,year,confirmed));
  }catch(e){if(generation===seq)get('status').textContent=e.message;}
 }
 get('file').addEventListener('change',e=>select(e.target.files));
 get('drop').addEventListener('dragover',e=>e.preventDefault());
 get('drop').addEventListener('drop',e=>{e.preventDefault();select(e.dataTransfer.files);});
 get('year').addEventListener('input',()=>clear());
 get('verify').addEventListener('change',()=>clear());
 get('run').onclick=run;
 get('sample').onclick=()=>{
  select([]);get('file-count').textContent='Dữ liệu giả lập, không dùng để kê khai.';
  get('year').value='2026';get('verify').checked=true;
  const source=SkillEngine.csv(SkillEngine.safeCsv([TndnCore.header,...TndnCore.sample]));
  display(TndnCore.review(TndnCore.fromCsv(source,'GIA_LAP_TNDN.csv'),'2026',true));
 };
 get('sample-download').onclick=()=>save('TNDN_NGUON_GIA_LAP.csv',[TndnCore.header,...TndnCore.sample]);
 get('summary').onclick=()=>{if(latest)save('TNDN_SOAT_XET_'+latest.year+'.csv',TndnCore.summaryRows(latest));};
 get('trace').onclick=()=>{if(latest)save('TNDN_NHAT_KY_'+latest.year+'.csv',TndnCore.traceRows(latest));};
 get('reset').onclick=()=>{select([]);get('year').value='';get('verify').checked=false;};
})();

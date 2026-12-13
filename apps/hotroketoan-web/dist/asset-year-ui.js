'use strict';
(()=>{
 const by=k=>document.getElementById('asset-'+k),keys=['company','year','register','ledger','confirm'];
 let rev=0,result=null,seals=null;
 const fmt=x=>x===undefined?'Chưa có':new Intl.NumberFormat('vi-VN').format(x);
 function clear(uncheck){
  ++rev;result=null;seals=null;by('export').disabled=true;by('out').replaceChildren();by('summary').textContent='';
  by('status').textContent='Chưa đối chiếu.';if(uncheck)by('confirm').checked=false;
 }
 for(const k of keys)by(k).addEventListener('input',()=>clear(k!=='confirm'));
 const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join(',');
 async function read(file,columns){
  if(!file||!/\.xlsx$/i.test(file.name)||!file.size||file.size>8*1024*1024)throw Error('Chọn tệp Excel .xlsx tối đa 8 MiB.');
  const bytes=await file.arrayBuffer(),sha=await digest(bytes);
  const rows=await XlsxWorkflow.read(new File([bytes],file.name),{columns,maxRows:10000,reader:{getSheets:VatInput.getSheets,async zipReader(f){
   const z=await VatInput.zipReader(f);
   for(const name of z.entries.filter(n=>/^xl\/worksheets\/[^/]+\.xml$/i.test(n))){
    const xml=VatInput.xmlDoc(await z(name));
    if(VatInput.els(xml,'f').length)throw Error('Tệp có ô công thức. Chỉ nhận giá trị đã kiểm.');
   }
   return z;
  }}});
  return {rows,sha};
 }
 function paint(r){
  const header=['Mã tài sản','Dòng biến động','Dòng số dư','Giá TS','HM TS','Còn lại TS','Giá sổ','HM sổ','Còn lại sổ','Đối chiếu'];
  const detail=r.rows.map(({code,x,y,status})=>[code,x?.line,y?.line,x?.cost,x?.accum,x?.net,y?.cost,y?.accum,y?.net,status]);
  const table=document.createElement('table');table.className='vat-table';
  for(const row of [header,...detail.slice(0,200)]){const tr=table.insertRow();for(const v of row)tr.insertCell().textContent=typeof v==='bigint'?fmt(v):v??'—';}
  by('out').append(table);
  by('summary').textContent='Sổ tài sản: '+[r.a.cost,r.a.accum,r.a.net].map(fmt).join(' / ')+' VND. Sổ cuối năm: '+[r.b.cost,r.b.accum,r.b.net].map(fmt).join(' / ')+' VND.'+(detail.length>200?' Trang chỉ hiện 200 dòng; khi đã khớp, Excel chứa đủ.':'');
  by('status').textContent=r.bad?'Không đạt: '+r.bad+' mã thiếu hoặc lệch. Chưa cho tải.':'Khớp '+detail.length+' mã; chỉ là đối chiếu tài sản.';
  if(!r.bad){result={'Chi tiet':[header,...detail],'Pham vi':[['Đơn vị','Năm','Nguồn biến động','Nguồn số dư'],[r.company,r.year,...r.sources]],'Tong doi chieu':[['Nguồn','Nguyên giá','Hao mòn dương','Còn lại'],[r.sources[0],r.a.cost,r.a.accum,r.a.net],[r.sources[1],r.b.cost,r.b.accum,r.b.net]]};by('export').disabled=false;}
 }
 by('run').onclick=async()=>{
  clear(false);const now=rev;
  try{
   if(!by('confirm').checked)throw Error('Xác nhận hai nguồn đã kiểm trước khi đối chiếu.');
   const [a,b]=await Promise.all(['register','ledger'].map(k=>read(by(k).files[0],AssetYear.cols[k])));
   if(now!==rev)return;
   paint(AssetYear.compare(a.rows,b.rows,{company:by('company').value.trim(),year:by('year').value.trim(),confirmed:by('confirm').checked}));
   if(result)seals=[a.sha,b.sha];
  }catch(e){if(now===rev)by('status').textContent=e.message;}
 };
 for(const k of ['register','ledger'])by(k+'-template').onclick=()=>XlsxWorkflow.save('TAI-SAN-MAU-'+k+'.xlsx',{Mau:[AssetYear.cols[k],...AssetYear.sample[k]]});
 by('export').onclick=async()=>{
  if(!result||!seals)return;
  const now=rev, expected=seals;
  by('export').disabled=true;
  try{
   const current=await Promise.all(['register','ledger'].map(async k=>digest(await by(k).files[0].arrayBuffer())));
   if(now!==rev)return;
   if(current.some((s,i)=>s!==expected[i]))throw Error('Tệp đã đổi. Chọn lại và chạy đối chiếu trước khi tải.');
   XlsxWorkflow.save('DOI-CHIEU-TAI-SAN.xlsx',result);by('export').disabled=false;
  }catch(e){
   if(now===rev){clear(true);by('status').textContent='Không tải: '+e.message;}
  }
 };
})();

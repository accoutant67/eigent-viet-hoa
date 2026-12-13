'use strict';
(()=>{
 const g=id=>document.getElementById('inv-two-'+id),inputs=['left','right','period','buyer','confirm'].map(g);
 let stamp=0,current=null;
 function invalidate(){stamp++;current=null;g('save').disabled=true;g('status').textContent='Chưa đối chiếu hai nguồn.';}
 inputs.forEach(e=>e.addEventListener('input',invalidate));
 const read=async f=>{
  if(!f||!f.size||f.size>8*1024*1024||!/\.xlsx$/i.test(f.name))throw Error('Chọn mỗi nguồn một .xlsx theo mẫu, tối đa 8 MiB.');
  let raw,source;
  const reader={zipReader:VatInput.zipReader,async getSheets(file){raw=await file.arrayBuffer();source=await VatInput.getSheets(file);return source;}};
  const grid=await XlsxWorkflow.readRows(f,{maxRows:20000,reader});
  const rows=InvoiceCore.tabular(grid,f.name);
  const top=grid.findIndex(r=>InvoiceCore.fields.every(k=>r.some(v=>String(v).trim().toLowerCase()===k)));
  const headers=grid[top].map(v=>String(v).trim().toLowerCase());
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellFormula:true,cellHTML:false,cellText:false});
  const sheet=book.Sheets[source[0].name];
  for(const field of ['so','ky_hieu','mst_ban','mst_mua']){
   const col=headers.indexOf(field);
   if(col<0||!sheet)throw Error('Hai nguồn phải có cột '+field+' dạng Văn bản.');
   for(const r of rows){
    if(!r[field])continue;
    const c=sheet[XLSX.utils.encode_cell({r:r.line-1,c:col})];
    if(c?.t!=='s'||typeof c.v!=='string'||c.v.trim()!==r[field])throw Error('Cột '+field+' dòng '+r.line+' phải lưu giá trị gốc dạng Văn bản để không mất mã.');
   }
  }
  for(const key of ['tien_hang','tien_thue','tong']){
   const col=headers.indexOf(key);
   for(const r of rows){
    const addr=XLSX.utils.encode_cell({r:r.line-1,c:col}),c=sheet[addr];
    if(!c)continue;
    const fmt=c.z??'General', plain=fmt.replace(/\[\$[^\]]*\]/gu,'');
    const tokens=[...fmt.matchAll(/\[\$([^\]]*)\]/gu)].map(m=>m[1].split('-')[0].trim()).filter(Boolean);
    const foreign=tokens.some(x=>!/^vnd$|^[₫đ]$/iu.test(x))||
     /[$€£¥₹₩₽฿₱₺₴]|\b(?:USD|EUR|GBP|JPY|CNY|KRW|SGD|HKD|AUD|CAD|THB|TWD)\b/iu.test(plain);
    const ops=plain.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g,' ');
    if(c.f||c.t==='d'||XLSX.SSF.is_date(fmt)||foreign||/%|‰|‱/.test(ops)||/[0#?],+(?![0#?,])/.test(ops)){
     const warning=source[0].name+'!'+addr+' ('+key+'): ô công thức, ngày, ngoại tệ, phần trăm hoặc hiển thị rút gọn; đối chiếu số VND gốc.';
     r.ngoai_le=[r.ngoai_le,warning].filter(Boolean).join(' ');
    }
   }
  }
  return rows;
 };
 function show(r){
  current=r;g('save').disabled=false;
  g('status').textContent=Object.entries(r.totals).map(([k,n])=>InvoiceTwoSource.reasons[k]+': '+n).join(' · ')+'. Chỉ soát xét nội bộ.';
 }
 g('run').onclick=async()=>{
  invalidate();const seq=stamp;g('status').textContent='Đang đối chiếu trên thiết bị…';
  try{const [left,right]=await Promise.all([read(g('left').files[0]),read(g('right').files[0])]);
   if(seq===stamp)show(InvoiceTwoSource.reconcile(left,right,{period:g('period').value,buyer:g('buyer').value,confirmed:g('confirm').checked}));
  }catch(e){if(seq===stamp)g('status').textContent=e.message;}
 };
 g('template').onclick=()=>{
  try{InvoiceFrame.blank('Mau-doi-chieu-hoa-don-trong.xlsx','HoaDon',[...InvoiceCore.fields,'mst_mua','tien_te']);}
  catch(e){g('status').textContent=e.message;}
 };
 g('save').onclick=()=>{
  if(!current)return;
  try{InvoiceFrame.save('DOI_CHIEU_HAI_NGUON_NOI_BO.xlsx',InvoiceTwoSource.sheets(current));}
  catch(e){g('status').textContent=e.message;}
 };
})();

'use strict';
(()=>{
 const get=id=>document.getElementById('tndn-'+id);
 const mk=(tag,v)=>{const n=document.createElement(tag);if(v!==undefined)n.textContent=String(v);return n;};
 let files=[],latest=null,seq=0;
 function clear(message=''){
  seq++;latest=null;get('status').textContent=message;get('rows').replaceChildren();get('gaps').replaceChildren();
  get('summary').disabled=true;get('trace').disabled=true;
  get('review').hidden=true;get('review-rows').replaceChildren();get('review-hint').textContent='';
 }
 function select(filesInput){
  files=Array.from(filesInput);get('file').value='';get('verify').checked=false;clear();
  get('file-count').textContent=files.length?files.length+' tệp đã chọn.':'Chưa chọn tệp.';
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
  if(x.held){
   const pending=x.ledger.filter(row=>row.flags.length).slice(0,20);
   get('review').hidden=false;
   get('review-hint').textContent=pending.length+' / '+x.held+' dòng hoặc tệp cần rà. Sửa ở tệp nguồn rồi chạy lại; tải nhật ký Excel để xem đầy đủ.';
   for(const row of pending){
    const tr=mk('tr');
    for(const value of [row.source,row.line||'Cả tệp',row.ma_ban_ghi||'—',row.flags.map(f=>f.msg).join(' · ')])tr.append(mk('td',value));
    get('review-rows').append(tr);
   }
  }
 }
 async function readNativeAmounts(file){
  let raw, model;
  const reader={zipReader:VatInput.zipReader,async getSheets(checked){
   raw=await checked.arrayBuffer();
   const models=await VatInput.getSheets(checked,{withMoneyUnits:true,withPercentCells:true});model=models[0];return models;
  }};
  const parsed=await XlsxWorkflow.readRows(file,{reader});
  const rows=TndnCore.fromRows(parsed,file.name);
  // fromRows counts actual row numbers even when header is preceded by title or blank lines.
  const head=parsed.find(r=>TndnCore.header.every(k=>r.some(v=>String(v??'').trim().toLowerCase()===k)));
  const amountCol=head?.findIndex(v=>String(v??'').trim().toLowerCase()==='so_tien')??-1;
  if(amountCol<0)throw Error('Không đối chiếu được cột số tiền trên Excel.');
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellHTML:false,cellText:false,cellFormula:false});
  const sheet=book.Sheets[model?.name];
  if(!sheet||book.SheetNames.length!==1)throw Error('Không đối chiếu được kiểu ô của tệp.');
  for(const row of rows){
   if(row.fileError||!row.so_tien)continue;
   const address=XLSX.utils.encode_cell({r:row.line-1,c:amountCol}), cell=sheet[address];
   if(cell?.t==='d'||(typeof cell?.z==='string'&&XLSX.SSF.is_date(cell.z)))
    row.fileError='Ô '+address+' của cột số tiền có định dạng ngày/giờ. Xác minh và nhập lại số gốc; không chỉ đổi định dạng ô.';
   else if(model.foreignMoneyCells?.has(address))
    row.nativeAmountIssue='Ô '+address+' của cột số tiền có định dạng ngoại tệ hoặc đơn vị chưa xác minh. Kiểm tra số VND gốc; không tự quy đổi.';
   else if(model.percentCells?.has(address))
    row.nativeAmountIssue='Ô '+address+' của cột số tiền có định dạng phần trăm. Kiểm tra số VND gốc; không lấy tỷ lệ làm số tiền.';
  }
  return rows;
 }
 async function run(){
  clear('Đang kiểm trên thiết bị…');const generation=seq, year=get('year').value, a=files.slice(), confirmed=get('verify').checked;
  try{
   TndnCore.validYear(year);
   if(!a.length)throw Error('Chọn Excel .xlsx.');
   if(a.length>30||a.reduce((n,f)=>n+f.size,0)>20*1024*1024)throw Error('Tối đa 30 tệp và tổng 20 MiB.');
   const rows=[];
   for(const f of a){
    try{
     rows.push(...await readNativeAmounts(f));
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
 get('year').addEventListener('input',()=>{
  get('verify').checked=false;clear('Đã đổi năm. Kiểm lại kỳ và căn cứ trước khi xác nhận.');
 });
 get('verify').addEventListener('change',()=>clear());
 get('run').onclick=run;
 get('sample-download').onclick=()=>TndnFrame.save('TNDN_NGUON_TRONG.xlsx',[TndnCore.header],'blank');
 function exportReview(kind,build){
  if(!latest)return;
  const name='TNDN_'+kind+'_'+latest.year+'.xlsx';
  TndnFrame.save(name,build(latest),kind==='SOAT_XET'?'summary':'trace');
 }
 get('summary').onclick=()=>exportReview('SOAT_XET',TndnCore.summaryRows);
 get('trace').onclick=()=>exportReview('NHAT_KY',TndnCore.traceRows);
 get('reset').onclick=()=>{select([]);get('year').value='';get('verify').checked=false;};
})();

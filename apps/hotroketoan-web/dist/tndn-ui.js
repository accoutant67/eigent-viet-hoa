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
 function save(name,rows,demo=false){
  const sheets={KetQua:rows};
  if(demo)sheets['Pham vi']=[['Phạm vi'],['DỮ LIỆU GIẢ LẬP, KHÔNG DÙNG ĐỂ KÊ KHAI']];
  XlsxWorkflow.save(name,sheets);
 }
 const format=new Intl.NumberFormat('vi-VN');
 function display(x,demo=false){
  latest={result:x,demo};get('summary').disabled=false;get('trace').disabled=false;
  get('status').textContent=(demo?'Giả lập · ':'')+x.ledger.length+' dòng nguồn · '+x.accepted+' đã cộng · '+x.held+' cần rà. '+(x.held?'Kết quả tạm tính trên phần đã kiểm.':'Chưa phải hồ sơ thuế.');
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
 async function readNativeColumns(file){
  let raw, modelName;
  const reader={zipReader:VatInput.zipReader,async getSheets(checked){
   raw=await checked.arrayBuffer();
   const models=await VatInput.getSheets(checked);modelName=models[0]?.name;return models;
  }};
  const parsed=await XlsxWorkflow.readRows(file,{reader});
  const rows=TndnCore.fromRows(parsed,file.name);
  // fromRows counts actual row numbers even when header is preceded by title or blank lines.
  const head=parsed.find(r=>TndnCore.header.every(k=>r.some(v=>String(v??'').trim().toLowerCase()===k)));
  const amountCol=head?.findIndex(v=>String(v??'').trim().toLowerCase()==='so_tien')??-1;
  const idCol=head?.findIndex(v=>String(v??'').trim().toLowerCase()==='ma_ban_ghi')??-1;
  if(amountCol<0||idCol<0)throw Error('Không đối chiếu được cột mã bản ghi và số tiền trên Excel.');
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellHTML:false,cellText:false,cellFormula:true});
  const sheet=book.Sheets[modelName];
  if(!sheet||book.SheetNames.length!==1)throw Error('Không đối chiếu được kiểu ô của tệp.');
  for(const row of rows){
   if(row.fileError)continue;
   if(row.ma_ban_ghi){
    const idAddress=XLSX.utils.encode_cell({r:row.line-1,c:idCol}),id=sheet[idAddress];
    if(!id||id.f||id.t!=='s'||typeof id.v!=='string'||id.v.trim()!==row.ma_ban_ghi){
     row.fileError='Ô '+idAddress+' (ma_ban_ghi) phải là Văn bản, không dùng ô số hoặc công thức. Đối chiếu mã gốc và gõ lại, giữ số 0 đầu.';
     continue;
    }
   }
   if(!row.so_tien)continue;
   const address=XLSX.utils.encode_cell({r:row.line-1,c:amountCol}), cell=sheet[address];
   if(cell?.t==='d'||(typeof cell?.z==='string'&&XLSX.SSF.is_date(cell.z)))
    row.fileError='Ô '+address+' của cột số tiền có định dạng ngày/giờ. Xác minh và nhập lại số gốc; không chỉ đổi định dạng ô.';
  }
  return rows;
 }
 async function run(){
  clear('Đang kiểm trên thiết bị…');const generation=seq, year=get('year').value, a=files.slice(), confirmed=get('verify').checked;
  try{
   TndnCore.validYear(year);
   if(!a.length)throw Error('Chọn Excel .xlsx hoặc nạp dữ liệu giả.');
   if(a.length>30||a.reduce((n,f)=>n+f.size,0)>20*1024*1024)throw Error('Tối đa 30 tệp và tổng 20 MiB.');
   const rows=[];
   for(const f of a){
    try{
     rows.push(...await readNativeColumns(f));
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
  if(latest?.demo)get('file-count').textContent='Chưa chọn tệp.';
  get('verify').checked=false;clear('Đã đổi năm. Kiểm lại kỳ và căn cứ trước khi xác nhận.');
 });
 get('verify').addEventListener('change',()=>clear());
 get('run').onclick=run;
 get('sample').onclick=()=>{
  select([]);get('file-count').textContent='Dữ liệu giả lập, không dùng để kê khai.';
  get('year').value='2026';get('verify').checked=true;
  const source=[TndnCore.header,...TndnCore.sample];
  display(TndnCore.review(TndnCore.fromRows(source,'GIA_LAP_TNDN.xlsx'),'2026',true),true);
 };
 get('sample-download').onclick=()=>save('TNDN_NGUON_GIA_LAP.xlsx',[TndnCore.header,...TndnCore.sample]);
 function exportReview(kind,build){
  if(!latest)return;
  const {result,demo}=latest;
  save('TNDN_'+kind+'_'+result.year+(demo?'_GIA_LAP_KHONG_NOP':'')+'.xlsx',build(result),demo);
 }
 get('summary').onclick=()=>exportReview('SOAT_XET',TndnCore.summaryRows);
 get('trace').onclick=()=>exportReview('NHAT_KY',TndnCore.traceRows);
 get('reset').onclick=()=>{select([]);get('year').value='';get('verify').checked=false;};
})();

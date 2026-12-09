'use strict';
(()=>{
const L=BankReconcile,$=x=>document.getElementById(x),spread=XlsxWorkflow,format=new Intl.NumberFormat('vi-VN');
const demoLabel='DỮ LIỆU GIẢ LẬP, KHÔNG DÙNG ĐỂ HẠCH TOÁN';
const out=$('bank-export'), confirm=$('bank-confirm'),periodIds=['bank-source','bank-invoices'];
let files={};let rev=0,result=null,sample=false;
function node(tag,value,cls){const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;}
function reset(){rev++;result=null;out.disabled=true;out.textContent='Tải Excel đối soát';$('bank-result').replaceChildren();$('bank-status').textContent='';}
function choose(id,file){files[id]=file;sample=false;confirm.checked=false;reset();$(id+'-name').textContent=file?.name||'Chưa chọn tệp.';}
for(const id of periodIds){
 $(id).onchange=e=>choose(id,e.target.files?.[0]||null);
 const drop=$(id+'-drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');$(id).value='';const a=e.dataTransfer?.files;if(a?.length===1)choose(id,a[0]);else{choose(id,null);$('bank-status').textContent='Mỗi ô nhận một tệp Excel .xlsx.';}};
}
confirm.onchange=reset;
async function excelRows(file,source,side){
 // Shared reader validates the container, worksheet shape, and rejects formulas first.
 let raw,name;
 const reader={zipReader:VatInput.zipReader,async getSheets(checked){
  raw=await checked.arrayBuffer();
  const models=await VatInput.getSheets(checked);name=models[0]?.name;return models;
 }};
 const rows=await spread.readRows(file,{maxRows:10014,reader});
 const top=side==='balance'?rows.findIndex(r=>r.some(v=>String(v??'').trim())):null;
 const schema=side==='balance'?{top,names:(rows[top]??[]).map(v=>String(v??'').trim().toLowerCase())}:L.excelSchema(rows,source,side);
 const ids=(side==='balance'?['id']:['id','tham_chieu']).map(k=>[k,schema.names.indexOf(k)]);
 const amountCol=schema.names.indexOf('so_tien');
 if(ids.some(([,i])=>i<0)||amountCol<0){
  if(side==='balance')return rows; // Ordinary validator provides exact schema error.
  throw Error(source+': không đối chiếu được cột nguồn của Excel.');
 }
 const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellStyles:true,cellHTML:false,cellText:false,cellFormula:false});
 const sheet=book.Sheets[name];
 if(!sheet||book.SheetNames.length!==1)throw Error(source+': không đối chiếu được kiểu ô của Excel.');
 // Critical columns must be visible in the workbook being reconciled, just like rows.
 const hiddenCol=[...ids,['so_tien',amountCol],...(side==='balance'?[['loai',schema.names.indexOf('loai')]]:[])].find(([,c])=>sheet['!cols']?.[c]?.hidden===true);
 if(hiddenCol){
  const [field,col]=hiddenCol, address=XLSX.utils.encode_cell({r:schema.top,c:col});
  throw Error(source+' · ô Excel '+address+': cột '+field+' đang ẩn. Hiện lại cột và đối chiếu phạm vi dữ liệu trước khi tải lên.');
 }
 // Hidden rows may have been excluded from the visible period by Excel's filter.
 // Neither include nor drop such data without a fresh, visibly scoped workbook.
 const hidden=rows.findIndex((row,index)=>index>=schema.top&&sheet['!rows']?.[index]?.hidden===true&&row.some(v=>String(v??'').trim()));
 if(hidden>=0)throw Error(source+' · dòng Excel '+(hidden+1)+': có dữ liệu ở dòng đang ẩn. Bỏ lọc và hiện lại dòng để kiểm đúng phạm vi; lưu riêng các dòng cần đối chiếu rồi tải lên.');
 const references=new Map();
 for(let i=schema.top+1;i<rows.length;i++)for(const [field,c] of ids){
  const address=XLSX.utils.encode_cell({r:i,c}),cell=sheet[address];
  const value=String(rows[i][c]??'').trim();
  if(field==='tham_chieu')references.set(i+1,{address,value:cell?.t==='s'?cell.v:''});
  if(!value)continue;
  if(cell?.t!=='s'||typeof cell.v!=='string'||cell.v.trim()!==value)
   throw Error(source+' · dòng Excel '+(i+1)+': '+field+' cần là Văn bản. Đối chiếu lại mã gốc, gồm số 0 đầu; chỉ đổi định dạng không khôi phục mã.');
 }
 // A formatted date or elapsed time has a numeric raw value in OOXML.
 // Never let that serial become a payment, invoice amount or statement movement.
 for(let i=schema.top+1;i<rows.length;i++){
  if(!String(rows[i][amountCol]??'').trim())continue;
  const address=XLSX.utils.encode_cell({r:i,c:amountCol}), cell=sheet[address];
  if(cell?.t==='d'||(typeof cell?.z==='string'&&XLSX.SSF.is_date(cell.z)))
   throw Error(source+' · ô Excel '+address+': so_tien đang có định dạng ngày/giờ. Đối chiếu số tiền từ nguồn và nhập lại vào bản sao; chỉ đổi định dạng không xác minh được số.');
  const numberFormat=(cell?.t==='n'&&typeof cell.z==='string')?cell.z.normalize('NFKC'):'';
  // Remove locale-only tags and explicit VND tags; preserve foreign unit tags for review.
  const units=numberFormat.replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu, '');
  // Literal commas, fill/padding characters and tags are not scaling operators.
  // A trailing comma after a semantic digit placeholder scales by 1000, unlike #,##0.
  const formatOperators=units.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g, ' ');
  if(/[0#?],+(?![0#?,])/.test(formatOperators))
   throw Error(source+' · ô Excel '+address+': so_tien có định dạng hiển thị theo nghìn/triệu. Đối chiếu số VND nguyên từ chứng từ; không tự nhân hoặc chia.');
  if(/%|‰|‱/.test(units)||[...units.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
     /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(units))
   throw Error(source+' · ô Excel '+address+': so_tien có định dạng phần trăm hoặc ngoại tệ. Đối chiếu VND từ chứng từ; không tự đổi đơn vị hoặc quy đổi tỷ giá.');
 }
 return side==='balance'?rows:{rows,source:{file:file.name,sheet:name,references}};
}
function draw(r){
 const target=$('bank-result');
 if(r.errors.length){
  const ul=node('ul',null);for(const e of r.errors.slice(0,50))ul.append(node('li',e.source+(e.line?' · dòng dữ liệu '+e.line:'')+': '+e.reason));
  if(r.errors.length>50)ul.append(node('li','Chỉ hiện 50 lỗi đầu. Sửa lỗi và kiểm lại.'));target.append(ul);
  $('bank-status').textContent='Có lỗi chặn xuất. Không dùng tổng thiếu dòng.';return;
 }
 const cards=node('div',null,'stats');for(const [t,v] of [['Sao kê',r.totals.bank],['Công nợ',r.totals.invoices],['Khớp 1–1',r.totals.exact]]){
  const d=node('div',null);d.append(node('b',format.format(v)),node('span',t+' · VND'));cards.append(d);
 }
 target.append(cards,node('h3','Phân loại theo nhóm'));
 const ul=node('ul',null);
 for(const [k,label] of Object.entries(L.statuses))ul.append(node('li',label+': '+r.counts[k]+' nhóm · sao kê '+format.format(r.subtotals[k].bank)+' · hóa đơn '+format.format(r.subtotals[k].invoices)));
 target.append(ul,node('p','Các nhóm chưa khớp vẫn giữ đủ nguồn trong Excel. Không xác nhận hóa đơn đã thanh toán.'));
 $('bank-status').textContent=(sample?'Giả lập: ':'')+'Tổng theo nhóm đã được đối chiếu với hai nguồn.';
 if(sample)out.textContent='Tải Excel đối soát giả lập';out.disabled=false;
}
$('bank-run').onclick=async()=>{
 reset();const token=rev;
 if(!confirm.checked){$('bank-status').textContent='Xác nhận cùng kỳ và phạm vi nguồn trước khi đối soát.';return;}
 try{
  const data=sample?[[L.headers,...L.samples.bank],[L.headers,...L.samples.invoices]]:await Promise.all(periodIds.map((id,i)=>excelRows(files[id],i?'Hóa đơn':'Sao kê',i?'invoice':'bank')));
  if(token!==rev)return;
  result=L.reconcile(L.parse(sample?data[0]:data[0].rows,null,'Sao kê','bank'),
    L.parse(sample?data[1]:data[1].rows,null,'Hóa đơn','invoice'));
  if(!sample&&result.ok)result.trace=L.traceReport(result,{SAO_KE:data[0].source,HOA_DON:data[1].source});
  draw(result);
 }catch(e){if(token===rev)$('bank-status').textContent=e.message;}
};
function download(name,sheet,rows,status=$('bank-status')){try{BankFrame.blank(name,sheet,rows[0]);}catch(e){status.textContent=e.message;}}
$('bank-example').onclick=()=>{sample=true;files={};confirm.checked=true;for(const id of periodIds){$(id).value='';$(id+'-name').textContent='Đang dùng dữ liệu giả lập.';}$('bank-run').click();};
$('bank-xlsx-source').onclick=()=>download('Mau-sao-ke-trong.xlsx','Sao ke',[L.headers,...L.samples.bank]);
$('bank-xlsx-invoices').onclick=()=>download('Mau-hoa-don-cong-no-trong.xlsx','Cong no',[L.headers,...L.samples.invoices]);
out.onclick=()=>{
 if(!result?.ok||!confirm.checked)return;
 try{
  const sheets={'Doi chieu':L.report(result)};
  if(result.trace)sheets['Truy vet']=result.trace;
  if(sample)sheets['Pham vi']=[['Phạm vi'],[demoLabel]];
  BankFrame.save(sample?'doi_soat_thu_tien_gia_lap.xlsx':'doi_soat_thu_tien_soat_xet.xlsx',sheets);
 }catch(e){$('bank-status').textContent=e.message;}
};
// Independent balance control: no reuse of the filtered collections-only feed.
let balanceRevision=0, balanceDemo=false, latestBalance=null;
const amountIds=['bank-balance-start','bank-balance-end'];
const balanceConfirm=$('bank-balance-confirm'),balanceFile=$('bank-balance-file');
const balanceStatus=$('bank-balance-status'),balanceTarget=$('bank-balance-result'),balanceExport=$('bank-balance-export');
function resetBalance(){balanceRevision++;latestBalance=null;balanceExport.disabled=true;balanceTarget.replaceChildren();balanceStatus.textContent='Chưa kiểm.';}
function leaveBalanceDemo(keep=null){
 if(balanceDemo)for(const key of amountIds)if(key!==keep)$(key).value='';
 balanceDemo=false;
}
for(const key of amountIds)$(key).addEventListener('input',()=>{
 leaveBalanceDemo(key);balanceConfirm.checked=false;resetBalance();
});
balanceConfirm.addEventListener('change',()=>{
 if(balanceDemo){leaveBalanceDemo();balanceConfirm.checked=false;}
 resetBalance();
});
balanceFile.addEventListener('change',()=>{
 leaveBalanceDemo();balanceConfirm.checked=false;resetBalance();
});
$('bank-balance-run').onclick=async()=>{
 resetBalance();
 const token=balanceRevision;
 if(!$('bank-balance-confirm').checked){balanceStatus.textContent='Xác nhận đúng phạm vi sao kê trước khi kiểm.';return;}
 try{
  const data=balanceDemo?[L.balanceHeaders,...L.balanceSample]:await excelRows($('bank-balance-file').files?.[0],'Sao kê kiểm số dư','balance');
  if(token!==balanceRevision)return;
  const r=L.checkBalance(data,null,$('bank-balance-start').value,$('bank-balance-end').value);
  if(r.errors.length){
   const ul=node('ul',null);
   for(const e of r.errors.slice(0,50))ul.append(node('li',(e.line?'Dòng '+e.line+': ':'')+e.reason));
   if(r.errors.length>50)ul.append(node('li','Chỉ hiện 50 lỗi đầu.'));
   balanceTarget.append(ul);balanceStatus.textContent='Không tính số dư khi còn lỗi dòng nguồn.';return;
  }
  balanceStatus.textContent=(balanceDemo?'Giả lập: ':'')+(r.ok?'Khớp số học; không xác nhận tính đầy đủ của sao kê.':'Lệch số dư. Kiểm tra khoản thiếu, ghi trùng hoặc số dư đã nhập.');
  const amounts=balanceAmounts(r);
  const ul=node('ul',null);
  for(const [label,value] of amounts)ul.append(node('li',label+': '+format.format(value)+' VND'));
  if(!balanceDemo){latestBalance={r,amounts};balanceExport.disabled=false;}
  balanceTarget.append(node('p',r.count+' giao dịch'),ul);
 }catch(e){if(token===balanceRevision)balanceStatus.textContent=e.message;}
};
const balanceAmounts=r=>[['Đầu kỳ',r.start],['Tiền vào',r.totals.VAO],
 ['Tiền ra chưa tính phí riêng',r.totals.RA],['Phí riêng',r.totals.PHI],
 ['Cuối kỳ tính lại',r.calculated],['Cuối kỳ theo sao kê',r.end],
 ['Chênh lệch (theo sao kê trừ tính lại)',r.difference]];
balanceExport.onclick=()=>{
 if(!latestBalance||!balanceConfirm.checked||balanceDemo)return;
 const {r,amounts}=latestBalance;
 try{
  BankFrame.save(r.ok?'soat_xet_so_du_sao_ke.xlsx':'soat_xet_so_du_sao_ke_CON_LECH.xlsx',{
   'So du sao ke':[['Chỉ tiêu','Giá trị','Đơn vị'],
    ...amounts.map(([label,value])=>[label,value,'VND']),
    ['Số giao dịch đã tính',r.count,'dòng'],
    ['Kết quả',r.ok?'Khớp số học':'Còn lệch số dư'],
    ['Giới hạn','Không xác nhận tính đầy đủ của sao kê; không khóa sổ hoặc nộp hồ sơ.'],
    ['Độ chính xác','Số vượt 15 chữ số lưu dưới dạng Văn bản để giữ nguyên giá trị.']]
  });
 }catch(e){balanceStatus.textContent=e.message;}
};
$('bank-balance-demo').onclick=()=>{
 balanceDemo=true;$('bank-balance-file').value='';globalThis.WorkDraftFiles?.note('bank-balance-file',[]);$('bank-balance-start').value='1000000';$('bank-balance-end').value='1500000';$('bank-balance-confirm').checked=true;$('bank-balance-run').click();
};
document.addEventListener('workbench:draft-export',event=>{
 if(balanceDemo)return;
 const opening=$('bank-balance-start').value,closing=$('bank-balance-end').value;
 if(opening||closing)event.detail?.provide({bankBalanceV1:{opening,closing}});
});
document.addEventListener('workbench:draft-import',event=>{
 const saved=event.detail?.extra?.bankBalanceV1;
 const read=value=>typeof value==='string'?value.slice(0,16):'';
 balanceDemo=false;$('bank-balance-start').value=read(saved?.opening);$('bank-balance-end').value=read(saved?.closing);
 $('bank-balance-confirm').checked=false;resetBalance();
});
$('bank-balance-download').onclick=()=>download('Mau-sao-ke-kiem-so-du-trong.xlsx','Kiem so du',[L.balanceHeaders,...L.balanceSample],balanceStatus);
})();

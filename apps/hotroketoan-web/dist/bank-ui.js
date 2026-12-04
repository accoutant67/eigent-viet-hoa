'use strict';
(()=>{
const L=BankReconcile,$=x=>document.getElementById(x),csv=SkillEngine.safeCsv,format=new Intl.NumberFormat('vi-VN');
const out=$('bank-export'), confirm=$('bank-confirm'),periodIds=['bank-source','bank-invoices'];
let files={};let rev=0,result=null,sample=false;
function node(tag,value,cls){const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;}
function reset(){rev++;result=null;out.disabled=true;$('bank-result').replaceChildren();$('bank-status').textContent='';}
function choose(id,file){files[id]=file;sample=false;confirm.checked=false;reset();$(id+'-name').textContent=file?.name||'Chưa chọn tệp.';}
for(const id of periodIds){
 $(id).onchange=e=>choose(id,e.target.files?.[0]||null);
 const drop=$(id+'-drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');$(id).value='';const a=e.dataTransfer?.files;if(a?.length===1)choose(id,a[0]);else{choose(id,null);$('bank-status').textContent='Mỗi ô nhận một tệp CSV.';}};
}
confirm.onchange=reset;
async function csvContents(f){
 if(!f)throw Error('Chưa chọn tệp CSV.');
 if(!/\.csv$/i.test(f.name)||f.size>5*1024*1024)throw Error('Chỉ nhận CSV UTF-8, tối đa 5 MB mỗi tệp.');
 const text=await f.text();if(text.includes('\uFFFD'))throw Error('Không đọc được mã hóa. Hãy xuất CSV UTF-8.');return text;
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
 target.append(ul,node('p','Các nhóm chưa khớp vẫn giữ đủ nguồn trong CSV. Không xác nhận hóa đơn đã thanh toán.'));
 $('bank-status').textContent='Tổng theo nhóm đã được đối chiếu với hai nguồn.';out.disabled=false;
}
$('bank-run').onclick=async()=>{
 reset();const token=rev;
 if(!confirm.checked){$('bank-status').textContent='Xác nhận cùng kỳ và phạm vi nguồn trước khi đối soát.';return;}
 try{
  const data=sample?[csv([L.headers,...L.samples.bank]),csv([L.headers,...L.samples.invoices])]:await Promise.all(periodIds.map(id=>csvContents(files[id])));
  if(token!==rev)return;result=L.reconcile(L.parse(data[0],SkillEngine.csv,'Sao kê','bank'), L.parse(data[1],SkillEngine.csv,'Hóa đơn','invoice'));draw(result);
 }catch(e){if(token===rev)$('bank-status').textContent=e.message;}
};
function download(name,text){const u=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
$('bank-example').onclick=()=>{sample=true;files={};confirm.checked=true;for(const id of periodIds){$(id).value='';$(id+'-name').textContent='Đang dùng dữ liệu giả lập.';}$('bank-run').click();};
$('bank-csv-source').onclick=()=>download('sao_ke_gia_lap.csv',csv([L.headers,...L.samples.bank]));
$('bank-csv-invoices').onclick=()=>download('hoa_don_cong_no_gia_lap.csv',csv([L.headers,...L.samples.invoices]));
out.onclick=()=>{if(result?.ok&&confirm.checked)download('doi_soat_thu_tien_soat_xet.csv',L.report(result,csv));};
// Independent balance control: no reuse of the filtered collections-only feed.
let balanceRevision=0, balanceDemo=false;
const balanceFields=['bank-balance-start','bank-balance-end','bank-balance-file','bank-balance-confirm'];
const balanceStatus=$('bank-balance-status'),balanceTarget=$('bank-balance-result');
function resetBalance(){balanceRevision++;balanceTarget.replaceChildren();balanceStatus.textContent='Chưa kiểm.';}
for(const key of balanceFields)$(key).addEventListener('input',()=>{balanceDemo=false;resetBalance();});
$('bank-balance-file').addEventListener('change',()=>{balanceDemo=false;resetBalance();});
$('bank-balance-run').onclick=async()=>{
 resetBalance();
 const token=balanceRevision;
 if(!$('bank-balance-confirm').checked){balanceStatus.textContent='Xác nhận đúng phạm vi sao kê trước khi kiểm.';return;}
 try{
  const data=balanceDemo?csv([L.balanceHeaders,...L.balanceSample]):await csvContents($('bank-balance-file').files?.[0]);
  if(token!==balanceRevision)return;
  const r=L.checkBalance(data,SkillEngine.csv,$('bank-balance-start').value,$('bank-balance-end').value);
  if(r.errors.length){
   const ul=node('ul',null);
   for(const e of r.errors.slice(0,50))ul.append(node('li',(e.line?'Dòng '+e.line+': ':'')+e.reason));
   if(r.errors.length>50)ul.append(node('li','Chỉ hiện 50 lỗi đầu.'));
   balanceTarget.append(ul);balanceStatus.textContent='Không tính số dư khi còn lỗi dòng nguồn.';return;
  }
  balanceStatus.textContent=(balanceDemo?'Giả lập: ':'')+(r.ok?'Khớp số học; không xác nhận tính đầy đủ của sao kê.':'Lệch số dư. Kiểm tra khoản thiếu, ghi trùng hoặc số dư đã nhập.');
  const ul=node('ul',null);
  for(const [label,value] of [['Đầu kỳ',r.start],['Tiền vào',r.totals.VAO],['Tiền ra chưa tính phí riêng',r.totals.RA],['Phí riêng',r.totals.PHI],['Cuối kỳ tính lại',r.calculated],['Cuối kỳ theo sao kê',r.end],['Chênh lệch (theo sao kê trừ tính lại)',r.difference]])ul.append(node('li',label+': '+format.format(value)+' VND'));
  balanceTarget.append(node('p',r.count+' giao dịch'),ul);
 }catch(e){if(token===balanceRevision)balanceStatus.textContent=e.message;}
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
$('bank-balance-download').onclick=()=>download('sao_ke_kiem_so_du_gia_lap.csv',csv([L.balanceHeaders,...L.balanceSample]));
})();

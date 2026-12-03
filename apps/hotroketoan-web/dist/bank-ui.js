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
async function contents(id){
 const f=files[id];if(!f)throw Error('Cần hai tệp CSV trước khi chạy.');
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
  const data=sample?[csv([L.headers,...L.samples.bank]),csv([L.headers,...L.samples.invoices])]:await Promise.all(periodIds.map(contents));
  if(token!==rev)return;result=L.reconcile(L.parse(data[0],SkillEngine.csv,'Sao kê'), L.parse(data[1],SkillEngine.csv,'Hóa đơn'));draw(result);
 }catch(e){if(token===rev)$('bank-status').textContent=e.message;}
};
function download(name,text){const u=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
$('bank-example').onclick=()=>{sample=true;files={};confirm.checked=true;for(const id of periodIds){$(id).value='';$(id+'-name').textContent='Đang dùng dữ liệu giả lập.';}$('bank-run').click();};
$('bank-csv-source').onclick=()=>download('sao_ke_gia_lap.csv',csv([L.headers,...L.samples.bank]));
$('bank-csv-invoices').onclick=()=>download('hoa_don_cong_no_gia_lap.csv',csv([L.headers,...L.samples.invoices]));
out.onclick=()=>{if(result?.ok&&confirm.checked)download('doi_soat_thu_tien_soat_xet.csv',L.report(result,csv));};
})();

'use strict';
(()=>{
const L=ReceivableAging,spread=XlsxWorkflow,$=id=>document.getElementById(id),fmt=new Intl.NumberFormat('vi-VN');
const ids=['aging-date','aging-invoices','aging-payments','aging-confirm'];
const status=$('aging-status'),target=$('aging-result'),exp=$('aging-export');
const labels=['Chưa đến hạn (gồm đến hạn hôm nay)','Quá hạn 1–30 ngày','Quá hạn 31–60 ngày','Quá hạn 61–90 ngày','Quá hạn trên 90 ngày','Đã thu đủ'];
let rev=0,result=null,demo=false;
function clear(){rev++;result=null;status.textContent='Chưa kiểm.';target.replaceChildren();exp.disabled=true;}
for(const id of ids)for(const type of ['input','change'])$(id).addEventListener(type,()=>{if(id!=='aging-confirm')$('aging-confirm').checked=false;demo=false;clear();});
function list(values){
 const ul=document.createElement('ul');
 for(const val of values){const li=document.createElement('li');li.textContent=val;ul.append(li);}
 target.append(ul);
}
// Identify an explicit non-VND label only in the applied display section;
// locale tags, invisible padding and dormant sections are not currencies.
function foreignMoney(X,style,value){
 const marker='\uE003';
 if(style.includes(marker)||!Number.isFinite(value))return false;
 const marked=style.replace(/"[^"]*"|\\.|_.|\*.|\[\$[^\]]*\]|\[[^\]]*\]|./gu,token=>{
  let label='';
  if(token.startsWith('"'))label=token.slice(1,-1);
  else if(token.startsWith('\\')||token.startsWith('*'))label=token.slice(1);
  else if(token.startsWith('[$'))label=token.slice(2,-1).split('-')[0];
  else if(!/^[_\[]/.test(token))label=token;
  if([...label.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
     /(?:^|[^\p{L}])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^\p{L}])/iu.test(label))
   return '"'+marker+'"';
  return token;
 });
 if(marked===style)return false;
 try{return X.SSF.format(marked,value).includes(marker);}
 catch{return false;} // Unsupported formats alone do not prove foreign money.
}
function percentageMoney(X,style,value){
 if(!Number.isFinite(value)||!/[％%‰‱]/u.test(style))return false;
 try{return /[％%‰‱]/u.test(X.SSF.format(style,value));}
 catch{return false;}
}
async function fileContents(id){
 const file=$(id).files?.[0], isInvoice=id==='aging-invoices';
 const label=isInvoice?'Công nợ':'Khoản thu';
 const fields=isInvoice?['id_cong_no','ma_khach']:['id_khoan_thu','id_cong_no'];
 const required=isInvoice?L.invoiceHeaders:L.paymentHeaders;
 let raw, auditedName;
 const reader={zipReader:VatInput.zipReader,async getSheets(checked){
  raw=await checked.arrayBuffer();
  const sheets=await VatInput.getSheets(checked);
  auditedName=sheets[0]?.name;return sheets;
 }};
 const rows=await spread.readRows(file,{reader});
 const clean=x=>String(x??'').trim();
 const top=rows.findIndex(r=>r.some(x=>clean(x)));
 const headers=rows[top].map(x=>clean(x).toLowerCase());
 if(headers.length!==required.length||required.some(k=>headers.filter(x=>x===k).length!==1))return rows;
 const XLS=globalThis.XLSX, book=XLS.read(raw,{type:'array',raw:true,cellText:false,cellHTML:false,cellNF:true,cellStyles:true});
 const sheet=book.Sheets[auditedName];
 if(!sheet||book.SheetNames.length!==1)throw Error(label+': không xác minh được kiểu ô của tệp.');
 // Balance as-of depends on the source scope confirmed by the user.
 // A populated hidden row must not be counted or skipped silently.
 const concealed=rows.findIndex((row,r)=>sheet['!rows']?.[r]?.hidden===true&&row.some(v=>clean(v)!==''));
 if(concealed>=0)
  throw Error(label+' · dòng Excel '+(concealed+1)+' có dữ liệu và đang ẩn. Hiện dòng hoặc lưu riêng đúng phạm vi vào bản sao Excel rồi kiểm lại.');
 for(let row=top+1;row<rows.length;row++)for(const field of fields){
  const c=headers.indexOf(field), text=clean(rows[row][c]);
  if(!text)continue;
  const addr=XLS.utils.encode_cell({r:row,c}), cell=sheet[addr];
  if(cell?.t!=='s'||typeof cell.v!=='string'||clean(cell.v)!==text)
   throw Error(label+': '+field+' tại ô '+addr+' phải là Văn bản. Đối chiếu mã gốc và nhập lại cả số 0 đầu; chỉ đổi định dạng ô không khôi phục mã.');
 }
 const moneyField=isInvoice?'so_phai_thu':'so_da_thu',c=headers.indexOf(moneyField);
 for(let row=top+1;row<rows.length;row++){
  if(!clean(rows[row][c]))continue;
  const addr=XLS.utils.encode_cell({r:row,c}),cell=sheet[addr];
  if(cell?.t==='d'||(typeof cell?.z==='string'&&XLS.SSF.is_date(cell.z)))
   throw Error(label+': '+moneyField+' tại ô '+addr+' có định dạng ngày/giờ. Đối chiếu và nhập lại số tiền từ chứng từ; chỉ đổi định dạng ô không xác minh được số.');
  // A ratio rendered as a percent is not evidence of a payment or debt.
  // Use only the current display section; padding and dormant sections do not count.
  if(cell?.t==='n'&&typeof cell.z==='string'&&percentageMoney(XLS,cell.z,cell.v))
   throw Error(label+': '+moneyField+' tại ô '+addr+' hiển thị phần trăm. Đối chiếu và nhập lại số tiền VND từ chứng từ; không tự quy đổi tỷ lệ.');
  if(cell?.t==='n'&&typeof cell.z==='string'&&foreignMoney(XLS,cell.z,cell.v))
   throw Error(label+': '+moneyField+' tại ô '+addr+' hiển thị ngoại tệ. Đối chiếu số tiền VND từ chứng từ; hệ thống không tự quy đổi tỷ giá.');

 }
 return rows;
}
const data=()=>[[L.invoiceHeaders,...L.samples.invoices],[L.paymentHeaders,...L.samples.payments]];
$('aging-run').onclick=async()=>{
 clear();const token=rev,cutoff=$('aging-date').value;
 if(!$('aging-confirm').checked){status.textContent='Xác nhận phạm vi và các khoản đã thu trước khi tính.';return;}
 try{
  const texts=demo?data():await Promise.all(['aging-invoices','aging-payments'].map(fileContents));
  if(token!==rev)return;
  result=L.analyze(...texts,cutoff);
  if(!result.ok){
   status.textContent='Có lỗi nguồn, chưa tính và chưa xuất tuổi nợ.';
   list(result.errors.slice(0,50).map(x=>x.source+(x.line?' · dòng '+x.line:'')+': '+x.reason));
   if(result.errors.length>50)list(['Chỉ hiện 50 lỗi đầu.']);
   return;
  }
  status.textContent=(demo?'Giả lập · ':'')+'Ngày chốt '+cutoff+' · '+result.rows.length+' khoản công nợ.';
  list([
   'Phải thu: '+fmt.format(result.totals.amount)+' VND',
   'Đã thu đến ngày chốt: '+fmt.format(result.totals.paid)+' VND',
   'Còn phải thu: '+fmt.format(result.totals.outstanding)+' VND',
   'Ngoài ngày chốt: '+result.omittedInvoices+' khoản nợ, '+result.omittedPayments+' khoản thu.',
   ...L.buckets.map((b,i)=>labels[i]+': '+result.grouped[b].count+' khoản, '+fmt.format(result.grouped[b].outstanding)+' VND')
  ]);
  if(!result.rows.length)list(['Không có khoản phải thu ghi nhận đến ngày chốt; xem các dòng ngoài ngày chốt trong Excel.']);
  exp.disabled=false;
 }catch(e){if(token===rev)status.textContent=e.message;}
};
function download(name,sheet,headers){try{AgingFrame.blank(name,sheet,headers);}catch(e){status.textContent=e.message;}}
$('aging-demo-invoices').onclick=()=>download('cong_no_mau.xlsx','Cong no',L.invoiceHeaders);
$('aging-demo-payments').onclick=()=>download('khoan_thu_mau.xlsx','Khoan thu',L.paymentHeaders);
exp.onclick=()=>{
 if(!result?.ok||!$('aging-confirm').checked)return;
 try{
  const {cutoff,totals,grouped,paymentTrace,futureInvoices}=result;
  AgingFrame.save((demo?'gia_lap_':'')+'tuoi_no_'+cutoff+'.xlsx',{
   'Tuoi no':L.report(result),
   'Pham vi':[
    ['Chỉ tiêu','Giá trị','Đơn vị'],
    ['Loại dữ liệu',demo?'Giả lập, không dùng ghi sổ':'Nguồn do người dùng xác nhận, sổ soát xét'],
    ['Ngày chốt',cutoff],
    ['Phải thu',totals.amount,'VND'],['Đã thu',totals.paid,'VND'],['Còn phải thu',totals.outstanding,'VND'],
    ['Khoản nợ ngoài ngày chốt',result.omittedInvoices],['Khoản thu ngoài ngày chốt',result.omittedPayments],
    ['Nhóm tuổi nợ','Số khoản','Còn phải thu (VND)'],
    ...L.buckets.map((b,i)=>[labels[i],grouped[b].count,grouped[b].outstanding]),
    ['Giới hạn','Không tự phân bổ, không xác nhận chứng từ, không ghi sổ.']
   ],
   'Vet khoan thu':[
    ['dong_nguon','id_khoan_thu','id_cong_no_nguon','id_cong_no_khop','ngay_thu','so_tien','trang_thai','da_tinh_vao_tong_thu'],
    ...paymentTrace.map(p=>[p.line,p.id,p.invoice,p.canonicalInvoice,p.when,p.amount,p.included?'Đã tính đến ngày chốt':'Sau ngày chốt, không tính',p.included?p.amount:0n])
   ],
   'No ngoai ngay chot':[
    ['dong_nguon','id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu'],
    ...futureInvoices.map(x=>[x.line,x.id,x.customer,x.recognized,x.due,x.amount])
   ]
  });
 }catch(e){status.textContent=e.message;}
};
document.addEventListener('workbench:draft-export',event=>{
 if(!demo&&$('aging-date').value)event.detail?.provide({agingV1:{cutoff:$('aging-date').value}});
});
document.addEventListener('workbench:draft-import',event=>{
 const cutoff=event.detail?.extra?.agingV1?.cutoff;
 $('aging-date').value=typeof cutoff==='string'?cutoff.slice(0,10):'';
 $('aging-confirm').checked=false;demo=false;clear();
});
})();

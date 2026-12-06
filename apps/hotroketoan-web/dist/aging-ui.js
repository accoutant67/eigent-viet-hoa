'use strict';
(()=>{
const L=ReceivableAging,spread=XlsxWorkflow,$=id=>document.getElementById(id),fmt=new Intl.NumberFormat('vi-VN');
const ids=['aging-date','aging-invoices','aging-payments','aging-confirm'];
const status=$('aging-status'),target=$('aging-result'),exp=$('aging-export');
const labels=['Chưa đến hạn (gồm đến hạn hôm nay)','Quá hạn 1–30 ngày','Quá hạn 31–60 ngày','Quá hạn 61–90 ngày','Quá hạn trên 90 ngày','Đã thu đủ'];
let rev=0,result=null,demo=false;
function clear(){rev++;result=null;status.textContent='Chưa kiểm.';target.replaceChildren();exp.disabled=true;}
for(const id of ids)for(const type of ['input','change'])$(id).addEventListener(type,()=>{demo=false;clear();});
function list(values){
 const ul=document.createElement('ul');
 for(const val of values){const li=document.createElement('li');li.textContent=val;ul.append(li);}
 target.append(ul);
}
function fileContents(id){return spread.readRows($(id).files?.[0]);}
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
  exp.disabled=false;
 }catch(e){if(token===rev)status.textContent=e.message;}
};
function download(name,sheet,rows){try{spread.save(name,{[sheet]:rows});}catch(e){status.textContent=e.message;}}
$('aging-demo').onclick=()=>{
 demo=true;
 for(const id of ['aging-invoices','aging-payments']){$(id).value='';globalThis.WorkDraftFiles?.note(id,[]);}
 $('aging-confirm').checked=true;$('aging-date').value=L.samples.cutoff;$('aging-run').click();
};
$('aging-demo-invoices').onclick=()=>download('cong_no_mau.xlsx','Cong no',data()[0]);
$('aging-demo-payments').onclick=()=>download('khoan_thu_mau.xlsx','Khoan thu',data()[1]);
exp.onclick=()=>{if(result?.ok&&$('aging-confirm').checked)download((demo?'gia_lap_':'')+'tuoi_no_'+result.cutoff+'.xlsx','Tuoi no',L.report(result));};
document.addEventListener('workbench:draft-export',event=>{
 if(!demo&&$('aging-date').value)event.detail?.provide({agingV1:{cutoff:$('aging-date').value}});
});
document.addEventListener('workbench:draft-import',event=>{
 const cutoff=event.detail?.extra?.agingV1?.cutoff;
 $('aging-date').value=typeof cutoff==='string'?cutoff.slice(0,10):'';
 $('aging-confirm').checked=false;demo=false;clear();
});
})();

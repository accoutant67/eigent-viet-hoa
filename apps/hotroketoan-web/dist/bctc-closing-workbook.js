'use strict';
const BctcClosingWorkbook=(()=>{
 const meta=['entity','regime','scope','start','end','ref'];
 const fields={
  b02:[...meta,'result_account','retained_account','profit_after_tax'],
  postings:[...meta,'kind','id','date','debit','credit','amount'],
  balance:[...meta,'account','ending_debit','ending_credit']
 };
 Object.values(fields).forEach(Object.freeze);
 const values=(r,keys)=>Object.fromEntries(keys.map(k=>[k,r[k]]));
 const approve=r=>({...values(r,meta),reviewed:true});
 function toInput(b02,postings,balance,confirmed){
  if(confirmed!==true)throw Error('Cần xác nhận đã đối chiếu ba nguồn gốc trước khi chạy.');
  if(b02.length!==1||balance.length!==1||postings.length<1)throw Error('B02 và số dư cần đúng một dòng; nhật ký cần khai rõ phạm vi kể cả khi không phát sinh.');
  if(postings.some(r=>meta.some(k=>r[k]!==postings[0][k])))throw Error('Tệp nhật ký chứa phạm vi hoặc tham chiếu nguồn khác nhau.');
  const none=postings.length===1&&postings[0].kind==='NONE'&&['id','date','debit','credit','amount'].every(k=>!postings[0][k]);
  if(!none&&postings.some(r=>r.kind!=='POSTED'))throw Error('Nhật ký chỉ nhận POSTED, hoặc một dòng NONE không có bút toán.');
  const b=b02[0],l=balance[0];
  return {
   profile:{...approve(b),resultAccount:b.result_account,retainedAccount:b.retained_account},
   b02:{...approve(b),profitAfterTax:b.profit_after_tax},
   transfers:{...approve(postings[0]),complete:true,rows:none?[]:postings.map(r=>({...values(r,['id','date','debit','credit','amount']),postedClosing:true}))},
   balance:{...approve(l),afterClosing:true,account:l.account,debit:l.ending_debit,credit:l.ending_credit}
  };
 }
 function demo(){
  const common=['Đơn vị giả lập','Giả lập, không áp chế độ pháp định','Báo cáo riêng','2026-01-01','2026-12-31'];
  return {
   b02:[fields.b02,[...common,'B02-GIA','911','4212','1020']],
   postings:[fields.postings,[...common,'NK-GIA','POSTED','DEMO-01','2026-12-31','911','4212','1000'],[...common,'NK-GIA','POSTED','DEMO-02','2026-12-31','911','4212','20']],
   balance:[fields.balance,[...common,'SD-GIA','911','0','0']]
  };
 }
 const toRecords=table=>table.slice(1).map(row=>Object.fromEntries(table[0].map((k,i)=>[k,row[i]])));
 function report(input,result,isDemo){
  if(!result.ok)throw Error('Chưa khớp, không xuất báo cáo đạt.');
  const p=input.profile;
  return {
   'Doi chieu':[['Loại',isDemo?'Giả lập':'Soát xét nội bộ'],['Đơn vị',p.entity],['Chế độ khai báo',p.regime],['Phạm vi',p.scope],['Kỳ từ',p.start],['Kỳ đến',p.end],['Tài khoản kết quả',p.resultAccount],['Tài khoản lợi nhuận',p.retainedAccount],['B02 (VND)',result.profitAfterTax],['Đã kết chuyển (VND)',result.posted],['Lệch (VND)',result.difference],['Dư Nợ cuối (VND)',result.endingDebit],['Dư Có cuối (VND)',result.endingCredit],['Nguồn B02',input.b02.ref],['Nguồn nhật ký',input.transfers.ref],['Nguồn số dư',input.balance.ref],['Giới hạn','Không phải BCTC pháp định hoặc xác nhận đã khóa sổ.']],
   'Dong ket chuyen':[['Mã dòng','Ngày','Tài khoản Nợ','Tài khoản Có','VND','VND có dấu'],...result.trace.map(r=>[r.id,r.date,r.debit,r.credit,r.amount,r.signed])]
  };
 }
 return Object.freeze({fields:Object.freeze(fields),toInput,demo,toRecords,report});
})();
if(typeof module!=='undefined')module.exports=BctcClosingWorkbook;

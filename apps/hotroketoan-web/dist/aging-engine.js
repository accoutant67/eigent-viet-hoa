'use strict';
const ReceivableAging=(()=>{
const invoiceHeaders=['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu'];
const paymentHeaders=['id_khoan_thu','id_cong_no','ngay_thu','so_da_thu'];
const buckets=['chua_den_han','qua_han_1_30','qua_han_31_60','qua_han_61_90','qua_han_tren_90','da_thu_du'];
const validId=s=>/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(s);
function date(s){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.slice(0,4)<'1900'||s.slice(0,4)>'9999')return null;
 const t=Date.parse(s+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?t/86400000:null;
}
function rowsFrom(text,csv,required,source,errors,read){
 const rows=Array.isArray(text)?text:decodeRows(text,csv,source);
 return records(rows,required,source,errors,read);
}
function decodeRows(text,csv,source){
 const raw=text.replace(/^\ufeff/,''),d=raw.split(/[\r\n]/,1)[0].match(/[,;\t]/)?.[0]??',';
 let state=0;
 for(let i=0;i<raw.length;i++){
  const c=raw[i];
  if(state===2){
   if(c==='"'){if(raw[i+1]==='"')i++;else state=3;}
  }else if(c===d||c==='\n'||c==='\r')state=0;
  else if(state===3||c==='"'&&state===1)throw Error(source+': dấu ngoặc kép sai vị trí.');
  else state=c==='"'?2:1;
 }
 if(state===2)throw Error(source+': dấu ngoặc kép chưa đóng.');
 return csv(raw);
}
function records(rows,required,source,errors,read){
 if(!rows.length||rows.length>10001)throw Error(source+': cần tiêu đề và tối đa 10.000 bản ghi.');
 const top=rows.findIndex(r=>r.some(v=>String(v??'').trim()));
 const names=(rows[top]??[]).map(v=>String(v).trim().toLowerCase());
 if(names.length!==required.length||required.some(k=>names.filter(x=>x===k).length!==1))throw Error(source+': cần đúng các cột '+required.join(', ')+'.');
 const seen=new Set();
 const out=[];
 for(const [i,r] of rows.entries()){
  if(i<=top||r.every(v=>!String(v).trim()))continue;
  const values=required.map(k=>String(r[names.indexOf(k)]??'').trim());
  const bad=reason=>errors.push({source,line:i+1,reason});
  if(r.length!==required.length||!validId(values[0])){bad('Sai số cột hoặc mã dòng.');continue;}
  const id=values[0].toUpperCase();
  if(seen.has(id)){bad('Mã dòng bị lặp; không tự gộp.');continue;}
  seen.add(id);
  const item=read(values,bad,i+1);
  if(item)out.push(item);
 }
 return out;
}
const validMoney=v=>/^\d{1,15}$/.test(v)&&BigInt(v)>0n;
function analyze(invoiceCsv,paymentCsv,cutoff,csv){
 const asOf=date(cutoff);
 if(asOf===null)throw Error('Ngày chốt phải có dạng YYYY-MM-DD và tồn tại.');
 const errors=[];
 const invoices=rowsFrom(invoiceCsv,csv,invoiceHeaders,'Công nợ',errors,([id,customer,recognized,due,amount],bad,line)=>{
  const booked=date(recognized),deadline=date(due);
  if(!validId(customer)||booked===null||deadline===null||deadline<booked||!validMoney(amount)){bad('Sai mã khách, ngày ghi nhận, hạn thanh toán hoặc số phải thu VND.');return;}
  return {id,customer,booked,deadline,recognized,due,amount:BigInt(amount),line,paid:0n};
 });
 if(!invoices.length&&!errors.length)errors.push({source:'Công nợ',line:0,reason:'Chưa có khoản công nợ nguồn.'});
 const payments=rowsFrom(paymentCsv,csv,paymentHeaders,'Khoản thu',errors,([id,invoice,when,amount],bad,line)=>{
  const received=date(when);
  if(!validId(invoice)||received===null||!validMoney(amount)){bad('Sai mã công nợ, ngày thu hoặc số đã thu VND.');return;}
  return {id,invoice,when,received,amount:BigInt(amount),line};
 });
 const lookup=new Map(invoices.map(x=>[x.id.toUpperCase(),x]));
 let omittedPayments=0,omittedInvoices=0;
 const paymentTrace=[],futureInvoices=[], byInvoiceAndDay=new Map();
 const badPay=(p,reason)=>errors.push({source:'Khoản thu',line:p.line,reason});
 for(const p of payments){
  const linked=lookup.get(p.invoice.toUpperCase());
  if(!linked){badPay(p,'Khoản thu không có mã công nợ tương ứng.');continue;}
  if(p.received<linked.booked){badPay(p,'Ngày thu trước ngày ghi nhận; xác minh khoản ứng trước hoặc mã nguồn.');continue;}
  const included=p.received<=asOf;
  paymentTrace.push({...p,canonicalInvoice:linked.id,included});
  if(!included){omittedPayments++;continue;}
  if(!byInvoiceAndDay.has(linked.id))byInvoiceAndDay.set(linked.id,{linked,days:new Map()});
  const days=byInvoiceAndDay.get(linked.id).days;
  if(!days.has(p.received))days.set(p.received,{sum:0n,rows:[]});
  const day=days.get(p.received);
  day.sum+=p.amount;
  day.rows.push(p);
 }
 // Identify the date when the cumulative amount first exceeds the receivable.
 // Sheet row order is not transaction chronology; Excel has only a date here.
 for(const {linked,days} of byInvoiceAndDay.values()){
  for(const [,day] of [...days].sort((a,b)=>a[0]-b[0])){
   const previous=linked.paid;
   linked.paid+=day.sum;
   if(linked.paid<=linked.amount)continue;
   const first=day.rows[0], ids=day.rows.slice(0,8).map(r=>r.line).join(', ');
   const more=day.rows.length>8?' và '+(day.rows.length-8)+' dòng cùng ngày':'';
   badPay(first,'Tổng đã thu đến ngày chốt vượt số phải thu lần đầu vào '+first.when+
    ' (trước ngày: '+previous+'; thu trong ngày: '+day.sum+'; phải thu: '+linked.amount+
    ' VND). Rà các dòng '+ids+more+'; không xác định thứ tự trong ngày hoặc tự phân bổ.');
   break;
  }
 }
 if(errors.length)return {ok:false,errors};
 const rows=[],totals={amount:0n,paid:0n,outstanding:0n};
 const grouped=Object.fromEntries(buckets.map(k=>[k,{count:0,outstanding:0n}]));
 for(const x of invoices){
  if(x.booked>asOf){omittedInvoices++;futureInvoices.push(x);continue;}
  const days=Math.max(0,asOf-x.deadline),outstanding=x.amount-x.paid;
  const bucket=outstanding===0n?buckets[5]:days===0?buckets[0]:days<=30?buckets[1]:days<=60?buckets[2]:days<=90?buckets[3]:buckets[4];
  rows.push({...x,days,outstanding,bucket});
  totals.amount+=x.amount;totals.paid+=x.paid;totals.outstanding+=outstanding;
  grouped[bucket].count++;grouped[bucket].outstanding+=outstanding;
 }
 return {ok:true,errors,cutoff,rows,totals,grouped,omittedPayments,omittedInvoices,paymentTrace,futureInvoices};
}
function report(result,safeCsv){
 if(!result.ok)throw Error('Còn lỗi nguồn; không xuất bảng tuổi nợ.');
 const rows=[['ngay_chot','dong_nguon','id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu','da_thu_den_ngay_chot','con_phai_thu','ngay_qua_han','nhom_tuoi_no'],
 ...result.rows.map(x=>[result.cutoff,x.line,x.id,x.customer,x.recognized,x.due,x.amount,x.paid,x.outstanding,x.days,x.bucket])];
 return safeCsv?safeCsv(rows):rows;
}
const samples={
 cutoff:'2026-03-31',
 invoices:[['CN01','KH01','2026-02-01','2026-03-01','900000'],['CN02','KH02','2026-03-28','2026-04-05','250000'],['CN03','KH01','2026-03-15','2026-03-25','400000']],
 payments:[['PT01','CN01','2026-03-31','300000'],['PT02','CN01','2026-04-01','100000'],['PT03','CN03','2026-03-31','400000']]
};
return {invoiceHeaders,paymentHeaders,buckets,analyze,report,samples};
})();
if(typeof module!=='undefined')module.exports=ReceivableAging;

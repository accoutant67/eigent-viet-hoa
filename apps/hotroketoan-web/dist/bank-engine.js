'use strict';
const BankReconcile=(()=>{
const headers=['id','tham_chieu','so_tien'];
const statuses={exact:'Khớp 1–1',ambiguous:'Trùng hoặc nhiều dòng',partial:'Chuyển thiếu, cần rà',excess:'Chuyển vượt, cần rà',bankOnly:'Ngân hàng chưa có hóa đơn',invoiceOnly:'Hóa đơn chưa có khoản thu',missing:'Thiếu tham chiếu'};
const validId=s=>/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(s);
const validRef=s=>/^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,79}$/.test(s);
const normalize=s=>s.trim().replace(/ +/g,' ').toUpperCase();
function parse(text,csv,source){
 const rows=csv(text);
 if(!rows.length||rows.length>10001)throw Error(source+': tối đa 10.000 bản ghi.');
 const names=rows[0].map(v=>String(v).trim().toLowerCase());
 if(names.length!==3||headers.some(k=>names.filter(n=>n===k).length!==1))throw Error(source+': cần đúng 3 cột '+headers.join(', ')+'.');
 const result=[],ids=new Set(),errors=[];
 for(let i=1;i<rows.length;i++){
  const r=rows[i],at=k=>String(r[names.indexOf(k)]??'').trim(), line=i+1;
  if(r.every(v=>!String(v).trim()))continue;
  if(r.length!==3){errors.push({source,line,reason:'Sai số cột.'});continue;}
  const id=at('id'),rawRef=at('tham_chieu'),ref=normalize(rawRef),amt=at('so_tien');
  if(!validId(id)||rawRef&&!validRef(rawRef)||!/^\d{1,13}$/.test(amt)||BigInt(amt)===0n){errors.push({source,line,reason:'Sai mã dòng, tham chiếu hoặc số tiền VND nguyên dương.'});continue;}
  if(ids.has(id.toUpperCase())){errors.push({source,line,reason:'ID nguồn bị lặp; không xác định được dòng độc lập.'});continue;}
  ids.add(id.toUpperCase());
  result.push({id,ref,amount:BigInt(amt),line});
 }
 // A header-only side is allowed because there may be no lines on one side in the period.
 return {rows:result,errors};
}
const sum=rows=>rows.reduce((n,r)=>n+r.amount,0n);
function reconcile(bank,invoices){
 const errors=[...bank.errors,...invoices.errors], map=new Map(), missing=[];
 const add=(rows,side)=>{for(const r of rows){
  if(!r.ref){missing.push({status:'missing',ref:'',bank:side==='bank'?[r]:[],invoices:side==='invoices'?[r]:[]});continue;}
  if(!map.has(r.ref))map.set(r.ref,{ref:r.ref,bank:[],invoices:[]});
  map.get(r.ref)[side].push(r);
 }};
 add(bank.rows,'bank');add(invoices.rows,'invoices');
 const groups=[...map.values()].map(g=>{
  const b=g.bank.length,i=g.invoices.length;
  const status=b>1||i>1?'ambiguous':!b?'invoiceOnly':!i?'bankOnly':g.bank[0].amount===g.invoices[0].amount?'exact':g.bank[0].amount<g.invoices[0].amount?'partial':'excess';
  return {...g,status};
 }).concat(missing);
 const totals={bank:sum(bank.rows),invoices:sum(invoices.rows),exact:0n}, counts=Object.fromEntries(Object.keys(statuses).map(k=>[k,0]));
 const subtotals=Object.fromEntries(Object.keys(statuses).map(k=>[k,{bank:0n,invoices:0n}]));
 let gb=0n,gi=0n,cb=0,ci=0;
 for(const g of groups){
  g.bankTotal=sum(g.bank);g.invoiceTotal=sum(g.invoices);
  gb+=g.bankTotal;gi+=g.invoiceTotal;cb+=g.bank.length;ci+=g.invoices.length;
  counts[g.status]++;
  subtotals[g.status].bank+=g.bankTotal;subtotals[g.status].invoices+=g.invoiceTotal;
  if(g.status==='exact')totals.exact+=g.bankTotal;
 }
 if(gb!==totals.bank||gi!==totals.invoices||cb!==bank.rows.length||ci!==invoices.rows.length)errors.push({source:'Đối chiếu',line:0,reason:'Tổng giá trị hoặc số lượng dòng không cân giữa nguồn và nhóm.'});
 if(!groups.length)errors.push({source:'Đối chiếu',line:0,reason:'Hai tệp không có dữ liệu.'});
 const expected=Object.values(subtotals).reduce((v,g)=>[v[0]+g.bank,v[1]+g.invoices],[0n,0n]);
 if(expected[0]!==totals.bank||expected[1]!==totals.invoices)errors.push({source:'Đối chiếu',line:0,reason:'Tổng theo trạng thái không bằng tổng nguồn.'});
 return {groups,totals,counts,subtotals,errors,ok:errors.length===0};
}
function report(r,csv){
 if(!r.ok)throw Error('Có dòng nguồn lỗi. Sửa trước khi xuất.');
 const out=[['nhom','trang_thai','tham_chieu','nguon','dong_nguon','id','so_tien']];
 for(const [i,g] of r.groups.entries())for(const [side,rows] of [['SAO_KE',g.bank],['HOA_DON',g.invoices]])
  for(const row of rows)out.push([i+1,statuses[g.status],g.ref,side,row.line,row.id,row.amount]);
 return csv(out);
}
const samples={
 bank:[['GD01',' ck  001 ','700000'],['GD02','CK002','400000'],['GD03','CK003','200000'],['GD04','CK003','100000'],['GD05','CK004','30000'],['GD06','CK005','130000'],['GD07','','5000']],
 invoices:[['HD01','CK 001','700000'],['HD02','CK002','500000'],['HD03','CK003','300000'],['HD06','CK005','120000'],['HD08','CK006','90000'],['HD09','','20000']]
};
return {headers,statuses,parse,reconcile,report,samples};
})();
if(typeof module!=='undefined')module.exports=BankReconcile;

'use strict';
const BankReconcile=(()=>{
const headers=['id','tham_chieu','so_tien'];
const statuses={exact:'Khớp 1–1',ambiguous:'Trùng hoặc nhiều dòng',partial:'Chuyển thiếu, cần rà',excess:'Chuyển vượt, cần rà',bankOnly:'Ngân hàng chưa có hóa đơn',invoiceOnly:'Hóa đơn chưa có khoản thu',missing:'Thiếu tham chiếu'};
const validId=s=>/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(s);
const validRef=s=>/^[A-Za-z0-9][A-Za-z0-9 ._/-]{0,79}$/.test(s);
const normalize=s=>s.trim().replace(/ +/g,' ').toUpperCase();
const headerKey=v=>String(v??'').trim().toLowerCase().normalize('NFD')
 .replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[ _]+/g,' ');
const aliases={
 id:['id','ma dong','id dong'],
 tham_chieu:['tham chieu','ma tham chieu','so tham chieu'],
 so_tien:['so tien','so tien vnd']
};
const localAliases={
 bank:{id:['ma giao dich','id giao dich','so giao dich','ma gd'],so_tien:['tien vao','so tien ghi co','ghi co','so tien vao']},
 invoice:{id:['ma dong hoa don','id dong hoa don','ma cong no'],so_tien:['so tien phai thu','so con phai thu','con phai thu']}
};
function parse(text,csv,source,side){
 if(Array.isArray(text))return parseExcelRows(text,source,side);
 const choices=Object.fromEntries(Object.entries(aliases).map(([k,n])=>[k,[...n,...(localAliases[side]?.[k]??[])]]));
 const raw=text.replace(/^\ufeff/,''), lines=raw.split(/\r\n|[\r\n]/);
 let header=-1,names;
 // A localized header is still an explicit 3-column schema, never a guess from values.
 for(let i=0;i<Math.min(lines.length,15);i++){
  let cells;
  try{cells=csv(lines[i])[0]??[];}catch{continue;}
  const got=cells.map(v=>headers.find(k=>choices[k].includes(headerKey(v))));
  if(got.length!==3||headers.some(k=>got.filter(n=>n===k).length!==1))continue;
  header=i;names=got;break;
 }
 if(header<0)throw Error(source+': cần đúng 3 cột định danh dòng, tham chiếu và số tiền; xem Excel mẫu.');
 for(const line of lines.slice(0,header)){
  if(!line.trim())continue;
  const prefix=csv(line)[0]??[];
  const title=headerKey(prefix[0]);
  if(prefix.length!==1||!/^(sao ke|bang sao ke|bang cong no|bang doi soat|bao cao cong no|ky|tu ngay|den ngay)(?: |:|$)/.test(title))
   throw Error(source+': có dòng không nhận diện trước hàng tiêu đề. Không bỏ qua giao dịch.');
 }
 const delimiter=lines[header].match(/[,;\t]/)?.[0]??',';
 for(let i=header;i<lines.length;i++)assertCsvQuotes(lines[i],delimiter,source+' · dòng '+(i+1));
 const rows=csv(lines.slice(header).join('\n'));
 return parseDataRows(rows,source,header,names,false);
}
function excelSchema(rows,source,side){
 const choices=Object.fromEntries(Object.entries(aliases).map(([k,n])=>[k,[...n,...(localAliases[side]?.[k]??[])]]));
 const trimmed=r=>r.slice(0,r.reduce((i,x,j)=>String(x??'').trim()?j+1:i,0));
 const keys=r=>trimmed(r).map(x=>headers.find(k=>choices[k].includes(headerKey(x))));
 const top=rows.slice(0,15).findIndex(r=>{const h=keys(r);return h.length===3&&headers.every(k=>h.filter(v=>v===k).length===1);});
 if(top<0)throw Error(source+': cần đúng 3 cột định danh dòng, tham chiếu và số tiền; xem Excel mẫu.');
 for(const row of rows.slice(0,top)){const r=trimmed(row);if(r.length&&(r.length!==1||!/^(sao ke|bang sao ke|bang cong no|bang doi soat|bao cao cong no|ky|tu ngay|den ngay)(?: |:|$)/.test(headerKey(r[0]))))throw Error(source+': có dòng không nhận diện trước hàng tiêu đề. Không bỏ qua giao dịch.');}
 return {top,names:keys(rows[top])};
}
function parseExcelRows(rows,source,side){
 const {top,names}=excelSchema(rows,source,side);
 const trimmed=r=>r.slice(0,r.reduce((i,x,j)=>String(x??'').trim()?j+1:i,0));
 // Only compare explicit structured scope labels; don't guess from titles,
 // date ranges, filenames or transaction references.
 const declaredPeriods=new Map();
 for(const [i,row] of rows.slice(0,top).entries()){
  const label=String(row[0]??'').trim().normalize('NFC');
  const m=/^(?:kỳ|ky)(?:\s*:\s*|\s+)(20\d{2}-Q?\d+)$/iu.exec(label);
  // Reject explicitly structured but impossible/noncanonical periods rather
  // than treating a typo as absent metadata. Free-form titles are not inferred.
  if(m&&!/^20\d{2}-(?:0[1-9]|1[0-2]|Q[1-4])$/i.test(m[1]))
   throw Error(source+' · dòng Excel '+(i+1)+': kỳ '+m[1].slice(0,24)+' không hợp lệ. Dùng YYYY-MM (01–12) hoặc YYYY-Q1 đến YYYY-Q4.');
  if(m&&!declaredPeriods.has(m[1].toUpperCase()))declaredPeriods.set(m[1].toUpperCase(),i+1);
 }
 if(declaredPeriods.size>1){
  const values=[...declaredPeriods].map(([p,l])=>p+' (dòng '+l+')').join(', ');
  throw Error(source+': có kỳ ghi mâu thuẫn trong cùng tệp: '+values+'. Kiểm tra lại phạm vi nguồn.');
 }
 const result=parseDataRows(rows.slice(top).map(trimmed),source,top,names,true);
 if(declaredPeriods.size){
  const [[value,line]]=declaredPeriods;
  result.declaredPeriod={value,line};
 }
 return result;
}
function parseDataRows(rows,source,header,names,excel){
 if(!rows.length||rows.length>10001)throw Error(source+': tối đa 10.000 bản ghi.');
 const result=[],ids=new Set(),errors=[];
 for(let i=1;i<rows.length;i++){
  const r=rows[i],at=k=>String(r[names.indexOf(k)]??'').trim(), line=header+i+1;
  if(r.every(v=>!String(v).trim()))continue;
  if(excel?r.length>3:r.length!==3){errors.push({source,line,reason:'Sai số cột.'});continue;}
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
 if(bank.declaredPeriod&&invoices.declaredPeriod&&bank.declaredPeriod.value!==invoices.declaredPeriod.value){
  const b=bank.declaredPeriod,i=invoices.declaredPeriod;
  errors.push({source:'Đối chiếu kỳ',line:0,reason:'Sao kê ghi kỳ '+b.value+' tại dòng Excel '+b.line+
   ', công nợ ghi kỳ '+i.value+' tại dòng Excel '+i.line+'. Không đối soát hai phạm vi đã ghi khác nhau.'});
 }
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
 return csv?csv(out):out;
}
function traceReport(r,sources){
 if(!r.ok)throw Error('Có dòng nguồn lỗi. Sửa trước khi xuất.');
 const out=[['nhom','nguon','tep_excel','sheet','dong_excel','o_tham_chieu','tham_chieu_goc','tham_chieu_doi_chieu']];
 for(const [i,g] of r.groups.entries())for(const [side,rows] of [['SAO_KE',g.bank],['HOA_DON',g.invoices]]){
  const source=sources[side];
  for(const row of rows){
   const origin=source?.references.get(row.line);
   if(!origin||normalize(origin.value)!==g.ref)throw Error('Không đối chiếu được tham chiếu với ô Excel gốc; chưa xuất báo cáo.');
   out.push([i+1,side,source.file,source.sheet,row.line,origin.address,origin.value,g.ref]);
  }
 }
 return out;
}
const samples={
 bank:[['GD01',' ck  001 ','700000'],['GD02','CK002','400000'],['GD03','CK003','200000'],['GD04','CK003','100000'],['GD05','CK004','30000'],['GD06','CK005','130000'],['GD07','','5000']],
 invoices:[['HD01','CK 001','700000'],['HD02','CK002','500000'],['HD03','CK003','300000'],['HD06','CK005','120000'],['HD08','CK006','90000'],['HD09','','20000']]
};
const balanceHeaders=['id','loai','so_tien'];
const balanceSample=[['GD01','VAO','700000'],['GD02','RA','192000'],['GD03','PHI','8000']];
function assertCsvQuotes(raw,delimiter,source){
 // Reject malformed quoted fields before the shared tolerant CSV decoder can concatenate them
 // (for example `"10"0` must not become 100).
 let state='start';
 for(let i=0;i<raw.length;i++){
  const ch=raw[i];
  if(state==='quoted'){
   if(ch==='"'){
    if(raw[i+1]==='"')i++;else state='closed';
   }
  }else if(ch===delimiter||ch==='\r'||ch==='\n')state='start';
  else if(state==='closed'||ch==='"'&&state!=='start')throw Error(source+': dấu ngoặc kép sai vị trí trong CSV.');
  else state=ch==='"'?'quoted':'plain';
 }
 if(state==='quoted')throw Error(source+': dấu ngoặc kép chưa đóng trong CSV.');
}
function checkBalance(text,csv,opening,closing){
 const balance=v=>{
  const s=String(v??'').trim();
  if(!/^-?\d{1,15}$/.test(s))throw Error('Điền cả hai số dư VND nguyên theo sao kê, không thêm dấu phân cách.');
  return BigInt(s);
 };
 const start=balance(opening),end=balance(closing);
 const excel=Array.isArray(text),rows=excel?text:(()=>{
 const raw=text.replace(/^\ufeff/,''),delimiter=raw.split(/[\r\n]/,1)[0].match(/[,;\t]/)?.[0]??',';
 assertCsvQuotes(raw,delimiter,'Sao kê');
 return csv(raw);
 })();
 if(!rows.length||rows.length>10001)throw Error('Sao kê: tối đa 10.000 bản ghi.');
 const top=excel?rows.findIndex(r=>r.some(v=>String(v??'').trim())):0;
 const names=(rows[top]??[]).map(v=>String(v??'').trim().toLowerCase());
 if(names.length!==3||balanceHeaders.some(k=>names.filter(n=>n===k).length!==1))throw Error('Sao kê: cần đúng 3 cột '+balanceHeaders.join(', ')+'.');
 const totals={VAO:0n,RA:0n,PHI:0n},ids=new Set(),errors=[];
 let count=0;
 for(let i=top+1;i<rows.length;i++){
  const r=rows[i],at=k=>String(r[names.indexOf(k)]??'').trim();
  if(r.every(v=>!String(v).trim()))continue;
  const id=at('id'),kind=at('loai').toUpperCase(),value=at('so_tien');
  if(r.length!==3||!validId(id)||!Object.hasOwn(totals,kind)||!/^\d{1,13}$/.test(value)||BigInt(value)===0n){
   errors.push({line:i+1,reason:'Sai số cột, mã dòng, loại (VAO/RA/PHI) hoặc số tiền VND nguyên dương.'});continue;
  }
  const key=id.toUpperCase();
  if(ids.has(key)){errors.push({line:i+1,reason:'Mã giao dịch bị lặp.'});continue;}
  ids.add(key);totals[kind]+=BigInt(value);count++;
 }
 if(!count&&!errors.length)errors.push({line:0,reason:'Không có dòng giao dịch để kiểm tra.'});
 if(errors.length)return {ok:false,errors};
 const calculated=start+totals.VAO-totals.RA-totals.PHI;
 const difference=end-calculated;
 return {ok:difference===0n,count,errors,start,end,calculated,difference,totals};
}
return {headers,statuses,excelSchema,parse,reconcile,report,traceReport,samples,balanceHeaders,balanceSample,checkBalance};
})();
if(typeof module!=='undefined')module.exports=BankReconcile;

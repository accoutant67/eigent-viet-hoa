'use strict';
const Journal=(()=>{
const cols=['ngay','chung_tu','dong','tai_khoan_no','tai_khoan_co','so_tien'];
const legCols=['ngay','chung_tu','dong','tai_khoan','ben','so_tien'];
const accounts=['tai_khoan','du_no_dau','du_co_dau'];
const parse=(text,expected,parser)=>{
 const rows=parser(text).filter(r=>r.some(v=>String(v).trim()));
 if(rows.length<2||rows.length>10001)throw Error('Tệp cần 1–10.000 dòng dữ liệu.');
 const names=rows[0].map(s=>String(s).trim().toLowerCase());
 if(names.length!==expected.length||expected.some(k=>names.filter(x=>x===k).length!==1))throw Error('Sai tiêu đề. Cần đúng: '+expected.join(', '));
 return rows.slice(1).map((r,i)=>{
  if(r.length!==names.length)throw Error('Số cột sai tại dòng dữ liệu '+(i+1)+'.');
  return Object.fromEntries([...expected.map(k=>[k,String(r[names.indexOf(k)]??'').trim()]),['line',i+1]]);
 });
};
const parsePostings=(text,parser)=>{
 const rows=parser(text),hdr=(rows.find(r=>r.some(v=>String(v).trim()))||[]).map(s=>String(s).trim().toLowerCase());
 const legs=hdr.includes('tai_khoan')||hdr.includes('ben');
 return {legs,rows:parse('',legs?legCols:cols,()=>rows)};
};
const code=s=>/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(s);
const identity=s=>/^[a-z0-9][a-z0-9._/-]{0,79}$/i.test(s);
const money=(s,positive=false)=>{if(!/^\d{1,13}$/.test(s)||positive&&Number(s)===0)throw Error(positive?'Số tiền phải là VND nguyên dương, không dấu phân cách.':'Số dư phải là VND nguyên không âm, không dấu phân cách.');return BigInt(s);};
function date(s){if(!/^20\d\d-(0[1-9]|1[012])-(0[1-9]|[12]\d|3[01])$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(+d)&&d.toISOString().slice(0,10)===s;}
function review(postings,defs,period,legs=false){
 if(!/^20\d\d-(0[1-9]|1[012])$/.test(period))throw Error('Kỳ phải là YYYY-MM.');
 const map=new Map(),issues=[], warnings=[], keys=new Set(), patterns=new Set();
 const f=(s,r,x)=>issues.push({source:s,line:r,reason:x});
 let kind=null,sumOD=0n,sumOC=0n;
 for(const a of defs){
  const k=a.tai_khoan.toUpperCase(),has=a.du_no_dau!==''||a.du_co_dau!=='';
  if(!code(k)){f('Danh mục tài khoản',a.line,'Mã tài khoản không hợp lệ.');continue;}
  if(map.has(k)){f('Danh mục tài khoản',a.line,'Mã tài khoản bị lặp.');continue;}
  if(kind===null)kind=has;
  if(kind!==has){f('Danh mục tài khoản',a.line,'Không trộn dòng có số dư và chưa có số dư đầu kỳ.');continue;}
  let od=0n,oc=0n;
  if(has)try{od=money(a.du_no_dau);oc=money(a.du_co_dau);if(od&&oc)throw Error('Một tài khoản chi tiết không thể đồng thời dư Nợ và dư Có trong mẫu đơn giản này.');}
  catch(e){f('Danh mục tài khoản',a.line,e.message);continue;}
  map.set(k,{code:k,od,oc,d:0n,c:0n});
  sumOD+=od;sumOC+=oc;
 }
 if(kind&&sumOD!==sumOC)f('Danh mục tài khoản',0,'Tổng dư Nợ và dư Có đầu kỳ không bằng nhau.');
 let independent=0n,accepted=0;
 if(legs){
  const vouchers=new Map();
  for(const p of postings){
   const id=p.chung_tu.toUpperCase(),k=p.tai_khoan.toUpperCase(),side=p.ben.toUpperCase().normalize('NFC');
   if(!vouchers.has(id))vouchers.set(id,{date:p.ngay,line:p.line,rows:[],d:0n,c:0n,ok:true});
   const v=vouchers.get(id), reject=msg=>{v.ok=false;f('Nhật ký',p.line,msg);};
   if(!date(p.ngay)||p.ngay.slice(0,7)!==period){reject('Ngày không hợp lệ hoặc ngoài kỳ đã chọn.');continue;}
   if(p.ngay!==v.date){reject('Cùng số chứng từ nhưng khác ngày. Không ghép các dòng này.');continue;}
   if(!identity(id)||!/^[1-9]\d{0,7}$/.test(p.dong)){reject('Số chứng từ hoặc số dòng không hợp lệ.');continue;}
   const key=JSON.stringify([id,p.dong]);
   if(keys.has(key)){reject('Cùng chứng từ và số dòng: rà trùng trước khi xuất.');continue;}
   keys.add(key);
   if(!map.has(k)){reject('Tài khoản không thuộc danh mục đã nạp.');continue;}
   if(!['NO','NỢ','CO','CÓ'].includes(side)){reject('Bên phải là Nợ hoặc Có.');continue;}
   let amount;
   try{amount=money(p.so_tien,true);}catch(e){reject(e.message);continue;}
   const dim=['NO','NỢ'].includes(side)?'d':'c';
   const shape=JSON.stringify([id,k,dim,amount.toString()]);
   if(patterns.has(shape))warnings.push({source:'Nhật ký',line:p.line,reason:'Nội dung giống dòng trước nhưng khác số dòng. Không tự xóa; cần rà chứng từ gốc.'});
   patterns.add(shape);
   v[dim]+=amount;v.rows.push({k,dim,amount,line:p.line});
  }
  for(const [id,v] of vouchers){
   if(!v.ok)continue;
   if(!v.d||!v.c||v.d!==v.c){f('Nhật ký',v.line,'Chứng từ '+id+' không cân Nợ/Có: Nợ '+v.d+' VND, Có '+v.c+' VND. Không cộng chứng từ này.');continue;}
   if(v.rows.every(r=>r.k===v.rows[0].k)){
    const sourceLines=v.rows.slice(0,8).map(r=>r.line).join(', ')+(v.rows.length>8?' và '+(v.rows.length-8)+' dòng nữa':'');
    f('Nhật ký',v.line,'Chứng từ '+id+' chỉ có một tài khoản '+v.rows[0].k+' ở cả hai bên Nợ/Có (dòng Excel '+sourceLines+'). Mẫu này không xác định được tài khoản đối ứng hoặc đối tượng chi tiết; rà chứng từ gốc. Không cộng chứng từ này.');
    continue;
   }
   for(const {k,dim,amount} of v.rows)map.get(k)[dim]+=amount;
   independent+=v.d;accepted+=v.rows.length;
  }
 }else{
  // Pair and split-leg formats share the same voucher identity. Do not treat
  // distinct line numbers as permission to reuse one ID on different dates.
  const voucherDates=new Map(), conflictingDates=new Set();
  for(const p of postings){
   if(!identity(p.chung_tu)||!date(p.ngay)||p.ngay.slice(0,7)!==period)continue;
   const id=p.chung_tu.toUpperCase(), first=voucherDates.get(id);
   if(first&&first!==p.ngay)conflictingDates.add(id);
   else if(!first)voucherDates.set(id,p.ngay);
  }
  for(const p of postings){
  const f1=x=>f('Nhật ký',p.line,x);
  const d=p.tai_khoan_no.toUpperCase(),c=p.tai_khoan_co.toUpperCase();
  const unique=JSON.stringify([p.chung_tu.toUpperCase(),p.dong]), shape=JSON.stringify([p.ngay,p.chung_tu.toUpperCase(),d,c,p.so_tien]);
  let a;
  if(!date(p.ngay)||p.ngay.slice(0,7)!==period){f1('Ngày không hợp lệ hoặc ngoài kỳ đã chọn.');continue;}
  if(!identity(p.chung_tu)||!/^[1-9]\d{0,7}$/.test(p.dong)){f1('Số chứng từ hoặc số dòng không hợp lệ.');continue;}
  if(conflictingDates.has(p.chung_tu.toUpperCase())){f1('Cùng số chứng từ nhưng khác ngày. Giữ toàn bộ chứng từ để rà, không tự ghép.');continue;}
  if(keys.has(unique)){f1('Cùng chứng từ và số dòng: rà trùng trước khi xuất.');continue;}
  keys.add(unique);
  if(!map.has(d)||!map.has(c)){f1('Thiếu tài khoản Nợ/Có hoặc không thuộc danh mục đã nạp.');continue;}
  if(d===c){f1('Tài khoản Nợ và Có trùng nhau.');continue;}
  try{a=money(p.so_tien,true);}catch(e){f1(e.message);continue;}
  if(patterns.has(shape))warnings.push({source:'Nhật ký',line:p.line,reason:'Nội dung giống dòng trước nhưng khác số dòng. Không tự xóa; cần rà chứng từ gốc.'});
  patterns.add(shape);
  map.get(d).d+=a;map.get(c).c+=a;independent+=a;accepted++;
  }
 }
 let sumD=0n,sumC=0n,sumCD=0n,sumCC=0n;
 const lines=[...map.values()].sort((a,b)=>a.code.localeCompare(b.code,'vi',{numeric:true})).map(a=>{
  const ending=a.od-a.oc+a.d-a.c,cd=ending>0n?ending:0n,cc=ending<0n?-ending:0n;
  sumD+=a.d;sumC+=a.c;sumCD+=cd;sumCC+=cc;
  return [a.code,kind?a.od:null,kind?a.oc:null,a.d,a.c,kind?cd:null,kind?cc:null];
 });
 if(sumD!==sumC||sumD!==independent||(kind&&sumCD!==sumCC))f('Đối chiếu tổng',0,'Tổng tổng hợp không khớp với nhật ký hoặc số dư cuối không cân.');
 return {period,opening:!!kind,accepted,issues,warnings,lines,totals:[null,kind?sumOD:null,kind?sumOC:null,sumD,sumC,kind?sumCD:null,kind?sumCC:null],out:issues.length===0&&accepted>0};
}
const grids=[['tai_khoan','du_no_dau','du_co_dau','phat_sinh_no','phat_sinh_co','du_no_cuoi','du_co_cuoi']];
const seedPosts=[['2026-07-03','CT01','1','156','331','250000'],['2026-07-09','CT02','1','331','112','250000'],['2026-07-14','CT03','1','112','511','500000']];
const seedAccounts=[['112','1000000','0'],['156','0','0'],['331','0','0'],['411','0','1000000'],['511','0','0']];
function resultRows(r,approved=false){if(!r.out||r.warnings.length&&!approved)throw Error('Cần xử lý lỗi hoặc xác nhận đã rà cảnh báo trước khi xuất.');return [...grids,...r.lines,['TONG',...r.totals.slice(1)]];}
function result(r,csv,approved=false){return csv(resultRows(r,approved));}
return {cols,legCols,accounts,parse,parsePostings,review,result,resultRows,seedPosts,seedAccounts};
})();
if(typeof module!=='undefined')module.exports=Journal;

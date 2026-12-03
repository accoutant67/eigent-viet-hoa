'use strict';
const Journal=(()=>{
const cols=['ngay','chung_tu','dong','tai_khoan_no','tai_khoan_co','so_tien'];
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
const code=s=>/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(s);
const identity=s=>/^[a-z0-9][a-z0-9._/-]{0,79}$/i.test(s);
const money=(s,positive=false)=>{if(!/^\d{1,13}$/.test(s)||positive&&Number(s)===0)throw Error(positive?'Số tiền phải là VND nguyên dương, không dấu phân cách.':'Số dư phải là VND nguyên không âm, không dấu phân cách.');return BigInt(s);};
function date(s){if(!/^20\d\d-(0[1-9]|1[012])-(0[1-9]|[12]\d|3[01])$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(+d)&&d.toISOString().slice(0,10)===s;}
function review(postings,defs,period){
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
 for(const p of postings){
  const f1=x=>f('Nhật ký',p.line,x);
  const d=p.tai_khoan_no.toUpperCase(),c=p.tai_khoan_co.toUpperCase();
  const unique=JSON.stringify([p.chung_tu.toUpperCase(),p.dong]), shape=JSON.stringify([p.ngay,p.chung_tu.toUpperCase(),d,c,p.so_tien]);
  let a;
  if(!date(p.ngay)||p.ngay.slice(0,7)!==period){f1('Ngày không hợp lệ hoặc ngoài kỳ đã chọn.');continue;}
  if(!identity(p.chung_tu)||!/^[1-9]\d{0,7}$/.test(p.dong)){f1('Số chứng từ hoặc số dòng không hợp lệ.');continue;}
  if(keys.has(unique)){f1('Cùng chứng từ và số dòng: rà trùng trước khi xuất.');continue;}
  keys.add(unique);
  if(!map.has(d)||!map.has(c)){f1('Thiếu tài khoản Nợ/Có hoặc không thuộc danh mục đã nạp.');continue;}
  if(d===c){f1('Tài khoản Nợ và Có trùng nhau.');continue;}
  try{a=money(p.so_tien,true);}catch(e){f1(e.message);continue;}
  if(patterns.has(shape))warnings.push({source:'Nhật ký',line:p.line,reason:'Nội dung giống dòng trước nhưng khác số dòng. Không tự xóa; cần rà chứng từ gốc.'});
  patterns.add(shape);
  map.get(d).d+=a;map.get(c).c+=a;independent+=a;accepted++;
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
function result(r,csv,approved=false){if(!r.out||r.warnings.length&&!approved)throw Error('Cần xử lý lỗi hoặc xác nhận đã rà cảnh báo trước khi xuất.');return csv([...grids,...r.lines,['TONG',...r.totals.slice(1)]]);}
return {cols,accounts,parse,review,result,seedPosts,seedAccounts};
})();
if(typeof module!=='undefined')module.exports=Journal;

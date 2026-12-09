'use strict';
const Inventory=(()=>{
const definitions=[['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong']];
const clean=x=>String(x??'').trim().normalize('NFC');
const invisibleCode=/[\p{Cf}\u034F\uFE00-\uFE0F]/u;
function quantity(x){if(!/^\d{1,12}(?:\.\d{1,3})?$/.test(x))return null;const [i,f='']=x.split('.');return BigInt(i)*1000n+BigInt(f.padEnd(3,'0'));}
function fmt(x){if(x===null)return '';const n=x<0n?-x:x;return (x<0n?'-':'')+String(n/1000n)+(n%1000n?'.'+String(n%1000n).padStart(3,'0').replace(/0+$/,''):'');}
function date(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)&&!s.startsWith('0000')&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;}
function rows(raw,schema,label){
 if(!Array.isArray(raw)||raw.length>10001)throw Error(label+': tối đa 10.000 dòng dữ liệu.');
 const head=raw.findIndex(r=>r.some(x=>clean(x)));if(head<0)throw Error(label+': tệp rỗng.');
 const h=raw[head].map(x=>clean(x).toLowerCase().replace(/^\ufeff/,''));const n=new Set(h);
 if(h.length!==schema.length||n.size!==h.length||!schema.every(k=>n.has(k)))throw Error(label+': tiêu đề cần '+schema.join(', ')+'.');
 return raw.slice(head+1).map((r,i)=>({line:head+2+i,raw:r.map(clean)})).filter(x=>x.raw.some(Boolean)).map(x=>({line:x.line,badWidth:x.raw.length!==h.length,v:Object.fromEntries(h.map((k,i)=>[k,x.raw[i]??'']))}));
}
function report(opening,movement,period){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)||period.startsWith('0000'))throw Error('Chọn kỳ YYYY-MM.');
 const a=rows(opening,definitions[0],'Tồn đầu'), b=rows(movement,definitions[1],'Nhập xuất');
 if(!a.length)throw Error('Danh mục tồn đầu phải có ít nhất một mã.');
 const items=new Map(),errors=[],audit=[],keys=new Map();
 let unassigned=false;
 const issue=(file,r,msg)=>{errors.push([file,r.line,r.v.ma_hang,msg]);if(items.has(r.v.ma_hang))items.get(r.v.ma_hang).hold=true;else unassigned=true;};
 for(const r of a){
  const v=r.v, q=quantity(v.ton_dau), end=v.ton_cuoi_doi_chieu?quantity(v.ton_cuoi_doi_chieu):null;
  if(items.has(v.ma_hang)){issue('Tồn đầu',r,'Trùng mã tồn đầu');continue;}
  if(v.ma_hang)items.set(v.ma_hang,{key:v.ma_hang,unit:v.don_vi,q,end,in:0n,out:0n,hold:false,moves:[]});
  if(r.badWidth||!v.ma_hang||!v.don_vi||q===null||(v.ton_cuoi_doi_chieu&&end===null))issue('Tồn đầu',r,'Thiếu mã, đơn vị hoặc tồn không hợp lệ');
 }
 for(const r of b){const v=r.v;r.key=v.so_ct&&/^\d{1,8}$/.test(v.dong)&&Number(v.dong)>0?JSON.stringify([v.so_ct,Number(v.dong)]):null;if(r.key)keys.set(r.key,(keys.get(r.key)||0)+1);}
 for(const r of b){
  const v=r.v,item=items.get(v.ma_hang),q=quantity(v.so_luong),reason=[];
  if(r.badWidth||!r.key)reason.push('Thiếu cột hoặc khóa số chứng từ + dòng');
  if(invisibleCode.test(v.so_ct))reason.push('Số chứng từ có ký tự ẩn; đối chiếu lại mã trên chứng từ gốc, không tự gộp');
  if(r.key&&keys.get(r.key)>1)reason.push('Trùng số chứng từ + dòng');
  if(!date(v.ngay)||!v.ngay.startsWith(period+'-'))reason.push('Ngày không hợp lệ hoặc ngoài kỳ');
  if(!item)reason.push('Mã không có trong tồn đầu');
  if(!v.don_vi||(item&&v.don_vi!==item.unit))reason.push('Đơn vị tính không khớp');
  const op=v.loai.toUpperCase();if(!['NHAP','XUAT'].includes(op)||q===null||q===0n)reason.push('Loại NHAP/XUAT hoặc số lượng dương không hợp lệ');
  if(reason.length)issue('Nhập xuất',r,reason.join('; '));else item.moves.push({line:r.line,v,q,op});
 }
 for(const item of items.values()){
  let balance=item.q;
  if(item.hold)continue;
  item.moves.sort((x,y)=>x.v.ngay.localeCompare(y.v.ngay)||x.line-y.line);
  const pending=[];
  for(const m of item.moves){
   balance+=m.op==='NHAP'?m.q:-m.q;
   if(balance<0n){issue('Nhập xuất',m,'Tồn chạy âm; giữ cả mã để rà');break;}
   if(m.op==='NHAP')item.in+=m.q;else item.out+=m.q;
   pending.push([m.line,m.v.ngay,m.v.so_ct,m.v.dong,item.key,item.unit,m.op,fmt(m.q),fmt(balance)]);
  }
  if(!item.hold){item.balance=balance;audit.push(...pending);}
 }
 const summary=[...items.values()].map(x=>[x.key,x.unit,fmt(x.q),x.hold?'':fmt(x.in),x.hold?'':fmt(x.out),x.hold?'':fmt(x.balance),fmt(x.end),x.hold||x.end===null?'':fmt(x.balance-x.end),x.hold?'Giữ để rà':x.end===null?'Chưa có kiểm kê':x.balance===x.end?'Khớp':'Chênh']);
 return {period,summary,errors,audit,sourceMovements:b.length,heldMovements:b.length-audit.length,unassigned,differences:summary.filter(x=>x[8]==='Chênh').length};
}
const tables=r=>[
 ['NhapXuatTon',[['Mã hàng','Đơn vị','Tồn đầu','Nhập','Xuất','Tồn tính','Tồn kiểm kê','Chênh','Trạng thái'],...r.summary]],
 ['DongDaTinh',[['Dòng nguồn','Ngày','Số chứng từ','Dòng CT','Mã hàng','Đơn vị','Loại','Số lượng','Tồn chạy'],...r.audit]],
 ['CanRa',[['Nguồn','Dòng','Mã hàng','Lý do'],...r.errors]],
 ['PhamVi',[['Kỳ',r.period],['Dòng nhập xuất',r.sourceMovements],['Dòng chưa tính',r.heldMovements],['Có ngoại lệ chưa gán mã',r.unassigned?'Có':'Không'],['Mã chênh kiểm kê',r.differences],['Phạm vi','Chỉ số lượng một kho, không tính giá vốn. Tồn tính không xác nhận việc khóa sổ.']]]
];
function exportTables(r){
 const numeric=(value,location)=>{
  if(value==='')return undefined; // Missing is a blank cell, never numeric zero.
  const digits=value.replace(/[-.]/g,'').replace(/^0+|0+$/g,'');
  const number=Number(value);
  const normalized=number.toFixed(3).replace(/\.?(?:0+)$/,'');
  if(digits.length>15||!Number.isFinite(number)||Math.abs(number)>Number.MAX_SAFE_INTEGER||normalized!==value)
   throw Error('Không thể xuất Excel mà giữ chính xác số lượng tại '+location+'. Kết quả vẫn xem được trên trang.');
  return number;
 };
 return tables(r).map(([name,table])=>[name,table.map((row,i)=>{
  if(i===0||(name!=='NhapXuatTon'&&name!=='DongDaTinh'))return row;
  const start=name==='NhapXuatTon'?2:7,end=name==='NhapXuatTon'?7:8;
  return row.map((x,j)=>j>=start&&j<=end?numeric(x,`${name}!${String.fromCharCode(65+j)}${i+1}`):x);
 })]);
}
return {definitions,report,tables,exportTables};
})();
if(typeof module!=='undefined')module.exports=Inventory;

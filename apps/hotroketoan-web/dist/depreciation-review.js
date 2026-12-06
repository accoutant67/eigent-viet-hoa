'use strict';
// Compare a reviewed straight-line schedule with separately reviewed ledger values.
const DepreciationReview=(()=>{
 const columns={
  assets:['don_vi','ky','ma_ts','thang_bat_dau','so_thang','co_so_khau_hao'],
  ledger:['don_vi','ky','ma_ts','luy_ke_dau','phat_sinh','luy_ke_cuoi']
 };
 const serial=s=>typeof s==='string'&&/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(s)? +s.slice(0,4)*12 + +s.slice(5)-1:null;
 const number=s=>typeof s==='string'&&/^\d{1,18}$/.test(s)?BigInt(s):null;
 const key=s=>typeof s==='string'&&/^[A-Z][A-Z0-9]{0,11}-[A-Z0-9_-]{1,32}$/.test(s);
 function compare({company,period,assets,ledger}){
  const month=serial(period);if(month===null||!key(company))throw Error('Nhập kỳ và mã đơn vị đúng định dạng.');
  const errors=[], sets=[assets,ledger].map((rows,i)=>{
   const name=i?'SoKhoan':'DanhMuc', out=new Map();
   if(!Array.isArray(rows)||!rows.length||rows.length>3000)throw Error(name+': cần 1–3.000 dòng.');
   for(const r of rows){
    const id=r.ma_ts;
    const fail=reason=>errors.push([name,r.line,id??'',reason]);
    if(r.don_vi!==company||r.ky!==period){fail('Sai đơn vị hoặc kỳ');continue;}
    if(!key(id)){fail('Mã tài sản không hợp lệ');continue;}
    if(out.has(id)){fail('Trùng mã tài sản');continue;}
    out.set(id,r);
    if(i){
     const open=number(r.luy_ke_dau),move=number(r.phat_sinh),close=number(r.luy_ke_cuoi);
     if([open,move,close].includes(null))fail('Thiếu hoặc sai số VND nguyên không âm (kể cả 0)');
     else if(open+move!==close)fail('Sổ không khớp: đầu + phát sinh ≠ cuối');
    }else{
     const term=number(r.so_thang),basis=number(r.co_so_khau_hao);
     if(term===null||term<1n||term>1200n||basis===null||basis<=0n||serial(r.thang_bat_dau)===null)fail('Thiếu hoặc sai tháng bắt đầu, số tháng hay cơ sở khấu hao');
    }
   }
   return out;
  });
  const [a,l]=sets;
  for(const [k,v] of a)if(!l.has(k))errors.push(['DanhMuc',v.line,k,'Thiếu đối chứng sổ']);
  for(const [k,v] of l)if(!a.has(k))errors.push(['SoKhoan',v.line,k,'Không có trong danh mục']);
  if(errors.length)return {blocked:true,errors};
  const totals=[0n,0n,0n,0n,0n,0n],rows=[];
  let mismatches=0;
  for(const [id,r] of a){
   const s=l.get(id), start=serial(r.thang_bat_dau),term=number(r.so_thang),basis=number(r.co_so_khau_hao);
   const acc=count=>basis*(count<0n?0n:count>term?term:count)/term;
   const expectOpen=acc(BigInt(month-start)),expectClose=acc(BigInt(month-start+1));
   const value=[expectOpen,number(s.luy_ke_dau),expectClose-expectOpen,number(s.phat_sinh),expectClose,number(s.luy_ke_cuoi)];
   value.forEach((v,i)=>{totals[i]+=v;});
   const [x,y,p,q,e,f]=value,match=x===y&&p===q&&e===f;
   if(!match)mismatches++;
   rows.push([id,r.line,s.line,...value,y-x,q-p,f-e,match?'Khớp':'Chênh']);
  }
  return {company,period,rows,totals,mismatches,blocked:false};
 }
 const headers=['Mã TS','Dòng danh mục','Dòng sổ','Đầu tính','Đầu sổ','Tháng tính','Tháng sổ','Cuối tính','Cuối sổ','Chênh đầu','Chênh tháng','Chênh cuối','Kết quả'];
 function tables(r){
  if(r.blocked)throw Error('Chưa có kết quả hợp lệ.');
  const [a,b,c,d,e,f]=r.totals;
  return {DoiChieu:[headers,...r.rows,['Tổng',null,null,...r.totals,b-a,d-c,f-e,r.mismatches?'Có chênh':'Khớp']],PhamVi:[['Đơn vị',r.company],['Kỳ tháng',r.period],['Mã chênh',r.mismatches],['Phương pháp đã xác nhận','Đường thẳng theo tháng tròn, lấy phần nguyên của lũy kế; phần lẻ được dồn qua các tháng, không vượt cơ sở.'],['Phạm vi','Chỉ tài sản có kế hoạch không đổi; không tự ghi sổ, không kết luận chi phí được trừ.'],['Quy ước','Chênh = sổ − tính. Số quá 15 chữ số lưu văn bản.']]};
 }
 return {columns,compare,tables,headers};
})();
if(typeof module!=='undefined')module.exports=DepreciationReview;

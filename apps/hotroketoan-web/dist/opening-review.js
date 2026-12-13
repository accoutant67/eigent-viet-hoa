'use strict';
// Prior closing to current opening: control amounts only, never produces entries.
const OpeningReview=(()=>{
 const columns=['don_vi','che_do','ngay','tai_khoan','doi_tuong','du_no','du_co'];
 const regimes=['TT99-2025','TT133-2016','TT200-2014'];
 const iso=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const norm=s=>typeof s==='string'&&/^[A-Z][A-Z0-9]{0,11}-[A-Z0-9_-]{1,32}$/.test(s);
 const amount=s=>typeof s==='string'&&/^\d{1,18}$/.test(s)?BigInt(s):null;
 function compare({entity,regime,priorDate,currentDate,prior,current}){
  if(!norm(entity)||!regimes.includes(regime)||!iso(priorDate)||!iso(currentDate)||Date.parse(currentDate)-Date.parse(priorDate)!==86400000)throw Error('Chọn đơn vị, chế độ đã duyệt và hai ngày chốt liền nhau.');
  const errors=[];
  const [p,c]=[prior,current].map((rows,i)=>{
   const at=i?currentDate:priorDate,label=i?'Đầu năm':'Cuối năm trước', out=new Map(), modes=new Map();let d=0n,v=0n;
   if(!Array.isArray(rows)||!rows.length||rows.length>3000)throw Error(label+': cần 1–3.000 dòng.');
   for(const r of rows){
    const a=r.tai_khoan,b=r.doi_tuong;
    const fail=why=>errors.push([label,r.line,a??'',b??'',why]);
    if(r.don_vi!==entity||r.che_do!==regime||r.ngay!==at){fail('Sai đơn vị, ngày chốt hoặc chế độ');continue;}
    if(!/^\d{3,12}$/.test(a??'')||!(b==='TONG'||norm(b))){fail('Sai mã tài khoản hoặc đối tượng');continue;}
    const z=[a,b].join('/');
    if(out.has(z)){fail('Trùng tài khoản và đối tượng');continue;}
    const prev=modes.get(a),mode=b==='TONG'?'total':'detail';
    if(prev&&prev!==mode)fail('Không trộn dòng tổng và dòng đối tượng của một tài khoản');
    modes.set(a,mode);
    const debit=amount(r.du_no),credit=amount(r.du_co);
    if(debit===null||credit===null){fail('Số dư phải là VND nguyên không âm; không để trống');continue;}
    out.set(z,{a,b,line:r.line,debit,credit});d+=debit;v+=credit;
   }
   // A file is a full one-scope balance, not a partial account extract.
   if(d!==v)errors.push([label,'','','','Tổng dư Nợ và dư Có của nguồn không cân']);
   for(const a of [...modes.keys()].sort()){
    for(let j=3;j<a.length;j++)if(modes.has(a.slice(0,j)))errors.push([label,'',a,'','Đồng thời có mã tài khoản cha và chi tiết']);
   }
   return out;
  });
  for(const [k,v] of p)if(!c.has(k))errors.push(['Cuối năm trước',v.line,v.a,v.b,'Không có dòng đối ứng ở đầu năm (không tự điền 0)']);
  for(const [k,v] of c)if(!p.has(k))errors.push(['Đầu năm',v.line,v.a,v.b,'Không có dòng đối ứng ở cuối năm trước (không tự điền 0)']);
  if(errors.length)return {blocked:true,errors};
  const rows=[];let mismatches=0;
  for(const [k,r] of p){
   const s=c.get(k),nd=s.debit-r.debit,cd=s.credit-r.credit;
   const matches=nd===0n&&cd===0n;if(!matches)mismatches++;
   rows.push([r.a,r.b,r.line,s.line,r.debit,r.credit,s.debit,s.credit,nd,cd,matches?'Khớp':'Chênh']);
  }
  return {blocked:false,rows,mismatches,entity,regime,priorDate,currentDate};
 }
 function tables(r){
  if(r.blocked)throw Error('Nguồn đang bị chặn.');
  return {DoiChieu:[['Tài khoản','Đối tượng','Dòng năm trước','Dòng năm nay','Nợ cuối năm trước','Có cuối năm trước','Nợ đầu năm nay','Có đầu năm nay','Chênh Nợ','Chênh Có','Kết quả'],...r.rows],
   PhamVi:[['Đơn vị',r.entity],['Chế độ đã duyệt',r.regime],['Ngày khóa năm trước',r.priorDate],['Ngày đầu năm nay',r.currentDate],['Dòng chênh',r.mismatches],['Quy ước','Chênh = đầu năm nay − cuối năm trước. Tách Nợ/Có và tài khoản/đối tượng.'],['Giới hạn','Soát xét hai bảng số dư đầy đủ cùng chế độ; không điều chỉnh, không tự ghi sổ.']]};
 }
 return {columns,compare,tables};
})();
if(typeof module!=='undefined')module.exports=OpeningReview;

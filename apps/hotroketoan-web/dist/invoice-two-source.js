'use strict';
const InvoiceTwoSource=(()=>{
 const I=typeof InvoiceCore!=='undefined'?InvoiceCore:require('./invoice-core');
 const key=r=>JSON.stringify([I.buyer(r.mst_ban),String(r.ky_hieu).trim().toUpperCase(),String(r.so).trim().replace(/^0+(?=\d)/,'')]);
 const reasons={MATCH:'Khớp dữ liệu hai nguồn',NO_LEDGER:'Chưa thấy trong bảng sổ nguồn đã nạp',NO_SECOND:'Chưa thấy trong bảng hóa đơn nguồn đã nạp',DIFFERENCE:'Lệch ngày hoặc số tiền',HOLD:'Cần rà; không đủ căn cứ ghép'};
 function reconcile(left,right,context){
  const period=String(context?.period??'').trim(),buyer=I.buyer(context?.buyer),confirmed=context?.confirmed===true;
  I.period(period);
  if(!buyer||!confirmed)throw Error('Nhập MST bên mua và xác nhận hai tệp cùng công ty, kỳ và đều là hóa đơn mua vào.');
  if(!Array.isArray(left)||!left.length||!Array.isArray(right)||!right.length||left.length+right.length>40000)throw Error('Cần dữ liệu ở mỗi nguồn, tổng cộng tối đa 40.000 hóa đơn.');
  const groups=new Map(),issues=[],rows=[];
  for(const [side,data] of [['HoaDon',left],['SoKeToan',right]])for(const r of I.analyze(data,period,buyer)){
   if(r.flags.some(f=>f.code==='DINH_DANH'||f.code==='TEP')){issues.push({side,row:r});continue;}
   const k=key(r),group=groups.get(k)??{HoaDon:[],SoKeToan:[]};
   group[side].push(r);groups.set(k,group);
  }
  const totals=Object.fromEntries(Object.keys(reasons).map(code=>[code,0]));
  const add=(code,why,from,to)=>{totals[code]++;rows.push({code,why,from,to});};
  for(const {side,row} of issues)add('HOLD',row.flags.map(f=>f.info).join(' '),side==='HoaDon'?[row]:[],side==='SoKeToan'?[row]:[]);
  for(const {HoaDon:from,SoKeToan:to} of groups.values()){
   const details=[...from,...to].flatMap(r=>r.flags.map(f=>f.info));
   if(details.length||from.length>1||to.length>1){add('HOLD',[...new Set(details)].join(' '),from,to);continue;}
   if(!from.length||!to.length){
    if(issues.length)add('HOLD','Có dòng nguồn không xác định được mã. Chưa kết luận thiếu bên nào.',from,to);
    else {const c=from.length?'NO_LEDGER':'NO_SECOND';add(c,reasons[c],from,to);}
    continue;
   }
   const [a]=from,[b]=to;
   const mismatches=[...(a.ngay===b.ngay?[]:['Ngày hóa đơn']),...['tien_hang','tien_thue','tong'].filter(f=>I.money(a[f])!==I.money(b[f])).map(f=>({tien_hang:'Tiền hàng',tien_thue:'Tiền VAT',tong:'Tổng tiền'})[f])];
   add(mismatches.length?'DIFFERENCE':'MATCH',mismatches.length?mismatches.join(', '):reasons.MATCH,from,to);
  }
  return {period,buyer,rows,totals};
 }
 function sheets(result){
  const sums=[['Phạm vi','SOÁT XÉT MUA VÀO NỘI BỘ, KHÔNG TỰ HẠCH TOÁN'],['Kỳ',result.period],['MST bên mua',result.buyer],...Object.entries(result.totals).map(([k,v])=>[reasons[k],v])];
  const refs=(ls)=>ls.map(r=>r.source+':'+r.line).join('; ');
  const ss=[['Kết quả','Lý do','Vị trí hóa đơn','Vị trí sổ','MST bên bán','Ký hiệu nguồn','Số hóa đơn nguồn','Ký hiệu sổ','Số hóa đơn sổ']];
  const raw=[['Nhóm','Kết quả','Tệp','Dòng','Ngày','MST bên bán','MST bên mua','Ký hiệu','Số','Tiền hàng gốc (văn bản)','VAT gốc (văn bản)','Tổng gốc (văn bản)']];
  for(const r of result.rows){
   const a=r.from[0],b=r.to[0];ss.push([reasons[r.code],r.why,refs(r.from),refs(r.to),(a??b)?.mst_ban,a?.ky_hieu,a?.so,b?.ky_hieu,b?.so]);
   for(const [side,list] of [['Hóa đơn',r.from],['Sổ kế toán',r.to]])for(const v of list)raw.push([side,reasons[r.code],v.source,v.line,v.ngay,v.mst_ban,v.mst_mua,v.ky_hieu,v.so,v.tien_hang,v.tien_thue,v.tong]);
  }
  return {'Tong hop':sums,'Ket qua':ss,'Dong nguon':raw};
 }
 return {reconcile,sheets,reasons};
})();
if(typeof module!=='undefined')module.exports=InvoiceTwoSource;

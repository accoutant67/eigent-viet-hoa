'use strict';
const TndnCore=(()=>{
 const header=['ngay','ma_ban_ghi','nhom','so_tien','tham_chieu_chung_tu'];
 const keys=['doanh_thu','chi_phi','dieu_chinh_tang_da_xac_minh','dieu_chinh_giam_da_xac_minh','lo_duoc_chuyen_da_xac_minh','tam_nop_da_xac_minh'];
 const labels=['Doanh thu nguồn','Chi phí nguồn','Điều chỉnh tăng được xác minh','Điều chỉnh giảm được xác minh','Lỗ chuyển kỳ được xác minh','Thuế tạm nộp được xác minh'];
 const clean=x=>String(x??'').trim();
 const fold=x=>clean(x).normalize('NFC').toLocaleUpperCase('vi');
 function date(s){return /^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+'T00:00Z').toISOString().slice(0,10)===s;}
 function validYear(s){if(!/^20\d{2}$/.test(clean(s)))throw Error('Nhập năm cần đối chiếu (YYYY).');return clean(s);}
 function columnName(i){
  let name='';
  for(let n=i+1;n;n=Math.floor((n-1)/26))name=String.fromCharCode(65+(n-1)%26)+name;
  return name;
 }
 function fromRows(rows,source){
  const hidx=rows.findIndex(r=>header.every(k=>r.some(v=>clean(v).toLowerCase()===k)));
  if(hidx<0)throw Error('Excel thiếu tiêu đề theo mẫu.');
  const h=rows[hidx].map(v=>clean(v).toLowerCase());
  if(header.some(k=>h.filter(v=>v===k).length!==1))throw Error('Excel có cột bị lặp.');
  const out=[];
  let seenPrefix=false;
  for(let n=0;n<hidx;n++){
   const values=rows[n].map(clean).filter(Boolean);
   if(!values.length)continue;
   const v=values[0], key=v.toLowerCase();
   const title=!seenPrefix&&values.length===1&&/^\p{L}/u.test(v)&&!header.includes(key)&&!keys.includes(key);
   seenPrefix=true;
   if(!title)out.push({source,line:n+1,fileError:'Có dữ liệu trước dòng tiêu đề Excel; xác minh và chuyển bản ghi xuống dưới tiêu đề.'});
  }
  for(let n=hidx+1;n<rows.length;n++){
   const r=rows[n];if(!r.some(v=>clean(v)))continue;
   if(r.length!==h.length){out.push({source,line:n+1,fileError:'Số cột không khớp tiêu đề'});continue;}
   const unheaded=r.findIndex((value,col)=>!h[col]&&clean(value));
   out.push({source,line:n+1,...Object.fromEntries(header.map(k=>[k,clean(r[h.indexOf(k)])])),
            ...(unheaded<0?{}:{unheadedCell:columnName(unheaded)+(n+1)})});
  }
  if(!out.length)throw Error('Excel không có bản ghi.');
  return out;
 }
 function review(rows,year,confirmed=false){
  year=validYear(year);
  if(!rows.length||rows.length>20000)throw Error('Cần từ 1 đến 20.000 dòng.');
  const known=new Map(),accept={}, counts={};
  for(const k of keys){accept[k]=0n;counts[k]=0;}
  const ledger=rows.map(r=>{
   const d={...r,flags:[]},add=(code,msg)=>d.flags.push({code,msg});
   if(d.fileError){add('TEP',d.fileError);return d;}
   for(const k of header)d[k]=clean(d[k]);
   if(d.unheadedCell)add('COT_THIEU_TIEU_DE','Ô Excel '+d.unheadedCell+' có dữ liệu nhưng cột không có tiêu đề. Đối chiếu và đặt tiêu đề hoặc sửa tệp nguồn; chưa cộng dòng này.');
   if(!date(d.ngay)||!d.ngay.startsWith(year+'-'))add('KY','Ngày ISO thiếu, sai hoặc ngoài năm.');
   if(!d.ma_ban_ghi||d.ma_ban_ghi.length>100)add('MA','Thiếu hoặc sai mã bản ghi.');
   if(d.ma_ban_ghi&&date(d.ngay)&&d.ngay.startsWith(year+'-')){
    const k=fold(d.ma_ban_ghi);
    if(!known.has(k))known.set(k,[]);
    known.get(k).push(d);
   }
   if(!keys.includes(d.nhom))add('NHOM','Nhóm không có trong danh mục hỗ trợ.');
   else if(keys.indexOf(d.nhom)>1&&!confirmed)add('XAC_NHAN','Chưa xác nhận căn cứ của điều chỉnh, lỗ hoặc tạm nộp.');
   if(!/^\d{1,16}$/.test(d.so_tien))add('SO','Số tiền phải là số nguyên VND không âm, không dấu tách.');
   else d.amount=BigInt(d.so_tien);
   if(!d.tham_chieu_chung_tu)add('CHUNG_TU','Thiếu tham chiếu chứng từ hoặc bảng xác minh.');
   return d;
  });
  for(const g of known.values())if(g.length>1)
   for(const r of g)r.flags.push({code:'TRUNG',msg:'Mã bản ghi xuất hiện nhiều lần trong năm; rà cả nhóm.'});
  for(const r of ledger)if(!r.flags.length){accept[r.nhom]+=r.amount;counts[r.nhom]++;}
  const accepted=Object.values(counts).reduce((n,x)=>n+x,0), held=ledger.length-accepted;
  const accounting=counts.doanh_thu>0&&counts.chi_phi>0?accept.doanh_thu-accept.chi_phi:null;
  // Accepted source subtotals remain reviewable even when the batch is incomplete.
  // A derived bridge must never turn an omitted input into a verified zero.
  const missingAdjustments=[keys[2],keys[3]].filter(k=>!counts[k]);
  const adjusted=accounting!==null&&confirmed&&!held&&!missingAdjustments.length
   ?accounting+accept[keys[2]]-accept[keys[3]]:null;
  const loss=counts[keys[4]]?accept[keys[4]]:null;
  const gaps=[];
  if(!counts.doanh_thu)gaps.push('Thiếu dòng doanh thu đã qua bước rà (có thể nhập dòng 0 có nguồn nếu xác minh bằng 0).');
  if(!counts.chi_phi)gaps.push('Thiếu dòng chi phí đã qua bước rà (có thể nhập dòng 0 có nguồn nếu xác minh bằng 0).');
  if(!confirmed)gaps.push('Chưa xác nhận nhóm điều chỉnh, lỗ hoặc tạm nộp; chỉ hiện kết quả kế toán nguồn.');
  if(held)gaps.push('Còn '+held+' dòng hoặc tệp chưa cộng. Chỉ hiện tổng tạm từ phần qua rà; chưa tính chênh lệch sau điều chỉnh.');
  if(confirmed)for(const k of missingAdjustments)
   gaps.push('Thiếu '+(k===keys[2]?'điều chỉnh tăng':'điều chỉnh giảm')+' đã xác minh. Nếu thực tế không phát sinh, nhập dòng 0 kèm tham chiếu đối chiếu.');
  if(confirmed&&!counts[keys[5]])gaps.push('Chưa có đối chiếu thuế đã tạm nộp; không tự gán 0.');
  if(confirmed&&loss===null)gaps.push('Chưa có số lỗ chuyển kỳ được chứng minh; không tự gán 0.');
  if(loss!==null&&adjusted!==null&&loss>(adjusted>0n?adjusted:0n))gaps.push('Lỗ đã nhập vượt phần kết quả dương trước lỗ; cần đối chiếu, chưa tính chênh lệch sau lỗ.');
  const after=adjusted!==null&&loss!==null&&loss<=(adjusted>0n?adjusted:0n)?adjusted-loss:null;
  return {year,ledger,counts,accept,accounting,adjusted,after,held,accepted,gaps};
 }
 function summaryRows(x){
  const rc=[['Hạng mục','VND từ dữ liệu kiểm tra','Dòng góp tổng','Ghi chú']];
  for(const [i,k] of keys.entries())rc.push([labels[i],x.counts[k]?x.accept[k]:'',x.counts[k],i===5?'Theo dõi riêng; không tự trừ để tính thuế phải nộp.':'Không tự suy ra hoặc xác nhận đủ.']);
  rc.push(['Kết quả kế toán từ nguồn đã rà',x.accounting??'','',x.held?'Tổng tạm từ các dòng đã cộng; còn dòng hoặc tệp chưa rà.':'Không phải thu nhập tính thuế theo pháp định.']);
  for(const [n,v] of [['Chênh lệch sau điều chỉnh đã xác minh',x.adjusted],['Chênh lệch tham khảo sau lỗ đã xác minh',x.after]])
   rc.push([n,v??'','',v===null?'Chưa đủ căn cứ để tính; xem mục Dữ liệu chưa đủ.':'Không phải thu nhập tính thuế theo pháp định.']);
  rc.push(['Năm đối chiếu',x.year,'','Chỉ hỗ trợ năm dương lịch'],['Dòng đã cộng','',x.accepted,''],['Dòng cần rà','',x.held,''],...x.gaps.map(g=>['Dữ liệu chưa đủ','','',g]));
  return rc;
 }
 function traceRows(x){return [['tep_nguon','dong',...header,'trang_thai','ma_co','ghi_chu'],...x.ledger.map(r=>[r.source,r.line,...header.map(k=>r[k]),r.flags.length?'CAN_RA':'DA_CONG',r.flags.map(f=>f.code).join('; '),r.flags.map(f=>f.msg).join(' ')])];}
 const sample=[
  ['2026-03-01','DT-01',keys[0],'100000000','DOANH_THU_MAU'],
  ['2026-03-03','CP-01',keys[1],'60000000','CHI_PHI_MAU'],
  ['2026-09-01','DC-01',keys[2],'5000000','BANG_DC_MAU'],
  ['2026-09-02','DC-02',keys[3],'2000000','BANG_DC_MAU'],
  ['2026-12-01','LO-01',keys[4],'10000000','BANG_LO_MAU'],
  ['2026-11-01','TN-01',keys[5],'4500000','BIEN_LAI_MAU'],
  ['2026-10-02','CP-02',keys[1],'123000','']
 ];
 return {header,keys,labels,validYear,fromRows,fromCsv:fromRows,review,summaryRows,traceRows,sample};
})();
if(typeof module!=='undefined')module.exports=TndnCore;

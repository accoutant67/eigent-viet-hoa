'use strict';
const TncnCore=(()=>{
 const header=['thang','cccd','ho_ten','ma_bang_luong','thu_nhap_chiu_thue_da_xac_minh','thue_da_khau_tru','thuc_lanh'];
 const moneyFields=[
  ['thu_nhap_chiu_thue_da_xac_minh',{},'Thu nhập chịu thuế đã xác minh'],
  ['thue_da_khau_tru',{},'Thuế đã khấu trừ'],
  ['thuc_lanh',{optional:true,signed:true},'Thực lãnh']
 ];
 const amountColumns=Object.freeze(moneyFields.map(([k])=>k));
 const clean=x=>String(x??'').trim();
 const nameKey=x=>clean(x).normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('vi');
 function amount(v,{optional=false,signed=false}={}){
  v=clean(v);
  if(!v&&optional)return null;
  if(!(signed?/^-?\d{1,16}$/:/^\d{1,16}$/).test(v))throw Error('phải là số nguyên VND theo mẫu, không dấu tách');
  return BigInt(v);
 }
 function fromRows(rows,source){
  const top=rows.findIndex(row=>header.every(h=>row.map(x=>clean(x).toLowerCase()).includes(h)));
  if(top<0)throw Error('Thiếu tiêu đề theo Excel mẫu.');
  const h=rows[top].map(x=>clean(x).toLowerCase());
  if(header.some(k=>h.filter(x=>x===k).length!==1))throw Error('Cột bị lặp.');
  const out=[];
  for(let i=top+1;i<rows.length;i++){
   if(!rows[i].some(x=>clean(x)))continue;
   if(rows[i].length!==h.length){out.push({source,line:i+1,fileError:'Số cột không khớp tiêu đề'});continue;}
   const row=Object.fromEntries(header.map(k=>[k,clean(rows[i][h.indexOf(k)])]));
   out.push({...row,source,line:i+1});
  }
  if(!out.length)throw Error('File không có dòng lương.');
  return out;
 }
 function review(rows,year){
  year=clean(year);
  if(!/^20\d{2}$/.test(year))throw Error('Nhập năm cần đối chiếu (YYYY).');
  if(!rows.length||rows.length>20000)throw Error('Cần từ 1 đến 20.000 dòng.');
  const person=new Map(), groups=new Map(), sameRecord=new Map(), uncertainKeys=new Map();
  const keyFor=(r,code)=>JSON.stringify([r.thang,r.cccd,code.normalize('NFC').toLocaleUpperCase('vi')]);
  const ledger=rows.map(r=>{
   const d={...r,flags:[]};
   const flag=(code,msg)=>d.flags.push({code,msg});
   if(d.fileError){flag('TEP',d.fileError);return d;}
   d.thang=clean(d.thang);d.cccd=clean(d.cccd);d.ho_ten=clean(d.ho_ten);d.ma_bang_luong=clean(d.ma_bang_luong);
   const date=/^20\d{2}-(0[1-9]|1[0-2])$/.test(d.thang), id=/^\d{12}$/.test(d.cccd);
   if(!date||!d.thang.startsWith(year+'-'))flag('KY','Tháng thiếu, sai hoặc ngoài năm.');
   if(!id)flag('CCCD','CCCD phải đúng 12 chữ số; không tự bổ sung số 0.');
   if(!d.ho_ten)flag('TEN','Thiếu họ tên đã xác minh.');
   if(!d.ma_bang_luong||d.ma_bang_luong.length>100)flag('MA','Thiếu hoặc sai mã bảng lương.');
   const mask=d.maskedPayrollCode;
   if(mask)flag('MA_DINH_DANG','Mã bảng lương · ô Excel '+mask.address+' lưu mã '+d.ma_bang_luong+
    ' nhưng hiển thị '+mask.display+'. Kiểm mã gốc và nhập dưới dạng văn bản.');
   for(const [k,o,msg] of moneyFields){
    const badCell=d.nativeAmountDateCells?.[k];
    if(badCell){
     flag('SO',msg+' · ô Excel '+badCell+' có định dạng ngày/giờ. Đối chiếu số VND gốc rồi nhập lại; chỉ đổi định dạng không xác minh được số.');
     continue;
    }
    const currencyCell=d.nativeAmountForeignCells?.[k];
    if(currencyCell){
     flag('SO',msg+' · ô Excel '+currencyCell+' có định dạng ngoại tệ hoặc đơn vị tiền không xác minh được. Đối chiếu số VND gốc; không tự quy đổi.');
     continue;
    }
    const percentCell=d.nativeAmountPercentCells?.[k];
    if(percentCell){
     flag('SO',msg+' · ô Excel '+percentCell+' có định dạng phần trăm. Đối chiếu số VND gốc rồi nhập lại; chỉ đổi định dạng không xác minh được số.');
     continue;
    }
    try{d[k+'Value']=amount(d[k],o);}
    catch(e){flag('SO',msg+' '+e.message+'.');}
   }
   if(date&&d.thang.startsWith(year+'-')&&id){
    if(!person.has(d.cccd))person.set(d.cccd,[]);
    person.get(d.cccd).push(d);
    if(d.ma_bang_luong){
     const k=keyFor(d,d.ma_bang_luong);
     if(mask){
      for(const candidate of [k,keyFor(d,mask.display)]){
       if(!uncertainKeys.has(candidate))uncertainKeys.set(candidate,d);
      }
     }else{
      if(!sameRecord.has(k))sameRecord.set(k,[]);
      sameRecord.get(k).push(d);
     }
    }
   }
   return d;
  });
  for(const g of person.values())if(new Set(g.filter(r=>r.ho_ten).map(r=>nameKey(r.ho_ten))).size>1)
   for(const r of g)r.flags.push({code:'XUNG_DOT_TEN',msg:'Cùng CCCD nhưng nhiều họ tên trong nguồn của năm.'});
  for(const g of sameRecord.values())if(g.length>1)
   for(const r of g)r.flags.push({code:'TRUNG',msg:'Trùng tháng, CCCD và mã bảng lương; giữ cả nhóm để rà.'});
  for(const [k,d] of uncertainKeys)for(const r of sameRecord.get(k)??[])
   r.flags.push({code:'MA_MO_HO',msg:'Cùng tháng, CCCD và một cách đọc mã với dòng cần rà: '+d.source+' · ô Excel '+d.maskedPayrollCode.address+'. Chưa cộng.'});
  for(const d of ledger)if(!d.flags.length){
   const id=d.cccd;
   if(!groups.has(id))groups.set(id,{year,cccd:id,name:d.ho_ten,taxable:0n,withheld:0n,net:0n,count:0,netCount:0,hasHeld:0,months:new Set()});
   const g=groups.get(id);
   g.taxable+=d.thu_nhap_chiu_thue_da_xac_minhValue;g.withheld+=d.thue_da_khau_truValue;
   if(d.thuc_lanhValue!==null){g.net+=d.thuc_lanhValue;g.netCount++;}
   g.count++;g.months.add(d.thang);
  }
  for(const g of groups.values())g.hasHeld=person.get(g.cccd).filter(d=>d.flags.length).length;
  const totals=Array.from(groups.values()).sort((a,b)=>a.cccd.localeCompare(b.cccd));
  const summary=totals.reduce((a,g)=>({taxable:a.taxable+g.taxable,withheld:a.withheld+g.withheld,include:a.include+g.count}),{taxable:0n,withheld:0n,include:0});
  return {year,totals,ledger,summary,exceptions:ledger.length-summary.include};
 }
 function exportSummary(x){
  return [['nam','cccd','ho_ten','thu_nhap_chiu_thue_da_xac_minh','thue_da_khau_tru','thuc_lanh_khi_du_nguon','dong_da_cong','so_thang','dong_cung_cccd_can_ra','ghi_chu'],...x.totals.map(r=>[r.year,r.cccd,r.name,r.taxable,r.withheld,r.netCount===r.count?r.net:'',r.count,r.months.size,r.hasHeld,'Soát xét nguồn, không phải tờ khai'])];
 }
 function exportTrace(x){
  return [['tep_nguon','dong','thang','cccd','ho_ten','ma_bang_luong','thu_nhap_chiu_thue_da_xac_minh','thue_da_khau_tru','thuc_lanh','trang_thai','ma_co','ghi_chu'],...x.ledger.map(r=>[r.source,r.line,...header.map(k=>r[k]),r.flags.length?'CAN_RA':'DA_CONG',r.flags.map(f=>f.code).join('; '),r.flags.map(f=>f.msg).join(' ')])];
 }
 const sample=[
  ['2026-01','000000000001','Người mẫu A','TEST-01','10000000','500000','9200000'],
  ['2026-02','000000000001','Người mẫu A','TEST-02','12000000','650000','10900000'],
  ['2026-02','000000000002','Người mẫu B','TEST-02','','200000','8000000'],
  ['2026-02','000000000003','Người mẫu C','TEST-02','6000000','0','6000000'],
  ['2026-02','000000000003','Người mẫu C','TEST-02','6000000','0','6000000'],
  ['2026-01','000000000004','Người mẫu D','TEST-01','7000000','0','7000000'],
  ['2026-02','000000000004','Tên khác','TEST-02','7000000','0','7000000']
 ];
 return {header,amountColumns,amount,fromRows,fromCsv:fromRows,review,exportSummary,exportTrace,sample};
})();
if(typeof module!=='undefined')module.exports=TncnCore;

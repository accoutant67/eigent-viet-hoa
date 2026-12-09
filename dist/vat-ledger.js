'use strict';
/* User-facing VAT ledgers. No inference of tax classifications from amounts/rates. */
const VatLedger=(()=>{
 const V=typeof module!=='undefined'?require('./vat-engine.js'):VatDraft;
 const audit=typeof module!=='undefined'?require('./vat-audit.js'):VatAudit;
 const s=v=>String(v??'').trim();
 const key=v=>s(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
 const aliases={
  ngay:['Ngày','Ngày hóa đơn','Ngày lập','Ngày lập hóa đơn','Ngày, tháng, năm lập hóa đơn'],
  so:['Số','Số hóa đơn','Số HĐ'],ky_hieu:['Ký hiệu','Ký hiệu hóa đơn','Ký hiệu HĐ'],
  mst_ban:['MST bán','MST người bán','Mã số thuế người bán','MST bên bán'],
  mst_mua:['MST mua','MST người mua','Mã số thuế người mua','MST bên mua'],
  trang_thai:['Trạng thái','Trạng thái hóa đơn'],
  tien_hang:['Tiền hàng','Tiền hàng chưa thuế','Tổng tiền chưa thuế','Tổng tiền chưa có thuế','Doanh số mua chưa có thuế','Doanh số bán chưa có thuế','Thành tiền chưa VAT'],
  tien_thue:['Tiền thuế','Tiền thuế GTGT','Tổng tiền thuế','Tổng tiền thuế GTGT','Thuế GTGT'],
  tong:['Tổng tiền','Tổng tiền thanh toán','Tổng cộng tiền thanh toán'],
  ct_hang:['Chỉ tiêu tiền hàng','Mã chỉ tiêu tiền hàng'],
  ct_thue:['Chỉ tiêu thuế','Mã chỉ tiêu thuế']
 };
 const rateColumns=new Set(['thue suat','thue suat gtgt']);
 const keys=Object.fromEntries(V.header.map(h=>[h,new Set([h,...aliases[h]].map(key))]));
 const currencyHeaders=new Set(['tien te','don vi tien','don vi tien te','ma tien te','currency','dvtte','dvt te']);
 const vndLabels=new Set(['VND','VNĐ','₫','ĐỒNG','ĐỒNG VIỆT NAM']);
 const verifiedVnd=v=>vndLabels.has(s(v).normalize('NFC').toLocaleUpperCase('vi').replace(/\s+/g,' '));
 function date(x,date1904,excel){
  if(/^\d{4}-\d{2}-\d{2}$/.test(x))return x;
  const m=x.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](20\d\d)$/);
  if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  if(excel&&/^\d{5}$/.test(x)){
   const d=new Date(Date.UTC(date1904?1904:1899,date1904?0:11,date1904?1:30)+Number(x)*86400000);
   return d.toISOString().slice(0,10);
  }
  return x;
 }
 const code=x=>x.match(/^\[([0-9]+[a-z]?)\]$/i)?.[1].toLowerCase()??x;
 function address(c,n){
  let letter='';for(let j=c+1;j;j=Math.floor((j-1)/26))letter=String.fromCharCode(65+(j-1)%26)+letter;
  return letter+(n+1);
 }
 function requireVnd(sh,col,n){
  const ref=address(col,n);
  if(sh.foreignMoneyCells?.has(ref))throw Error(sh.name+'!'+ref+': ô tiền có định dạng ngoại tệ. Đối chiếu số VND theo chứng từ; web không tự quy đổi.');
 }
 function parse(sheets,side,restoreRefs=false){
  const found=[];
  for(const sh of sheets){
   const candidates=[];
   for(const [i,r] of sh.rows.entries()){
    if(r.length<3)continue;
    const h=r.map(key);
    if(!['ngay','so','ky_hieu'].every(k=>h.some(v=>keys[k].has(v))))continue;
    const cols=Object.fromEntries(V.header.map(k=>[k,h.reduce((a,v,j)=>{if(keys[k].has(v))a.push(j);return a;},[])]));
    const missing=V.header.filter(k=>!cols[k].length);
    if(missing.length)throw Error(sh.name+' dòng '+(i+1)+': thiếu cột '+missing.join(', ')+'. Dùng bảng mẫu bên dưới.');
    if(V.header.some(k=>cols[k].length!==1))throw Error(sh.name+' dòng '+(i+1)+': cột hóa đơn bị lặp.');
    const sourceCurrencies=h.flatMap((v,j)=>currencyHeaders.has(v)?[j]:[]);
    if(sourceCurrencies.length>1)throw Error(sh.name+' dòng '+(i+1)+': có nhiều cột đơn vị tiền; giữ một cột xác nhận đơn vị của các số tiền.');
    const currencyCol=sourceCurrencies[0]??-1;
    const srcRates=h.flatMap((v,j)=>rateColumns.has(v)?[j]:[]);
    if(srcRates.length>1)throw Error(sh.name+' dòng '+(i+1)+': lặp cột thuế suất nguồn; chỉ giữ một cột.');
    candidates.push({i,cols,rateCol:srcRates[0]??-1,currencyCol});
   }
   if(candidates.length>1)throw Error(sh.name+': có nhiều tiêu đề bảng hóa đơn. Giữ một bảng mỗi sheet.');
   if(!candidates.length){
    if(sh.rows.some(r=>r.some(v=>s(v))))throw Error(sh.name+': có dữ liệu nhưng không nhận diện được bảng hóa đơn. Kiểm tra đúng sheet và tiêu đề.');
    continue;
   }
   const {i,cols,rateCol,currencyCol}=candidates[0], entries=[], refCol=restoreRefs?sh.rows[i].indexOf('Dòng nguồn'):-1;
   // Do not certify an incomplete ledger if an invoice is recognizable above its header.
   const before=sh.rows.slice(0,i).findIndex(r=>{
    const value=k=>s(r[cols[k][0]]);
    if(!/^\d{1,20}$/.test(value('so'))||!value('ky_hieu'))return false;
    const amounts=['tien_hang','tien_thue','tong'].filter(k=>/^-?\d{1,16}(?:[.,]\d{1,2})?$/.test(value(k))).length;
    const iso=date(value('ngay'),sh.date1904,sh.excel);
    const seller=/^\d{10}(?:-?\d{3})?$/.test(value('mst_ban'));
    return (amounts>=1&&/^20\d\d-\d\d-\d\d$/.test(iso))||(seller&&amounts>=2);
   });
   if(before>=0)throw Error(sh.name+' dòng '+(before+1)+': có dữ liệu giống hóa đơn nằm trước tiêu đề. Kiểm tra lại vị trí dòng để không bỏ sót số tiền.');
   const special=V.specialColumns(sh.rows[i]);
   for(let n=i+1;n<sh.rows.length;n++){
    const r=sh.rows[n];if(!r.some(v=>s(v)))continue;
    V.rejectSpecial(r,special,sh.name,n+1);
    const currency=currencyCol>=0?s(r[currencyCol]):'';
    if(currency&&!verifiedVnd(currency))
     throw Error(sh.name+'!'+address(currencyCol,n)+': cột đơn vị tiền ghi “'+currency.slice(0,32)+'”, chưa xác nhận VND. Đối chiếu và nhập lại số VND đã xác minh; web không tự quy đổi.');
    for(const k of ['tien_hang','tien_thue','tong'])requireVnd(sh,cols[k][0],n);
    for(const field of ['tien_hang','tien_thue','tong']){
     const c=cols[field][0];if(!s(r[c]))continue;
     let letter='';for(let j=c+1;j;j=Math.floor((j-1)/26))letter=String.fromCharCode(65+(j-1)%26)+letter;
     const addr=letter+(n+1);
     if(sh.percentCells?.has(addr))throw Error(sh.name+'!'+addr+' ('+field+
      '): cột tiền VND có định dạng phần trăm; đối chiếu lại chứng từ, không lấy giá trị tỷ lệ làm số tiền.');
    }

    const o=Object.fromEntries(V.header.map(k=>[k,s(r[cols[k][0]])]));
    if(!Object.values(o).some(Boolean))throw Error(sh.name+' dòng '+(n+1)+': có dữ liệu ngoài các cột hóa đơn.');
    o.ngay=date(o.ngay,sh.date1904,sh.excel);o.ct_hang=code(o.ct_hang);o.ct_thue=code(o.ct_thue);
    if(['normal','hoa don goc','binh thuong'].includes(key(o.trang_thai)))o.trang_thai='NORMAL';
    entries.push({...o,declaredRate:rateCol>=0?(sh.exactFive?.[n]?.includes(rateCol)?'5%':sh.exactZero?.[n]?.includes(rateCol)?'0%':sh.exactTen?.[n]?.includes(rateCol)?'10%':s(r[rateCol])):'',ref:(refCol>=0&&s(r[refCol]))||(side?side+' · ':'')+sh.name+':'+(n+1),expectedDir:side});
   }
   found.push(entries);
  }
  if(found.length!==1)throw Error('Mỗi tệp cần đúng một bảng hóa đơn; tải bảng mẫu nếu kỳ không có hóa đơn một chiều.');
  return found[0];
 }
 function review(sources,options,restoreRefs=false){
  const r=sources.flatMap(({sheets,side})=>parse(sheets,side,restoreRefs));
  if(r.length<1||r.length>10000)throw Error('Hai bảng phải có tổng từ 1 đến 10.000 dòng hóa đơn.');
  const x=V.review(r,options);if(x.complete)audit.verify(x);return {x,sourceRows:r};
 }
 function convert(sheets){
  const required=['ChiTieu','Mua vào','Bán ra','PhamVi'];
  if(sheets.length!==required.length||required.some(n=>sheets.filter(sh=>sh.name===n).length!==1))throw Error('Chọn đúng Excel bảng kê 01/GTGT do trang này tạo.');
  const sheet=n=>sheets.find(sh=>sh.name===n), rows=n=>sheet(n).rows;
  const meta=rows('PhamVi'), val=k=>{
   const found=meta.filter(r=>r[0]===k);
   if(found.length!==1)throw Error('Excel thiếu hoặc trùng mục '+k+'.');
   return s(found[0][1]);
  };
  if(val('Định dạng')!=='SKILL_01GTGT_LEDGER_V1')throw Error('Không nhận diện được định dạng bảng kê 01/GTGT.');
  const indicator=sheet('ChiTieu');
  for(let i=1;i<indicator.rows.length;i++)requireVnd(indicator,2,i);
  const fields=rows('ChiTieu').slice(1), byCode=new Map(fields.map(r=>[s(r[0]),s(r[2])]));
  if(fields.length!==V.order.length||byCode.size!==V.order.length||!V.order.every(k=>byCode.has(k)))throw Error('Bảng chỉ tiêu đã thiếu, bị lặp hoặc đổi mã.');
  const {x}=review([{sheets:[sheet('Mua vào')],side:'Mua'},{sheets:[sheet('Bán ra')],side:'Bán'}],{
   version:val('Mẫu đối chiếu'),period:val('Kỳ'),taxpayer:val('MST'),opening:byCode.get('22'),deductible:byCode.get('25'),scope:true
  },true);
  if(!x.complete)throw Error('Excel có ngoại lệ: '+x.errors[0].ref+' · '+x.errors[0].reason);
  for(const k of V.order)if(s(x.summary[k])!==byCode.get(k))throw Error('Chỉ tiêu ['+k+'] không khớp bảng kê. Sửa nguồn và tạo lại Excel trước khi chuyển.');
  return {name:'01GTGT_'+x.version+'_'+x.period+'_XML_NOI_BO.xml',xml:V.xml(x)};
 }
 return {review,convert};
})();
if(typeof module!=='undefined')module.exports=VatLedger;

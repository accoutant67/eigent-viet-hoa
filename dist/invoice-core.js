'use strict';
const InvoiceCore=(()=>{
 const fields=['ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong'];
 const clean=v=>String(v??'').trim();
 const date=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 function period(p){
  p=clean(p).toUpperCase();const m=/^(20\d{2})-(0[1-9]|1[0-2]|Q[1-4])$/.exec(p);
  if(!m)throw Error('Nhập kỳ theo YYYY-MM hoặc YYYY-Q1…Q4.');
  return d=>date(d)&&d.slice(0,4)===m[1]&&(m[2][0]==='Q'?Math.ceil(Number(d.slice(5,7))/3)===Number(m[2][1]):d.slice(5,7)===m[2]);
 }
 function money(s){
  s=clean(s);const m=/^(\d{1,16})(?:\.(\d{1,2}))?$/.exec(s);
  if(!m)return null;return BigInt(m[1])*100n+BigInt((m[2]||'').padEnd(2,'0'));
 }
 function tabular(rows,source){
  const top=rows.findIndex(a=>fields.every(f=>a.some(x=>clean(x).toLowerCase()===f)));
  if(top<0)throw Error('Không tìm thấy tiêu đề Excel theo mẫu.');
  const heads=rows[top].map(x=>clean(x).toLowerCase());
  if(fields.some(f=>heads.filter(x=>x===f).length!==1))throw Error('Excel có tiêu đề bị trùng.');
  const optional=['mst_mua','tien_te'];
  for(const f of optional)if(heads.filter(x=>x===f).length>1)throw Error('Excel có tiêu đề '+f+' bị trùng.');
  const map=[...fields,...optional.filter(f=>heads.includes(f))].map(f=>[f,heads.indexOf(f)]);
  // Do not confuse ordinary multi-cell report metadata with a transaction.
  // Only claim a detectable pre-header invoice when fields line up with the
  // discovered schema. Unaligned or partially typed preambles are not classified.
  const field=Object.fromEntries(map);
  const invoiceLike=r=>{
   const hasNumber=/^\d{1,20}$/.test(clean(r[field.so]));
   if(!hasNumber)return false;
   const amountCount=['tien_hang','tien_thue','tong'].filter(k=>money(r[field[k]])!==null).length;
   const validSeller=/^\d{10}(?:-?\d{3})?$/.test(clean(r[field.mst_ban]));
   return (date(clean(r[field.ngay]))&&amountCount>=1)||(validSeller&&amountCount>=2);
  };
  const pre=rows.slice(0,top).findIndex(invoiceLike);
  if(pre>=0)throw Error('Dòng Excel '+(pre+1)+' có dữ liệu giống hóa đơn trước tiêu đề. Kiểm tra lại cấu trúc tệp; không bỏ qua dòng nguồn.');

  const out=[];
  for(let n=top+1;n<rows.length;n++){
   const r=rows[n];if(!r.some(x=>clean(x)))continue;
   if(r.length>heads.length&&r.slice(heads.length).some(x=>clean(x)))throw Error('Số cột không khớp ở dòng '+(n+1)+'.');
   const unheaded=r.findIndex((v,i)=>clean(v)&&!heads[i]);
   if(unheaded>=0){
    let col='';
    for(let c=unheaded+1;c;c=Math.floor((c-1)/26))col=String.fromCharCode(65+(c-1)%26)+col;
    throw Error('Ô Excel '+col+(n+1)+' có dữ liệu nhưng cột không có tiêu đề. Đối chiếu lại tiêu đề của cột theo nguồn; không tự bỏ qua dữ liệu.');
   }
   out.push({source,line:n+1,...Object.fromEntries(map.map(([f,i])=>[f,clean(r[i])]))});
  }
  if(!out.length)throw Error('Excel không có hóa đơn.');
  return out;
 }
 function xml(source,payload,DOM=DOMParser){
  if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(payload))throw Error('Từ chối XML có DTD hoặc khai báo thực thể.');
  const doc=new DOM().parseFromString(payload,'application/xml');
  if(doc.doctype||doc.getElementsByTagNameNS('*','parsererror').length)throw Error('XML không hợp lệ hoặc có DTD.');
  const one=(node,n)=>{const children=Array.from(node?.children??[]).filter(x=>x.localName===n);if(children.length>1)throw Error('Trùng phần tử XML '+n+'.');return children[0];};
  const text=(n,k)=>{
   const leaf=one(n,k);
   // Do not fabricate a plausible scalar by concatenating a nested subtree.
   if(leaf?.children.length)
    throw Error('XML '+n.localName+'/'+k+' cần giá trị trực tiếp, không chứa phần tử con. Đối chiếu tệp XML gốc.');
   return clean(leaf?.textContent);
  };
  const root=doc.documentElement,main=root?.localName==='HDon'?one(root,'DLHDon'):root?.localName==='DLHDon'?root:null;
  const general=one(main,'TTChung'), detail=one(main,'NDHDon'), sell=one(detail,'NBan'), buy=one(detail,'NMua'), totals=one(detail,'TToan');
  if(!general||!detail||!totals)throw Error('Chưa hỗ trợ cấu trúc XML này. Cần HDon/DLHDon với TTChung và NDHDon/TToan.');
  // Preserve declared evidence for review without inferring legal treatment
  // from a missing code, an invoice total, or a zero tax amount.
  const known=new Set(['0%','5%','8%','10%','KCT','KKKNT','KTPVDC','KTGTT']);
  const asEvidence=(n)=>{const raw=text(n,'TSuat');return {code:known.has(raw)?raw:'',declared:raw.slice(0,64)};};
  const details=Array.from(one(detail,'DSHHDVu')?.children??[]).filter(x=>x.localName==='HHDVu');
  const rates=Array.from(one(totals,'THTTLTSuat')?.children??[]).filter(x=>x.localName==='LTSuat');
  if(details.length>1000||rates.length>64)throw Error('Quá nhiều dòng hoặc nhóm thuế suất trong hóa đơn.');
  const lines=details.map(asEvidence);
  const groups=rates.map(n=>({...asEvidence(n),base:text(n,'ThTien').slice(0,40),tax:text(n,'TThue').slice(0,40)}));
  const codes=[...new Set([...groups,...lines].map(x=>x.code).filter(Boolean))].sort();
  const lineCodes=[...new Set(lines.map(x=>x.declared))].sort();
  const evidence={codes,groups,lineCodes:lineCodes.slice(0,64),
    incomplete:!(lines.length||groups.length)||lineCodes.length>64||[...groups,...lines].some(x=>!x.code)};
  return [{source,line:1,vatEvidence:evidence,ngay:text(general,'NLap'),so:text(general,'SHDon'),ky_hieu:text(general,'KHHDon'),mau_so:text(general,'KHMSHDon'),mst_ban:text(sell,'MST'),mst_mua:text(buy,'MST'),tien_hang:text(totals,'TgTCThue'),tien_thue:text(totals,'TgTThue'),tong:text(totals,'TgTTTBSo'),tien_te:text(general,'DVTTe')}];
 }
 const mst=/^\d{10}(?:-?\d{3})?$/;
 function buyer(value){const raw=clean(value);if(raw&&!mst.test(raw))throw Error('MST bên mua phải gồm 10 hoặc 13 chữ số, có thể có dấu gạch ngang trước 3 số cuối.');return raw.replace(/-/g,'');}
 function analyze(rows,p,expectedBuyer){
  const inPeriod=period(p), wanted=buyer(expectedBuyer), seen=new Map();
  const out=rows.map(r=>{
   const flags=[];
   const add=(code,info)=>flags.push({code,info});
   if(r.ngoai_le){add('TEP',r.ngoai_le);return {...r,flags};}
   const day=clean(r.ngay), no=clean(r.so), series=clean(r.ky_hieu).toUpperCase();
   const seller=clean(r.mst_ban), sellerKey=seller.replace(/-/g,''), invoiceKey=no.replace(/^0+(?=\d)/,'');
   if(!date(day))add('NGAY','Thiếu hoặc sai ngày ISO YYYY-MM-DD.');
   else if(!inPeriod(day))add('KY','Ngày hóa đơn nằm ngoài kỳ đã chọn.');
   if(!/^\d{1,20}$/.test(no)||!series||series.length>30||!/^\d{10}(?:-?\d{3})?$/.test(seller))add('DINH_DANH','Soát lại số, ký hiệu hoặc MST người bán.');
   if(wanted){const recipient=clean(r.mst_mua);if(!mst.test(recipient))add('MST_MUA_THIEU','Tệp thiếu hoặc sai định dạng MST bên mua; chưa đối chiếu được.');else if(buyer(recipient)!==wanted)add('MST_MUA_LECH','MST bên mua trên tệp không khớp MST cần đối chiếu.');}
   const currency=clean(r.tien_te).toUpperCase();
   if(currency&&currency!=='VND')add('TIEN_TE',(/^[A-Z]{3}$/.test(currency)?'Đơn vị ghi trên tệp: '+currency+'. ':'')+'Không quy đổi ngoại tệ; soát lại đơn vị và số gốc.');
   const amounts=[r.tien_hang,r.tien_thue,r.tong].map(money);
   if(amounts.includes(null))add('SO_TIEN','Thiếu/sai số; hỗ trợ số không âm, tối đa hai chữ số lẻ, không dùng dấu tách.');
   else if(amounts[0]+amounts[1]!==amounts[2])add('TONG','Tiền hàng và tiền thuế không khớp tổng; có thể cần rà khoản khác.');
   const item={...r,flags};
   // A display conflict in the seller's identity is itself a held row.
   // Do not use that unresolved identity to mark another record as a duplicate.
   if(!flags.some(x=>['DINH_DANH','TEP'].includes(x.code))&&!r.excelIssues?.some(x=>x.code==='KIEU_O_MST_BAN')){
    const key=JSON.stringify([sellerKey,series,invoiceKey]);
    if(!seen.has(key))seen.set(key,[]);
    seen.get(key).push(item);
   }
   return item;
  });
  for(const group of seen.values())if(group.length>1){
   // Separate verified XML model signatures only. A missing or unverified model
   // cannot safely identify an invoice from the rest of the visible key alone.
   const known=new Map(), unsure=[];
   for(const r of group){
    const model=clean(r.mau_so);
    if(!/^[12]$/.test(model)){unsure.push(r);continue;}
    if(!known.has(model))known.set(model,[]);
    known.get(model).push(r);
   }
   const certain=new Set();
   for(const matches of known.values())if(matches.length>1)for(const r of matches){
    certain.add(r);
    r.flags.push({code:'TRUNG',info:'Cùng MST người bán, mẫu số, ký hiệu và số hóa đơn trong lần đối chiếu.'});
   }
   if(unsure.length)for(const r of group)if(!certain.has(r))
    r.flags.push({code:'TRUNG',info:'Có thể trùng: cùng MST bên bán, ký hiệu và số hóa đơn nhưng còn dòng chưa xác minh mẫu số. So lại XML gốc; không tự gộp hoặc bỏ dòng.'});
  }
  return out;
 }
 function exportRows(rows){
  return [['tep_nguon','dong','ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong','ket_qua','ma_co','ghi_chu','mst_mua','mau_so'],...rows.map(r=>[r.source,r.line,r.ngay,r.so,r.ky_hieu,r.mst_ban,r.tien_hang,r.tien_thue,r.tong,r.flags.length?'CAN_RA':'KHONG_PHAT_HIEN_SAI_LECH_CO_BAN',r.flags.map(x=>x.code).join('; '),r.flags.map(x=>x.info).join(' '),r.mst_mua,r.mau_so])];
 }
 function exportRowsWithEvidence(rows){
  return [['tep_nguon','dong','ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong','ket_qua','ma_co','ghi_chu','mst_mua','mau_so','tien_te','thue_suat_xml','bang_nhom_thue_xml','ma_xml_can_xac_minh','ma_thue_suat_dong_goc'],...rows.map(r=>[r.source,r.line,r.ngay,r.so,r.ky_hieu,r.mst_ban,r.tien_hang,r.tien_thue,r.tong,r.flags.length?'CAN_RA':'KHONG_PHAT_HIEN_SAI_LECH_CO_BAN',r.flags.map(x=>x.code).join('; '),r.flags.map(x=>x.info).join(' '),r.mst_mua,r.mau_so,r.tien_te,r.vatEvidence?.codes.join('; ')??'',
   r.vatEvidence?.groups.length?JSON.stringify(r.vatEvidence.groups):'',
   r.vatEvidence?(r.vatEvidence.incomplete?'CAN_XAC_MINH':'CO_MA_GOC_CHUA_THAM_DINH'):'KHONG_CO_DU_LIEU_XML',
   r.vatEvidence?.lineCodes.length?JSON.stringify(r.vatEvidence.lineCodes):''])];
 }
 const sample=[
  {source:'gia-lap.xlsx',line:2,ngay:'2026-07-01',so:'0001',ky_hieu:'TESTA',mst_ban:'0000000001',tien_hang:'1000000',tien_thue:'80000',tong:'1080000'},
  {source:'gia-lap.xlsx',line:3,ngay:'2026-07-02',so:'0002',ky_hieu:'TESTA',mst_ban:'0000000001',tien_hang:'500000',tien_thue:'40000',tong:'540000'},
  {source:'gia-lap.xlsx',line:4,ngay:'2026-07-02',so:'2',ky_hieu:'testa',mst_ban:'0000000001',tien_hang:'500000',tien_thue:'40000',tong:'540000'},
  {source:'gia-lap.xlsx',line:5,ngay:'2026-06-30',so:'0003',ky_hieu:'TESTA',mst_ban:'0000000001',tien_hang:'500000',tien_thue:'40000',tong:'530000'}
 ];
 return {fields,period,buyer,money,tabular,xml,analyze,exportRows,exportRowsWithEvidence,sample};
})();
if(typeof module!=='undefined')module.exports=InvoiceCore;

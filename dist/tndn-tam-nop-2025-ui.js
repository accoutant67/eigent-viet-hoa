'use strict';
(()=>{
 const $=id=>document.getElementById(id), W=XlsxWorkflow;
 const assessmentCols=['don_vi','nghia_vu','nam','ma_nguon','thue_quyet_toan'];
 const receiptsCols=['don_vi','nghia_vu','nam','ma_nguon','chot_den','ma_giao_dich','trang_thai','ngay_hieu_luc','so_tien','ma_chung_tu'];
 const amounts=new Set(['so_tien','thue_quyet_toan','nam']);
 const reviewIds=['assessment','receipts','asof'];
 let version=0,last=null;
 const status=s=>{$('status').textContent=s;};
 const safeReset=()=>{version++;last=null;$('formats').hidden=true;$('data').replaceChildren();status('');};
 for(const id of reviewIds)$(id).addEventListener('change',()=>{$('confirmed').checked=false;safeReset();});
 $('confirmed').addEventListener('change',safeReset);
 const templates=[
  ['model-assessment','KHUNG_NGUON_QUYET_TOAN_2025.xlsx','QuyetToan',[assessmentCols]],
  ['model-receipts','KHUNG_NGUON_CHUNG_TU_2025.xlsx','ChungTu',[receiptsCols]],
  ['model-empty','KHUNG_XAC_NHAN_KHONG_PHAT_SINH_2025.xlsx','ChungTu',
    [receiptsCols,[null,null,null,null,null,null,'none',null,null,null]]]
 ];
 for(const [id,name,sheet,rows] of templates)$(id).onclick=()=>{
  try{TndnFrame.prepay(name,{[sheet]:rows},{blank:true});}
  catch(e){status(e.message);}
 };
 async function strictRead(file,columns,maxRows){
  let raw, name;
  const reader={zipReader:VatInput.zipReader,async getSheets(input){
   raw=await input.arrayBuffer();
   const result=await VatInput.getSheets(input);name=result[0]?.name;
   // A styled input frame includes empty rows; keep the physical numbering
   // of all rows with data but don't treat its trailing grid as part of the source.
   for(const sheet of result){
    while(sheet.rows.length&&!sheet.rows.at(-1).some(v=>String(v??'').trim()))sheet.rows.pop();
   }
   return result;
  }};
  const rows=await W.read(file,{columns,maxRows,reader});
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellStyles:true,cellHTML:false,cellText:false,cellFormula:false});
  const sheet=book.Sheets[name];
  if(!sheet||book.SheetNames.length!==1||!rows.length)throw Error('Cần đúng một sheet và dữ liệu nguồn, không dùng bảng trống.');
  const headerRow=XLSX.utils.decode_range(sheet['!ref']).s.r;
  // Hidden evidence is neither approved for inclusion nor safe to drop.
  // Hold the whole review until the user can confirm the visible source.
  const hiddenRows=sheet['!rows']??[];
  const concealed=[headerRow+1,...rows.map(row=>row.line)].find(line=>hiddenRows[line-1]?.hidden===true);
  if(concealed!==undefined)throw Error(name+'!'+concealed+': tiêu đề hoặc dòng có dữ liệu đang bị ẩn. Hiện đầy đủ các dòng rồi xác nhận lại nguồn; chưa cộng và chưa xuất kết quả.');
  const names=new Map();
  for(let c=0;c<columns.length;c++)names.set(String(sheet[XLSX.utils.encode_cell({r:headerRow,c})]?.v??'').trim().toLowerCase(),c);
  if(names.size!==columns.length||columns.some(k=>!names.has(k)))throw Error('Đặt tiêu đề ở cột đầu và giữ đúng các cột của mẫu.');
  if(book.Workbook?.Sheets?.[0]?.Hidden)
   throw Error('Sheet '+name+' đang ẩn. Hiện sheet và xác minh lại nguồn; chưa cộng và chưa xuất kết quả.');
  for(let col=0;col<columns.length;col++){
   if(sheet['!cols']?.[col]?.hidden!==true)continue;
   const address=XLSX.utils.encode_cell({r:headerRow,c:col}),label=sheet[address].v;
   throw Error(name+'!'+address+' ('+label+'): cột bắt buộc đang ẩn. Hiện đầy đủ cột rồi xác minh lại nguồn; chưa cộng và chưa xuất kết quả.');
  }
  for(const row of rows){
   for(const k of columns){
    if(row[k]==='')continue;
    const address=XLSX.utils.encode_cell({r:row.line-1,c:names.get(k)}), z=sheet[address];
    const rawMatches=typeof z?.v==='string'?z.v.trim()===row[k]:String(z?.v)===row[k];
    const literalText=z?.t==='s'&&typeof z.v==='string';
    const plainInteger=amounts.has(k)&&z?.t==='n'&&Number.isSafeInteger(z.v)&&Math.abs(z.v)<=999999999999999&&(!z.z||z.z==='General'||z.z==='0'||z.z==='#,##0');
    if(!rawMatches||(!literalText&&!plainInteger))throw Error('Ô '+address+' cột '+k+': giữ mã/ngày dạng Văn bản và số VND nguyên không kèm định dạng khác đơn vị.');
   }
  }
  return rows;
 }
 function build(source,paid,asOf){
  if(source.length!==1)throw Error('Nguồn quyết toán cần đúng một dòng.');
  const v=source[0], first=paid[0];
  if(v.nam!=='2025'||paid.some(r=>r.nam!==v.nam||r.don_vi!==v.don_vi||r.nghia_vu!==v.nghia_vu||
           r.ma_nguon!==first.ma_nguon||r.chot_den!==asOf))
   throw Error('Hai nguồn phải cùng đơn vị, nghĩa vụ, năm 2025 và ngày chốt đã chọn.');
  const blank=first.trang_thai==='none';
  if(blank&&(paid.length!==1||['ma_giao_dich','ngay_hieu_luc','so_tien','ma_chung_tu'].some(k=>first[k])))
   throw Error('Dòng không phát sinh phải đứng riêng và không có thông tin giao dịch.');
  const shared={approved:true,entityRef:v.don_vi,obligationRef:v.nghia_vu,taxYear:2025,start:'2025-01-01',end:'2025-12-31',currency:'VND'};
  const data=Tndn2025PrepayCheck.verify({profile:{...shared,asOf,standardDueDateConfirmed:true},
    assessment:{...shared,ref:v.ma_nguon,finalTax:v.thue_quyet_toan},
    treasury:{...shared,ref:first.ma_nguon,asOf,complete:true,rows:blank?[]:paid.map(r=>({id:r.ma_giao_dich,
     taxYear:2025,obligationRef:r.nghia_vu,status:r.trang_thai,effectiveDate:r.ngay_hieu_luc||null,
     amount:r.so_tien,paymentEvidenceRef:r.ma_chung_tu}))}});
  if(!data.ok){
    const e=data.errors[0];const row=paid.find(v=>v.ma_giao_dich===e.ref);
    const messages={SCOPE:'Ngày chốt phải từ 30/01/2026.',EVIDENCE:'Thiếu hoặc trùng mã nguồn; kiểm tra số thuế quyết toán.',PAYMENT:'Mã, trạng thái hoặc số tiền giao dịch không hợp lệ hoặc bị trùng.',PAYMENT_DATE:'Kiểm chứng từ: ngày hiệu lực không khớp ngày chốt hoặc thiếu bằng chứng.',DUPLICATE_EVIDENCE:'Chứng từ nộp đã được ghi ở dòng khác; không cộng hai lần.'};
    throw Error((row?'Chứng từ, dòng '+row.line+': ':'')+(messages[e.code]??'Không đủ căn cứ đối chiếu.'));
  }
  return {data,assessmentRef:v.ma_nguon,receiptRef:first.ma_nguon,asOf};
 }
 function values(r){
  const d=r.data;
  return [['Hạn tạm nộp quý IV',d.cutoff],['Thuế theo quyết toán',d.finalTax],['Ngưỡng tạm nộp 80%',d.threshold],
  ['Đã nộp có hiệu lực tại hạn',d.timely],['Nộp sau hạn đến ngày chốt',d.after],['Thiếu so với ngưỡng tại hạn',d.cutoffShortfall],
  ['Thuế gốc còn phải nộp đến ngày chốt',d.annualRemaining],['Tạm nộp vượt số quyết toán',d.annualCredit],
  ['Số dòng đang chờ',d.pending],['Số dòng bị từ chối',d.rejected]];
 }
 const vn=new Intl.NumberFormat('vi-VN');
 $('calculate').onclick=async()=>{
  safeReset();const token=version;
  if(!$('confirmed').checked){status('Cần xác nhận phạm vi và hai nguồn trước.');return;}
  const asOf=$('asof').value;
  status('Đang kiểm hai tệp Excel…');
  try{
   const [a,b]=await Promise.all([strictRead($('assessment').files[0],assessmentCols,4),strictRead($('receipts').files[0],receiptsCols,10000)]);
   if(version!==token)return;
   last=build(a,b,asOf);
   for(const [name,n] of values(last)){
    const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=name;
    dd.textContent=typeof n==='bigint'?vn.format(n)+' ₫':String(n);$('data').append(dt,dd);
   }
   $('formats').hidden=false;status('Đã đối chiếu nội bộ. Không thay hồ sơ quyết toán hoặc chứng từ gốc.');
  }catch(e){if(version===token){last=null;status(e.message);}}
 };
 $('save').onclick=()=>{
  if(!last||$('formats').hidden)return;
  try{TndnFrame.prepay('TNDN-2025-tam-nop-doi-chieu-KHONG-NOP.xlsx',{'Doi chieu':[['Chỉ tiêu','Giá trị'],...values(last)],'Pham vi':[['Nội dung','Phạm vi'],
   ['Không dùng nộp','Chỉ soát xét FY2025, VND, không tính tiền chậm nộp.'],['Mã nguồn quyết toán',last.assessmentRef],['Mã nguồn chứng từ',last.receiptRef],['Chốt đến',last.asOf]
  ]});}catch(e){status(e.message);}
 };
})();

'use strict';
(()=>{
 const $=id=>document.getElementById('payroll-'+id), P=PayrollReconcile, X=XlsxWorkflow;
 const keys=['employeeId','period',...P.money];
 const heads=['ma_nv','ky_luong','luong_co_ban','phu_cap','bao_hiem','thue_khau_tru','khau_tru_khac','thuc_nhan_khai_bao'];
 const amounts=[...P.money,'gross','deductions','computedNet','difference'];
 const demoPeriod='2026-11', demoRows=[
  ['001',demoPeriod,'10000000','350000','950000','125000','5000','9270000'],
  ['002',demoPeriod,'8000000','0','800000','0','10000','7191000'],
  ['003',demoPeriod,'7500000','','750000','0','0','6750000']];
 const sheet='BangLuong';
 const fmt=new Intl.NumberFormat('vi-VN');
 const vnd=x=>fmt.format(BigInt(x))+' ₫';
 let revision=0,result=null,demo=false,file=null;
 const clear=()=>{revision++;result=null;$('status').textContent='Chưa đối chiếu.';$('result').replaceChildren();$('save').disabled=true;$('run').disabled=false;};
 function newFile(files){
  demo=false;file=files?.length===1?files[0]:null;$('confirm').checked=false;
  $('file-status').textContent=file?'Đã chọn một tệp.':files?.length>1?'Chỉ chọn một tệp Excel .xlsx.':'Chưa chọn tệp.';
  clear();
 }
 $('file').onchange=()=>newFile($('file').files);
 function scopeChanged(){
  if(demo&&$('period').value!==demoPeriod){
   demo=false;$('file-status').textContent='Chưa chọn tệp.';
  }
  $('confirm').checked=false;clear();
 }
 $('period').oninput=scopeChanged;$('period').onchange=scopeChanged;$('confirm').onchange=clear;
 $('drop').ondragover=e=>e.preventDefault();
 $('drop').ondrop=e=>{e.preventDefault();$('file').value='';newFile(e.dataTransfer.files);};
 async function readSource(file){
  // The common XLSX reader deliberately returns strings, so it otherwise
  // loses the evidence that an Excel employee code was stored as a number.
  // Reopen this already-validated in-memory file for native identifier types and amount formats.
  let raw,source;
  const reader={
   zipReader:VatInput.zipReader,
   async getSheets(trustedFile){
    raw=await trustedFile.arrayBuffer();
    source=await VatInput.getSheets(trustedFile,{withVisibility:true});
    return source;
   }
  };
  const entries=await X.read(file,{columns:heads,maxRows:10000,reader});
  const model=source[0],top=model.rows.findIndex(row=>row.some(value=>String(value??'').trim()));
  const header=model.rows[top];
  const normalized=header.map(value=>String(value??'').trim().toLowerCase());
  const idCol=normalized.indexOf('ma_nv');
  const amountCols=heads.slice(2).map(name=>[name,normalized.indexOf(name)]);
  const native=XLSX.read(raw,{type:'array',raw:true,cellFormula:false,cellHTML:false,cellText:false,cellNF:true,cellStyles:true});
  const nativeSheet=native.Sheets[model.name];
  if(!nativeSheet||native.SheetNames.length!==1||idCol<0||amountCols.some(([,col])=>col<0))throw Error('Không đối chiếu được kiểu ô của cột mã nhân viên.');
  // A hidden, populated row may be outside the workbook's visible payroll scope.
  // Never silently sum or drop it; make the user confirm the set in the source.
  const hidden=model.rows.findIndex((r,i)=>nativeSheet['!rows']?.[i]?.hidden===true&&r.some(v=>String(v??'').trim()));
  if(hidden>=0)throw Error(model.name+' · dòng Excel '+(hidden+1)+': có dữ liệu ở dòng đang ẩn. Hiện lại dòng hoặc lưu riêng phần lương cần đối chiếu rồi tải lại.');
  // Check declared visibility spans against the actual (possibly reordered) header.
  const hiddenField=heads.map(k=>[k,normalized.indexOf(k)]).find(([,col])=>
   model.hiddenCols.some(([first,last])=>first<=col+1&&col+1<=last));
  if(hiddenField){
   const [field,col]=hiddenField,addr=XLSX.utils.encode_cell({r:top,c:col});
   throw Error(model.name+'!'+addr+': cột '+field+' đang ẩn. Hiện cột để xác minh số liệu và phạm vi lương trước khi tải lại; không tự bỏ thành phần.');
  }
  for(const row of entries){
   const refAt=col=>XLSX.utils.encode_cell({r:row.line-1,c:col});
   const idCell=nativeSheet[refAt(idCol)];
   // Reject ambiguous visually identical codes; never strip or merge them.
   // Check native text before trimming (including a BOM pasted into a cell).
   if(idCell?.t==='s'&&typeof idCell.v==='string'&&/[\p{Cc}\p{Cf}]/u.test(idCell.v))
    throw Error('Mã nhân viên tại ô '+refAt(idCol)+' có ký tự điều khiển hoặc không nhìn thấy. Đối chiếu mã nhân viên gốc rồi nhập lại dạng Văn bản; không tự gộp dòng.');

   if(row.ma_nv&&(idCell?.t!=='s'||typeof idCell.v!=='string'||idCell.v.trim()!==row.ma_nv))
    throw Error('Mã nhân viên ở dòng Excel '+row.line+' không lưu dạng Văn bản. Đối chiếu mã gốc (kể cả số 0 đầu), rồi nhập lại dạng Văn bản; không chỉ đổi định dạng ô.');
   for(const [name,col] of amountCols){
    if(!row[name])continue;
    const ref=refAt(col),cell=nativeSheet[ref];
    // In Excel a date/time can be a numeric serial, not a currency value.
    if(cell?.t==='d'||(cell?.t==='n'&&typeof cell.z==='string'&&XLSX.SSF.is_date(cell.z)))
     throw Error('Ô '+ref+' ('+name+') đang là ngày/giờ. Đối chiếu bảng lương gốc và nhập lại số tiền VND; không chỉ đổi định dạng ô.');
    // Locale-only and explicit VND Excel tags are not foreign currency.
    const style=cell?.t==='n'&&typeof cell.z==='string'?cell.z.normalize('NFKC'):'';
    const units=style.replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu,'');
    // Neither a grouping comma (#,##0) nor a quoted/escaped glyph is an operator.
    const operators=units.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/gu,' ');
    if(/%|‰|‱/.test(units))
     throw Error('Ô '+ref+' ('+name+') có định dạng phần trăm. Đối chiếu bảng lương gốc và nhập số tiền VND đã xác minh; không lấy tỷ lệ làm tiền.');
    // A unit may be a literal label rather than an Excel scaling operator, e.g. 0" nghìn đồng".
    // Compare complete words (including accented forms), not substrings of VND or other labels.
    const displayedUnits=units.replace(/\[[^\]]*\]|_.|\*./gu,' ').replace(/["\\]/gu,'').normalize('NFC');
    if(/[0#?],+(?![0#?,])/.test(operators)||
       /(?:^|[^\p{L}])(?:nghìn|ngàn|triệu|tỷ|tỉ|nghin|ngan|trieu|thousand|million|billion)s?(?=$|[^\p{L}])/iu.test(displayedUnits))
     throw Error('Ô '+ref+' ('+name+') có định dạng hiển thị theo nghìn/triệu/tỷ. Đối chiếu số VND nguyên từ bảng lương gốc; không tự nhân hoặc chia.');
    if([...units.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
       /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(units))
     throw Error('Ô '+ref+' ('+name+') có định dạng ngoại tệ. Đối chiếu bảng lương gốc và nhập số tiền VND đã xác minh; hệ thống không tự quy đổi hoặc đổi đơn vị.');
    // A visible row and column can still contain an invisible numeric amount (e.g. ";;;").
    // Preserve ordinary zero-as-dash formats, but don't count a hidden nonzero amount.
    if(style&&cell.v!==0){
     let display;
     try{display=XLSX.SSF.format(cell.z,cell.v);}
     catch{/* Existing checks still decide formats SSF cannot interpret. */}
     if(typeof display==='string'&&!display.replace(/[\s\p{Cc}\p{Cf}]/gu,''))
      throw Error('Ô '+ref+' ('+name+') có số tiền đang bị định dạng che. Hiện số tiền và kiểm tra lại bảng lương gốc trước khi đối chiếu.');
    }
   }
  }
  return entries;
 }
 function parse(entries,period){
  const rowMap=entries.map(x=>x.line);
  const rows=entries.map(x=>Object.fromEntries(keys.map((field,i)=>[field,x[heads[i]]])));
  return {data:P.reconcile(rows,{period}),rowMap};
 }
 const issues=(row,map)=>row.issues.map(issue=>issue.replace(/(đối chiếu các dòng )([\d, ]+)/,
  (_,label,rows)=>label+rows.split(',').map(i=>map[Number(i)-1]).join(', '))).join(' ');
 function render(x,map){
  const status=x.period+' · '+x.counts.matched+' khớp · '+x.counts.mismatch+' lệch · '+x.counts.invalid+' không tính.';
  $('status').textContent=(demo?'Giả lập · ':'')+status;
  const p=document.createElement('p');
  p.textContent=x.totals?((x.scope==='partial'?'Tổng chỉ gồm dòng có thể tính: ':'')+'Thực nhận tính lại '+vnd(x.totals.computedNet)+' · Khai báo '+vnd(x.totals.declaredNet)+' · Chênh '+vnd(x.totals.difference)):'Không có dòng đủ dữ liệu để tính tổng.';
  $('result').append(p);
  const problems=[...x.rows.filter(r=>r.status==='mismatch').map(r=>[r.rowNumber,'Thực nhận khai báo trừ tính lại: '+vnd(r.difference)]),...x.invalid.map(r=>[r.rowNumber,issues(r,map)])].sort((a,b)=>a[0]-b[0]);
  if(problems.length){
   const ul=document.createElement('ul');
   for(const [line,issue] of problems.slice(0,20)){
    const li=document.createElement('li');li.textContent='Dòng Excel '+map[line-1]+': '+issue;ul.append(li);
   }
   $('result').append(ul);
   if(problems.length>20){
    const extra=document.createElement('p');extra.textContent='Chỉ hiện 20 ngoại lệ đầu; xem toàn bộ trong báo cáo.';$('result').append(extra);
   }
  }
  $('save').disabled=false;
 }
 async function run(){
  clear();const token=revision,period=$('period').value,isDemo=demo;
  if(!$('confirm').checked){$('status').textContent='Hãy xác nhận các số liệu trước khi đối chiếu.';return;}
  $('run').disabled=true;$('status').textContent='Đang đọc và đối chiếu…';
  try{
   let entries;
   if(isDemo)entries=demoRows.map((row,i)=>Object.fromEntries([['line',i+2],...heads.map((h,j)=>[h,row[j]])]));
   else{
    if(!file||!/\.xlsx$/i.test(file.name)||!file.size||file.size>5*1024*1024)throw Error('Chọn đúng một tệp Excel .xlsx, tối đa 5 MB.');
    entries=await readSource(file);
   }
   const local=parse(entries,period);
   if(token!==revision)return;
   result={...local,isDemo};render(local.data,local.rowMap);
  }catch(e){if(token===revision)$('status').textContent=e.message;}
  finally{if(token===revision)$('run').disabled=false;}
 }
 $('run').onclick=run;
 $('demo').onclick=()=>{file=null;demo=true;$('file').value='';$('file-status').textContent='Đang dùng bảng lương giả lập.';$('period').value=demoPeriod;$('confirm').checked=true;return run();};
 $('sample').onclick=()=>PayrollFrame.blank('Mau-bang-luong-trong.xlsx',sheet,heads);
 const reportHead=['dong_excel','ma_nv','ky_luong','trang_thai',...heads.slice(2),'tong_thu_nhap','tong_khau_tru','thuc_nhan_tinh_lai','chenh_khai_bao_tru_tinh_lai','ly_do'];
 // Excel preserves numeric cells up to 15 significant digits; keep larger exact values as text.
 const exactCell=value=>/^-?\d{1,15}$/.test(value)?Number(value):value;
 $('save').onclick=()=>{
  if(!result||!$('confirm').checked)return;
  const {data:x,rowMap,isDemo}=result;
  const audited=[...x.rows.map(r=>[r.rowNumber,r.employeeId,r.period,r.status==='matched'?'Khớp':'Lệch',...amounts.map(k=>exactCell(r[k])),'']),
   ...x.invalid.map(r=>[r.rowNumber,r.employeeId,r.period,'Không tính',...amounts.map(()=>''),issues(r,rowMap)])].sort((a,b)=>a[0]-b[0]);
  for(const line of audited)line[0]=rowMap[line[0]-1];
  if(x.totals)audited.push(['','',x.period,x.scope==='partial'?'Tổng các dòng tính được':'Tổng',...amounts.map(k=>exactCell(x.totals[k])),'']);
  PayrollFrame.save((isDemo?'gia_lap_':'')+'doi_chieu_luong_'+x.period+'.xlsx',{
   DoiChieu:[reportHead,...audited],
   GhiChu:[['Kỳ','Phạm vi','Diễn giải'],[x.period,x.scope==='partial'?'Chỉ gồm dòng tính được':'Tất cả dòng tính được',
    'Chênh = thực nhận khai báo trừ thực nhận tính lại. Số vượt 15 chữ số lưu dạng văn bản để giữ chính xác.']]
  });
 };
})();

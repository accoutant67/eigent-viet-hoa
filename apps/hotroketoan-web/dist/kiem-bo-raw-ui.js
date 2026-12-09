'use strict';
(()=>{
 const $=id=>document.getElementById('raw-'+id), r=RawBundle, result=$('result'),status=$('status'),run=$('run'),save=$('save'),confirmed=$('confirm');
 const labels=['b01','nkc','evidence'],fmt=new Intl.NumberFormat('vi-VN');let epoch=0,current=null;
 const mk=(t,x)=>{const n=document.createElement(t);n.textContent=x;return n;};
 const pretty=x=>typeof x==='bigint'?fmt.format(x):x??'';
 function clear(){epoch++;current=null;save.disabled=true;run.disabled=false;result.replaceChildren();status.textContent='Chưa kiểm.';}
 labels.forEach(n=>$(n).addEventListener('change',()=>{confirmed.checked=false;$('class-full').checked=false;$('b02-ledger').checked=false;$('with-331').checked=false;$('with-131').checked=false;$('with-353').checked=false;clear();}));
 confirmed.addEventListener('change',clear);
 $('with-331').addEventListener('change',clear);
 $('with-131').addEventListener('change',clear);
 $('with-353').addEventListener('change',clear);
 $('with-b02').addEventListener('change',()=>{$('b02-ledger').checked=false;clear();});
 $('b02-ledger').addEventListener('change',clear);
 $('with-b03').addEventListener('change',()=>{$('with-class').checked=false;$('class-full').checked=false;clear();});
 $('with-class').addEventListener('change',()=>{$('class-full').checked=false;clear();});
 $('class-full').addEventListener('change',clear);
 async function loaded(file){
  if(!file||!/\.xlsx$/i.test(file.name)||!file.size||file.size>5*1024*1024)
    throw Error('Mỗi nguồn cần một Excel .xlsx, không rỗng, tối đa 5 MiB.');
  const bytes=await file.arrayBuffer();if(bytes.byteLength!==file.size)throw Error('Kích thước Excel không khớp.');
  const asFile={name:file.name,size:bytes.byteLength,arrayBuffer:async()=>bytes};
  const z=await VatInput.zipReader(asFile);
  if(z.entries.some(p=>/vbaProject|macrosheet|externalLinks|connections\.xml|^_xmlsignatures|^xl\/embeddings\//i.test(p)))
   throw Error('Không đọc tệp ký, có macro, dữ liệu ngoài hoặc tệp nhúng.');
  const tables=await VatInput.getSheets(asFile);
  const native=XLSX.read(bytes,{type:'array',raw:true,cellNF:true,cellHTML:false,cellFormula:true,cellText:true});
  return {tables,native};
 }
 async function bankRead(file){
  const data=await loaded(file), found=r.evidence(data.tables);
  for(const sh of data.tables){
   const t=data.native.Sheets[sh.name], cols=r.columns(sh.name);
   if([r.b02Sheet,r.fxSheet,r.supplierSheet,r.customerSheet,r.fundSheet].includes(sh.name)&&data.native.Workbook?.Sheets?.[data.native.SheetNames.indexOf(sh.name)]?.Hidden)throw Error(sh.name+': sheet căn cứ phải hiển thị.');
   if(!t)throw Error('Không kiểm được kiểu dữ liệu của sheet '+sh.name+'.');
   for(let i=1;i<sh.rows.length;i++){
    const row=sh.rows[i];
    if(!row.some(x=>String(x??'').trim()))continue;
    for(const [j,k] of cols.entries()){
     const addr=XLSX.utils.encode_cell({r:i,c:j}),cell=t[addr],v=String(row[j]??'').trim();
     const loc=sh.name+'!'+addr;
     if([r.supplierSheet,r.customerSheet].includes(sh.name)&&(cell?.f||cell?.F))throw Error(loc+': không dùng công thức trong căn cứ TK '+(sh.name===r.customerSheet?'131':'331')+'.');
     if(r.supplierMoney.includes(k)||sh.name==='SoDu'||k==='so_tien'||k==='dong_nhat_ky'||k==='so_vnd'){
      const style=cell?.z??'General';
      if(cell?.t!=='n'||!Number.isSafeInteger(cell.v)||String(cell.v)!==v||!(/^(?:General|[#0, ]+(?:\.0+)?)$/i.test(style))||XLSX.SSF.is_date(style))
       throw Error(loc+': cần số nguyên đúng dạng, không dùng ô ngày, ngoại tệ hay số hiển thị đã làm tròn.');
     }else if(cell?.t!=='s'||typeof cell.v!=='string'||cell.v.trim()!==v)
       throw Error(loc+': lưu mã và ngày ISO thuộc loại Văn bản, không chỉ đổi cách hiển thị.');
    }
   }
  }
  return {...found,name:file.name};
 }
 async function journalRead(file){
  const {tables,native}=await loaded(file);
  if(tables.length!==1||native.SheetNames.length!==1)throw Error('S03a: cần đúng một worksheet hoàn chỉnh trong phạm vi.');
  const sh=tables[0],t=native.Sheets[sh.name],at=JournalS03a.locate(sh.rows);
  if(at<3||!t)throw Error('Không nhận ra khung S03a-DNN đã kiểm.');
  const pre=sh.rows.slice(0,at-2).flat().map(v=>String(v??'').normalize('NFC').trim());
  const units=pre.map(v=>/^đơn vị\s*:\s*(.+)$/iu.exec(v)?.[1]).filter(Boolean);
  const years=pre.map(v=>/^năm(?:\s*[:.]\s*|\s+)(20\d\d)$/iu.exec(v)?.[1]).filter(Boolean);
  if(units.length!==1||years.length!==1)throw Error('S03a cần một tên đơn vị và một năm tại đầu sổ, không suy từ số liệu.');
  const j=JournalS03a.read(sh.rows,{book:native,sheet:t,sheetName:sh.name,filename:file.name,X:XLSX,anchor:at});
  return {...j,entity:units[0],year:years[0],name:file.name,sheet:sh.name};
 }
 const supplierCols=['Dòng nguồn','Mã nhà cung cấp','Dư Nợ đầu năm','Dư Có đầu năm','Dư Nợ cuối năm','Dư Có cuối năm','Mã tra nguồn','Mã người rà'];
 const sums=['Trạng thái','Phép kiểm','Số quan sát','Số đối chiếu','Chênh lệch','Nguồn'];
 const movement=['Trạng thái','Mã sao kê','Lý do','Sheet/dòng sao kê','Ngày sao kê','Chiều sao kê','Tiền sao kê','Sheet/dòng Nhật ký','Số chứng từ','Ngày ghi sổ','Chiều sổ','Tiền trong sổ','Dòng ghép'];
 const sumRow=x=>[x.ok?'Khớp':'Cần rà',x.name,x.observed,x.expected,x.delta,x.source];
 const fxRows=x=>[['Năm nay',x.current],['Năm trước',x.prior]].map(([when,q])=>[
  q.state==='match'?'Khớp theo căn cứ đã rà':q.state==='difference'?'Cần rà':'Chưa đối chứng',
  when+' · [61] đánh giá lại tỷ giá',q.observed,q.expected,q.delta,q.source]);
 const b01Row=x=>sumRow({...x,name:x.period+' · '+x.name,source:x.source.join(' | ')});
 const classCols=['Trạng thái','Chỉ tiêu','Năm nay trên B03','Tổng có căn cứ','Chênh lệch','Ô B03'];
 const clsRow=x=>[x.complete?(x.missing?'Cần rà':'Khớp trong phạm vi đã xác nhận'):'Một phần, không kết luận',x.code,x.reported,x.covered,x.observed,x.cell];
 const clsTrace=['Dòng nguồn','Mã sao kê','Dòng nhật ký','Số chứng từ','Chỉ tiêu','Tham chiếu','Mã người rà','Số có dấu'];
 const clsDetail=x=>[x.sheet,x.bank,x.journal,x.voucher,x.code,x.reference,x.reviewedBy,x.value];
 const trace=x=>[x.ok?'Khớp':'Cần rà',x.code,x.reason,x.bank?.loc??'',x.bank?.ngay??'',x.bank?.chieu??'',x.bank?.sum??'',
   x.journal?.loc??'',x.journal?.chung_tu??'',x.journal?.ngay??'',x.journal?.dir??'',x.journal?.sum??'',x.mapping?.loc??''];
 function table(title,head,rows){
  const wrap=mk('div','');wrap.className='check-scroll';
  const t=mk('table',''),h=mk('thead',''),body=mk('tbody',''),hr=mk('tr','');
  for(const k of head){const n=mk('th',k);n.scope='col';hr.append(n);}
  h.append(hr);t.append(mk('caption',title),h,body);
  for(const row of rows){const tr=mk('tr','');for(const x of row)tr.append(mk('td',pretty(x)));body.append(tr);}
  wrap.append(t);result.append(wrap);
 }
 run.onclick=async()=>{
  clear();const at=epoch;
  if(!confirmed.checked){status.textContent='Cần xác nhận phạm vi và căn cứ trước khi dùng.';return;}
  const input=labels.map(n=>$(n).files[0]);
  run.disabled=true;status.textContent='Đang đọc Excel tại thiết bị…';
  try{
   const [ev,j]=await Promise.all([bankRead(input[2]),journalRead(input[1])]);
   if(at!==epoch)return;
   // An uploaded, populated ledger is explicit evidence; do not silently omit it and signal no differences.
   if(ev.b02Ledger?.length&&(!$('with-b02').checked||!$('b02-ledger').checked))
    throw Error('Tệp căn cứ có dữ liệu SoDoiChieuB02. Bật Kiểm công thức B02 và xác nhận đối chiếu B02 với sổ; nếu không dùng, lưu bản sao đã bỏ sheet này.');
   // Keep an uploaded reviewed B03 classifier from turning into a formula-only pass.
   if(ev.classified?.length&&(!$('with-b03').checked||!$('with-class').checked))
    throw Error('Tệp căn cứ có dữ liệu PhanLoaiB03. Bật kiểm B03 trực tiếp và đối chiếu mã dòng tiền; nếu không dùng, lưu bản sao đã bỏ sheet này.');
   if(ev.fundLedger?.length&&!$('with-353').checked)
    throw Error('Tệp căn cứ có dữ liệu SoDoiChieu353. Bật đối chiếu [319] với sổ TK 353; nếu không dùng, lưu bản sao bỏ sheet này.');
   const b=await B01aHtkkXlsx.decode(input[0],{expectedTaxId:ev.scope.mst,expectedClosingDate:ev.scope.den_ngay,readB03Direct:$('with-b03').checked,readB02:$('with-b02').checked,readSupplier:$('with-331').checked,readCustomer:$('with-131').checked,readFund:$('with-353').checked},
    {...VatInput,numberFormats:XLSX.SSF.get_table(),isDateFormat:XLSX.SSF.is_date});
   if(at!==epoch)return;
   const x=r.compare(b,j,ev);
   if($('with-331').checked){
    x.supplier=r.supplierB01(b,x.scope,ev.supplierLedger);
    x.count+=x.supplier.checks.filter(q=>!q.ok).length;
   }
   if($('with-131').checked){
    x.customer=r.customerB01(b,x.scope,ev.customerLedger);
    x.count+=x.customer.checks.filter(q=>!q.ok).length;
   }
   if($('with-353').checked){
    x.fundChecks=r.fundB01(b,x.scope,ev.fundLedger);
    x.count+=x.fundChecks.filter(q=>!q.ok).length;
   }
   if($('with-class').checked){
    x.classified=r.classification(b.b03,x,ev.classified,$('class-full').checked);
    x.count+=x.classified.results.filter(q=>q.missing).length;
   }
   if(!b.b03&&ev.fxLedger?.length)throw Error('Đã có SoDoiChieuTyGia; bật kiểm B03 trực tiếp để sử dụng căn cứ.');
   if(b.b03){
    x.fx=r.compareFx(b.b03,x.scope,ev.fxLedger);
    x.count+=b.b03.differences+[x.fx.current,x.fx.prior].filter(q=>q.state==='difference').length;
   }
   if(b.b02)x.count+=b.b02.differences;
   if($('b02-ledger').checked){
    x.b02Ledger=r.ledgerB02(b.b02,x.scope,ev.b02Ledger);
    x.count+=x.b02Ledger.filter(q=>!q.ok).length;
   }
   status.textContent=x.count?'Có '+x.count+' sai lệch hoặc dòng thiếu căn cứ.':'Không thấy sai lệch trong các phép kiểm này.';
   if(x.fx?.current.state==='unverified')status.textContent+=' [61] năm nay chưa đối chứng.';
   if(x.fx?.prior.state==='unverified')status.textContent+=' [61] năm trước chưa đối chứng.';
   result.append(mk('p','Cùng phạm vi '+x.scope.tu_ngay+' đến '+x.scope.den_ngay+' · Nhật ký: '+x.source.journal+' · Căn cứ: '+x.source.bank));
   table('Kiểm B01a độc lập với phạm vi ngân hàng',sums,b.checks.map(b01Row));
   if(x.supplier)table('B01a [132]/[311]: đối chiếu số dư TK 331 theo từng nhà cung cấp',sums,x.supplier.checks.map(sumRow));
   else result.append(mk('p','B01a [132]/[311] chưa đối chiếu với sổ chi tiết TK 331.'));
   if(x.customer)table('B01a [131]/[312]: đối chiếu số dư TK 131 theo từng khách hàng',sums,x.customer.checks.map(sumRow));
   else result.append(mk('p','B01a [131]/[312] chưa đối chiếu với sổ chi tiết TK 131.'));
   if(x.fundChecks)table('B01a [319]: đối chiếu số dư Có TK 353',sums,x.fundChecks.map(sumRow));
   else result.append(mk('p','B01a [319] chưa đối chiếu với sổ TK 353.'));
   if(b.b03)table('B03 trực tiếp: công thức và nối tiền với B01a',sums,b.b03.checks.map(q=>sumRow({...q,name:q.period+' · '+q.name})));
   if(x.fx)table('Chỉ tiêu [61] B03: so với số đánh giá lại từ sổ đã rà',sums,fxRows(x.fx));
   if(b.b02)table('B02: kiểm công thức năm nay và năm trước',sums,b.b02.checks.map(q=>sumRow({...q,name:q.period+' · '+q.name})));
   if(x.b02Ledger)table('B02: so '+(x.b02Ledger.length/2)+' chỉ tiêu với số từ sổ đã rà (hai năm)',sums,x.b02Ledger.map(sumRow));
   table('Kiểm số dư và phát sinh ngân hàng',sums,x.checks.map(sumRow));
   if(x.classified) table('Kiểm theo chứng từ đã phân loại: [01], [02], [03] năm nay',classCols,x.classified.results.map(clsRow));
   const misses=x.rows.filter(z=>!z.ok), display=misses.length?misses:x.rows;
   if(display.length)table('Dòng giao dịch đã kiểm · xem tối đa 25 dòng',movement,display.slice(0,25).map(trace));
   result.append(mk('p','[110] là tổng tiền toàn đơn vị, không dùng cho một tài khoản. Chưa kiểm B09. '+(x.b02Ledger?'B02 chỉ so '+(x.b02Ledger.length/2)+' mã với số liệu sổ đã rà do bạn cung cấp, không đọc Sổ Cái gốc. ':'Chưa đối chiếu B02 với sổ. ')+(x.classified?'Chỉ kiểm phân loại ba mã được chọn; không chứng nhận các mã khác hoặc bộ BCTC.':'Chưa kiểm phân loại dòng tiền theo chứng từ. B03 chỉ kiểm khi được chọn.')));
   current=x;save.disabled=false;
  }catch(e){if(at===epoch)status.textContent='Chưa kiểm được: '+e.message;}
  finally{if(at===epoch)run.disabled=false;}
 };
 save.onclick=()=>{
  if(!current||!confirmed.checked)return;
  const x=current;
  try{XlsxWorkflow.save('soat-xet-bo-nguon-'+x.scope.den_ngay+'.xlsx',{
   PhamVi:[['Trường','Giá trị'],...Object.entries(x.scope).filter(([k])=>k!=='loc'),
    ['B01a',x.b01.source+' / '+x.b01.sheet],['Nhật ký',x.source.journal],['Căn cứ ngân hàng',x.source.bank],
    ['TK 331',x.supplier?'Đã so [132]/[311] với bảng số dư do người rà xác nhận.':'[132]/[311] chưa đối chiếu với sổ chi tiết TK 331.'],
    ['TK 131',x.customer?'Đã so [131]/[312] với bảng số dư do người rà xác nhận.':'[131]/[312] chưa đối chiếu với sổ chi tiết TK 131.'],
    ['TK 353',x.fundChecks?'Đã so [319] với số dư Có sổ đã rà.':'[319] chưa đối chiếu với sổ TK 353.'],
    ['Giới hạn','Không xác nhận toàn bộ BCTC hay phân loại dòng tiền; không dùng [110] cho một tài khoản, không ký/nộp.']],
   B01a:[sums,...x.b01.checks.map(b01Row)],
   ...(x.supplier?{B01aDoiChieu331:[sums,...x.supplier.checks.map(sumRow)],NguonTK331:[supplierCols,...x.supplier.details]}:{}),
   ...(x.customer?{B01aDoiChieu131:[sums,...x.customer.checks.map(sumRow)],NguonTK131:[supplierCols.map(k=>k==='Mã nhà cung cấp'?'Mã khách hàng':k),...x.customer.details]}:{}),
   ...(x.fundChecks?{B01aDoiChieu353:[sums,...x.fundChecks.map(sumRow)]}:{}),
   ...(x.b02Ledger?{B02DoiChieuSo:[sums,...x.b02Ledger.map(sumRow)]}:{}),
   ...x.b01.b02?{B02CongThuc:[sums,...x.b01.b02.checks.map(q=>sumRow({...q,name:q.period+' · '+q.name}))],
    B02Nguon:[['Chỉ tiêu','Tên chỉ tiêu','Năm nay','Năm trước','Ô năm nay','Ô năm trước'],
     ...Object.values(x.b01.b02.amounts).sort((a,b)=>a.currentCell.localeCompare(b.currentCell)).map(q=>[q.code,q.label,q.current,q.prior,'01-1!'+q.currentCell,'01-1!'+q.priorCell])]}:{},...x.b01.b03?{B03TrucTiep:[sums,...x.b01.b03.checks.map(q=>sumRow({...q,name:q.period+' · '+q.name}))]}:{},NganHang:[sums,...x.checks.map(sumRow)],GiaoDich:[movement,...x.rows.map(trace)],
   ...(x.fx?{B03TyGia:[sums,...fxRows(x.fx)]}:{}),
   ...(x.classified?{B03PhanLoai:[classCols,...x.classified.results.map(clsRow)],VungCanCu:[clsTrace,...x.classified.results.flatMap(y=>y.trace.map(clsDetail)),...x.classified.excluded.map(clsDetail)]}:{})
  });}catch(e){status.textContent='Chưa xuất được: '+e.message;}
 };
 $('blank').onclick=()=>{
  try{XlsxWorkflow.save('mau-can-cu-ngan-hang-trong.xlsx',Object.fromEntries(Object.entries({...r.specs,...($('with-331').checked?{[r.supplierSheet]:r.supplierCols}:{}),...($('with-131').checked?{[r.customerSheet]:r.customerCols}:{}),...($('with-353').checked?{[r.fundSheet]:r.fundCols}:{}),...($('with-b03').checked?{[r.fxSheet]:r.fxCols}:{}),...($('with-class').checked?{PhanLoaiB03:r.classCols}:{}),...($('b02-ledger').checked?{[r.b02Sheet]:r.b02Cols}:{})}).map(([k,h])=>[k,[h]])));}
  catch(e){status.textContent='Chưa tải được mẫu: '+e.message;}
 };
})();

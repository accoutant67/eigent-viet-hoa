'use strict';
(()=>{
 // Only these explicit, unambiguous single-section weight suffixes are
 // interpreted as evidence of a unit conflict; never convert quantities.
 const weightUnits=new Map([['kg','kg'],['kilogram','kg'],['ki-lô-gam','kg'],['g','g'],['gam','g'],['gram','g'],['mg','mg'],['lb','lb'],['lbs','lb'],['tấn','tấn']]);
 // Commas after the last digit placeholder can scale a cell's displayed
 // value by thousands/millions. A thousands separator between placeholders
 // and a quoted/escaped comma are not scaling operators. Reject any such
 // format section: do not infer the intended physical quantity from styling.
 const scalesDisplay=style=>typeof style==='string'&&/[0#?],+(?![0#?,])/.test(
  style.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g,' ')
 );
 const weight=s=>weightUnits.get(String(s??'').trim().normalize('NFC').toLocaleLowerCase('vi'));
 const $=x=>document.getElementById(x),ids=['inv-opening','inv-moves'], output=$('inv-output'), status=$('inv-status');let result=null, seq=0, files={};
 function reset(){seq++;result=null;$('inv-save').disabled=true;output.replaceChildren();status.textContent='Chưa đối chiếu.';}
 for(const id of ids){$(id).onchange=()=>{files[id]=$(id).files[0];reset();};const drop=$(id).closest('label');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();files[id]=e.dataTransfer.files.length===1?e.dataTransfer.files[0]:null;$(id).value='';reset();$(id+'-name').textContent=files[id]?.name||'Thả từng tệp vào đúng ô.';};$(id).addEventListener('change',()=>{$(id+'-name').textContent=files[id]?.name||'Chưa chọn tệp.';});}
 // Opening stock has no period column. After changing an established month,
 // never silently reuse either prior input under the new month.
 const period=$('inv-period');
 const validMonth=s=>/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(s);
 let chosenPeriod=period.value;
 function changePeriod(){
  const next=period.value;
  if(next===chosenPeriod)return;
  const replace=validMonth(chosenPeriod);
  chosenPeriod=next;reset();
  if(replace){
   for(const id of ids){files[id]=null;$(id).value='';$(id+'-name').textContent='Chưa chọn tệp.';}
   status.textContent='Đã đổi kỳ. Chọn lại tệp tồn đầu và nhập xuất đúng kỳ; không dùng lại số liệu kỳ cũ.';
  }
 }
 period.addEventListener('input',changePeriod);
 period.addEventListener('change',changePeriod);
 // IDs stored as numbers can lose an original leading zero even if Excel
 // displays the padded style. Only accept literal text for identity fields.
 async function readSource(file, fields, quantities, label){
  let raw, nativeName;
  const reader={zipReader:VatInput.zipReader,async getSheets(checked){
   raw=await checked.arrayBuffer();
   const models=await VatInput.getSheets(checked);nativeName=models[0]?.name;return models;
  }};
  const rows=await XlsxWorkflow.readRows(file,{reader});
  const clean=v=>String(v??'').trim().normalize('NFC');
  // Accept either the legacy first-row schema or the exact framed template.
  // Preserve indices so validation and the audit report cite the physical Excel row.
  const isMovement=fields.includes('so_ct');
  const pre=isMovement?[
    ['PHÁT SINH NHẬP XUẤT'],
    ['Ngày ghi dạng YYYY-MM-DD. Mã hàng và số chứng từ giữ nguyên số 0 đầu.'],
    ['Chọn NHAP hoặc XUAT. Số dòng là số nguyên dương; không dùng ngày hoặc %.'],
    ['Ngày chứng từ','Số chứng từ','Dòng số','Mã hàng','Đơn vị tính','Nhập / Xuất','Số lượng']
   ]:[
    ['TỒN ĐẦU VÀ KIỂM KÊ'],
    ['Mã mới: ghi tồn đầu bằng 0.'],
    ['Chưa kiểm kê: để trống cột tồn kiểm kê.'],
    ['Mã hàng','Đơn vị tính','Số lượng tồn đầu','Tồn kiểm kê (nếu có)']
   ];
  if(clean(rows[0]?.[0])===pre[0][0]){
   if(nativeName!==(isMovement?'NhapXuat':'TonDau')||!pre.every((p,i)=>
    Array.isArray(rows[i])&&p.every((v,j)=>clean(rows[i][j])===v)&&!rows[i].slice(p.length).some(v=>clean(v))))
    throw Error(label+': dòng 1–4 của mẫu gốc đã đổi. Chỉ nhập số liệu từ dòng 6; giữ nguyên phần hướng dẫn và tên sheet.');
   rows.fill([],0,4);
  }
  const head=rows.findIndex(r=>r.some(v=>clean(v)));
  const cols=fields.map(field=>[field,rows[head].findIndex(v=>clean(v).toLowerCase()===field)]);
  if(cols.some(([,i])=>i<0))return rows; // Main schema validator reports the exact missing column.
  const qtyCols=quantities.map(field=>rows[head].findIndex(v=>clean(v).toLowerCase()===field));
  const unitCol=rows[head].findIndex(v=>clean(v).toLowerCase()==='don_vi');
  if(qtyCols.some(i=>i<0))return rows;
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellStyles:true,cellHTML:false,cellText:false,cellFormula:false});
  const native=book.Sheets[nativeName];
  if(!native||book.SheetNames.length!==1)throw Error(label+': không đối chiếu được kiểu ô của tệp.');
  if(book.Workbook?.Sheets?.[0]?.Hidden)throw Error(label+' · trang tính đang ẩn. Hiện trang tính và rà lại phạm vi trước khi đối chiếu.');
  for(const [c,header] of rows[head].entries())
   if(clean(header)&&native['!cols']?.[c]?.hidden)
    throw Error(label+' · cột Excel '+XLSX.utils.encode_col(c)+' đang ẩn. Hiện cột và xác nhận số liệu trước khi đối chiếu.');
  for(let r=head;r<rows.length;r++)
   if(native['!rows']?.[r]?.hidden&&rows[r].some(v=>clean(v)))
    throw Error(label+' · dòng Excel '+(r+1)+' đang ẩn. Hiện dòng và xác nhận phạm vi; không tự cộng hoặc bỏ qua.');

  for(let i=head+1;i<rows.length;i++)for(const [field,c] of cols){
   const address=XLSX.utils.encode_cell({r:i,c}),cell=native[address];
   // Do not silently split stock on visually identical product IDs, and do
   // not strip/merge invisible Unicode from a stored ID to guess a match.
   if(field==='ma_hang'&&[cell?.v,rows[i][c]].some(v=>typeof v==='string'&&/\p{Default_Ignorable_Code_Point}/u.test(v)))
    throw Error(label+' · ô Excel '+address+' (ma_hang) có ký tự ẩn. Đối chiếu mã hàng trong sổ gốc; không tự gộp mã.');
   const value=clean(rows[i][c]);if(!value)continue;
   if(cell?.t!=='s'||typeof cell.v!=='string'||clean(cell.v)!==value)
    throw Error(label+': '+field+' dòng Excel '+(i+1)+' cần là Văn bản. Đối chiếu mã gốc, gồm số 0 đầu, rồi nhập lại; chỉ đổi định dạng ô không khôi phục mã.');
  }
  // A date/time or percentage in a voucher line cannot be a distinct line ID.
  const lineCol=rows[head].findIndex(v=>clean(v).toLowerCase()==='dong');
  if(lineCol>=0&&fields.includes('so_ct'))for(let i=head+1;i<rows.length;i++){
   if(!clean(rows[i][lineCol]))continue;
   const address=XLSX.utils.encode_cell({r:i,c:lineCol}),cell=native[address],style=cell?.z;
   if(cell?.t==='d'||(cell?.t==='n'&&typeof style==='string'&&
      (XLSX.SSF.is_date(style)||/%/.test(style.replace(/"[^"]*"|\\.|_.|\*./g,'')))))
    throw Error(label+' · ô Excel '+address+': chỉ dùng số nguyên dương hoặc chữ số cho số dòng chứng từ, không dùng ngày/giờ hoặc phần trăm. So lại chứng từ gốc trước khi nhập.');
   if(cell?.t==='n'&&scalesDisplay(style))
    throw Error(label+' · ô Excel '+address+': định dạng số dòng có dấu phẩy đổi tỷ lệ hiển thị. Đối chiếu số dòng trên chứng từ gốc, không tự nhân hoặc chia.');
  }
  // Do not reinterpret a date or elapsed-time serial as physical units.
  for(let i=head+1;i<rows.length;i++)for(const c of qtyCols){
   if(!clean(rows[i][c]))continue;
   const address=XLSX.utils.encode_cell({r:i,c}), cell=native[address];
   if(cell?.t==='n'&&typeof cell.z==='string'&&/%/.test(cell.z.replace(/"[^"]*"|\\.|_.|\*./g,'')))
    throw Error(label+' · ô Excel '+address+': cột số lượng đang có định dạng phần trăm. Xác minh số lượng gốc và nhập vào bản sao; không chỉ đổi định dạng.');
   if(cell?.t==='d'||(typeof cell?.z==='string'&&XLSX.SSF.is_date(cell.z)))
    throw Error(label+' · ô Excel '+address+': cột số lượng đang có định dạng ngày/giờ. Xác minh lại số gốc và nhập vào bản sao; không chỉ đổi định dạng.');
   const style=cell?.t==='n'&&typeof cell.z==='string'?cell.z:'';
   if(scalesDisplay(style))
    throw Error(label+' · ô Excel '+address+': định dạng số có dấu phẩy đổi tỷ lệ hiển thị. Xác minh số lượng thực trong sổ gốc, không tự nhân hoặc chia.');
   const suffix=/^[#0?,.]+\s*"([^";]+)"\s*$/u.exec(style)?.[1];
   const shown=weight(suffix), declared=weight(rows[i][unitCol]);
   if(shown&&declared&&shown!==declared)
    throw Error(label+' · ô Excel '+address+': ô số lượng hiển thị '+shown+' nhưng cột đơn vị khai '+declared+'. Đối chiếu số lượng và đơn vị gốc; không tự quy đổi.');

  }
  return rows;
 }

 function show(inputs,period){const x=Inventory.report(...inputs,period);result=null;
  status.textContent=x.summary.length+' mã · '+x.audit.length+'/'+x.sourceMovements+' dòng đã tính · '+x.errors.length+' lỗi dữ liệu · '+x.differences+' mã chênh kiểm kê.'+(x.unassigned?' Có lỗi chưa xác định được mã; không dùng để chốt kho.':'');
  const t=document.createElement('table');for(const [i,line] of Inventory.tables(x)[0][1].slice(0,16).entries()){const tr=t.insertRow();for(const v of line){const c=document.createElement(i?'td':'th');c.textContent=v;tr.append(c);}}output.append(t);
  try{result={period:x.period,tables:Inventory.exportTables(x)};$('inv-save').disabled=false;}
  catch(e){status.textContent+=' '+e.message;}
 }
 $('inv-run').onclick=async()=>{
  changePeriod();reset();const job=seq, period=$('inv-period').value;status.textContent='Đang đối chiếu…';
  try{if(!files['inv-opening']||!files['inv-moves'])
   throw Error('Chọn đủ tệp tồn đầu và nhập xuất đúng kỳ trước khi đối chiếu.');
   const inputs=await Promise.all([readSource(files['inv-opening'],['ma_hang'],['ton_dau','ton_cuoi_doi_chieu'],'Tồn đầu'),readSource(files['inv-moves'],['ma_hang','so_ct'],['so_luong'],'Nhập xuất')]);if(seq===job)show(inputs,period);}catch(e){if(seq===job)status.textContent=e.message;}
 };
 $('inv-save').onclick=()=>{
  if(!result)return;
  try{InventoryFrame.save('Doi-chieu-kho-'+result.period+'.xlsx',result.tables);}
  catch(e){status.textContent=e.message;}
 };
})();

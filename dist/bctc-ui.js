'use strict';
(()=>{
 const $=s=>document.getElementById('bctc-'+s), B=BalanceReconcile;
 const groups={TAI_SAN:'Tài sản',NO_PHAI_TRA:'Nợ phải trả',VON_CHU_SO_HUU:'Vốn chủ sở hữu'};
 const cellCols=['sheet','group','label_cell','label','opening','closing'];
 const files={}, defaults={}, money=new Intl.NumberFormat('vi-VN'),max=8*1024*1024;
 let revision=0, templateRun=0, result=null, filling=false;
 const node=(tag,txt)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el;};
 const painter=(group,value)=>{group.textContent=value;};
 const closedHeads=['Tài khoản','Dòng cân đối','Dòng phân loại','Phát sinh Nợ VND','Phát sinh Có VND'];
 const closedRows=r=>r.closedProfitLoss.map(x=>[x.account,x.sourceLine,x.mappingLine,x.debit,x.credit]);
 function setButtons(){
  $('download').disabled=!result?.out;
  $('fill').disabled=!result?.out||!files.template||!files.cells||filling;
 }
 function resetTemplate(){templateRun++;filling=false;painter($('template-status'),'');setButtons();}
 function reset(){revision++;result=null;resetTemplate();$('result').replaceChildren();painter($('status'),'Chưa kiểm.');}
 for(const id of ['source','mapping','template','cells']){
  defaults[id]=$(id+'-name').textContent;
  const basic=id==='source'||id==='mapping', drop=$(id+'-drop');
  const set=(file,msg)=>{
   if(basic)$('confirm').checked=false;
   files[id]=file;(basic?reset:resetTemplate)();
   painter($(id+'-name'),file?.name||defaults[id]);
   if(msg)painter($(basic?'status':'template-status'),msg);
  };
  $(id).onchange=e=>set(e.target.files?.[0]||null);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
  drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');$(id).value='';const found=e.dataTransfer?.files;
   set(found?.length===1?found[0]:null,found?.length===1?'':'Chỉ thả một tệp vào từng ô.');
  };
 }
 for(const id of ['business','period','confirm'])$(id).oninput=()=>{
  if(id!=='confirm')$('confirm').checked=false;
  reset();
 };
 const table=(caption,head,rows)=>{
  const t=node('table');t.className='jour-table';t.append(node('caption',caption));
  const h=node('thead'),r=node('tr');head.forEach(v=>{const n=node('th',v);n.scope='col';r.append(n);});h.append(r);t.append(h);
  const b=node('tbody');for(const row of rows){const tr=node('tr');row.forEach((v,i)=>{const n=node(i===0?'th':'td',typeof v==='bigint'?money.format(v):String(v??''));if(i===0)n.scope='row';tr.append(n);});b.append(tr);}t.append(b);
  const wrap=node('div');wrap.className='jour-scroll';wrap.append(t);return wrap;
 };
 function draw(r,business,period){
  const dst=$('result');dst.append(node('p',business+' · '+period));
  dst.append(node('p','Chênh lệch nguồn (Nợ trừ Có), VND: dư đầu '+money.format(r.sourceControl.opening)+'; phát sinh '+money.format(r.sourceControl.movement)+'; dư cuối '+money.format(r.sourceControl.closing)+'.'));
  if(r.issues.length){
   const ul=node('ul'),labels={mapping:'Phân loại','trial-balance':'Cân đối phát sinh',output:'Kết quả'};
   dst.append(node('h3','Lỗi chặn xuất ('+r.issues.length+')'));
   for(const x of r.issues.slice(0,50))ul.append(node('li',[labels[x.tab],x.line?'Dòng '+x.line:'',x.account].filter(Boolean).join(' · ')+': '+x.message));
   if(r.issues.length>50)ul.append(node('li','Chỉ hiện 50 lỗi đầu. Rà dữ liệu nguồn và chạy lại.'));
   dst.append(ul);painter($('status'),'Chưa đủ điều kiện xuất.');return;
  }
  const rows=Object.entries(groups).map(([key,g])=>[g,r.groups[key].opening,r.groups[key].closing]);
  rows.push(['Tài sản trừ nguồn vốn',r.difference.opening,r.difference.closing]);
  dst.append(table('Tổng hợp soát xét nội bộ (VND)',['Chỉ tiêu','Dư đầu','Dư cuối'],rows));
  dst.append(table('Truy vết tài khoản, tối đa 100 dòng',['Tài khoản','Dòng cân đối','Dòng phân loại','Nhóm','Dư đầu','Dư cuối'],
   r.trace.slice(0,100).map(x=>[x.account,x.sourceLine,x.mappingLine,groups[x.group],x.opening,x.closing])));
  if(r.closedProfitLoss.length){
   dst.append(table('Tài khoản KQKD đã kết chuyển, không cộng vào B01',closedHeads,closedRows(r).slice(0,100)));
   if(r.closedProfitLoss.length>100)dst.append(node('p','Tải Excel để xem đủ các dòng truy vết kết chuyển.'));
  }
  painter($('status'),'Đã đối chiếu khớp theo phân loại đã duyệt. Chưa phải báo cáo nộp.');
 }
 async function get(file,cols,name,maxRows=10000,reader){
  if(!file)throw Error('Chọn tệp Excel cho '+name+'.');
  return XlsxWorkflow.read(file,{columns:cols,maxRows,reader});
 }
 // Only recognizable journal exports with validated scope may auto-select a balance sheet.
 const isoDate=s=>/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s)&&
  new Date(Date.parse(s)).toISOString().slice(0,10)===s;
 const s03aHeaders=['Tệp nguồn','Sheet nguồn','Dòng Excel','Dòng định danh','Số hiệu chứng từ','Ngày ghi sổ','Ngày chứng từ','STT','Tài khoản ghi sổ','Bên','VND','Diễn giải','Đã ghi Sổ Cái'];
 function checkS03a(trace,balance,period){
  const fail=(extra='')=>{throw Error('Dòng nguồn S03a không khớp bảng cân đối hoặc kỳ đã chọn.'+extra);};
  const [heads,...lines]=trace;
  if(!heads||heads.length!==s03aHeaders.length||s03aHeaders.some((h,i)=>heads[i]!==h)||!lines.length)fail();
  if(!balance[0]||balance[0].length!==B.sourceCols.length||B.sourceCols.some((h,i)=>balance[0][i]!==h))fail();
  const byAccount=new Map(),vouchers=new Map();
  let active=null,previousLine=0,previousOrder=0;
  for(const row of lines){
   const [file,tab,line,anchor,voucher,posted,document,order,account,side,amount]=row;
   if(row.length>s03aHeaders.length||!file||!tab||!voucher||!/^\d{1,5}$/.test(line)||!/^\d{1,5}$/.test(anchor)||
     +anchor<1||+line<+anchor||!/^[1-9]\d{0,7}$/.test(order)||!isoDate(document)||
     !isoDate(posted)||posted.slice(0,7)!==period||
     !/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(account)||!['Nợ','Có'].includes(side)||!/^\d{1,13}$/.test(amount)||BigInt(amount)===0n)fail();
   // A real S03a export has physical order and contiguous, independently balanced vouchers.
   if(file!==lines[0][0]||tab!==lines[0][1]||+line<=previousLine||+order<=previousOrder||
      !/^[a-z0-9][a-z0-9._/-]{0,79}$/i.test(voucher))fail();
   previousLine=+line;previousOrder=+order;
   const ref=voucher.toUpperCase();
   if(active?.anchor!==+anchor){
    if(+line!==+anchor||vouchers.has(ref))fail(' Dòng định danh chứng từ không hợp lệ.');
    active={anchor:+anchor,posted,document,voucher,debit:0n,credit:0n};
    vouchers.set(ref,active);
   }
   if(active.posted!==posted||active.document!==document||active.voucher!==voucher)fail(' Thông tin trong cùng chứng từ không nhất quán.');
   if(side==='Nợ'&&active.credit>0n)fail();
   active[side==='Nợ'?'debit':'credit']+=BigInt(amount);
   const key=account.toUpperCase(),v=byAccount.get(key)||[0n,0n];
   v[side==='Nợ'?0:1]+=BigInt(amount);byAccount.set(key,v);
  }
  for(const row of balance.slice(1)){
   const key=(row[0]||'').toUpperCase();
   if(key==='TONG')continue; // Core reconciliation verifies its independent column totals.
   const [debit,credit]=byAccount.get(key)||[0n,0n];
   if(!/^\d{1,22}$/.test(row[3])||!/^\d{1,22}$/.test(row[4])||
      BigInt(row[3])!==debit||BigInt(row[4])!==credit)fail(' Tài khoản '+key+'.');
   byAccount.delete(key);
  }
  if(byAccount.size)fail();
  for(const v of vouchers.values()){
   if(v.debit!==v.credit)fail(' Phát sinh Nợ/Có trong chứng từ '+v.voucher+' chưa cân.');
  }
 }
 function verifyAccountFormat(sheet,kind){
  const str=v=>String(v??'').trim(),top=sheet.rows.findIndex(r=>r.some(v=>str(v)));
  if(top<0)return;
  const index=sheet.rows[top].findIndex(v=>str(v).toLowerCase()==='tai_khoan');
  const altered=sheet.alteredIds.find(c=>c.row>top&&c.col===index);
  if(altered)throw Error(kind+' · ô Excel '+altered.address+' có định dạng làm số hiệu tài khoản hiển thị khác. Xác minh mã đầy đủ và nhập lại dưới dạng Văn bản.');
 }
 const mappingReader={zipReader:VatInput.zipReader,async getSheets(file){
  const sheets=await VatInput.getSheets(file,{withNumericIdDisplay:true});
  if(sheets.length===1)verifyAccountFormat(sheets[0],'Bảng phân loại');
  return sheets;
 }};
 function verifyBalanceMoney(sheet){
  verifyAccountFormat(sheet,'Bảng cân đối');
  const value=v=>String(v??'').trim(), top=sheet.rows.findIndex(r=>r.some(v=>value(v)));
  if(top<0)return;
  const columns=sheet.rows[top].map(v=>value(v).toLowerCase()),money=B.sourceCols.slice(1);
  const scaled=sheet.scaledCells.find(c=>c.row>top&&money.includes(columns[c.col]));
  if(scaled)throw Error('Bảng cân đối · ô Excel '+scaled.address+' hiển thị theo nghìn/triệu. Dùng số VND nguyên từ sổ gốc; không tự nhân hoặc chia.');
  const isMoneyCell=address=>{
   const m=/^([A-Z]+)([1-9]\d*)$/i.exec(address||'');
   if(!m||+m[2]<=top+1)return false;
   const column=[...m[1].toUpperCase()].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
   return money.includes(columns[column]);
  };
  for(const [cells,label] of [[sheet.dateCells,'ngày/giờ'],[sheet.percentCells,'phần trăm'],[sheet.foreignMoneyCells,'ngoại tệ']]){
   for(const address of cells)if(isMoneyCell(address))
    throw Error('Bảng cân đối · ô Excel '+address+' dùng định dạng '+label+'. Cần số VND nguyên từ sổ gốc; không tự chuyển đổi.');
  }

 }
 function balanceReader(period,meta){
  return {zipReader:VatInput.zipReader,async getSheets(file){
   const sheets=await VatInput.getSheets(file,{withVisibility:true,withScaledCells:true,withNumericIdDisplay:true,withDateCells:true,withPercentCells:true,withMoneyUnits:true});
   const cal=sheets.find(s=>s.name==='Can doi'),scope=sheets.find(s=>s.name==='Pham vi');
   const trace=sheets.find(s=>s.name==='Dong nguon S03a');
   if(sheets.length===1)verifyBalanceMoney(sheets[0]);
   if(!cal||!scope||sheets.length!==(trace?3:2))return sheets;
   verifyBalanceMoney(cal);
   const filled=v=>String(v??'').trim()!=='';
   if(trace)for(const sh of [cal,scope,trace]){
    if(sh.sheetHidden)throw Error('Tệp S03a: sheet '+sh.name+' đang ẩn. Hiện lại để rà đủ dữ liệu trước khi xuất.');
    const hiddenRow=sh.hiddenRows.find(i=>sh.rows[i]?.some(filled));
    if(hiddenRow!==undefined)throw Error('Tệp S03a: sheet '+sh.name+', dòng '+(hiddenRow+1)+' có dữ liệu đang ẩn.');
    const filledColumns=new Set();
    for(const row of sh.rows)row.forEach((value,i)=>{if(filled(value))filledColumns.add(i+1);});
    if(sh.hiddenCols.some(([min,max])=>[...filledColumns].some(i=>i>=min&&i<=max)))
     throw Error('Tệp S03a: sheet '+sh.name+' có dữ liệu ở cột đang ẩn.');
   }
   const rows=scope.rows;
   const text=v=>String(v??'').trim();
   const meaningful=rows.map(row=>row.map(text)).filter(row=>row.some(Boolean));
   const labels=['Kỳ','Nguồn','Số dư đầu kỳ','Phạm vi',...(trace?['Nguồn nhật ký']:[])];
   if(meaningful.length!==labels.length||meaningful.some((row,i)=>row[0]!==labels[i]||!row[1]||row.slice(2).some(Boolean)))
    throw Error('Sheet Pham vi không đúng cấu trúc xuất từ Kiểm nhật ký.');
   const [,source]=meaningful[1], stated=meaningful[0][1];
   if(source==='Dữ liệu giả lập, không ghi sổ')throw Error('Bảng cân đối giả lập từ Kiểm nhật ký không phải dữ liệu của đơn vị.');
   if(source!=='Tệp nguồn đã cung cấp')throw Error('Sheet Pham vi không có nhãn nguồn hợp lệ.');
   if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(stated)||stated!==period)
    throw Error('Kỳ trong sheet Pham vi là '+stated+'. Nhập kỳ đúng dạng YYYY-MM và khớp với bảng cân đối.');
   if(meaningful[2][1]!=='Có, theo dữ liệu nhập')
    throw Error('Bảng cân đối chưa có số dư đầu kỳ. Bổ sung trong Kiểm nhật ký; không tự giả định bằng 0.');
   if(meaningful[3][1]!=='Soát xét bảng cân đối phát sinh; không khóa sổ hoặc lập BCTC.')
    throw Error('Sheet Pham vi không có nhãn phạm vi hợp lệ.');
   if(trace){
    if(!['S03a-DNN TT133; khớp tổng chuyển trang','S03a-DNN TT133; không có tổng chuyển trang'].includes(meaningful[4][1]))
     throw Error('Sheet Pham vi không có nhãn nguồn S03a hợp lệ.');
    const nonempty=r=>r.map(row=>row.map(text)).filter(row=>row.some(Boolean));
    checkS03a(nonempty(trace.rows),nonempty(cal.rows),stated);
    meta.journalType='S03a-DNN · khớp phát sinh theo tài khoản với dòng nguồn';
   }
   meta.journalPeriod=stated;
   return [cal];
  }};
 }
 async function run(event){
  if(event)event.preventDefault();
  reset();const seq=revision,business=$('business').value.trim(),period=$('period').value.trim();
  painter($('status'),'Đang đối chiếu…');
  try{
   if(!business||!period)throw Error('Nhập đơn vị, phạm vi và kỳ làm việc.');
   const meta={};
   const data=await Promise.all([get(files.source,B.sourceCols,'bảng cân đối phát sinh',10001,balanceReader(period,meta)),get(files.mapping,B.mappingCols,'bảng phân loại',10000,mappingReader)]);
   if(seq!==revision)return;
   result=B.reconcile(data[0],data[1],{mappingApproved:$('confirm').checked});
   result.journalPeriod=meta.journalPeriod;
   result.journalType=meta.journalType;
   draw(result,business,period);setButtons();
  }catch(e){if(seq===revision)painter($('status'),e.message);}
 }
 function download(name,blob){
  const url=URL.createObjectURL(blob),anchor=node('a');anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 $('run').onclick=run;
 $('sample-source').onclick=()=>BctcBalanceFrame.blank('Mau-can-doi-phat-sinh-trong.xlsx','Can doi',B.sourceCols);
 $('sample-mapping').onclick=()=>BctcBalanceFrame.blank('Mau-phan-loai-tai-khoan-trong.xlsx','Phan loai',B.mappingCols);
 $('download').onclick=()=>{
  if(!result?.out)return;
  try{
   BctcBalanceFrame.save('bang_can_doi_soat_xet_noi_bo.xlsx',{
    'Soat xet':[
     ['Đơn vị / phạm vi',$('business').value.trim()],['Kỳ',$('period').value.trim()],['Mục đích','SOÁT XÉT NỘI BỘ, KHÔNG PHẢI BCTC NỘP'],
     ['Chỉ tiêu','Dư đầu VND','Dư cuối VND'],
     ...Object.entries(groups).map(([g,label])=>[label,result.groups[g].opening,result.groups[g].closing]),
     ['Tài sản trừ nguồn vốn',result.difference.opening,result.difference.closing],
     ...(result.journalPeriod?[['Kỳ ghi trong tệp Kiểm nhật ký',result.journalPeriod]]:[]),
     ...(result.journalType?[['Đối chiếu nguồn nhật ký',result.journalType]]:[])
    ],
    'Truy vet':[
     ['Tài khoản','Dòng cân đối','Dòng phân loại','Nhóm','Tính chất','Dư đầu VND','Dư cuối VND'],
     ...result.trace.map(x=>[x.account,x.sourceLine,x.mappingLine,x.group,x.nature,x.opening,x.closing])
    ],
    ...(result.closedProfitLoss.length?{'KQKD da ket chuyen':[closedHeads,...closedRows(result)]}:{})
   });
  }catch(e){painter($('status'),e.message);}
 };
 async function fill(){
  if(!result?.out||filling)return;
  const token=++templateRun;filling=true;setButtons();
  painter($('template-status'),'Đang kiểm mẫu và điền số…');
  try{
   if(typeof BctcTemplate==='undefined')throw Error('Chưa tải được bộ điền mẫu. Hãy tải lại trang.');
   const f=files.template;
   if(!f||f.size>max||!f.size||!/\.xlsx$/i.test(f.name))throw Error('Chọn mẫu XLSX tối đa 8 MiB.');
   const rows=await get(files.cells,cellCols,'bảng vị trí ô',3);
   const data=rows.map(x=>({sheet:x.sheet,group:x.group,labelCell:x.label_cell,label:x.label,opening:x.opening,closing:x.closing}));
   if(token!==templateRun)return;
   const {name,blob,cellsWritten}=await BctcTemplate.fill(f,data,result);
   if(token!==templateRun)return;
   download(name,blob);painter($('template-status'),'Đã điền '+cellsWritten+' ô số. '+'Tải bản sao để kiểm lại trước khi dùng.');
  }catch(e){if(token===templateRun)painter($('template-status'),e.message);}
  finally{if(token===templateRun){filling=false;setButtons();}}
 }
 $('fill').onclick=fill;
})();

'use strict';
(()=>{
const $=x=>document.getElementById(x), fmt=new Intl.NumberFormat('vi-VN');
let r=null,rev=0, mode=false, posts=null, accounts=null;
let scope=$('jour-period').value.trim();
const sources=['jour-posts','jour-accounts'];
const btn=$('jour-export'), check=$('jour-confirm');
function elt(tag,text,cls){const e=document.createElement(tag);if(text!==null)e.textContent=text;if(cls)e.className=cls;return e;}
function reset(){
 rev++;r=null;btn.disabled=true;check.hidden=true;check.querySelector('input').checked=false;$('jour-result').replaceChildren();$('jour-status').textContent='';
}
function set(id,file){
 mode=false;if(id==='jour-posts')posts=file;else accounts=file;reset();
 $(id+'-name').textContent=file?.name||'Chưa chọn tệp.';
}
for(const id of sources){
 $(id).onchange=e=>set(id,e.target.files?.[0]||null);
 const drop=$(id+'-drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
 drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');$(id).value='';if(e.dataTransfer?.files?.length!==1){reset();if(id==='jour-posts')posts=null;else accounts=null;mode=false;$(id+'-name').textContent='Chưa chọn tệp.';$('jour-status').textContent='Mỗi ô chỉ nhận một tệp Excel .xlsx.';return;}set(id,e.dataTransfer.files[0]);};
}
function clearSources(label){
 posts=null;accounts=null;
 for(const id of sources){$(id).value='';$(id+'-name').textContent=label;}
}
function updateScope(){
 const period=$('jour-period').value.trim();
 if(period===scope)return;
 const changed=/^\d{4}-(0[1-9]|1[0-2])$/.test(scope)||mode;
 scope=period;reset();
 if(changed){
  mode=false;clearSources('Chưa chọn tệp.');
  $('jour-status').textContent='Đã đổi kỳ. Chọn lại nhật ký và danh mục có số dư đúng kỳ mới.';
 }
}
$('jour-period').oninput=updateScope;$('jour-period').onchange=updateScope;
const fromArrays=(headers,data)=>data.map((row,i)=>({line:i+2,...Object.fromEntries(headers.map((key,j)=>[key,String(row[j]??'').trim()]))}));
// Excel accepts a trailing comma as a display-scale operator (÷1000);
 // grouping commas and quoted/escaped literal commas are not operators.
 const forbidScale=(cell,address,label,key)=>{
  if(cell?.t!=='n'||typeof cell.z!=='string')return;
  const operators=cell.z.normalize('NFKC').replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g,' ');
  if(/[0#?],+(?![0#?,])/.test(operators))
   throw Error(label+' · ô Excel '+address+' ('+key+'): định dạng hiển thị theo nghìn/triệu. Đối chiếu số VND nguyên từ sổ gốc; không tự nhân hoặc chia.');
 };
const auditedSource=async(file,{accountSheet=false}={})=>{
 if(!file)throw Error(accountSheet?'Thiếu danh mục tài khoản Excel.':'Thiếu nhật ký Excel.');
 const label=accountSheet?'Danh mục tài khoản':'Nhật ký';
 // Recover native Excel types after the shared workbook/container validation.
 let raw,sheetName;
 const reader={zipReader:VatInput.zipReader,async getSheets(checked){
  raw=await checked.arrayBuffer();
  const sheets=await VatInput.getSheets(checked);sheetName=sheets[0]?.name;return sheets;
 }};
 const rows=await XlsxWorkflow.readRows(file,{reader}), header=rows.find(r=>r.some(v=>v.trim()))?.map(v=>v.trim().toLowerCase())||[];
 const nkc=accountSheet?-1:JournalS03a.locate(rows);
 if(nkc>=0){
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellStyles:true,cellHTML:false,cellText:true});
  const sheet=book.Sheets[sheetName];
  if(!sheet||book.SheetNames.length!==1)throw Error('S03a-DNN: không xác minh được đúng worksheet.');
  // A hidden physical row with data makes the source's visible scope
  // ambiguous even when both posting totals and the carry row reconcile.
  const hidden=rows.findIndex((row,i)=>sheet['!rows']?.[i]?.hidden===true&&row.some(v=>v.trim()));
  if(hidden>=0)throw Error('S03a-DNN · dòng Excel '+(hidden+1)+': có dữ liệu ở dòng đang ẩn. Hiện lại các dòng và xác nhận phạm vi trước khi kiểm; không tự cộng hoặc bỏ dòng.');

  for(let i=nkc+1;i<rows.length;i++)for(const [col,key] of [[7,'Phát sinh Nợ'],[8,'Phát sinh Có']]){
   const address=XLSX.utils.encode_cell({r:i,c:col});
   forbidScale(sheet[address],address,'S03a-DNN',key);
  }
  return JournalS03a.read(rows,{book,sheet,sheetName,filename:file.name,X:XLSX,anchor:nkc});
 }
 const legs=!accountSheet&&(header.includes('ben')||header.includes('tai_khoan')),cols=accountSheet?Journal.accounts:legs?Journal.legCols:Journal.cols;
 if(header.length!==cols.length||new Set(header).size!==header.length||cols.some(c=>!header.includes(c)))throw Error(label+' · tiêu đề cần: '+cols.join(', ')+'.');
 const top=rows.findIndex(r=>r.some(v=>v.trim())), valid=[];
 const voucherCol=header.indexOf('chung_tu');
 const codeCols=(accountSheet||legs?['tai_khoan']:['tai_khoan_no','tai_khoan_co']).map(key=>[key,header.indexOf(key)]);
 const moneyCols=(accountSheet?['du_no_dau','du_co_dau']:['so_tien']).map(key=>[key,header.indexOf(key)]);
 const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellHTML:false,cellText:false,cellFormula:false});
 const native=book.Sheets[sheetName];
 if(!native||book.SheetNames.length!==1)throw Error(label+': không xác minh được kiểu ô Excel.');
 for(let i=top+1;i<rows.length;i++){
  const row=rows[i];if(!row.some(v=>v.trim()))continue;
  if(row.length>cols.length)throw Error('Dữ liệu ngoài cột khai báo ở dòng Excel '+(i+1)+'.');
  for(const [key,col] of moneyCols){
   const address=XLSX.utils.encode_cell({r:i,c:col}), cell=native[address];
   forbidScale(cell,address,label,key);
   if(cell?.t==='d'||(cell?.t==='n'&&typeof cell.z==='string'&&XLSX.SSF.is_date(cell.z)))
    throw Error(label+' · ô Excel '+address+' ('+key+'): không dùng ô ngày/giờ làm số tiền. Đối chiếu chứng từ và nhập lại số tiền đúng.');
  }
  for(const [key,col] of codeCols){
   const address=XLSX.utils.encode_cell({r:i,c:col}), cell=native[address];
   const value=row[col]?.trim();
   if(cell?.t==='n'&&(!/^\d+$/.test(value||'')||!Number.isSafeInteger(cell.v)||
      String(cell.v)!==value||XLSX.SSF.format(cell.z||'General',cell.v)!==value))
    throw Error(label+' · ô Excel '+address+' ('+key+'): mã tài khoản dạng số không hiển thị đúng như giá trị gốc. Đối chiếu mã và nhập lại dưới dạng Văn bản để giữ số 0 đầu hoặc ký hiệu.');
  }
  const voucher=accountSheet?null:row[voucherCol]?.trim();
  if(voucher){
   const address=XLSX.utils.encode_cell({r:i,c:voucherCol}), cell=native[address];
   if(cell?.t!=='s'||typeof cell.v!=='string'||cell.v.trim()!==voucher)
    throw Error('Nhật ký · ô Excel '+address+': mã chứng từ phải là Văn bản. Đối chiếu lại mã gốc (cả số 0 đầu) rồi nhập lại vào bản sao; không chỉ đổi định dạng ô.');
  }
  valid.push({line:i+1,...Object.fromEntries(cols.map(c=>[c,String(row[header.indexOf(c)]??'').trim()]))});
 }
 if(!accountSheet&&!valid.length)throw Error('Nhật ký Excel chưa có dữ liệu.');
 return {rows:valid,legs};
};
function lineTable(result){
 const parent=$('jour-result');
 const cols=['TK','Dư Nợ đầu','Dư Có đầu','Phát sinh Nợ','Phát sinh Có','Dư Nợ cuối','Dư Có cuối'];
 const table=elt('table',null,'jour-table');table.append(elt('caption','Bảng cân đối phát sinh để soát xét'));
 const head=elt('thead',null), hr=elt('tr',null);for(const c of cols){const t=elt('th',c);t.scope='col';hr.append(t);}head.append(hr);table.append(head);
 const body=elt('tbody',null);
 function row(values,footer=false){const n=elt('tr',null);values.forEach((v,i)=>{const c=elt(i===0?'th':'td',i===0?String(v):v===null?'—':fmt.format(v));if(i===0)c.scope='row';n.append(c);});return n;}
 for(const rowdata of result.lines.slice(0,120))body.append(row(rowdata));table.append(body);
 const foot=elt('tfoot',null);foot.append(row(['Tổng',...result.totals.slice(1)],true));table.append(foot);
 const wrap=elt('div',null,'jour-scroll');wrap.append(table);parent.append(wrap);
 if(result.lines.length>120)parent.append(elt('p','Xem trước 120 tài khoản. Tệp Excel sẽ có toàn bộ tài khoản.'));
 if(!result.opening)parent.append(elt('p','Không có số dư đầu kỳ, nên để trống dư đầu và dư cuối. Không giả định bằng 0.'));
}
function draw(result){
 const parent=$('jour-result');
 parent.append(elt('p',(result.isDemo?'Giả lập · ':'')+'Dòng đạt: '+result.accepted+' · Lỗi: '+result.issues.length+' · Cảnh báo: '+result.warnings.length));
 for(const [xs,label] of [[result.issues,'Lỗi chặn xuất'],[result.warnings,'Cảnh báo phải rà']])if(xs.length){
  parent.append(elt('h3',label));const ul=elt('ul',null);
  for(const v of xs.slice(0,50))ul.append(elt('li',v.source+(v.line?' · dòng dữ liệu '+v.line:'')+': '+v.reason));
  if(xs.length>50)ul.append(elt('li','Chỉ hiện 50 mục đầu. Rà các mục hiện có rồi chạy lại.'));parent.append(ul);
 }
 if(result.out)lineTable(result);
 const tooManyWarnings=result.warnings.length>50;
 if(tooManyWarnings)parent.append(elt('p','Không xuất khi số cảnh báo vượt phần xem. Rà từng nhóm trùng trong tệp gốc và chạy lại.'));
 check.hidden=!result.out||!result.warnings.length||tooManyWarnings;btn.disabled=!result.out||result.warnings.length>0;
 $('jour-status').textContent=result.out?'Đã đối chiếu tổng với các dòng nguồn.':'Chưa xuất được; kiểm tra lại các lỗi bên dưới.';
 if(result.s03a)parent.append(elt('p','Đã nhận dạng khung S03a-DNN TT133. '+(result.s03aFooter?'Tổng chuyển trang khớp. ':'Không có dòng tổng chuyển trang để kiểm độc lập. ')+'Không xác nhận đủ sổ hoặc tính đúng nghiệp vụ.'));
}
$('jour-run').onclick=async()=>{
 updateScope();reset();const run=rev;$('jour-status').textContent='Đang kiểm…';
 try{
  if(!mode&&!accounts)throw Error('Thiếu danh mục tài khoản Excel.');
  const [input,defs]=mode?[{rows:fromArrays(Journal.cols,Journal.seedPosts),legs:false},fromArrays(Journal.accounts,Journal.seedAccounts)]:
   await Promise.all([auditedSource(posts),auditedSource(accounts,{accountSheet:true}).then(v=>v.rows)]);
  if(run!==rev)return;
  r=Journal.review(input.rows,defs,scope,input.legs);r.isDemo=mode;r.s03a=input.trace??null;
  r.s03aFooter=input.footer===true;
  draw(r);
 }catch(e){if(run===rev)$('jour-status').textContent=e.message;}
};
function save(name,heads,sheet){JournalFrame.blank(name,sheet,heads);}
$('jour-sample-posts').onclick=()=>save('Mau-nhat-ky-trong.xlsx',Journal.cols,'Nhat ky');
$('jour-sample-accounts').onclick=()=>save('Mau-tai-khoan-trong.xlsx',Journal.accounts,'Danh muc');
if($('jour-sample-legs'))$('jour-sample-legs').onclick=()=>save('Mau-nhat-ky-nhieu-dong-trong.xlsx',Journal.legCols,'Nhat ky');
check.querySelector('input').onchange=e=>{btn.disabled=!r?.out||r.warnings.length>50||!e.target.checked;};
btn.onclick=()=>{try{if(!r?.out||r.warnings.length>50)return;const approval=check.querySelector('input').checked;
 JournalFrame.save((r.isDemo?'gia_lap_':'')+'can_doi_phat_sinh_soat_xet_'+r.period+'.xlsx',{
 'Can doi':Journal.resultRows(r,approval),
 'Pham vi':[['Kỳ',r.period],['Nguồn',r.isDemo?'Dữ liệu giả lập, không ghi sổ':'Tệp nguồn đã cung cấp'],
 ['Số dư đầu kỳ',r.opening?'Có, theo dữ liệu nhập':'Không có; dư đầu và cuối để trống'],
 ['Phạm vi','Soát xét bảng cân đối phát sinh; không khóa sổ hoặc lập BCTC.'],
 ...(r.s03a?[['Nguồn nhật ký','S03a-DNN TT133; '+(r.s03aFooter?'khớp tổng chuyển trang':'không có tổng chuyển trang')]]:[])],
 ...(r.s03a?{'Dong nguon S03a':JournalS03a.traceRows(r.s03a)}:{})});}catch(e){$('jour-status').textContent=e.message;}};
})();

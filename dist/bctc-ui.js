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
 // A handwritten balance may be one sheet. Only the documented two-sheet journal export
 // may auto-select a balance sheet; never pick a similarly named tab from an arbitrary workbook.
 function balanceReader(period,meta){
  return {zipReader:VatInput.zipReader,async getSheets(file){
   const sheets=await VatInput.getSheets(file);
   if(sheets.length!==2||!sheets.some(s=>s.name==='Can doi')||!sheets.some(s=>s.name==='Pham vi'))return sheets;
   const rows=sheets.find(s=>s.name==='Pham vi').rows;
   const text=v=>String(v??'').trim();
   const meaningful=rows.map(row=>row.map(text)).filter(row=>row.some(Boolean));
   const labels=['Kỳ','Nguồn','Số dư đầu kỳ','Phạm vi'];
   if(meaningful.length!==labels.length||meaningful.some((row,i)=>row[0]!==labels[i]||!row[1]||row.slice(2).some(Boolean)))
    throw Error('Sheet Pham vi không đúng cấu trúc xuất từ Kiểm nhật ký.');
   const [,source]=meaningful[1], stated=meaningful[0][1];
   if(source==='Dữ liệu giả lập, không ghi sổ')throw Error('Bảng cân đối giả lập từ Kiểm nhật ký không phải dữ liệu của đơn vị.');
   if(source!=='Tệp nguồn đã cung cấp')throw Error('Sheet Pham vi không có nhãn nguồn hợp lệ.');
   if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(stated)||stated!==period)
    throw Error('Kỳ trong sheet Pham vi là '+stated+'. Nhập kỳ đúng dạng YYYY-MM và khớp với bảng cân đối.');
   if(meaningful[2][1]!=='Có, theo dữ liệu nhập')
    throw Error('Bảng cân đối chưa có số dư đầu kỳ. Bổ sung trong Kiểm nhật ký; không tự giả định bằng 0.');
   meta.journalPeriod=stated;
   return sheets.filter(s=>s.name==='Can doi');
  }};
 }
 async function run(event){
  if(event)event.preventDefault();
  reset();const seq=revision,business=$('business').value.trim(),period=$('period').value.trim();
  painter($('status'),'Đang đối chiếu…');
  try{
   if(!business||!period)throw Error('Nhập đơn vị, phạm vi và kỳ làm việc.');
   const meta={};
   const data=await Promise.all([get(files.source,B.sourceCols,'bảng cân đối phát sinh',10001,balanceReader(period,meta)),get(files.mapping,B.mappingCols,'bảng phân loại')]);
   if(seq!==revision)return;
   result=B.reconcile(data[0],data[1],{mappingApproved:$('confirm').checked});
   result.journalPeriod=meta.journalPeriod;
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
     ...(result.journalPeriod?[['Kỳ ghi trong tệp Kiểm nhật ký',result.journalPeriod]]:[])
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

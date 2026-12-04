'use strict';
(()=>{
 const $=s=>document.getElementById('bctc-'+s), B=BalanceReconcile,E=SkillEngine;
 const groups={TAI_SAN:'Tài sản',NO_PHAI_TRA:'Nợ phải trả',VON_CHU_SO_HUU:'Vốn chủ sở hữu'};
 const sourceDemo=[
  ['112','600','0','0','100','500','0'],['211','1000','0','200','0','1200','0'],['214','0','200','0','100','0','300'],
  ['331','0','400','100','200','0','500'],['411','0','1000','100','0','0','900'],['TONG','1600','1600','400','400','1700','1700']
 ];
 const mapDemo=[
  ['112','TAI_SAN','THONG_THUONG'],['211','TAI_SAN','THONG_THUONG'],['214','TAI_SAN','GIAM_TRU'],
  ['331','NO_PHAI_TRA','THONG_THUONG'],['411','VON_CHU_SO_HUU','THONG_THUONG']
 ];
 const cellCols=['sheet','group','label_cell','label','opening','closing'];
 const files={}, defaults={}, money=new Intl.NumberFormat('vi-VN'),max=5*1024*1024;
 let revision=0, templateRun=0, result=null, demo=false, filling=false;
 const node=(tag,txt)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;return el;};
 const painter=(group,value)=>{group.textContent=value;};
 function setButtons(){
  $('download').disabled=!result?.out;
  $('fill').disabled=!result?.out||demo||!files.template||!files.cells||filling;
  $('demo-fill').hidden=!demo||!result?.out;
  $('demo-fill').disabled=!demo||!result?.out||filling;
 }
 function resetTemplate(){templateRun++;filling=false;painter($('template-status'),'');setButtons();}
 function reset(){revision++;result=null;resetTemplate();$('result').replaceChildren();painter($('status'),'Chưa kiểm.');}
 for(const id of ['source','mapping','template','cells']){
  defaults[id]=$(id+'-name').textContent;
  const basic=id==='source'||id==='mapping', drop=$(id+'-drop');
  const set=(file,msg)=>{
   if(basic&&demo){demo=false;$('confirm').checked=false;for(const k of ['source','mapping'])painter($(k+'-name'),files[k]?.name||defaults[k]);}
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
 for(const id of ['business','period','confirm'])$(id).oninput=reset;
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
  painter($('status'),'Đã đối chiếu khớp theo phân loại đã duyệt. Chưa phải báo cáo nộp.');
 }
 async function get(file,cols,name,allowExcel){
  if(!file||file.size>max||file.size<=0)throw Error('Chọn '+name+' có dung lượng tối đa 5 MiB.');
  if(/\.csv$/i.test(file.name)){
   const s=await file.text();if(s.includes('\uFFFD'))throw Error('CSV không đọc được theo UTF-8.');
   return B.parse(s,cols,E.csv);
  }
  if(!allowExcel||!/\.xlsx$/i.test(file.name))throw Error('Định dạng không hợp lệ cho '+name+'.');
  // Verify cell types before the shared reader converts raw OOXML values to strings.
  const raw=await file.arrayBuffer(), input={name:file.name,arrayBuffer:async()=>raw};
  const packed=await VatInput.zipReader(input);
  if(packed.entries.some(n=>/vbaProject|macrosheets|externalLinks|connections\.xml|^xl\/embeddings\//i.test(n)))throw Error('Không nhận bảng có macro, liên kết ngoài, kết nối dữ liệu hoặc tệp nhúng.');
  const paths=packed.entries.filter(p=>/^xl\/worksheets\/[^/]+\.xml$/i.test(p));
  if(paths.length!==1)throw Error('Tệp '+name+' phải có đúng một worksheet dữ liệu.');
  const worksheet=VatInput.xmlDoc(await packed(paths[0]));
  for(const cell of VatInput.els(worksheet,'c')){
   const type=cell.getAttribute('t');
   if(type&&!['n','s','inlineStr','str'].includes(type))throw Error('Ô '+(cell.getAttribute('r')||'?')+' không phải số hoặc văn bản. Sửa ô lỗi/logic/ngày trước khi nhập.');
   if(!type||type==='n'){
    const rawN=VatInput.els(cell,'v')[0]?.textContent??'';
    if(rawN&&/^\d{16,}$/.test(rawN))throw Error('Ô '+(cell.getAttribute('r')||'?')+' vượt 15 chữ số Excel. Hãy đối chiếu lại số gốc rồi dùng CSV UTF-8 hoặc lưu ô dạng văn bản.');
   }
  }
  const sheets=await VatInput.getSheets(input);
  if(sheets.length!==1)throw Error('Tệp '+name+' phải có đúng một worksheet dữ liệu.');
  return B.parse('',cols,()=>sheets[0].rows);
 }
 async function run(event){
  if(event)event.preventDefault();
  reset();const seq=revision,business=$('business').value.trim(),period=$('period').value.trim();
  painter($('status'),'Đang đối chiếu…');
  try{
   if(!business||!period)throw Error('Nhập đơn vị, phạm vi và kỳ làm việc.');
   const data=demo?[B.parse(E.safeCsv([B.sourceCols,...sourceDemo]),B.sourceCols,E.csv),B.parse(E.safeCsv([B.mappingCols,...mapDemo]),B.mappingCols,E.csv)]:
    await Promise.all([get(files.source,B.sourceCols,'bảng cân đối phát sinh',true),get(files.mapping,B.mappingCols,'bảng phân loại',true)]);
   if(seq!==revision)return;
   result=B.reconcile(data[0],data[1],{mappingApproved:demo||$('confirm').checked});
   draw(result,business,period);setButtons();
  }catch(e){if(seq===revision)painter($('status'),e.message);}
 }
 function download(name,blob){
  const url=URL.createObjectURL(blob),anchor=node('a');anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const asCsv=text=>new Blob([text],{type:'text/csv;charset=utf-8'});
 $('run').onclick=run;
 $('demo').onclick=()=>{
  demo=true;for(const id of ['source','mapping']){files[id]=null;$(id).value='';painter($(id+'-name'),'Đang dùng dữ liệu giả.');}
  $('business').value='Đơn vị giả lập · báo cáo riêng';$('period').value='07/2026 (giả lập)';$('confirm').checked=false;return run();
 };
 $('sample-source').onclick=()=>download('can_doi_phat_sinh_gia_lap.csv',asCsv(E.safeCsv([B.sourceCols,...sourceDemo])));
 $('sample-mapping').onclick=()=>download('phan_loai_tai_khoan_gia_lap.csv',asCsv(E.safeCsv([B.mappingCols,...mapDemo])));
 $('download').onclick=()=>{
  if(!result?.out)return;
  const auditHeader=E.safeCsv([['don_vi',$('business').value.trim()],['ky',$('period').value.trim()],['muc_dich','SOAT_XET_NOI_BO']]);
  download('bang_can_doi_soat_xet_noi_bo.csv',asCsv(auditHeader+'\r\n\r\n'+B.output(result).slice(1)));
 };
 async function fill(useDemo){
  if(!result?.out||filling||useDemo!==demo)return;
  const token=++templateRun;filling=true;setButtons();
  painter($(useDemo?'status':'template-status'),'Đang kiểm mẫu và điền số…');
  try{
   if(typeof BctcTemplate==='undefined')throw Error('Chưa tải được bộ điền mẫu. Hãy tải lại trang.');
   let f,data;
   if(useDemo){const sample=BctcTemplate.demo(); f=sample.file;data=sample.mapping;}
   else{
    f=files.template;
    if(!f||f.size>max||!f.size||!/\.xlsx$/i.test(f.name))throw Error('Chọn mẫu XLSX tối đa 5 MiB.');
    const rows=await get(files.cells,cellCols,'bảng vị trí ô',false);
    data=rows.map(x=>({sheet:x.sheet,group:x.group,labelCell:x.label_cell,label:x.label,opening:x.opening,closing:x.closing}));
   }
   if(token!==templateRun)return;
   const {name,blob,cellsWritten}=await BctcTemplate.fill(f,data,result);
   if(token!==templateRun)return;
   download(useDemo?'BCTC-GIA-LAP-KHONG-NOP.xlsx':name,blob);painter($(useDemo?'status':'template-status'),'Đã điền '+cellsWritten+' ô số. '+(useDemo?'Tệp giả lập, không dùng để nộp.':'Tải bản sao để kiểm lại trước khi dùng.'));
  }catch(e){if(token===templateRun)painter($(useDemo?'status':'template-status'),e.message);}
  finally{if(token===templateRun){filling=false;setButtons();}}
 }
 $('fill').onclick=()=>fill(false);
 $('demo-fill').onclick=()=>fill(true);
})();

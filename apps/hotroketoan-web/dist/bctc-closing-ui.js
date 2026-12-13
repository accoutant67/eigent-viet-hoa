'use strict';
(()=>{
 const el=k=>document.getElementById('closing-'+k),W=BctcClosingWorkbook;
 const kinds=['b02','postings','balance'];
 const picked={};
 const sumCols=new Set(['profit_after_tax','amount','ending_debit','ending_credit']);
 let epoch=0,current=null;
 function reset(msg='Chưa kiểm.'){
  epoch++;current=null;el('save').disabled=true;el('status').textContent=msg;el('issues').replaceChildren();
 }
 async function importFile(kind,picked){
  let raw, source;
  const reader={zipReader:VatInput.zipReader,async getSheets(file){raw=await file.arrayBuffer();source=await VatInput.getSheets(file);return source;}};
  const cols=W.fields[kind];
  const rows=await XlsxWorkflow.read(picked,{reader,columns:cols,maxRows:kind==='postings'?10000:1});
  const header=source[0].rows.find(r=>r.some(x=>String(x).trim())).map(v=>String(v).trim().toLowerCase());
  const wb=XLSX.read(raw,{type:'array',cellHTML:false,cellText:false,cellFormula:false});
  const sh=wb.Sheets[source[0].name];
  for(const row of rows)for(const col of cols){
   if(!row[col])continue;
   const cell=sh?.[XLSX.utils.encode_cell({r:row.line-1,c:header.indexOf(col)})];
   const text=cell?.t==='s'&&typeof cell.v==='string'&&cell.v.trim()===row[col];
   const exactNumber=sumCols.has(col)&&cell?.t==='n'&&Number.isSafeInteger(cell.v)&&Math.abs(cell.v)<=999999999999999&&/^-?\d{1,15}$/.test(row[col])&&String(cell.v)===row[col];
   if(!text&&!exactNumber)
    throw Error('Cột '+col+' dòng '+row.line+' cần giữ giá trị gốc dạng Văn bản.');
  }
  return rows;
 }
 function show(input,isDemo){
  const result=BctcClosingCheck.verify(input),fmt=x=>x===null?'chưa xác định':x.toLocaleString('vi-VN')+' VND';
  el('status').textContent=(isDemo?'Giả lập · ':'')+(result.ok?'Khớp nội bộ. ':'Chưa khớp, không xuất báo cáo đạt. ')+
   'B02: '+fmt(result.profitAfterTax)+' · Đã kết chuyển: '+fmt(result.posted)+' · Chênh: '+fmt(result.difference)+
   ' · Dư Nợ: '+fmt(result.endingDebit)+' · Dư Có: '+fmt(result.endingCredit)+'.';
  for(const issue of result.issues){
   const li=document.createElement('li');li.textContent=(issue.row?'Dòng dữ liệu '+issue.row+': ':'')+issue.detail;el('issues').append(li);
  }
  if(result.ok){current={input,result,isDemo};el('save').disabled=false;}
 }
 for(const k of kinds)el(k).addEventListener('change',()=>{
  const file=el(k).files[0];
  if(!file)return;
  picked[k]=file;el('reviewed').checked=false;el(k).value='';el(k+'-name').textContent=file.name;reset();
 });
 el('reviewed').addEventListener('change',()=>reset());
 for(const k of kinds)el('tpl-'+k).onclick=()=>XlsxWorkflow.save('MAU_GIA_LAP_'+k.toUpperCase()+'.xlsx',{Data:W.demo()[k]});
 function demo(wrong){
  reset();const d=W.demo();if(wrong)d.postings[2][W.fields.postings.indexOf('amount')]='19';
  show(W.toInput(...kinds.map(k=>W.toRecords(d[k])),true),true);
 }
 el('demo').onclick=()=>demo(false);el('mismatch').onclick=()=>demo(true);
 el('run').onclick=async()=>{
  reset('Đang đọc Excel trên thiết bị…');const token=epoch;
  try{
   if(!el('reviewed').checked)throw Error('Cần xác nhận ba nguồn và phạm vi trước khi chạy.');
   const data=await Promise.all(kinds.map(async k=>{
    try{return await importFile(k,picked[k]);}
    catch(e){throw Error(({b02:'B02',postings:'Nhật ký',balance:'Số dư'})[k]+': '+e.message);}
   }));
   if(epoch===token)show(W.toInput(...data,true),false);
  }catch(e){if(epoch===token)el('status').textContent=e.message;}
 };
 el('save').onclick=()=>{if(current)XlsxWorkflow.save(current.isDemo?'GIA_LAP_KET_CHUYEN.xlsx':'SOAT_KET_CHUYEN_NOI_BO.xlsx',W.report(current.input,current.result,current.isDemo));};
})();

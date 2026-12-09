'use strict';
(()=>{
 const get=id=>document.getElementById('tncn-'+id);
 const mk=(tag,value)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=String(value);return e;};
 let files=[],last=null,rev=0;
 function clear(msg=''){
  rev++;last=null;get('download').disabled=true;get('trace').disabled=true;get('status').textContent=msg;get('rows').replaceChildren();
 }
 function setFiles(list){
  files=Array.from(list);get('file').value='';clear();
  get('name').textContent=files.length?files.length+' tệp đã chọn.':'Chưa chọn tệp.';
 }
 const num=new Intl.NumberFormat('vi-VN');
 function draw(x){
  last=x;get('download').disabled=!x.totals.length;get('trace').disabled=false;
  const total=num.format(x.summary.taxable), tax=num.format(x.summary.withheld);
  get('status').textContent=x.ledger.length+' dòng nguồn · '+x.summary.include+' đã cộng · '+x.exceptions+' cần rà · Thu nhập chịu thuế đã xác minh: '+total+' ₫ · Thuế đã khấu trừ: '+tax+' ₫. '+(x.exceptions?'Tổng tạm tính chỉ từ dòng đã qua kiểm tra. ':'')+'Hiện tối đa 100 người.';
  for(const u of x.totals.slice(0,100)){
   const tr=mk('tr');
   for(const v of [u.cccd,u.name,num.format(u.taxable),num.format(u.withheld),u.netCount===u.count?num.format(u.net):'Chưa đủ nguồn',u.count,u.hasHeld])tr.append(mk('td',v));
   get('rows').append(tr);
  }
 }
 function download(name,data,kind){
  TncnFrame.save(name,data,kind);
 }
 async function readNativeAmounts(file){
  let raw,modelName;
  const reader={zipReader:VatInput.zipReader,async getSheets(checked){
   raw=await checked.arrayBuffer();
   const models=await VatInput.getSheets(checked);modelName=models[0]?.name;return models;
  }};
  const cells=await XlsxWorkflow.readRows(file,{reader});
  const rows=TncnCore.fromRows(cells,file.name);
  const headers=cells.map(r=>r.map(x=>String(x??'').trim().toLowerCase()));
  const top=headers.findIndex(r=>TncnCore.header.every(k=>r.includes(k)));
  const head=headers[top];
  const cols=TncnCore.amountColumns.map(k=>[k,head?.indexOf(k)??-1]);
  if(cols.some(([,c])=>c<0))throw Error('Không đối chiếu được cột tiền trên Excel.');
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellStyles:true,cellHTML:false,cellText:true,cellFormula:false});
  const sheet=book.Sheets[modelName];
  if(!sheet||book.SheetNames.length!==1)throw Error('Không đối chiếu được kiểu ô của Excel.');
  const hiddenCol=TncnCore.header.map(k=>head.indexOf(k)).sort((a,b)=>a-b)
   .find(c=>sheet['!cols']?.[c]?.hidden===true);
  if(hiddenCol!==undefined)
   throw Error('Sheet '+modelName+' · cột Excel '+XLSX.utils.encode_col(hiddenCol)+' đang ẩn và thuộc bảng lương cần đối chiếu. Hiện cột và xác minh phạm vi trước khi tải lại.');
  const hiddenRow=cells.findIndex((r,i)=>i>=top&&sheet['!rows']?.[i]?.hidden===true&&r.some(x=>String(x??'').trim()));
  if(hiddenRow>=0)
   throw Error('Sheet '+modelName+' · dòng Excel '+(hiddenRow+1)+' đang ẩn và có dữ liệu. Bỏ lọc, hiện dòng và xác minh phạm vi trước khi tải lại.');
  for(const row of rows){
   if(row.fileError)continue;
   const keyAddress=XLSX.utils.encode_cell({r:row.line-1,c:head.indexOf('ma_bang_luong')});
   const codeCell=sheet[keyAddress], display=codeCell?.w;
   // Excel numeric zero padding is evidence of ambiguity, not authorization to rewrite a source key.
   if(codeCell?.t==='n'&&typeof display==='string'&&/^0\d{1,99}$/.test(display)&&
    /^\d{1,15}$/.test(row.ma_bang_luong)&&display!==row.ma_bang_luong&&
    display.replace(/^0+(?=\d)/,'')===row.ma_bang_luong){
     row.maskedPayrollCode={address:keyAddress,display};
   }
   for(const [k,c] of cols){
    if(!row[k])continue;
    const address=XLSX.utils.encode_cell({r:row.line-1,c}),cell=sheet[address];
    if(cell?.t==='d'||(cell?.t==='n'&&typeof cell.z==='string'&&XLSX.SSF.is_date(cell.z))){
     (row.nativeAmountDateCells??={})[k]=address;
    }
    // Remove locale-only tokens and explicit đồng before checking other currency markers.
    const fmt=typeof cell?.z==='string'?cell.z.replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu,''):'';
    if(cell?.t==='n'&&(/\[\$/.test(fmt)||
     [...fmt.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
     /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(fmt))){
     (row.nativeAmountForeignCells??={})[k]=address;
    }
    if(cell?.t==='n'&&typeof cell.z==='string'&&/%/.test(cell.z.replace(/"[^"]*"|\\.|_.|\*./g,''))){
     (row.nativeAmountPercentCells??={})[k]=address;
    }
   }
  }
  return rows;
 }
 async function run(){
  clear('Đang đọc dữ liệu trên thiết bị…');
  const gen=rev, year=get('year').value, list=files.slice();
  try{
   if(!/^20\d{2}$/.test(year.trim()))throw Error('Nhập năm cần đối chiếu (YYYY).');
   if(!list.length)throw Error('Chọn tệp Excel .xlsx.');
   if(list.length>30||list.reduce((n,f)=>n+f.size,0)>20*1024*1024)throw Error('Tối đa 30 tệp, tổng 20 MiB.');
   const rows=[];
   for(const f of list){
    try{
     rows.push(...await readNativeAmounts(f));
    }catch(e){rows.push({source:f.name,line:0,fileError:e.message||'Không đọc được tệp'});}
    if(gen!==rev)return;
    if(rows.length>20000)throw Error('Quá 20.000 dòng, hãy chia thành nhiều lần đối chiếu.');
   }
   if(gen===rev)draw(TncnCore.review(rows,year));
  }catch(e){if(gen===rev)get('status').textContent=e.message;}
 }
 get('file').addEventListener('change',e=>setFiles(e.target.files));
 get('year').addEventListener('input',()=>clear());
 get('drop').addEventListener('dragover',e=>e.preventDefault());
 get('drop').addEventListener('drop',e=>{e.preventDefault();setFiles(e.dataTransfer.files);});
 get('run').onclick=run;
 get('template').onclick=()=>download('Mau-TNCN-nguon-luong-trong.xlsx',[TncnCore.header],'source');
 get('download').onclick=()=>{if(last&&last.totals.length)download('TNCN_SOAT_XET_'+last.year+'.xlsx',TncnCore.exportSummary(last),'summary');};
 get('trace').onclick=()=>{if(last)download('TNCN_NHAT_KY_DONG_'+last.year+'.xlsx',TncnCore.exportTrace(last),'trace');};
 get('reset').onclick=()=>{setFiles([]);get('year').value='';};
})();

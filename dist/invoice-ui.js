'use strict';
(()=>{
 const get=id=>document.getElementById('inv-'+id);
 const make=(tag,value)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=String(value);return e;};
 let files=[],results=null,tick=0;
 function clear(msg=''){
  tick++;results=null;get('report').disabled=true;get('summary').textContent=msg;get('rows').replaceChildren();
 }
 function setFiles(list){
  files=Array.from(list);get('file').value='';clear();
  get('names').textContent=files.length+' tệp đã chọn.';
 }
 function draw(out){
  results=out;get('report').disabled=false;
  const n=out.filter(r=>r.flags.length>0).length;
  get('summary').textContent=out.length+' mục · '+n+' mục cần rà · '+(out.length-n)+' mục không phát hiện sai lệch cơ bản. Chỉ hiện tối đa 100 mục; Excel có đầy đủ.';
  const unavailable=out.filter(r=>r.flags.some(flag=>flag.code==='TEP')).length;
  if(unavailable)get('summary').textContent+=' Báo cáo chưa đủ tệp nguồn: '+unavailable+' tệp không đưa được vào đối chiếu. Excel vẫn tải được để xem lỗi từng tệp.';
  const target=get('rows');target.replaceChildren();
  for(const r of out.slice(0,100)){
   const row=make('tr');
   for(const v of [r.source,r.line,r.ngay,r.so,r.ky_hieu,r.tong,r.flags.length?r.flags.map(x=>x.info).join(' '):'Không phát hiện sai lệch cơ bản'])row.append(make('td',v??''));
   target.append(row);
  }
 }
 function fileProblem(file,error){
  return {source:file.name,line:0,ngoai_le:'Tệp không đọc được: '+(error.message||'không rõ lỗi')};
 }
 async function excel(f){
  let raw,name;
  const reader={zipReader:VatInput.zipReader,async getSheets(checked){
   raw=await checked.arrayBuffer();
   const sheets=await VatInput.getSheets(checked);name=sheets[0]?.name;return sheets;
  }};
  const lines=await XlsxWorkflow.readRows(f,{maxRows:20000,reader}), batch=InvoiceCore.tabular(lines,f.name);
  const X=globalThis.XLSX, book=X.read(raw,{type:'array',raw:true,cellNF:true,cellHTML:false,cellText:false});
  if(book.SheetNames.length!==1||!book.Sheets[name])throw Error('Không xác minh được kiểu ô Excel của bảng hóa đơn.');
  const sheet=book.Sheets[name], trim=x=>String(x??'').trim().toLowerCase();
  const keys=lines.find(r=>InvoiceCore.fields.every(k=>r.some(x=>trim(x)===k))).map(trim);
  for(const [field,role,code] of [['mst_mua','bên mua','KIEU_O_MST_MUA'],['mst_ban','bên bán','KIEU_O_MST_BAN']]){
   const column=keys.indexOf(field);if(column<0)continue;
   for(const r of batch){
    if(!r[field])continue;
    const addr=X.utils.encode_cell({r:r.line-1,c:column}),cell=sheet[addr];
    // A numeric cell with a custom display can expose a different branch
    // than the raw value. Keep the source for review; never infer an MST.
    const fmt=cell?.z||'General';
    if(cell?.t!=='n'||/^general$/i.test(fmt))continue;
    let differs=true;
    try{
     const shown=X.SSF.format(fmt,cell.v);
     // A display-only hyphen preceding the same branch digits is harmless.
     differs=shown!==r[field]&&InvoiceCore.buyer(shown)!==InvoiceCore.buyer(r[field]);
    }catch(_){/* hold only this row */}
    if(differs)(r.excelIssues??=[]).push({code,info:name+'!'+addr+' ('+field+
      '): định dạng ô số làm thay đổi hiển thị hoặc chưa xác minh được. Đối chiếu MST '+role+
      ' (gồm mã chi nhánh nếu có) rồi nhập lại dạng Văn bản; không tự suy mã.'+
      (field==='mst_ban'?' Chưa kiểm trùng cho dòng này.':'')});
   }
  }

  for(const r of batch)for(const key of ['tien_hang','tien_thue','tong']){
   const addr=X.utils.encode_cell({r:r.line-1,c:keys.indexOf(key)}),cell=sheet[addr];
   if(r[key]===''||!cell)continue;
   const fmt=cell.z??'General', date=cell.t==='d'||X.SSF.is_date(fmt);
   // Ignore empty currency tokens used only to mark a locale, e.g. [$-409].
   const tokens=[...fmt.matchAll(/\[\$([^\]]*)\]/gu)].map(m=>m[1].split('-')[0].trim()).filter(Boolean);
   const bare=fmt.replace(/\[\$[^\]]*\]/gu,'');
   const foreign=tokens.some(x=>!/^vnd$|^[₫đ]$/iu.test(x))||
    /[$€£¥₹₩₽฿₱₺₴]|\b(?:USD|EUR|GBP|JPY|CNY|KRW|SGD|HKD|AUD|CAD|THB|TWD)\b/iu.test(bare);
   // In a numeric Excel mask, % is a display-scale operator. Ignore
   // literal percent symbols (quoted/escaped), spacing directives and tags.
   const percent=cell.t==='n'&&/%/.test(fmt.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g,' '));
   if(date||foreign||percent){
    const reason=date?'ô ngày/giờ, không dùng số sê-ri làm tiền.':
     percent?'ô đang hiển thị phần trăm, không dùng tỷ lệ làm tiền. Xác minh số tiền trên hóa đơn gốc.':
     'kiểu hiển thị tiền tệ khác hoặc chưa rõ; đối chiếu đơn vị và số gốc.';
    (r.excelIssues??=[]).push({code:'KIEU_O_TIEN',info:name+'!'+addr+' ('+key+'): '+reason});
    r[key]='';
   }
  }
  return batch;
 }
 async function run(){
  clear('Đang đọc dữ liệu trên thiết bị…');const stamp=tick,current=files.slice();
  try{
   const p=get('period').value,buyer=get('buyer').value;InvoiceCore.period(p);InvoiceCore.buyer(buyer);
   if(!current.length)throw Error('Chọn ít nhất một Excel .xlsx hoặc XML.');
   if(current.length>50||current.reduce((s,f)=>s+f.size,0)>25*1024*1024)throw Error('Tối đa 50 tệp và 25 MiB tổng cộng.');
   const rows=[];
   for(const f of current){
    try{
     if(f.size>8*1024*1024)throw Error('Tệp vượt 8 MiB.');
     if(!/\.(xlsx|xml)$/i.test(f.name))throw Error('Chỉ hỗ trợ Excel .xlsx và XML.');
     const batch=/\.xlsx$/i.test(f.name)
      ?await excel(f)
      :InvoiceCore.xml(f.name,new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()));
     if(rows.length+batch.length>20000)throw RangeError('Vượt 20.000 dòng; chia theo đợt nhỏ hơn.');
     rows.push(...batch);
    }catch(e){if(e instanceof RangeError)throw e;rows.push(fileProblem(f,e));}
    if(stamp!==tick)return;
   }
   if(stamp===tick){
    const out=InvoiceCore.analyze(rows,p,buyer);
    for(const r of out)if(r.excelIssues)r.flags.push(...r.excelIssues);
    draw(out);
   }
  }catch(e){if(stamp===tick)get('summary').textContent=e.message;}
 }
 const sampleRows=items=>[[...InvoiceCore.fields,'mst_mua','tien_te'],...items.map(r=>[...InvoiceCore.fields.map(k=>r[k]),r.mst_mua??'',r.tien_te??'VND'])];
 function download(name,sheet,rows){
  try{InvoiceFrame.save(name,{[sheet]:rows},{blank:sheet==='HoaDon'});}catch(e){get('summary').textContent=e.message;}
 }
 get('file').addEventListener('change',e=>setFiles(e.target.files));
 get('period').addEventListener('input',()=>clear());
 get('buyer').addEventListener('input',()=>clear());
 get('drop').addEventListener('dragover',e=>e.preventDefault());
 get('drop').addEventListener('drop',e=>{e.preventDefault();setFiles(e.dataTransfer.files);});
 get('run').addEventListener('click',run);
 get('template').addEventListener('click',()=>download('Mau-hoa-don-trong.xlsx','HoaDon',sampleRows([])));
 get('report').addEventListener('click',()=>{if(results)download(results.some(r=>r.flags.some(f=>f.code==='TEP'))?'SOAT_XET_HOA_DON_CHUA_DU_TEP.xlsx':'SOAT_XET_HOA_DON.xlsx','SoatXet',InvoiceCore.exportRows(results));});
 get('reset').addEventListener('click',()=>{setFiles([]);get('period').value='';get('buyer').value='';});
})();

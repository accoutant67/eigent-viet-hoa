'use strict';
(()=>{
const $=id=>document.getElementById(id), core=BctcReview, kinds=['report','journal','bank'];
const labels={report:'BCTC',journal:'Nhật ký chung',bank:'Sao kê'};
const stringify=x=>typeof x==='bigint'?x.toString():x;
const fmt=new Intl.NumberFormat('vi-VN');
const pretty=v=>typeof v==='bigint'?fmt.format(v):v;
const add=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
const result=$('check-result'), run=$('check-run'), save=$('check-save'), confirm=$('scope-confirm');
const status=$('check-status');
const fileIds=kinds.flatMap(x=>[x+'-file']);
const sourceColumns={
 PhamVi:new Set(core.head),NhatKy:new Set(['ngay','chung_tu','tk_no','tk_co','ma_sao_ke']),
 SaoKe:new Set(['ngay','ma_sao_ke','chieu']),TamDoiChieu:new Set(['ma'])
};
function nonVndNumberFormat(value){
 const f=value.normalize('NFKC')
  .replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu,'');
 return /\[\$/.test(f)||[...f.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
  /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(f);
}
let revision=0, rendered=null;
function invalidate(){
 revision++;rendered=null;save.disabled=true;run.disabled=false;
 result.replaceChildren();status.textContent='Chưa kiểm.';
}
for(const id of fileIds)$(id).addEventListener('change',()=>{confirm.checked=false;invalidate();});
confirm.addEventListener('change',invalidate);
async function load(kind,file){
 if(!file||!/\.xlsx$/i.test(file.name)||!file.size||file.size>5*1024*1024)
   throw Error(labels[kind]+': chọn tệp .xlsx tối đa 5 MiB.');
 const bytes=await file.arrayBuffer();
 if(bytes.byteLength!==file.size)throw Error(labels[kind]+': kích thước tệp không khớp.');
 const f={name:file.name,size:bytes.byteLength,arrayBuffer:async()=>bytes};
 const zip=await VatInput.zipReader(f);
 if(zip.entries.some(p=>/vbaProject|macrosheet|externalLinks|connections\.xml|^_xmlsignatures|^xl\/embeddings\//i.test(p)))
  throw Error(labels[kind]+': không đọc tệp có macro, liên kết ngoài, chữ ký hoặc tệp nhúng.');
 const sheets=await VatInput.getSheets(f);
 // The shared OOXML decoder intentionally returns strings; inspect native types as
 // well so identifiers with a numeric/display format never match another party/entry.
 const typed=XLSX.read(bytes,{type:'array',cellText:false,cellHTML:false,cellFormula:false,cellNF:true});
 for(const sh of sheets){
  const t=typed.Sheets[sh.name], expected=core.specs[kind][sh.name];
  if(!expected||!t)continue; // Unknown sheets rejected by the core.
  const texts=sourceColumns[sh.name]??new Set();
  const numeric=new Set(sh.name==='TamDoiChieu'?['dau_ky','cuoi_ky']:sh.name==='SoDu'?['dau_ky','cuoi_ky']:sh.name==='NhatKy'||sh.name==='SaoKe'?['so_tien']:[]);
  for(let i=1;i<sh.rows.length;i++){
   const row=sh.rows[i];
   if(!row.some(x=>String(x??'').trim()))continue;
   expected.forEach((k,j)=>{
    const raw=String(row[j]??'').trim(),ref=XLSX.utils.encode_cell({r:i,c:j}),native=t[ref];
    if(raw&&texts.has(k)&&(native?.t!=='s'||typeof native.v!=='string'||native.v.trim()!==raw))
      throw Error(labels[kind]+' · '+sh.name+'!'+ref+': lưu mã hoặc ngày theo mẫu dưới dạng Văn bản; không dùng định dạng hiển thị để thay giá trị gốc.');
    if(raw&&numeric.has(k)&&native?.t==='n'&&typeof native.z==='string'&&/%/.test(native.z.replace(/"[^"]*"|\\.|_.|\*./g,'')))
      throw Error(labels[kind]+' · '+sh.name+'!'+ref+': ô phần trăm không phải số tiền VND; đối chiếu lại chứng từ gốc.');
    if(raw&&numeric.has(k)&&native?.t==='n'&&typeof native.z==='string'&&XLSX.SSF.is_date(native.z))
      throw Error(labels[kind]+' · '+sh.name+'!'+ref+': ô ngày/giờ không phải số tiền.');
    if(raw&&numeric.has(k)&&native?.t==='n'&&typeof native.z==='string'&&nonVndNumberFormat(native.z))
      throw Error(labels[kind]+' · '+sh.name+'!'+ref+': ô có định dạng ngoại tệ hoặc đơn vị tiền chưa xác minh. Đối chiếu số VND gốc; không tự quy đổi.');
   });
  }
 }
 return sheets;
}
function table(caption,cols,rows){
 const frame=add('div','');frame.className='check-scroll';
 const t=add('table','');t.append(add('caption',caption));
 const h=add('thead',''), line=add('tr','');
 for(const c of cols){const th=add('th',c);th.scope='col';line.append(th);}
 h.append(line);t.append(h);
 const body=add('tbody','');
 for(const row of rows){const tr=add('tr','');for(const value of row)tr.append(add('td',pretty(value??'')));body.append(tr);}
 t.append(body);frame.append(t);result.append(frame);
}
const marks=r=>[r.ok?'Khớp':'Cần rà',r.label,r.actual,r.expected,r.delta,r.source];
const pair=r=>[r.id,r.reason,r.journal?.loc??'',r.journal?.ngay??'',r.journal?.chieu??'',r.journal?.sum??'',r.bank?.loc??'',r.bank?.ngay??'',r.bank?.chieu??'',r.bank?.sum??''];
const summaryHead=['Trạng thái','Phép kiểm','Số quan sát','Số đối chiếu','Chênh lệch (VND)','Dòng nguồn'];
const detailHead=['Mã sao kê','Kết quả','Nguồn NKC','Ngày NKC','Chiều NKC','Tiền NKC (VND)','Nguồn sao kê','Ngày sao kê','Chiều sao kê','Tiền sao kê (VND)'];
function paint(r){
 const misses=r.movements.filter(x=>!x.ok);
 const matched=r.movements.length-misses.length;
 status.textContent=r.differences?'Có '+r.differences+' sai lệch cần rà; không tự điều chỉnh.':'Không thấy sai lệch trong các phép kiểm này.';
 const scope=r.scope;
 result.append(add('p','Kỳ '+scope.tu_ngay+' đến '+scope.den_ngay+' · '+r.countJournal+' dòng NKC · '+matched+' giao dịch khớp · '+misses.length+' giao dịch cần rà.'));
 table('Các phép kiểm số tổng',summaryHead,r.checks.map(marks));
 const top=misses.length?misses.slice(0,25):r.movements.slice(0,10);
 if(top.length)table('Dòng giao dịch '+(misses.length?'cần rà (tối đa 25 dòng)':'khớp (tối đa 10 dòng)'),detailHead,top.map(pair));
 else result.append(add('p','Không có giao dịch trong tệp. Các phép kiểm chỉ dựa trên số dư, theo xác nhận phạm vi.'));
 result.append(add('p','Excel có đủ mọi dòng đã kiểm. Không phân loại nghiệp vụ, bút toán, thuộc tính báo cáo hay công nợ khác.'));
}
run.addEventListener('click',async()=>{
 invalidate();const id=revision;
 if(!confirm.checked){status.textContent='Cần xác nhận phạm vi và nguồn trước khi kiểm.';return;}
 run.disabled=true;status.textContent='Đang đọc Excel và đối chiếu…';
 try{
   const sheets=await Promise.all(kinds.map(k=>load(k,$(k+'-file').files?.[0])));
   if(id!==revision)return;
   const review=core.examine(Object.fromEntries(kinds.map((k,i)=>[k,sheets[i]])));
   paint(review);rendered=review;save.disabled=false;
 }catch(e){if(id===revision)status.textContent='Chưa kiểm được: '+e.message;}
 finally{if(id===revision)run.disabled=false;}
});
save.addEventListener('click',()=>{
 if(!rendered||!confirm.checked)return;
 const {scope,checks,movements}=rendered;
 try{
  BctcReportFrame.save('kiem-bctc-'+scope.den_ngay+'.xlsx',{
     PhamVi:[['Phạm vi','Giá trị'],...core.head.map(k=>[k,scope[k]]),
      ['Giới hạn','Chỉ soát xét các phép kiểm đã nêu; không ký, nộp, sửa báo cáo hoặc tệp nguồn.']],
     TongHoa:[summaryHead,...checks.map(marks)],GiaoDich:[detailHead,...(movements.length?movements.map(pair):[['','Không có giao dịch trong phạm vi đã xác nhận.','','','','','','','','']])]
  });
 }catch(e){status.textContent='Chưa xuất được Excel: '+e.message;}
});
})();

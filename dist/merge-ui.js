'use strict';
(()=>{
const f=x=>document.getElementById('mg-'+x), e=(tag,txt)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;return x;};
let files=[],sample=false,last=null,seq=0;
const fixtures=[
 {name:'chi-nhanh-A.xlsx',sheets:[{name:'Doanh thu',rows:[['ma','don_vi','so_tien'],['001','A','150000'],['002','B','200000'],['011','A','200000']]}]},
 {name:'chi-nhanh-B.xlsx',sheets:[{name:'Doanh thu',rows:[['so_tien','ma','don_vi'],['300000','003','A'],['500000','011','A'],['50,000','004','B']]}]}
];
function reset(s=''){seq++;last=null;f('save').disabled=true;f('results').replaceChildren();f('status').textContent=s;}
const validExcel=x=>Boolean(x&&/\.xlsx$/i.test(x.name)&&x.size>0&&x.size<=8*1024*1024);
const excelError='Chỉ nhận Excel .xlsx, tối đa 8 MiB mỗi tệp.';
function choose(list){
 files=Array.from(list);sample=false;reset();
 if(files.some(x=>!validExcel(x))){files=[];f('files').value='';f('status').textContent=excelError;}
 f('name').textContent=files.length?files.length+' tệp đã chọn.':'Chưa chọn tệp.';
}
f('files').addEventListener('change',x=>choose(x.target.files));
f('files').closest('label').addEventListener('dragover',x=>x.preventDefault());
f('files').closest('label').addEventListener('drop',x=>{x.preventDefault();f('files').value='';choose(x.dataTransfer.files);});
for(const x of ['amount','group','unique'])f(x).addEventListener('input',()=>reset());
function show(x){
 const sum=e('p',x.rows+' dòng nguồn · '+x.validData+' dòng đã gộp · '+x.held+' dòng cần rà · '+x.failedSources+' tệp lỗi/không có dữ liệu · '+x.schemaWarnings.length+' sheet có vấn đề cấu trúc.');
 const list=e('ul');
 for(const row of x.errors.slice(0,15))list.append(e('li',row.filter(v=>v!=='').join(' · ')));
 for(const warning of x.schemaWarnings.slice(0,10))list.append(e('li',warning));
 f('results').replaceChildren(sum);
 if(x.total!==null)f('results').append(e('p',(x.failedSources?'Tổng tạm tính, còn tệp không đưa được vào đối chiếu: ':x.rowsNeedReview?'Tổng tạm tính, còn dòng hoặc sheet cần rà: ':'Tổng các dòng đã gộp: ')+new Intl.NumberFormat('vi-VN').format(x.total)+' đ.'));
 if(x.total===null&&(x.failedSources||x.rowsNeedReview))f('results').append(e('p','Chưa đủ dữ liệu: xem tệp, dòng hoặc sheet cần rà trước khi sử dụng.'));
 if(list.childNodes.length)f('results').append(list);
}
// Detect the scaling percent operator only in the active numeric format
// section. Quoted, escaped, padding and dormant percent signs are not units.
function percentFormat(X,style,value){
 const marker='\uE002';
 if(!Number.isFinite(value)||style.includes(marker))return false;
 const marked=style.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]|%/gu,token=>token==='%'?'"'+marker+'"':token);
 if(marked===style)return false;
 try{return X.SSF.format(marked,value).includes(marker);}
 catch{return false;} // An unrenderable custom style does not prove scaling.
}
function auditSource(raw,models,amount){
 const key=x=>String(x??'').trim().normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('vi');
 const target=key(amount);
 const X=globalThis.XLSX,book=X.read(raw,{type:'array',raw:true,cellStyles:true,cellNF:true,cellFormula:false,cellHTML:false,cellText:false});
 for(const model of models){
  const sheet=book.Sheets[model.name];
  if(!sheet)throw Error('Không đối chiếu được kiểu ô của bảng nguồn.');
  // Hidden, filtered and collapsed rows are still present in the raw cells.
  // Until the user confirms the scope, neither silently include nor omit them.
  const concealed=model.rows.findIndex((row,r)=>sheet['!rows']?.[r]?.hidden&&
    row.some(v=>String(v??'').trim()!==''));
  if(concealed>=0)throw Error(model.name+'!'+(concealed+1)+' · có dòng ẩn chứa dữ liệu. Bỏ ẩn và rà phạm vi, hoặc lưu riêng các dòng đã xác nhận vào bản sao Excel.');
  const hiddenColumns=sheet['!cols'];
  if(hiddenColumns?.some(col=>col?.hidden)){
   for(const [r,row] of model.rows.entries()){
    const c=row.findIndex((v,c)=>hiddenColumns[c]?.hidden&&key(v)!=='');
    if(c<0)continue;
    const addr=X.utils.encode_cell({r,c});
    throw Error(model.name+'!'+addr+' · cột ẩn chứa dữ liệu. Hiện cột và rà phạm vi, hoặc lưu riêng các cột cần gộp vào bản sao Excel.');
   }
  }
  if(!target)continue;
  const top=model.rows.findIndex(r=>r.some(v=>key(v)));
  if(top<0)continue;
  const c=model.rows[top].findIndex(v=>key(v)===target);
  if(c<0)continue;
  for(let r=top+1;r<model.rows.length;r++){
   if(!key(model.rows[r][c]))continue;
   const addr=X.utils.encode_cell({r,c}),cell=sheet[addr];
   if(cell?.t==='d'||(cell?.t==='n'&&typeof cell.z==='string'&&X.SSF.is_date(cell.z)))
    throw Error(model.name+'!'+addr+' · cột được chọn để cộng VND đang có định dạng ngày/giờ. Không dùng số sê-ri Excel làm số tiền; đối chiếu số gốc.');
   if(cell?.t!=='n'||typeof cell.z!=='string')continue;
   if(percentFormat(X,cell.z,cell.v))
    throw Error(model.name+'!'+addr+' · cột được chọn để cộng VND đang có định dạng phần trăm. Đối chiếu số tiền gốc; không tự quy đổi.');
   const style=cell.z.normalize('NFKC').replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu,'');
   if([...style.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
      /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(style))
    throw Error(model.name+'!'+addr+' · cột được chọn để cộng VND có định dạng ngoại tệ. Không tự quy đổi; đối chiếu số gốc.');
  }
 }
}
async function run(){
 reset('Đang đọc và so cột…');const ct=seq;const opts={amount:f('amount').value,group:f('group').value,unique:f('unique').value.split(',')};
 try{
  if(!sample&&(files.length<1||files.length>10||files.reduce((n,x)=>n+x.size,0)>20*1024*1024))throw Error('Chọn 1–10 tệp, tổng tối đa 20 MiB.');
  const source=[];let cells=0, chars=0, lines=0;
  if(sample)source.push(...fixtures);
  else for(const x of files){
   let sheets;
   try{
    if(!validExcel(x))throw Error(excelError);
    const models=await VatInput.getSheets(x);
    auditSource(await x.arrayBuffer(),models,opts.amount);
    sheets=models;
   }catch(error){source.push({name:x.name,error:/CSV|TSV/i.test(error.message||'')?'Không đọc được gói Excel. Hãy lưu lại dưới dạng Excel .xlsx rồi thử lại.':(error.message||'Không đọc được tệp')});}
   if(sheets){
    for(const sh of sheets){for(const row of sh.rows){lines++;cells+=row.length;for(const value of row)chars+=String(value??'').length;}
      if(lines>11000||cells>350000||chars>3000000)throw Error('Tổng nội dung vượt giới hạn an toàn của trình duyệt. Hãy chia thành bộ tệp nhỏ hơn.');}
    source.push({name:x.name,sheets});
   }
   if(ct!==seq)return;
  }
  if(ct!==seq)return;
  if(source.every(x=>x.error))throw Error('Không có tệp để đối chiếu. '+source[0].name+': '+source[0].error);
  last=MergeTables.report(source,opts);show(last);f('save').disabled=false;f('status').textContent='Đã đối chiếu. Kiểm tra phần giữ lại trước khi dùng tổng.';
 }catch(error){if(ct===seq)f('status').textContent=error.message||'Không đọc được dữ liệu.';}
}
f('run').onclick=run;
f('save').onclick=()=>{
 if(!last)return;
 const b=new Blob([MergeTables.workbook(last,VatDraft.zip)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),a=e('a');
 a.href=URL.createObjectURL(b);a.download=last.failedSources?'GOP_BANG_SOAT_XET_CHUA_DU_TEP.xlsx':last.rowsNeedReview?'GOP_BANG_SOAT_XET_CHUA_DU_DONG.xlsx':'GOP_BANG_SOAT_XET.xlsx';document.body.append(a);a.click();const url=a.href;a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
})();

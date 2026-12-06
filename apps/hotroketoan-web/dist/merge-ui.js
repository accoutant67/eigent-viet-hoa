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
 if(x.total!==null)f('results').append(e('p','Tổng các dòng đã gộp: '+new Intl.NumberFormat('vi-VN').format(x.total)+' đ.'));
 if(list.childNodes.length)f('results').append(list);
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
    sheets=await VatInput.getSheets(x);
   }catch(error){source.push({name:x.name,error:/CSV|TSV/i.test(error.message||'')?'Không đọc được gói Excel. Hãy lưu lại dưới dạng Excel .xlsx rồi thử lại.':(error.message||'Không đọc được tệp')});}
   if(sheets){
    for(const sh of sheets){for(const row of sh.rows){lines++;cells+=row.length;for(const value of row)chars+=String(value??'').length;}
      if(lines>11000||cells>350000||chars>3000000)throw Error('Tổng nội dung vượt giới hạn an toàn của trình duyệt. Hãy chia thành bộ tệp nhỏ hơn.');}
    source.push({name:x.name,sheets});
   }
   if(ct!==seq)return;
  }
  if(ct!==seq)return;last=MergeTables.report(source,opts);show(last);f('save').disabled=false;f('status').textContent='Đã đối chiếu. Kiểm tra phần giữ lại trước khi dùng tổng.';
 }catch(error){if(ct===seq)f('status').textContent=error.message||'Không đọc được dữ liệu.';}
}
f('run').onclick=run;
f('sample').onclick=()=>{sample=true;files=[];f('files').value='';f('name').textContent='Dữ liệu giả của hai bảng.';f('group').value='don_vi';f('amount').value='so_tien';f('unique').value='ma';void run();};
f('save').onclick=()=>{
 if(!last)return;
 const b=new Blob([MergeTables.workbook(last,VatDraft.zip)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),a=e('a');
 a.href=URL.createObjectURL(b);a.download='GOP_BANG_SOAT_XET.xlsx';document.body.append(a);a.click();const url=a.href;a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
})();

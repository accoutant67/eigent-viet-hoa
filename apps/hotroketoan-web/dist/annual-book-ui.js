'use strict';
// This panel only runs the sealed synthetic data. It never reads the balance review inputs.
(()=>{
 const g=k=>document.getElementById('annual-book-'+k);
 const choice=g('choice'),testCase=g('case'),save=g('save');
 const filename='Bo-so-BCTC-gia-lap-khong-nop.xlsx';
 const fmt=n=>new Intl.NumberFormat('vi-VN').format(n);
 let checked=null,url=null;
 const clearDownload=()=>{
  if(url!==null)URL.revokeObjectURL(url);
  url=null;g('downloads').replaceChildren();
 };
 const reset=()=>{
  checked=null;save.disabled=true;clearDownload();
  if(choice.open)choice.close();
 };
 testCase.addEventListener('change',()=>{
  reset();g('result').textContent='Chưa chạy tình huống đã chọn.';
 });
 g('run').addEventListener('click',()=>{
  reset();
  try{
   const data=AnnualBookSample.input();
   if(testCase.value==='mismatch')data.cashRegister.rows[0].amount='500000001';
   else if(testCase.value==='missing')data.cashRegister.rows.pop();
   else if(testCase.value!=='balanced')throw Error('Tình huống thử không hợp lệ.');
   const r=AnnualBook.build(data);
   if(!r.ok){
    const issue=r.issues[0];
    g('result').textContent='Đã chặn xuất: '+issue.message+(issue.ref?' Dòng '+issue.ref+'.':'');
    return;
   }
   if(testCase.value!=='balanced')throw Error('Ca cố ý sai đã không bị chặn; không cho tải.');
   const n=r.totals.ending;
   if(n.assets!==2830000000n||n.liabilities!==470000000n||n.equity!==2360000000n||r.income.pat!==360000000n||
      r.cash.ending!==1390000000n||r.cash.indicators['21']!==-330000000n)throw Error('Bộ sổ không khớp đáp án.');
   checked=AnnualBookSample.workbook(data,r);
   g('result').textContent='Khớp 22 chứng từ giả lập. Tài sản '+fmt(n.assets)+'; lãi sau thuế '+fmt(r.income.pat)+'; tiền cuối kỳ '+fmt(r.cash.ending)+' đồng.';
   save.disabled=false;
  }catch(e){g('result').textContent='Không thể kiểm: '+e.message;}
 });
 save.addEventListener('click',()=>{if(checked&&!choice.open)choice.showModal();});
 g('cancel').addEventListener('click',()=>choice.close());
 g('xlsx').addEventListener('click',()=>{
  if(!checked||!choice.open)return;
  clearDownload();
  try{
   const bytes=XLSX.write(XlsxWorkflow.workbook(checked),{type:'array',bookType:'xlsx',compression:true});
   url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
   const a=document.createElement('a');a.download=filename;a.href=url;a.textContent='Tải '+filename;a.className='action alt';
   g('downloads').append(a);
  }catch(e){g('result').textContent='Không tạo được Excel: '+e.message;}
  choice.close();
 });
})();

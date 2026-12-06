'use strict';
(()=>{
 const $=id=>document.getElementById('frame-'+id);
 let tick=0,reports=null,urls=[];
 function invalidate(){
  tick++;reports=null;$('export').disabled=true;
  if($('dialog').open)$('dialog').close();
  revoke();$('proof').replaceChildren();$('status').textContent='Chưa chạy thử.';
 }
 function revoke(){urls.forEach(URL.revokeObjectURL);urls=[];$('downloads').replaceChildren();}
 for(const i of [0,1,2])$(i).onchange=invalidate;
 $('run').onclick=async()=>{
  invalidate();const rev=tick;$('status').textContent='Đang kiểm khung và đối chiếu bộ sổ giả.';
  try{
   const frames=await Promise.all([0,1,2].map(i=>BctcFrameImport.read($(i).files[0],i)));
   if(rev!==tick)return;
   const result=AnnualBook.build(AnnualBookSample.input());
   if(!result.ok||result.totals.ending.assets!==2830000000n||result.income.pat!==360000000n||
      result.cash.ending!==1390000000n||result.cash.indicators['21']!==-330000000n)throw Error('Không khớp đáp án sổ giả lập.');
   reports=FrameReports.render(frames,result);
   const {ending}=result.totals,fmt=x=>new Intl.NumberFormat('vi-VN').format(x);
   for(const line of [
    'CĐKT: '+fmt(ending.assets)+' = nợ '+fmt(ending.liabilities)+' + vốn '+fmt(ending.equity)+' đồng.',
    'KQKD: lợi nhuận sau thuế '+fmt(result.income.pat)+' đồng.',
    'LCTT: '+fmt(result.cash.opening)+' + biến động '+fmt(result.cash.move)+' = '+fmt(result.cash.ending)+' đồng; khớp tiền cuối kỳ CĐKT.'
   ]){const li=document.createElement('li');li.textContent=line;$('proof').append(li);}
   $('status').textContent='Ba khung đúng phiên bản. Khớp số đối chứng, sẵn sàng chọn định dạng.';
   $('export').disabled=false;
  }catch(e){if(rev===tick)$('status').textContent=e.message;}
 };
 $('export').onclick=()=>{if(reports&&!$('dialog').open)$('dialog').showModal();};
 $('cancel').onclick=()=>$('dialog').close();
 $('xlsx').onclick=()=>{
  if(!reports||!$('dialog').open)return;
  revoke();
  for(const file of reports){
   const a=document.createElement('a');a.className='action alt';a.download=file.name;a.textContent='Tải '+file.name;
   a.href=URL.createObjectURL(new Blob([file.body],{type:file.type}));urls.push(a.href);$('downloads').append(a);
  }
  $('dialog').close();
 };
})();

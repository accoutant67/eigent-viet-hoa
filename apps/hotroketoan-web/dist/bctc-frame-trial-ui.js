'use strict';
(()=>{
 const $=id=>document.getElementById('frame-'+id);
 let tick=0,reports=null,urls=[];
 function invalidate(){
  tick++;reports=null;$('export').disabled=true;
  if($('dialog').open)$('dialog').close();
  revoke();$('status').textContent='Chưa chạy thử.';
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

'use strict';
// Internal evidence table only. Not the statutory B09 form or an HTKK export.
const B09PpeTrial=(()=>{
 const scope={entityRef:'DEMO-COMPANY',policyRef:'TT133-SYNTHETIC',start:'2025-01-01',end:'2025-12-31',currency:'VND'};
 const fields=['openingCost','capitalised','disposedCost','closingCost',
  'openingDep','depreciated','disposedDep','closingDep'];
 const text=x=>typeof x==='string'?x.trim():'';
 const ref=x=>/^[A-Z0-9][A-Z0-9_/-]{0,79}$/.test(text(x));
 const same=x=>x&&Object.entries(scope).every(([k,v])=>x[k]===v);
 function money(x,signed=false){
  if(typeof x==='number'&&Number.isSafeInteger(x))x=String(x);
  if(typeof x==='bigint')x=x.toString();
  if(typeof x!=='string'||!(signed?/^-?(?:0|[1-9][0-9]{0,14})$/:/^(?:0|[1-9][0-9]{0,14})$/).test(x))
   throw Error('Cần số nguyên VND xác nhận; không thay ô trống bằng 0.');
  return BigInt(x);
 }
 function review({register,book,balance}={}){
  if(!same(register?.scope)||!same(book?.scope)||!same(balance?.scope)||
   register.scope.reporting!=='annual-separate'||register.scope.goingConcern!==true||
   balance.scope.reporting!==register.scope.reporting||balance.scope.goingConcern!==true||book.ok!==true)
   throw Error('Không khớp bộ sổ giả 2025, kỳ, đơn vị, phạm vi riêng năm hoặc cơ sở hoạt động liên tục.');
  if(book.scope.approved!==true||register.approved!==true||balance.approved!==true||
   !ref(book.scope.journalRef)||!ref(register.ref)||!ref(balance.ref)||
   new Set([book.scope.journalRef,register.ref,balance.ref]).size!==3)
   throw Error('Cần ba nguồn đã xác nhận, dùng tham chiếu độc lập.');
  const raw={};
  for(const k of fields){
   const row=register.lines?.[k];
   if(!row||!ref(row.ref))throw Error('Thiếu chứng cứ '+k+'; kể cả không phát sinh phải xác nhận rõ.');
   try{raw[k]=money(row.amount);}catch{throw Error('Số VND chưa xác nhận tại '+k+'; không lấy 0 thay ô trống.');}
  }
  const z=raw;
  if(z.openingCost+z.capitalised-z.disposedCost!==z.closingCost||
     z.openingDep+z.depreciated-z.disposedDep!==z.closingDep)
   throw Error('Sổ tài sản không khớp phương trình đầu + tăng − giảm = cuối.');
  if(z.openingDep>z.openingCost||z.closingDep>z.closingCost||z.disposedDep>z.disposedCost)
   throw Error('Hao mòn vượt nguyên giá tương ứng trong phạm vi thử.');
  const a=(id)=>{
   const rows=book.accounts?.filter?.(x=>x?.id===id)??[];
   if(rows.length!==1)throw Error('Thiếu hoặc lặp tài khoản '+id+'.');
   return rows[0];
  };
  const cost=a('2111'),dep=a('2141');
  const cmp=[
   ['2111','d',z.capitalised],['2111','c',z.disposedCost],
   ['2141','c',z.depreciated],['2141','d',z.disposedDep],
   ['2111','opening',z.openingCost],['2111','ending',z.closingCost],
   ['2141','opening',-z.openingDep],['2141','ending',-z.closingDep]
  ];
  for(const [id,k,amount] of cmp)
   if(money((id==='2111'?cost:dep)[k],true)!==amount)
    throw Error('Sổ tài khoản '+id+' lệch '+k+' so với chứng cứ TSCĐ.');
  const codes=[
   ['222',z.openingCost,z.closingCost],
   ['223',-z.openingDep,-z.closingDep],
   ['221',z.openingCost-z.openingDep,z.closingCost-z.closingDep]
  ];
  for(const [code,opening,closing] of codes){
   const row=balance.lines?.[code];
   if(!row||money(row.opening,true)!==opening||money(row.closing,true)!==closing)
    throw Error('Khung CĐKT ['+code+'] lệch đầu/cuối hoặc sai dấu.');
  }
  return {
   'Pham vi':[['SOÁT XÉT GIẢ LẬP','Không phải mẫu B09, không nộp'],['Kỳ',scope.start,scope.end],
      ['Tiền',scope.currency],['Nguồn sổ tài sản',register.ref],['Nguồn sổ cái',book.scope.journalRef],
      ['Nguồn CĐKT',balance.ref]],
   'Doi chieu TSCD':[['Nội dung','Đầu kỳ','Tăng','Giảm','Cuối kỳ'],
    ['Nguyên giá',z.openingCost,z.capitalised,z.disposedCost,z.closingCost],
    ['Hao mòn lũy kế (dương)',z.openingDep,z.depreciated,z.disposedDep,z.closingDep],
    ['Giá trị còn lại',codes[2][1],'','',codes[2][2]]],
   'Cau noi CDKT':[['Chỉ tiêu','Đầu kỳ','Cuối kỳ'],...codes],
   'Dau vet':[['Mục','Số VND','Tham chiếu'],...fields.map(k=>[k,z[k],register.lines[k].ref])]
  };
 }
 return {review};
})();
if(typeof module!=='undefined')module.exports=B09PpeTrial;

'use strict';
// Packages independently reviewed working papers only; never certifies signing or filing.
const BctcReadiness=(()=>{
 const iso=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const exact=x=>typeof x==='bigint'?x:typeof x==='string'&&/^-?\d{1,24}$/.test(x)?BigInt(x):null;
 const nz=(a,b)=>a!==null&&b!==null&&a===b;
 const lines=['opening','journal','reconciliations','adjusting','closing'];
 function assess(profile={},book={},parts={}){
  const issues=[],issue=(code,detail)=>issues.push({code,detail});
  const {entity,regime,start,end,scope,goingConcern,submitToTax,confirmed}=profile;
  const root=typeof entity==='string'?entity.trim():'';
  if(!root||root.length>150||!iso(start)||!iso(end)||end<start)issue('PERIOD','Đơn vị hoặc kỳ tài chính đầu/cuối chưa rõ.');
  else{
   const begin=new Date(start+'T00:00:00Z'),next=new Date(start+'T00:00:00Z');
   next.setUTCFullYear(begin.getUTCFullYear()+1);
   if(next.getUTCMonth()!==begin.getUTCMonth()||next.getUTCDate()!==begin.getUTCDate()||
      new Date(+next-86400000).toISOString().slice(0,10)!==end)issue('NON_STANDARD_YEAR','Bản này chỉ hỗ trợ năm tài chính 12 tháng thông thường.');
  }
  if(confirmed!==true||scope!=='separate-annual'||goingConcern!==true||typeof submitToTax!=='boolean')issue('SCOPE','Cần xác nhận báo cáo năm, riêng, hoạt động liên tục và mục đích gửi.');
  if(!['TT99-2025','TT133-2016'].includes(regime))issue('REGIME','Chế độ chưa được duyệt hoặc ngoài phạm vi.');
  if(regime==='TT99-2025'&&iso(start)&&start<'2026-01-01')issue('TT99_START','Không dùng chế độ TT99 trong bản này cho năm bắt đầu trước 01/01/2026.');
  if(regime==='TT133-2016'&&!['B01a-DNN','B01b-DNN'].includes(profile.b01))issue('TT133_B01','Chưa xác nhận dùng B01a-DNN hay B01b-DNN.');
  const expected=regime==='TT99-2025'?['B01','B02','B03','B09']:regime==='TT133-2016'?['B01','B02','B09',...(submitToTax===true?['F01']:[])]:[];
  const matches=e=>e?.entity===root&&e.start===start&&e.end===end&&e.regime===regime;
  for(const k of lines){const p=book[k];if(!matches(p)||p?.reviewed!==true||typeof p?.ref!=='string'||!p.ref.trim())issue('BOOK_'+k.toUpperCase(),'Chưa có nguồn đã duyệt cùng đơn vị/kỳ/chế độ: '+k+'.');}
  if(book.closing?.locked!==true)issue('NOT_LOCKED','Chưa xác nhận khóa sổ.');
  for(const k of [...expected,...(regime==='TT133-2016'&&parts.B03?['B03']:[])]){
   const p=parts[k];
   if(!matches(p)||p?.reviewed!==true||typeof p?.ref!=='string'||!p.ref.trim())issue('PART_'+k,'Chưa có '+k+' đã soát xét đúng đơn vị/kỳ/chế độ.');
  }
  if(parts.B01){
   const v=parts.B01;
   for(const when of ['Open','Close']){
    const assets=exact(v['assets'+when]), liabilities=exact(v['liabilities'+when]), equity=exact(v['equity'+when]);
    if([assets,liabilities,equity].includes(null)||assets!==liabilities+equity)issue('B01_'+when.toUpperCase(),'Tài sản không cân nguồn vốn hoặc thiếu một vế.');
   }
  }
  if(parts.B02){
   const v=parts.B02,pbt=exact(v.profitBeforeTax),tax=exact(v.tax),pat=exact(v.profitAfterTax);
   if([pbt,tax,pat].includes(null)||pbt-tax!==pat)issue('B02_TAX','Thuế TNDN kế toán chưa xác nhận hoặc lãi sau thuế không khớp.');
  }
  if(parts.B03){
   const f=parts.B03,startCash=exact(f.opening),change=exact(f.movement),endCash=exact(f.closing);
   if([startCash,change,endCash].includes(null)||startCash+change!==endCash||
      !nz(startCash,exact(parts.B01?.cashOpen))||!nz(endCash,exact(parts.B01?.cashClose)))issue('B03_CASH','Tiền B03 chưa khớp số dư và biến động tiền theo B01.');
  }
  if(parts.B09?.linksVerified!==true&&expected.includes('B09'))issue('B09_REFERENCES','Chưa duyệt đối chiếu thuyết minh với các báo cáo liên quan.');
  if(expected.includes('F01')&&parts.F01?.balancesVerified!==true)issue('F01_BALANCE','Chưa xác nhận F01 cân đầu kỳ, phát sinh và cuối kỳ.');
  return {status:issues.length?'blocked':'ready-for-review',expected,issues,mayFile:false};
 }
 return {assess};
})();
if(typeof module!=='undefined')module.exports=BctcReadiness;

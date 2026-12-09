'use strict';
// Packages independently reviewed working papers only; never certifies signing or filing.
const BctcReadiness=(()=>{
 const iso=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const exact=x=>typeof x==='bigint'?x:typeof x==='string'&&/^-?\d{1,24}$/.test(x)?BigInt(x):null;
 const nz=(a,b)=>a!==null&&b!==null&&a===b;
 const lines=['opening','journal','reconciliations','adjusting','closing'];
 // Internal evidence checklist only: not a statutory B09 template.
 const disclosureSections=Object.freeze([
  'basis','policies','financial-position','profit-and-loss','related-parties','commitments','litigation','subsequent-events','going-concern','signoff'
 ]);
 const conditional=new Set(['related-parties','commitments','litigation','subsequent-events']);
 const nonblank=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
 function checkCustomerBalanceClose(parts,financial,matches,issue){
  const proof=financial?.customerBalancesClose;
  if(proof?.reviewed!==true||!matches(proof.scope)||!nonblank(proof.ref,240)||
     [financial.ref,parts.B01?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())||
     !Array.isArray(proof.rows)||proof.rows.length>2000||
     (!proof.rows.length&&proof.confirmedZero!==true)||(proof.rows.length&&proof.confirmedZero===true)){
   issue('B09_CUSTOMER_EVIDENCE','Cần bảng riêng đã duyệt cùng đơn vị và kỳ cho số dư TK 131 theo khách hàng; không coi thiếu là 0.');return;
  }
  let receivable=0n,advance=0n;
  const keys=new Set();
  for(const row of proof.rows){
   const key=nonblank(row?.party,120)?row.party.normalize('NFC').trim().replace(/\s+/gu,' ').toUpperCase():'';
   const debit=exact(row?.debitClose),credit=exact(row?.creditClose);
   if(!key||keys.has(key)||!nonblank(row.ref,240)||debit===null||credit===null||debit<0n||credit<0n||
      (debit>0n&&credit>0n)||(debit===0n&&credit===0n)){
    issue('B09_CUSTOMER_ROW','Số dư cuối kỳ theo đối tượng phải đủ số, không trùng mã và có bằng chứng; không tự bù hai vế.');return;
   }
   keys.add(key);receivable+=debit;advance+=credit;
  }
  for(const [field,total,indicator] of [['receivablesClose',receivable,'131'],['customerAdvancesClose',advance,'312']]){
   if(!nz(exact(parts.B01?.[field]),total)||!nz(exact(financial.amounts?.[field]),total))
    issue('B09_CUSTOMER_GROSS','B01a-DNN ['+indicator+'] và thuyết minh phải khớp tổng theo đối tượng; không bù phải thu với người mua trả trước.');
  }
 }
 // B01a [132]/[311] close: do not net one supplier's advance against another supplier's payable.
 function checkSupplierBalanceClose(parts,financial,matches,issue){
  const fields=[['supplierAdvancesClose','132'],['supplierPayablesClose','311']];
  const proof=financial?.supplierBalancesClose;
  if(proof===undefined&&!fields.some(([k])=>parts.B01?.[k]!==undefined||financial?.amounts?.[k]!==undefined))return;
  if(proof?.reviewed!==true||!matches(proof.scope)||!nonblank(proof.ref,240)||
     [financial?.ref,parts.B01?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())||
     !Array.isArray(proof.rows)||proof.rows.length>2000||
     (!proof.rows.length&&proof.confirmedZero!==true)||(proof.rows.length&&proof.confirmedZero===true)){
   issue('B09_SUPPLIER_EVIDENCE','Cần bảng riêng đã duyệt cùng đơn vị và kỳ cho TK 331 theo từng người bán; không coi thiếu là 0.');return;
  }
  const totals=[0n,0n], keys=new Set();
  for(const row of proof.rows){
   const key=nonblank(row?.party,120)?row.party.normalize('NFC').trim().replace(/\s+/gu,' ').toUpperCase():'';
   const amounts=[exact(row?.debitClose),exact(row?.creditClose)];
   if(!key||keys.has(key)||!nonblank(row.ref,240)||amounts.some(x=>x===null||x<0n)||
      (amounts[0]>0n)===(amounts[1]>0n)){
    issue('B09_SUPPLIER_ROW','Số dư TK 331 phải tách theo từng người bán, không trùng mã và có bằng chứng; không tự bù Nợ/Có.');return;
   }
   keys.add(key);amounts.forEach((v,i)=>{totals[i]+=v;});
  }
  fields.forEach(([field,code],i)=>{
   const total=totals[i];
   if(!nz(exact(parts.B01?.[field]),total)||!nz(exact(financial?.amounts?.[field]),total))
    issue('B09_SUPPLIER_GROSS','B01a-DNN ['+code+'] và thuyết minh phải khớp nguồn TK 331 độc lập; không bù trừ theo người bán.');
  });
 }
 // Optional native B01a [150]/[151]/[152] and B09 same-scope evidence; no disposal or TSCĐ rollforward inference.
 function checkFixedAssetBalances(parts,financial,matches,issue){
  const buckets=['cost211','accum2141','accum2142','accum2143'];
  const fields=[['fixedAssetNet','150'],['fixedAssetCost','151'],['fixedAssetAccumulated','152']];
  const proof=financial?.fixedAssetBalances;
  const periods=[['open','Open','đầu kỳ'],['close','Close','cuối kỳ']];
  if(proof===undefined&&!periods.some(([,suffix])=>fields.some(([k])=>parts.B01?.[k+suffix]!==undefined||financial?.amounts?.[k+suffix]!==undefined)))return;
  if(proof?.reviewed!==true||!matches(proof.scope)||!nonblank(proof.ref,240)||
    [financial?.ref,parts.B01?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())){
   issue('B09_FIXED_ASSET_EVIDENCE','Cần sổ TSCĐ độc lập đã rà, đúng đơn vị, kỳ và chế độ.');return;
  }
  for(const [key,suffix,period] of periods){
   const src=proof[key],v=buckets.map(k=>exact(src?.[k]));
   if(!src||Object.keys(src).some(k=>!buckets.includes(k))||v.some(n=>n===null||n<0n)||
     v[1]+v[2]+v[3]>v[0]){
    issue('B09_FIXED_ASSET_SCOPE','Thiếu hoặc sai số dư TK 211, 2141, 2142, 2143 ở '+period+
     '; ghi rõ 0 nếu đã rà và tách riêng TK 2147.');continue;
   }
   const accumulated=v[1]+v[2]+v[3],expected=[v[0]-accumulated,v[0],-accumulated];
   for(const [i,[stem,code]] of fields.entries()){
    const field=stem+suffix;
    if(!nz(exact(parts.B01?.[field]),expected[i])||!nz(exact(financial?.amounts?.[field]),expected[i]))
     issue('B09_FIXED_ASSET_LINE','B01a-DNN ['+code+'] và thuyết minh '+period+' không khớp sổ TSCĐ độc lập: '+expected[i]+' VND.');
   }
  }
 }
 // Optional TT133 B01a [136]: the reviewed TK2293 credit balance is shown with a minus sign.
 function checkReceivableAllowance(parts,financial,matches,issue){
  const proof=financial?.receivableAllowance;
  const fields=[['receivableAllowanceOpen','credit2293Open','đầu kỳ'],['receivableAllowanceClose','credit2293Close','cuối kỳ']];
  if(proof===undefined&&!fields.some(([k])=>parts.B01?.[k]!==undefined||financial?.amounts?.[k]!==undefined))return;
  if(proof?.reviewed!==true||!matches(proof.scope)||!nonblank(proof.ref,240)||
    [financial?.ref,parts.B01?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())){
   issue('B09_RECEIVABLE_ALLOWANCE_EVIDENCE','Cần số dư Có TK 2293 độc lập đã rà, đúng đơn vị, kỳ và chế độ.');return;
  }
  for(const [field,key,period] of fields){
   const balance=exact(proof[key]);
   if(balance===null||balance<0n){
    issue('B09_RECEIVABLE_ALLOWANCE_SOURCE','Thiếu số dư Có TK 2293 đã xác nhận ở '+period+'; cần giá trị không âm, ghi rõ 0 nếu không phát sinh.');
   }else if(!nz(exact(parts.B01?.[field]),-balance)||!nz(exact(financial?.amounts?.[field]),-balance)){
    issue('B09_RECEIVABLE_ALLOWANCE_LINE','B01a-DNN [136] và thuyết minh '+period+' chưa khớp số dư Có TK 2293 trình bày âm: '+(-balance)+' VND.');
   }
  }
 }
 // Narrow B01a [313] check: confirmed scope with only domestic VAT, CIT and PIT detail subaccounts.
 function checkStatePayables(parts,financial,matches,issue){
  const proof=financial?.statePayables;
  const periods=[['statePayablesOpen','open','đầu kỳ'],['statePayablesClose','close','cuối kỳ']];
  if(proof===undefined&&!periods.some(([k])=>parts.B01?.[k]!==undefined||financial?.amounts?.[k]!==undefined))return;
  const expectedAccounts=new Set(['33311','3334','3335']);
  if(proof?.reviewed!==true||proof.only33311_3334_3335!==true||!matches(proof.scope)||!nonblank(proof.ref,240)||
    [financial?.ref,parts.B01?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())||
    !Array.isArray(proof.rows)||proof.rows.length!==expectedAccounts.size){
   issue('B09_STATE_PAYABLES_EVIDENCE','Cần sổ TK 333 đã rà, đúng đơn vị và kỳ. Phạm vi thử chỉ gồm đủ TK 33311, 3334, 3335, không suy số 0.');return;
  }
  const totals={open:0n,close:0n};
  for(const row of proof.rows){
   if(!expectedAccounts.delete(row?.account)||!nonblank(row?.ref,240)){
    issue('B09_STATE_PAYABLES_ROW','Thiếu căn cứ, trùng hoặc sai mã chi tiết TK 333 trong phạm vi đã xác nhận.');return;
   }
   for(const [,key,period] of periods){
    const debit=exact(row[key+'Debit']),credit=exact(row[key+'Credit']);
    if(debit===null||credit===null||debit<0n||credit<0n||(debit>0n&&credit>0n)){
     issue('B09_STATE_PAYABLES_ROW','TK '+row.account+' '+period+' phải đủ số Nợ/Có, không âm, không có đồng thời hai vế; ghi rõ 0.');return;
    }
    totals[key]+=credit;
   }
  }
  for(const [field,key,period] of periods)if(!nz(exact(parts.B01?.[field]),totals[key])||!nz(exact(financial?.amounts?.[field]),totals[key]))
   issue('B09_STATE_PAYABLES_LINE','B01a-DNN [313] và thuyết minh '+period+' phải khớp tổng dư Có TK 333 đã rà ('+totals[key]+' VND); không cấn với dư Nợ.');
 }
 // Narrow TT133 B01a [316]: only same-scope loans/financial leases recorded under 3411/3412.
 function checkBorrowingsAndFinanceLeases(parts,financial,matches,issue){
  const proof=financial?.borrowingsAndFinanceLeases;
  const periods=[['borrowingsAndFinanceLeasesOpen','open','đầu kỳ'],['borrowingsAndFinanceLeasesClose','close','cuối kỳ']];
  if(proof===undefined&&!periods.some(([k])=>parts.B01?.[k]!==undefined||financial?.amounts?.[k]!==undefined))return;
  if(proof?.reviewed!==true||proof.noDebtClassifiedPreferenceShares!==true||
    !matches(proof.scope)||!nonblank(proof.ref,240)||
    [financial?.ref,parts.B01?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())){
   issue('B09_BORROWINGS_EVIDENCE','Cần sổ độc lập đã rà cùng đơn vị, kỳ và chế độ. Chỉ kiểm [316] khi đã xác nhận không có cổ phiếu ưu đãi phân loại là nợ ở TK 4111.');return;
  }
  for(const [field,key,period] of periods){
   const b=proof[key], loan=exact(b?.credit3411), lease=exact(b?.credit3412);
   if(!b||Object.keys(b).some(k=>!['credit3411','credit3412'].includes(k))||loan===null||lease===null||loan<0n||lease<0n){
    issue('B09_BORROWINGS_SOURCE','Cần đủ số dư Có TK 3411 và 3412 '+period+' đã rà; ghi rõ 0, không lấy số gộp hoặc dòng tiền.');continue;
   }
   const expected=loan+lease;
   if(!nz(exact(parts.B01?.[field]),expected)||!nz(exact(financial?.amounts?.[field]),expected))
    issue('B09_BORROWINGS_LINE','B01a-DNN [316] và thuyết minh '+period+' chưa khớp số dư Có TK 3411 và 3412 độc lập: '+expected+' VND.');
  }
 }
 // Narrow two-component rollforward. A broader equity schedule remains outside this check.
 function checkEquityComponents(parts,financial,profitLoss,matches,issue){
  const fields=['capitalOpen','capitalClose','retainedEarningsOpen','retainedEarningsClose'];
  const proof=financial?.equityRollforward;
  if(proof===undefined&&!fields.some(k=>parts.B01?.[k]!==undefined||financial?.amounts?.[k]!==undefined))return;
  if(proof?.reviewed!==true||proof.onlyContributedAndRetained!==true||!matches(proof.scope)||!nonblank(proof.ref,240)||
     [financial?.ref,parts.B01?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())){
   issue('B09_EQUITY_EVIDENCE','Cần đối chứng biến động vốn riêng đã duyệt. Nhánh này chỉ kiểm hai thành phần vốn góp và lợi nhuận chưa phân phối.');return;
  }
  const equity={open:0n,close:0n};
  for(const [k,stem,code] of [['capital','capital','411'],['retained','retainedEarnings','417']]){
   const row=proof[k], [open,increase,decrease,close]=['open','increase','decrease','close'].map(f=>exact(row?.[f]));
   if(!nonblank(row?.ref,240)||[open,increase,decrease,close].includes(null)||
      increase<0n||decrease<0n||(k==='capital'&&(open<0n||close<0n))||open+increase-decrease!==close){
    issue('B09_EQUITY_MOVEMENT','Số dư đầu + tăng − giảm không khớp cuối hoặc thiếu bằng chứng ở ['+code+'].');return;
   }
   equity.open+=open;equity.close+=close;
   for(const [period,number] of [['Open',open],['Close',close]]){
    const key=stem+period;
    if(!nz(exact(parts.B01?.[key]),number)||!nz(exact(financial.amounts?.[key]),number))
     issue('B09_EQUITY_LINE','B01a-DNN ['+code+'] và thuyết minh chưa khớp đối chứng '+(period==='Open'?'đầu kỳ.':'cuối kỳ.'));
   }
  }
  if(!nz(exact(parts.B01?.equityOpen),equity.open)||!nz(exact(parts.B01?.equityClose),equity.close))
   issue('B09_EQUITY_TOTAL','Hai thành phần vốn theo phạm vi đã xác nhận không khớp chỉ tiêu [400].');
  // This bridge is opt-in: dividend, allocation and prior-year movements
  // can make the change in total TK 421 differ from current-period profit.
  const closeProof=proof.retainedOnlyClosing;
  if(closeProof===undefined)return;
  const posted=exact(closeProof?.posted);
  const mirrors=[parts.B01?.ref,parts.B02?.ref,parts.B09?.ref,financial?.ref,profitLoss?.ref,
                 proof.ref,proof.retained.ref,proof.capital.ref];
  if(closeProof?.reviewed!==true||closeProof.onlyProfitLossPosting!==true||!matches(closeProof.scope)||
     !nonblank(closeProof.ref,240)||posted===null||
     mirrors.some(ref=>typeof ref==='string'&&ref.normalize('NFC').trim()===closeProof.ref.normalize('NFC').trim())){
   issue('B09_RETAINED_CLOSING_EVIDENCE','Cần chứng từ kết chuyển lãi/lỗ TK 911 và 421 đã rà, cùng đơn vị, kỳ và chế độ, độc lập với B01/B02/B09. Không suy biến động khác bằng 0.');return;
  }
  const {open,close}=proof.retained;
  if(!nz(exact(close)-exact(open),posted)||!nz(exact(parts.B02?.profitAfterTax),posted)||
     !nz(exact(profitLoss?.amounts?.profitAfterTax),posted))
   issue('B09_RETAINED_CLOSING_MISMATCH','Biến động TK 421 và lợi nhuận sau thuế B02/B09 phải khớp số lãi (+) hoặc lỗ (−) đã kết chuyển trong phạm vi đã xác nhận: '+posted+' VND.');

 }
 // Opt-in source for B01a [110] and B03 cash totals. Does not classify B03 line transactions.
 function checkCashInstruments(parts,financial,matches,issue){
  const proof=financial?.cashInstruments;
  if(proof===undefined)return;
  if(proof?.reviewed!==true||!matches(proof.scope)||!nonblank(proof.ref,240)||
     [financial?.ref,parts.B01?.ref,parts.B03?.ref].some(x=>typeof x==='string'&&x.trim()===proof.ref.trim())||
     !iso(proof.scope.start)||!iso(proof.scope.end)){
   issue('B09_CASH_EVIDENCE','Cần đối chứng tiền độc lập đã duyệt, cùng đơn vị, kỳ và chế độ.');return;
  }
  const from=new Date(Date.parse(proof.scope.start)-86400000).toISOString().slice(0,10);
  function threeMonths(date){
   const d=new Date(date),paidDay=d.getUTCDate();
   d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+3);
   const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
   d.setUTCDate(Math.min(last,paidDay));return d.toISOString().slice(0,10);
  }
  for(const [type,date,k,b03Indicator] of [['opening',from,'cashOpen','60'],['closing',proof.scope.end,'cashClose','70']]){
   const at=proof[type],where=type==='opening'?'đầu kỳ':'cuối kỳ';
   if(at?.asOf!==date||!nonblank(at.ref,240)||!Array.isArray(at.rows)||at.rows.length>2000||
      (at.rows.length===0?at.confirmedZero!==true:at.confirmedZero===true)){
    issue('B09_CASH_SNAPSHOT','Thiếu bảng tiền '+where+' đúng mốc '+date+' hoặc chưa xác nhận số dư 0.');continue;
   }
   const keys=new Set();let expected=0n,valid=true;
   for(const row of at.rows){
    const id=nonblank(row?.id,120)?row.id.normalize('NFC').trim().replace(/\s+/gu,' ').toUpperCase():'';
    const amount=exact(row?.amount);
    if(!id||keys.has(id)||!nonblank(row.ref,240)||amount===null||amount<=0n||
       !['cash','term-deposit'].includes(row.kind)){
     issue('B09_CASH_ROW','Mỗi khoản '+where+' cần mã riêng, số dư dương, loại và nguồn.');valid=false;break;
    }
    keys.add(id);
    if(row.kind==='cash'){expected+=amount;continue;}
    const {placed,maturity}=row;
    if(!iso(placed)||!iso(maturity)||placed>date||maturity<=placed){
     issue('B09_CASH_TERM','Không xác nhận được ngày gửi và ngày đến hạn gốc của khoản '+id+' tại '+where+'.');valid=false;break;
    }
    if(maturity<date||maturity>threeMonths(placed))continue;
    const gates=[row.convertibleToKnownCash,row.insignificantValueRisk,row.unrestricted];
    if(gates.some(v=>typeof v!=='boolean')){
     issue('B09_CASH_QUALIFICATION','Cần xác nhận khả năng chuyển thành số tiền xác định, rủi ro và hạn chế của khoản '+id+'; không suy từ kỳ hạn.');valid=false;break;
    }
    if(gates.every(Boolean))expected+=amount;
   }
   if(!valid)continue;
   if(!nz(exact(parts.B01?.[k]),expected)||!nz(exact(financial.amounts?.[k]),expected)||
      (parts.B03&&!nz(exact(parts.B03[type]),expected)))
    issue('B09_CASH_SCOPE','B01a [110]'+(parts.B03?'/B03 ['+b03Indicator+']':'')+' và thuyết minh '+where+' chưa khớp nguồn tiền độc lập: '+expected+'.');
  }
 }
 function checkDisclosures(parts,matches,needsCash,b01a,issue){
  const b09=parts.B09;
  if(b09?.linksVerified!==true)issue('B09_REFERENCES','Chưa duyệt đối chiếu thuyết minh với các báo cáo liên quan.');
  if(!Array.isArray(b09?.sections)||!b09.sections.length||b09.sections.length>30){
   issue('B09_EVIDENCE','Thiếu các mục thuyết minh có bằng chứng; dấu xác nhận chung không thay thế từng mục.');
   return;
  }
  const expected=[...disclosureSections,...(needsCash?['cash-flow']:[])],byId=new Map();
  for(const s of b09.sections){
   const id=s?.id;
   if(!expected.includes(id)){issue('B09_SECTION','Có mục bằng chứng chưa rõ loại hoặc ngoài phạm vi bộ báo cáo nội bộ.');continue;}
   if(byId.has(id)){issue('B09_DUPLICATE','Mục bằng chứng bị lặp: '+id+'.');continue;}
   byId.set(id,s);
   if((s.scope!==undefined&&!matches(s.scope))||s.reviewed!==true||!nonblank(s.ref,240)||!nonblank(s.detail,1000)){
    issue('B09_SECTION_EVIDENCE','Thiếu nội dung, tham chiếu, xác nhận hoặc cùng phạm vi ở mục '+id+'.');continue;
   }
   if(s.status==='not-applicable'){
    if(!conditional.has(id)||s.amounts!==undefined)issue('B09_NOT_APPLICABLE','Không được bỏ mục bắt buộc hoặc cung cấp số tiền cho mục không áp dụng: '+id+'.');
   }else if(s.status!=='documented')issue('B09_SECTION_STATUS','Mục chưa xác nhận có bằng chứng hoặc không áp dụng: '+id+'.');
  }
  for(const id of expected)if(!byId.has(id))issue('B09_SECTION_MISSING','Thiếu mục bằng chứng: '+id+'.');
  if(b01a){
   checkCustomerBalanceClose(parts,byId.get('financial-position'),matches,issue);
   checkSupplierBalanceClose(parts,byId.get('financial-position'),matches,issue);
   checkFixedAssetBalances(parts,byId.get('financial-position'),matches,issue);
   checkReceivableAllowance(parts,byId.get('financial-position'),matches,issue);
   checkStatePayables(parts,byId.get('financial-position'),matches,issue);
   checkBorrowingsAndFinanceLeases(parts,byId.get('financial-position'),matches,issue);
   checkEquityComponents(parts,byId.get('financial-position'),byId.get('profit-and-loss'),matches,issue);
   checkCashInstruments(parts,byId.get('financial-position'),matches,issue);
  }
  const cross=[
   ['financial-position','B01',['assetsOpen','assetsClose','liabilitiesOpen','liabilitiesClose','equityOpen','equityClose']],
   ['profit-and-loss','B02',['profitBeforeTax','tax','profitAfterTax']],
   ...(needsCash?[['cash-flow','B03',['opening','movement','closing']]]:[])
  ];
  for(const [id,report,keys] of cross){
   const row=byId.get(id);
   if(row?.status==='documented'&&keys.some(k=>!nz(exact(row.amounts?.[k]),exact(parts[report]?.[k]))))
    issue('B09_AMOUNT_MISMATCH','Số đối chiếu của mục '+id+' thiếu hoặc không khớp '+report+'.');
  }
 }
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
  if(expected.includes('B09'))checkDisclosures(parts,matches,expected.includes('B03')||!!parts.B03,regime==='TT133-2016'&&profile.b01==='B01a-DNN',issue);
  if(expected.includes('F01')&&parts.F01?.balancesVerified!==true)issue('F01_BALANCE','Chưa xác nhận F01 cân đầu kỳ, phát sinh và cuối kỳ.');
  return {status:issues.length?'blocked':'ready-for-review',expected,issues,mayFile:false};
 }
 return {assess,disclosureSections};
})();
if(typeof module!=='undefined')module.exports=BctcReadiness;

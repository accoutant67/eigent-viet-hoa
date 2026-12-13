'use strict';
// Preverified, synthetic private frame bundles only. Edit numeric slots, not styles/codes/formulas.
const FrameReports=(()=>{
 const addr=/^[DE][1-9]\d{0,3}$/;
 const scope={approved:true,entityRef:'DEMO-COMPANY',policyRef:'TT133-SYNTHETIC',journalRef:'DEMO-JOURNAL',currency:'VND',start:'2025-01-01',end:'2025-12-31'};
 const mappedKinds={'111':'cash','112':'cash','131':'receivable','156':'inventory','2111':'ppe','2141':'accumDep','242':'prepaid','331':'payable','33311':'vatDue','3334':'taxDue','334':'wagesDue','3383':'insuranceDue','4111':'capital','4212':'retained'};
 // Signed Nợ − Có book balances from the independently reviewed synthetic scenario.
 // Do not reuse this fixture for a different journal/entity/period. Totals alone
 // cannot detect an amount moved between two mapped accounts.
 const balanceProof={
  '111':[100000000n,100000000n],'112':[900000000n,1290000000n],
  '131':[0n,330000000n],'156':[200000000n,250000000n],
  '2111':[800000000n,1100000000n],'2141':[-200000000n,-300000000n],
  '242':[0n,60000000n],'331':[-300000000n,-410000000n],
  '33311':[0n,-20000000n],'3334':[0n,-40000000n],
  '334':[0n,0n],'3383':[0n,0n],
  '4111':[-1500000000n,-2000000000n],'4212':[0n,-360000000n]
 };
 // KQKD in this exact frame only has reviewed inputs 01, 11, 25 and 51.
 // Independent movement matters: equal finance income and cost leave PAT unchanged.
 const mappedIncome={'511':'sales','632':'cost','6422':'admin','821':'incomeTax'};
 // Exact volumes for this fixed reviewed synthetic fixture, after closing.
 const incomeGrossProof={'511':[1200000000n,1200000000n],'632':[350000000n,350000000n],
  '6422':[400000000n,400000000n],'821':[90000000n,90000000n]};
 const incomeIndicatorProof={sales:1200000000n,netSales:1200000000n,cost:350000000n,
  gross:850000000n,admin:400000000n,operating:450000000n,pretax:450000000n,tax:90000000n,pat:360000000n};
 const incomeKinds=new Set(['sales','deductions','cost','financeIncome','financeCost','selling','admin','otherIncome','otherCost','incomeTax']);
 // Independent cash-leg control of the exact synthetic bundle, not a rule for other entities.
 const cashProof={
  'CT01/1':['financing','31','D',500000000n],
  'CT03/2':['operating','02','C',330000000n],
  'CT05/1':['operating','01','D',990000000n],
  'CT10/2':['operating','03','C',180000000n],
  'CT11/2':['operating','07','C',60000000n],
  'CT12/3':['investing','21','C',330000000n],
  'CT14/2':['operating','02','C',120000000n],
  'CT17/2':['operating','07','C',30000000n],
  'CT19/2':['operating','05','C',50000000n]
 };
 function guardCash(r){
  const cashIds=new Set(r.accounts.filter(a=>a.kind==='cash').map(a=>a.id));
  if(!Array.isArray(r.audit)||!cashIds.size)throw Error('Thiếu chứng từ đối chứng LCTT.');
  const seen=new Set(), byCode=new Map(), byFlow=new Map();
  for(const row of r.audit.filter(x=>x&&cashIds.has(x.account))){
   if(!Object.hasOwn(cashProof,row.id)||seen.has(row.id))throw Error('Dòng tiền '+row.id+' ngoài đối chứng LCTT hoặc bị lặp.');
   const [flow,code,side,amount]=cashProof[row.id];
   if(row.flow!==flow||row.cashCode!==code||row.side!==side||row.amount!==amount)
    throw Error('Đối chứng LCTT '+row.id+': dòng tiền lệch mã, nhóm, chiều hoặc số tiền; cần mã ['+code+'].');
   seen.add(row.id);
   const signed=side==='D'?amount:-amount;
   byCode.set(code,(byCode.get(code)??0n)+signed);
   byFlow.set(flow,(byFlow.get(flow)??0n)+signed);
  }
  const missing=Object.keys(cashProof).find(k=>!seen.has(k));
  if(missing)throw Error('Thiếu dòng tiền đối chứng LCTT '+missing+'.');
  const indicators=r.cash?.indicators;
  if(!indicators)throw Error('Thiếu chỉ tiêu đối chứng LCTT.');
  for(const code of new Set([...byCode.keys(),...Object.keys(indicators)]))
   if(indicators[code]!==(byCode.get(code)??0n))throw Error('Không khớp giá trị LCTT tại chỉ tiêu ['+code+'].');
  for(const [flow,val] of byFlow)
   if(r.cash[flow]!==val)throw Error('Tổng nhóm LCTT chưa khớp đối chứng: '+flow+'.');
 }
 function guard(r){
  if(!r?.ok||Object.entries(scope).some(([k,x])=>r.scope?.[k]!==x)||!Array.isArray(r.accounts))throw Error('Chỉ nhận bộ sổ giả đã duyệt cho ba khung.');
  const ids=new Set();
  for(const a of r.accounts){
   if(!a||ids.has(a.id)||typeof a.opening!=='bigint'||typeof a.ending!=='bigint')throw Error('Số dư nguồn thiếu hoặc lặp tài khoản.');
   ids.add(a.id);
   if(Object.hasOwn(mappedIncome,a.id)&&a.kind!==mappedIncome[a.id])throw Error('Sai nhóm tài khoản '+a.id+' so với ánh xạ KQKD.');
   if(incomeKinds.has(a.kind)){
    if(typeof a.d!=='bigint'||typeof a.c!=='bigint'||a.d<0n||a.c<0n)throw Error('Thiếu phát sinh đối chứng KQKD của tài khoản '+a.id+'.');
    const verifiedAmounts=incomeGrossProof[a.id];
    if(verifiedAmounts&&(a.d!==verifiedAmounts[0]||a.c!==verifiedAmounts[1]))
     throw Error('KQKD '+a.id+' chưa khớp phát sinh Nợ/Có với bộ đối chứng.');
    if(!Object.hasOwn(mappedIncome,a.id)&&(a.d!==0n||a.c!==0n))throw Error('Tài khoản '+a.id+' có phát sinh chưa có vị trí KQKD đã đối chiếu; không bù trừ hoặc bỏ qua.');
   }
   if(Object.hasOwn(balanceProof,a.id)){
    if(a.kind!==mappedKinds[a.id])throw Error('Sai nhóm tài khoản '+a.id+' so với ánh xạ.');
    if((a.id==='131'&&(a.opening<0n||a.ending<0n))||(a.id==='331'&&(a.opening>0n||a.ending>0n)))throw Error('Cần chi tiết đối tượng trước khi đổi chiều công nợ '+a.id+'.');
    const [opening,ending]=balanceProof[a.id];
    if(a.opening!==opening||a.ending!==ending)
     throw Error('CĐKT '+a.id+' chưa khớp '+(a.opening!==opening?'đầu kỳ':'cuối kỳ')+' với số dư đối chứng của bộ sổ giả.');
   } else if(a.opening!==0n||a.ending!==0n)throw Error('Tài khoản '+a.id+' có số dư chưa có vị trí đã đối chiếu; không bù trừ hoặc bỏ qua.');
  }
  if([...Object.keys(balanceProof),...Object.keys(mappedIncome)].some(k=>!ids.has(k)))throw Error('Thiếu tài khoản đưa vào ba khung.');
  for(const [k,val] of Object.entries(incomeIndicatorProof))
   if(r.income?.[k]!==val)throw Error('KQKD '+k+' chưa khớp chỉ tiêu đối chứng.');
  guardCash(r);
 }
 function inputSlots(id,r){
  const a=Object.fromEntries(r.accounts.map(x=>[x.id,x]));
  if(id==='CDKT'){
   const out={};
   for(const [col,f] of [['D','ending'],['E','opening']]) {
    const p={'111':r.totals[f].cash,'131':a['131'][f],'141':a['156'][f],'151':a['242'][f],'222':a['2111'][f],'223':a['2141'][f],
    '312':-a['331'][f],'314':-a['33311'][f]-a['3334'][f],'315':-a['334'][f],'319':-a['3383'][f],'411':-a['4111'][f],'420':-a['4212'][f]};
    out[col]=p;
   }
   return out;
  }
  if(id==='KQKD')return {D:{'01':r.income.sales,'11':r.income.cost,'25':r.income.admin,'51':r.income.tax}};
  if(id==='LCTT')return {D:{...r.cash.indicators,'60':r.cash.opening,'61':0n}};
  throw Error('Khung chưa được xác minh.');
 }
 function render(bundle,r){
  guard(r);
  if(!Array.isArray(bundle)||bundle.map(f=>f.id).sort().join(',')!=='CDKT,KQKD,LCTT')throw Error('Cần đủ ba khung khác nhau.');
  return bundle.map(f=>{
   const src=inputSlots(f.id,r),slots=new Map(f.slots.map(s=>[s.cell,s]));
   if(slots.size!==f.slots.length)throw Error('Khung có mã vị trí lặp.');
   const memo=new Map(),stack=new Set();
   const resolve=c=>{
    if(memo.has(c))return memo.get(c);
    const s=slots.get(c);
    if(!addr.test(c)||!s||stack.has(c))throw Error('Khung có công thức vòng hoặc tham chiếu chưa duyệt.');
    stack.add(c);
    let val;
    if(s.fx){
     if(!/^[DE][1-9]\d{0,3}(?:[+-][DE][1-9]\d{0,3})*$/.test(s.fx))throw Error('Công thức trong khung không đúng phạm vi.');
     val=[...s.fx.matchAll(/([+-]?)([DE][1-9]\d{0,3})/g)].reduce((n,m)=>n+(m[1]==='-'?-1n:1n)*resolve(m[2]),0n);
    }else{
     if(!Object.hasOwn(src,c[0]))throw Error('Không tự điền năm so sánh khi thiếu nguồn.');
     val=src[c[0]][s.code]??0n;
    }
    stack.delete(c);memo.set(c,val);return val;
   };
   for(const s of f.slots)resolve(s.cell);
   const must=f.id==='CDKT'?{
    D64:r.totals.ending.assets,D71:r.totals.ending.liabilities,D89:r.totals.ending.equity,D106:r.totals.ending.assets,D12:r.cash.ending,
    E64:r.totals.opening.assets,E71:r.totals.opening.liabilities,E89:r.totals.opening.equity,E106:r.totals.opening.assets,E12:r.cash.opening}:
    f.id==='KQKD'?{D14:r.income.netSales,D16:r.income.gross,D22:r.income.operating,D26:r.income.pretax,D29:r.income.pat}:
    {D20:r.cash.operating,D29:r.cash.investing,D37:r.cash.financing,D38:r.cash.move,D39:r.cash.opening,D41:r.cash.ending};
   for(const [c,v] of Object.entries(must))if(memo.get(c)!==v)throw Error('Khung '+f.id+' chưa khớp ở '+c+'.');
   let replacements=0;
   const files={...f.parts};
   files['xl/worksheets/sheet1.xml']=files['xl/worksheets/sheet1.xml'].replace(/(<(?:x:)?v>)SLOT_([DE][1-9]\d{0,3})(<\/(?:x:)?v>)/g,(_,a,c,z)=>{
    if(!memo.has(c))throw Error('Ô ngoài khung cho phép.');
    replacements++;return a+memo.get(c).toString()+z;
   });
   if(replacements!==slots.size)throw Error('Không thể ghi tất cả ô trong khung.');
   return {name:f.name,type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',body:VatDraft.zip(files)};
  });
 }
 return {render,guard};
})();
if(typeof module!=='undefined')module.exports=FrameReports;

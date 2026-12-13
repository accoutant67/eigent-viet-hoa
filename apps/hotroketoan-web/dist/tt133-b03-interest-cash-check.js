'use strict';
// B03-DNN direct, 2025 TT133. Only the loan-interest subset of [04]/[21].
const B03InterestCash=(()=>{
 const scope=['entityRef','start','end','currency'];
 const key=x=>typeof x==='string'&&/^[A-Z0-9][A-Z0-9._/-]{0,63}$/.test(x);
 const value=x=>typeof x==='string'&&/^(0|[1-9]\d{0,14})$/.test(x)?BigInt(x):null;
 const date=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const fail=(code,ref)=>({ok:false,errors:[{code,ref}]});
 function verify(input){
  const {profile:p,bank,proof,allocation}=input||{};
  if(p?.approved!==true||p.form!=='B03-DNN-TT133-DIRECT'||p.start!=='2025-01-01'||p.end!=='2025-12-31'||
     p.currency!=='VND'||!key(p.entityRef))return fail('SCOPE');
  const sources=[bank,proof,allocation];
  if(sources.some(s=>s?.approved!==true||!key(s.ref)||!scope.every(k=>s[k]===p[k])||
   !Array.isArray(s.rows)||!s.rows.length||s.rows.length>10000)||new Set(sources.map(s=>s.ref)).size!==3||
   proof.reviewedCashInterestOnly!==true||allocation.form!==p.form)return fail('SOURCE');
  const bankMap=new Map(), byRow=new Map();
  const components={'04':0n,'21':0n};
  for(const r of bank.rows){
   const n=value(r?.paid);
   if(!key(r?.id)||bankMap.has(r.id)||!key(r.account)||!date(r.date)||r.date<p.start||r.date>p.end||
      r.direction!=='OUT'||r.kind!=='INTEREST_ONLY'||n===null||n<=0n)return fail('BANK',r?.id);
   bankMap.set(r.id,{...r,n});
  }
  for(const r of proof.rows){
   const x=bankMap.get(r?.id),paid=value(r?.paid),capital=value(r?.capitalizedPaid),expense=value(r?.expensedPaid);
   if(!x||byRow.has(r.id)||r.bankDate!==x.date||r.account!==x.account||!key(r.loanRef)||
      !key(r.interestReceiptRef)||!key(r.allocationEvidenceRef)||r.interestReceiptRef===r.allocationEvidenceRef||
      !date(r.basisEffective)||r.basisEffective>x.date||paid!==x.n||capital===null||expense===null||capital+expense!==paid||
      (capital>0n&&(!key(r.projectRef)||r.eligibleCapitalizationReviewed!==true)))
    return fail('PROOF',r?.id);
   byRow.set(r.id,{capital,expense,date:x.date,account:x.account});
  }
  if(byRow.size!==bankMap.size)return fail('MISSING_PROOF',Array.from(bankMap.keys()).find(k=>!byRow.has(k)));
  for(const r of allocation.rows){
   const x=byRow.get(r?.id);
   if(!x||r.date!==x.date||r.account!==x.account||value(r.paidOperating04)!==x.expense||
      value(r.paidInvesting21)!==x.capital)return fail('ALLOCATION',r?.id);
   byRow.delete(r.id);
   components['04']-=x.expense;
   components['21']-=x.capital;
  }
  if(byRow.size)return fail('MISSING_ALLOCATION',byRow.keys().next().value);
  return {ok:true,errors:[],components,statutoryReady:false,scope:'LOAN-INTEREST-SUBSET-ONLY'};
 }
 return {verify};
})();
if(typeof module!=='undefined')module.exports=B03InterestCash;

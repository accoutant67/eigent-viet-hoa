'use strict';
// Opt-in TT133 direct B03-DNN check of reviewed cash payment splits. Not a B03 generator.
const CashflowAllocationCheck=(()=>{
 const codes={'02':'operating','05':'operating','21':'investing','23':'investing'};
 const key=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9._/-]{0,79}$/i.test(s)?s.toUpperCase():null;
 const money=s=>typeof s==='string'&&/^[1-9]\d{0,17}$/.test(s)?BigInt(s):null;
 const validDate=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&!isNaN(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 function verify({period,cashScopeRef,bank,proof,journal}={}){
  const errors=[];
  const fail=(code,ref)=>errors.push({code,ref});
  const scopes=[bank,proof,journal];
  if(!validDate(period?.start)||!validDate(period?.end)||period.start>period.end||
     !key(cashScopeRef)||scopes.some(s=>!key(s?.sourceRef)||s.approved!==true||s.start!==period.start||s.end!==period.end||s.cashScopeRef!==cashScopeRef||
                                 s.currency!=='VND'||!Array.isArray(s.rows)||!s.rows.length||s.rows.length>10000)||
     new Set(scopes.map(s=>key(s.sourceRef))).size!==3||proof.form!=='B03-DNN-TT133-DIRECT')
   return {ok:false,errors:[{code:'SCOPE_OR_SOURCE'}]};
  const parents=new Map(), review=new Map(), seen=new Set();
  const dateInScope=d=>validDate(d)&&d>=period.start&&d<=period.end;
  for(const r of bank.rows){
   const p=key(r?.id), n=money(r?.amount), account=key(r?.account);
   if(!p||parents.has(p)||!n||!account||r.direction!=='out'||!dateInScope(r.date)){fail('BANK_ROW',p);continue;}
   parents.set(p,{amount:n,account,date:r.date,allocated:0n});
  }
  const parse=r=>{
   const p=key(r?.parentId), k=key(r?.id), account=key(r?.account), n=money(r?.amount), bankRow=parents.get(p);
   if(!p||!k||!bankRow||!n||r.direction!=='out'||typeof r.indicator!=='string'||!Object.hasOwn(codes,r.indicator)||r.category!==codes[r.indicator]||
      bankRow.date!==r.date||bankRow.account!==account)return null;
   return {p,ref:JSON.stringify([p,k]),n,indicator:r.indicator,bankRow};
  };
  for(const r of proof.rows){
   const x=parse(r);
   if(!x||!key(r?.evidenceRef)||review.has(x.ref)){fail('PROOF_ROW',key(r?.id));continue;}
   review.set(x.ref,x);
   x.bankRow.allocated+=x.n;
  }
  for(const [p,r] of parents)if(r.allocated!==r.amount)fail('BANK_SPLIT_TOTAL',p);
  for(const r of journal.rows){
   const x=parse(r);
   if(!x||seen.has(x.ref)){fail('JOURNAL_ROW',key(r?.id));continue;}
   seen.add(x.ref);
   const y=review.get(x.ref);
   if(!y)fail('UNREVIEWED_ALLOCATION',x.ref);
   else if(x.n!==y.n||x.indicator!==y.indicator)fail('ALLOCATION_MISMATCH',x.ref);
  }
  for(const k of review.keys())if(!seen.has(k))fail('MISSING_ALLOCATION',k);
  if(errors.length)return {ok:false,errors};
  const verifiedOutflow={};
  for(const {indicator,n} of review.values())verifiedOutflow[indicator]=(verifiedOutflow[indicator]??0n)-n;
  return {ok:true,errors:[],verifiedOutflow,bankRows:parents.size,allocations:review.size};
 }
 return {verify};
})();
if(typeof module!=='undefined')module.exports=CashflowAllocationCheck;

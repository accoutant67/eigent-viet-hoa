'use strict';
// Internal, read-only control for B01b-DNN [412]/[422], calendar 2025 only.
const Tt133CustomerAdvanceCheck=(()=>{
 const limits={'2024-12-31':'2025-12-31','2025-12-31':'2026-12-31'};
 const scope=['entityRef','start','end','currency'];
 const ref=x=>typeof x==='string'&&/^[A-Z0-9][A-Z0-9._/-]{0,59}$/.test(x);
 const date=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const amount=x=>typeof x==='string'&&/^(0|[1-9]\d{0,17})$/.test(x)?BigInt(x):null;
 const fail=(code,at,detail)=>({ok:false,errors:[{code,at,detail}]});
 function verify(input){
  const {profile:p,ledger,commitments,report}=input||{};
  if(p?.approved!==true||!ref(p.entityRef)||p.start!=='2025-01-01'||p.end!=='2025-12-31'||
     p.form!=='B01B-DNN-TT133'||p.currency!=='VND'||p.goingConcern!==true||
     !Number.isInteger(p.cycleMonths)||p.cycleMonths<1||p.cycleMonths>12)return fail('SCOPE');
  const sources=[ledger,commitments,report];
  if(sources.some(s=>s?.approved!==true||!ref(s.ref)||!scope.every(k=>s[k]===p[k])||
     !Array.isArray(s.snapshots)||s.snapshots.length!==2)||
     new Set(sources.map(s=>s.ref)).size!==3||report.form!==p.form)return fail('SOURCE');
  const indices=sources.map(s=>new Map(s.snapshots.map(x=>[x?.at,x])));
  if(indices.some(i=>Object.keys(limits).some(at=>!i.has(at))))return fail('SNAPSHOT');
  const result={};
  for(const [at,boundary] of Object.entries(limits)){
   const [l,c,r]=indices.map(i=>i.get(at));
   if(!l||!c||!r||l.completeGrossCustomerAdvances!==true||c.completeAsOfSnapshot!==true||
      !Array.isArray(l.rows)||!Array.isArray(c.rows)||l.rows.length!==c.rows.length||l.rows.length>10000)return fail('SNAPSHOT',at);
   const verified=new Map();
   for(const row of c.rows){
    if(!ref(row?.id)||!ref(row.customer)||!ref(row.evidenceRef)||verified.has(row.id)||
       row.kind!=='GOODS_OR_SERVICES_PENDING'||!date(row.deliveryDue)||!date(row.effectiveAt)||row.effectiveAt>at||
       !date(row.verifiedAt)||row.verifiedAt<row.effectiveAt)
      return fail('COMMITMENT',at,row?.id);
    verified.set(row.id,row);
   }
   const totals={'412':0n,'422':0n};
   for(const row of l.rows){
    const term=verified.get(row?.id),v=amount(row?.outstanding);
    if(!term||row.customer!==term.customer||row.account!=='131'||row.balanceSide!=='C'||
       row.kind!=='CUSTOMER_ADVANCE'||v===null||v===0n)return fail('LEDGER',at,row?.id);
    verified.delete(row.id);
    totals[term.deliveryDue<=boundary?'412':'422']+=v;
   }
   if(verified.size||amount(l.grossCustomerAdvances)!==totals['412']+totals['422'])
    return fail('GROSS_ADVANCES',at);
   for(const k of ['412','422'])if(amount(r.indicators?.[k])!==totals[k])return fail('INDICATOR',at,k);
   result[at]=totals;
  }
  return {ok:true,errors:[],amounts:result};
 }
 return {verify};
})();
if(typeof module!=='undefined')module.exports=Tt133CustomerAdvanceCheck;

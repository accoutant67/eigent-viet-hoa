'use strict';
// Internal evidence check only. Calendar 2025, ordinary national cutoff, no extension.
const Tndn2025PrepayCheck=(()=>{
 const cutoff='2026-01-30';
 const date=v=>typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
 const code=v=>typeof v==='string'&&/^[A-Z0-9][A-Z0-9._/-]{0,79}$/.test(v);
 const vnd=v=>typeof v==='string'&&/^(?:0|[1-9]\d{0,17})$/.test(v)?BigInt(v):null;
 const bad=(code,ref='')=>({ok:false,errors:[{code,ref}]});
 const positive=n=>n>0n?n:0n;
 function verify({profile,assessment,treasury}={}){
  if(profile?.approved!==true||!code(profile.entityRef)||!code(profile.obligationRef)||profile.taxYear!==2025||
     profile.start!=='2025-01-01'||profile.end!=='2025-12-31'||profile.standardDueDateConfirmed!==true||
     profile.currency!=='VND'||!date(profile.asOf)||profile.asOf<cutoff)return bad('SCOPE');
  const same=x=>x?.approved===true&&code(x.ref)&&['entityRef','obligationRef','taxYear','start','end','currency'].every(k=>x[k]===profile[k]);
  const final=vnd(assessment?.finalTax);
  if(!same(assessment)||final===null||!same(treasury)||treasury.ref===assessment.ref||
     treasury.asOf!==profile.asOf||treasury.complete!==true||!Array.isArray(treasury.rows)||treasury.rows.length>10000)
   return bad('EVIDENCE');
  const seen=new Set(), creditedProof=new Set();
  let timely=0n,after=0n,pending=0,rejected=0;
  for(const r of treasury.rows){
   const n=vnd(r?.amount);
   if(!code(r?.id)||seen.has(r.id)||r.taxYear!==2025||r.obligationRef!==profile.obligationRef||
      n===null||n===0n||!['credited','pending','rejected'].includes(r.status))return bad('PAYMENT',r?.id);
   seen.add(r.id);
   if(r.status!=='credited'){
    if(r.effectiveDate!=null)return bad('PAYMENT_DATE',r.id);
    if(r.status==='pending')pending++;else rejected++;
    continue;
   }
   if(!date(r.effectiveDate)||r.effectiveDate<'2025-01-01'||r.effectiveDate>profile.asOf||!code(r.paymentEvidenceRef))
    return bad('PAYMENT_DATE',r.id);
   if(creditedProof.has(r.paymentEvidenceRef))return bad('DUPLICATE_EVIDENCE',r.id);
   creditedProof.add(r.paymentEvidenceRef);
   if(r.effectiveDate<=cutoff)timely+=n;else after+=n;
  }
  const threshold=(final*4n+4n)/5n; // smallest whole-VND amount at least 4/5 of final tax
  return {ok:true,errors:[],cutoff,finalTax:final,threshold,timely,after,pending,rejected,
          cutoffShortfall:positive(threshold-timely),annualRemaining:positive(final-timely-after),
          annualCredit:positive(timely+after-final)};
 }
 return {verify};
})();
if(typeof module!=='undefined')module.exports=Tndn2025PrepayCheck;

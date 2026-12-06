'use strict';
// B01b-DNN TT133, calendar FY2025, operating cycle confirmed no longer than 12 months.
const Tt133ArMaturityCheck=(()=>{
 const dates={'2024-12-31':'2025-12-31','2025-12-31':'2026-12-31'};
 const codes=['131','211'];
 const ref=v=>typeof v==='string'&&/^[A-Z0-9][A-Z0-9._/-]{0,59}$/.test(v);
 const date=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
 const money=v=>typeof v==='string'&&/^(?:0|[1-9]\d{0,17})$/.test(v)?BigInt(v):null;
 const bad=(code,at,detail)=>({ok:false,errors:[{code,at,detail}]});
 function verify({profile,ledger,terms,report}={}){
  if(profile?.approved!==true||profile.form!=='B01B-DNN-TT133'||profile.goingConcern!==true||
     profile.currency!=='VND'||!ref(profile.entityRef)||profile.start!=='2025-01-01'||profile.end!=='2025-12-31'||
     !Number.isInteger(profile.cycleMonths)||profile.cycleMonths<1||profile.cycleMonths>12)
   return bad('SCOPE');
  const sources=[ledger,terms,report];
  if(sources.some(s=>s?.approved!==true||!ref(s.ref)||!['entityRef','start','end','currency'].every(k=>s[k]===profile[k])||
                   !Array.isArray(s.snapshots)||s.snapshots.length!==2)||
     new Set(sources.map(s=>s.ref)).size!==3||report.form!==profile.form)return bad('SOURCE');
  const indices=sources.map(s=>new Map(s.snapshots.map(x=>[x?.at,x])));
  const result={};
  for(const [at,limit] of Object.entries(dates)){
   const [ls,ts,rs]=indices.map(x=>x.get(at));
   if(!ls||!ts||!rs||ls.completeGrossDebit!==true||!Array.isArray(ls.rows)||!Array.isArray(ts.rows)||
      ls.rows.length>10000||ts.rows.length>10000||ls.rows.length!==ts.rows.length)
    return bad('SNAPSHOT',at);
   const byContract=new Map();
   for(const t of ts.rows){
    if(!ref(t?.id)||!ref(t.customer)||!ref(t.evidenceRef)||byContract.has(t.id)||!date(t.due)||!date(t.verifiedEffective)||
       t.verifiedEffective>at)return bad('TERM',at,t?.id);
    byContract.set(t.id,t);
   }
   const amounts={'131':0n,'211':0n};
   for(const l of ls.rows){
    const n=money(l?.outstanding),t=byContract.get(l?.id);
    if(!t||t.customer!==l.customer||l.account!=='131'||l.balanceSide!=='D'||n===null||n===0n)return bad('LEDGER',at,l?.id);
    byContract.delete(l.id);
    amounts[t.due<=limit?'131':'211']+=n;
   }
   if(byContract.size||money(ls.grossDebit)!==amounts['131']+amounts['211'])return bad('LEDGER_TOTAL',at);
   for(const code of codes)if(money(rs.indicators?.[code])!==amounts[code])return bad('INDICATOR',at,code);
   result[at]=amounts;
  }
  return {ok:true,errors:[],amounts:result};
 }
 return {verify};
})();
if(typeof module!=='undefined')module.exports=Tt133ArMaturityCheck;

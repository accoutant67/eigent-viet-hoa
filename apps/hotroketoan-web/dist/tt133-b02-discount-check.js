'use strict';
// TT133 narrow pre-closing reconciliation. Does not classify arbitrary transactions.
const Tt133DiscountCheck=(()=>{
 const rules=Object.freeze({
  SALES:{indicator:'01',debit:['111','112','131'],credit:'511'},
  TRADE:{indicator:'02',debit:['511'],credit:['111','112','131']},
  EARLY:{indicator:'22',debit:['635'],credit:['111','112','131']}
 });
 const key=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9._/-]{0,79}$/i.test(x)?x.toUpperCase():null;
 const d=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&!isNaN(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
 const parseAmount=(x,allow0=false)=>typeof x==='string'&&/^\d{1,15}$/.test(x)&&(allow0||BigInt(x)>0n)?BigInt(x):null;
 const acct=x=>typeof x==='string'&&/^\d{3,12}$/.test(x)?x.slice(0,3):null;
 const match=(expected,actual)=>Array.isArray(expected)?expected.includes(actual):expected===actual;
 const indicators=['01','02','10','22'];
 function verify({period,entity,ledger,vouchers,b02}={}){
  const fail=issues=>({ok:false,issues});
  const sources=[ledger,vouchers,b02], bounds=period&&d(period.start)&&d(period.end)&&period.start<=period.end;
  if(!bounds||!key(entity)||
     sources.some(s=>!key(s?.ref)||s?.reviewed!==true||s.entity!==entity||s.start!==period.start||s.end!==period.end||s.currency!=='VND'||s.regime!=='TT133-DNN')||
     new Set(sources.map(s=>key(s?.ref))).size!==3||
     ledger.basis!=='POSTED_PRE_CLOSE'||vouchers.coverageConfirmed!==true||
     [ledger,vouchers].some(s=>!Array.isArray(s.rows)||s.rows.length>10000))
    return fail([{code:'SCOPE'}]);
  const issues=[], issue=(code,ref)=>issues.push({code,ref});
  const expected=new Map(), used=new Set(), docRefs=new Set();
  const within=x=>d(x)&&x>=period.start&&x<=period.end;
  const sums={'01':0n,'02':0n,'22':0n};
  for(const r of vouchers.rows){
   const id=key(r?.id), ref=key(r?.evidenceRef), n=parseAmount(r?.amount);
   if(!id||!ref||expected.has(id)||docRefs.has(ref)||!n||!within(r?.date)||typeof r?.purpose!=='string'||!Object.hasOwn(rules,r?.purpose)||
      sources.some(s=>key(s.ref)===ref)){issue('VOUCHER',id);continue;}
   docRefs.add(ref);
   expected.set(id,{...r,n});
  }
  for(const r of ledger.rows){
   const id=key(r?.id), n=parseAmount(r?.amount);
   const exp=expected.get(id);
   if(!id||used.has(id)||!exp||!n||!within(r?.date)){issue('LEDGER_ROW',id);continue;}
   used.add(id);
   const rule=rules[exp.purpose];
   if(n!==exp.n||r.date!==exp.date){issue('AMOUNT_OR_DATE',id);continue;}
   if(!match(rule.debit,acct(r.debit))||!match(rule.credit,acct(r.credit))){issue('PURPOSE_ACCOUNT_MISMATCH',id);continue;}
   sums[rule.indicator]+=n;
  }
  for(const id of expected.keys())if(!used.has(id))issue('VOUCHER_MISSING_LEDGER',id);
  if(issues.length)return fail(issues);
  sums['10']=sums['01']-sums['02'];
  for(const k of indicators){
   const v=b02.indicators?.[k];
   const amount=k==='10'&&typeof v==='string'&&/^-\d{1,15}$/.test(v)?BigInt(v):parseAmount(v,true);
   if(amount===null||sums[k]!==amount)issue('B02_MISMATCH',k);
  }
  return issues.length?fail(issues):{ok:true,issues:[],verified:sums};
 }
 return {verify};
})();
if(typeof module!=='undefined')module.exports=Tt133DiscountCheck;

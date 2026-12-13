'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const v=require(process.env.VAT_CHECK_IMPL ? require('node:path').resolve(process.env.VAT_CHECK_IMPL) : '../dist/vat-q1-2025-reduction.js');
const draft=process.env.VAT_EXPECT_BASELINE!=='1';
const main={22:'1000000',23:'60000000',24:'2800000',25:'2800000',26:'7000000',29:'20000000',30:'10000000',31:'500000',base8:'50000000',vat8:'4000000',base10:'30000000',vat10:'3000000','32a':'3000000',annexBase:'50000000',annexCut:'1000000'};
// Independent Q1 case, current rate 8%: 10m×8%=800k, 20m×10%=2m, same overall input tax 2.8m.
const purchase={purchaseBase:'10000000',purchaseVat:'800000',annexPurchaseBase:'10000000',annexPurchaseVat:'800000'};
test('Correct sources, no ability to export, explicit separate verification state',()=>{
 const o=v.check({...main,...purchase},true);a.equal(o.ok,true);a.equal(o.summary['24'],2800000n);a.equal(o.summary['25'],2800000n);
 a.equal(o.canExport,false);
 a.equal(o.purchaseStatus,draft?'match':undefined);
});
for(const [name,edited,warn] of [
 ['1 VND offset 8% vs 10% within same gross [24]/[25]',{annexPurchaseVat:'800001'},'[06]'],
 ['Unchanged main totals, annex base +1', {annexPurchaseBase:'10000001'},'[05]'],
 ['One unavailable value is not 0', {purchaseVat:''},'bốn số'],
 ['Input tax cannot be >= its positive pre-VAT base', {annexPurchaseBase:'10000000',annexPurchaseVat:'10000000'},'phải thấp hơn'],
])test(name,()=>{
 const o=v.check({...main,...purchase,...edited},true);a.equal(o.ok,!draft);
 if(draft){a.ok(o.errors.some(e=>e.includes(warn)),o.errors);a.equal(o.summary,undefined);}
 else {a.equal(o.summary['24'],2800000n);a.equal(o.summary['25'],2800000n);}
});
test('Not supplied is distinctly unverified; all four explicit zeros are valid zero production',()=>{
 for(const edit of [{},Object.fromEntries(Object.keys(purchase).map(k=>[k,'0']))]){
  const o=v.check({...main,...edit},true);a.equal(o.ok,true);a.equal(o.canExport,false);
  a.equal(o.purchaseStatus,draft?(Object.keys(edit).length?'explicit-zero':'unverified'):undefined);
 }
});

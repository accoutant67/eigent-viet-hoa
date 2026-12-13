'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const v=require(require('node:path').resolve(process.env.VAT_CHECK_IMPL ?? require('node:path').join(__dirname,'../dist/vat-q1-2025-reduction.js')));
const draft=!process.env.VAT_CHECK_LEGACY;
const main={22:'1000000',23:'60000000',24:'2800000',25:'2800000',26:'7000000',29:'20000000',30:'10000000',31:'500000',base8:'50000000',vat8:'4000000',base10:'30000000',vat10:'3000000','32a':'3000000',annexBase:'50000000',annexCut:'1000000'};
const pool={purchaseBase:'10000000',purchaseVat:'800000',annexPurchaseBase:'10000000',annexPurchaseVat:'800000'};
const signs=[['positive',main,pool,'200000'],['negative', {...main,base8:'25000000',vat8:'2000000',annexBase:'25000000',annexCut:'500000'},pool,'-300000'],
 ['exact zero',{...main,base8:'40000000',vat8:'3200000',annexBase:'40000000',annexCut:'800000'},pool,'0']];
for(const [label,body,src,val] of signs)test(label+' exact difference',()=>{
 const z=v.check({...body,...src,annexNet:val},true);a.equal(z.ok,true);a.equal(z.canExport,false);
 a.equal(z.annexNetStatus,draft?'match':undefined);
 a.equal(z.summary['24'],2800000n);
});
for(const [label,edit,warning] of [['1 VND shift [09]',{annexNet:'200001'},'[09] không khớp'],
 ['incorrect uses 8% VAT due',{annexNet:'3200000'},'[09] không khớp'],
 ['missing independent purchase',{purchaseVat:'',annexNet:'200000'},'Mục I'],
 ['negative zero',{annexNet:'-0'},'số nguyên']]){
 test(label,()=>{
  const o=v.check({...main,...pool,...edit},true);
  a.equal(o.ok,label==='missing independent purchase'?false:!draft);
  if(draft){a.equal(o.summary,undefined);a.ok(o.errors.some(x=>x.includes(warning)),o.errors);}
  else if(o.ok)a.equal(o.summary['24'],2800000n);
 });
}
test('all purchase amounts missing cannot imply a filed [09] of 1m',()=>{
 const o=v.check({...main,annexNet:'1000000'},true);a.equal(o.ok,!draft);
 if(draft)a.ok(o.errors[0].includes('không suy [06] bằng 0'));
});
test('optional [09] with no evidence stays unverified, no export',()=>{
 for(const edit of [{},pool]){
  const o=v.check({...main,...edit},true);a.equal(o.ok,true);a.equal(o.canExport,false);
  a.equal(o.annexNetStatus,draft?'unverified':undefined);
 }
});

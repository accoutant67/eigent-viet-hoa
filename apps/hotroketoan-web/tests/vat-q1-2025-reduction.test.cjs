'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),v=require('../dist/vat-q1-2025-reduction.js');
const p={22:'1000000',23:'60000000',24:'6000000',25:'6000000',26:'7000000',29:'20000000',30:'10000000',31:'500000',base8:'50000000',vat8:'4000000',base10:'30000000',vat10:'3000000','32a':'3000000',annexBase:'50000000',annexCut:'1000000'};
test('Independent Q1 2025 four-rate case; [33] does not apply 10% to all [32]',()=>{
 const q=v.check(p,true);a.equal(q.ok,true);a.equal(q.canExport,false);
 a.deepEqual(['27','28','32','33','34','35','36','40','43'].map(k=>q.summary[k]),[113000000n,7500000n,80000000n,7000000n,120000000n,7500000n,1500000n,500000n,0n]);
});
test('Same gross [32]/[33] with 1 VND moved across groups fails before any preview',()=>{
 const q=v.check({...p,vat8:'4000001',vat10:'2999999'},true);a.equal(q.ok,false);a.equal(q.summary,undefined);
});
test('Missing, substituted or mismatched values never become zero or emit a result',()=>{
 for(const edit of [{annexBase:''},{annexBase:'49999999'},{annexCut:'999999'},{'29':''},{25:'6000001'}])a.equal(v.check({...p,...edit},true).ok,false);
 a.equal(v.check(p,false).ok,false);
});

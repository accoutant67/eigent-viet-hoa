'use strict';
const {test}=require('node:test'), a=require('node:assert/strict');
const G=require('../dist/lap-to-khai-tt80.js');
const base={period:'2025-Q1',noActivity:true,scope:true,'22':'2500000'};
test('confirmed no activity keeps independently verified prior [43] through [22] to the new [43]',()=>{
 const x=G.review(base);a.equal(x.noActivity,true);a.equal(x.complete,true);
 a.deepEqual(['22','23','24','34','35','36','40','41','43'].map(k=>x.summary[k]),[2500000,0,0,0,0,0,0,2500000,2500000]);
});
test('requires prior input even for no activity; explicit zero accepted',()=>{
 a.match(G.review({...base,'22':''}).message,/Điền \[22\]/);
 const x=G.review({...base,'22':'0'});a.equal(x.summary['43'],0);
});
test('overriding actual transactions, tax, annex or unknown value cannot mark [21]',()=>{
 for(const evidence of [{'23':'1'},{'29':'1000000'},{'25':'1'},{tax8:'8'},{annexBase:'100'},{reduced:true},{'23':'VND'}]){
  const x=G.review({...base,...evidence});
  a.equal(x.complete,undefined);a.match(x.message,/Không thể đánh dấu \[21\]/);
 }
});
test('no activity not inferred from missing inputs or an all-zero list',()=>{
 const all=Object.fromEntries([...G.buy,...G.sell].map(([k])=>[k,'0']));
 a.equal(G.review({...base,...all,noActivity:false}).complete,undefined);
 a.equal(G.review({...base,noActivity:false}).summary,undefined);
});
test('scope and exact existing period gate precede no-activity output',()=>{
 const x=G.review({...base,scope:false});a.equal(x.noActivity,undefined);a.equal(x.summary['43'],undefined);
 a.equal(G.review({...base,period:'2026-Q3'}).summary,undefined);
});

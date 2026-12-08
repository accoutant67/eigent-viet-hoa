'use strict';
const {test}=require('node:test'), A=require('node:assert/strict');
const V=require('../dist/vat-engine.js'), L=require('../dist/vat-ledger.js');
const opts={period:'2026-Q4',version:'TT89',taxpayer:'0000000020',opening:'0',deductible:'0',scope:true};
const sale=['2026-10-09','0001','SYN','0000000020','0000000030','NORMAL',100000000,10000000,110000000,'32','33'];
const sheet=(extra,value,row=sale)=>[{name:'Ban',rows:[[...V.header,...(extra?[extra]:[])],[...row,...(extra?[value]:[])]]}];
test('TT89 nonzero [32b]/[34a] cannot be silently dropped by either intake',()=>{
 const bundled=[...sale];bundled[6]=120000000;bundled[8]=130000000;
 for(const [label,value,code,row] of [['ct32b',20000000,'32b',bundled],['[32b] Giá đất được trừ',20000000,'32b',bundled],
  ['Chỉ tiêu [34a]',7000000,'34a',sale],['CT_34a',-1,'34a',sale],['ct 34a','chưa xác minh','34a',sale]])
  for(const fn of [a=>L.review([{sheets:a}],opts),a=>V.fromSheets(a)])
   A.throws(()=>fn(sheet(label,value,row)),new RegExp('Ban.*dòng 2.*\\['+code+'\\]'));
});
test('empty/zero declared fields and unrelated notes preserve first-time ordinary totals',()=>{
 for(const [name,val] of [[null,null],['ct32b',''],['ct32b',0],['Chi tieu 34a','0'],['Ghi chú','[34a] cần tìm hiểu riêng'],['[132b]',1]]){
  const {x}=L.review([{sheets:sheet(name,val)}],opts);
  A.equal(x.complete,true);A.deepEqual(['27','34','35'].map(k=>x.summary[k]),[100000000,100000000,10000000]);
  A.equal(V.fromSheets(sheet(name,val)).length,1);
 }
});

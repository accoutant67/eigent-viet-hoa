'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const source=require('../dist/annual-book-sample.js'),engine=require('../dist/annual-book.js'),frame=require('../dist/bctc-private-frame-runtime.js');
test('approved synthetic opening and closing controls carry their own liabilities and equity',()=>{
 const r=engine.build(source.input());
 assert.doesNotThrow(()=>frame.guard(r));
 assert.deepEqual(r.totals.opening,{assets:1800000000n,liabilities:300000000n,equity:1500000000n,cash:1000000000n});
 assert.deepEqual(r.totals.ending,{assets:2830000000n,liabilities:470000000n,equity:2360000000n,cash:1390000000n});
 assert.throws(()=>frame.render([{}, {}, {}],r),/ba khung khác nhau/);
});
test('balanced offset ignored by aggregate must not silently produce Excel',()=>{
 const s=source.input();
 s.journal.push({id:'CT-TEST-OFFSET',date:'2025-12-22',phase:'regular',flow:null,cashCode:null,legs:[
  {account:'1331',side:'D',amount:'1'},{account:'1332',side:'C',amount:'1'}]});
 const r=engine.build(s);
 assert.equal(r.ok,true);
 assert.deepEqual(r.totals,engine.build(source.input()).totals);
 assert.equal(r.accounts.find(x=>x.id==='1331').ending,1n);
 assert.equal(r.accounts.find(x=>x.id==='1332').ending,-1n);
 assert.throws(()=>frame.guard(r),/1331 có số dư chưa có vị trí/);
});
test('trial stops on mixed scope, missing book line and flipped AR balance',()=>{
 const a=engine.build(source.input());
 assert.throws(()=>frame.guard({...a,scope:{...a.scope,start:'2026-01-01'}}),/bộ sổ giả đã duyệt/);
 assert.throws(()=>frame.guard({...a,accounts:a.accounts.filter(x=>x.id!=='331')}),/Thiếu tài khoản/);
 assert.throws(()=>frame.guard({...a,accounts:a.accounts.map(x=>x.id==='131'?{...x,ending:-1n}:x)}),/chi tiết đối tượng/);
});

for(const when of ['đầu kỳ','cuối kỳ']){
 test('fixed CĐKT oracle rejects balanced inventory/prepaid reclassification '+when,()=>{
  const a=source.input();
  if(when==='đầu kỳ'){
   a.accounts.find(x=>x.id==='156').debit='199999999';
   a.accounts.find(x=>x.id==='242').debit='1';
  }else{
   a.journal.push({id:'CT-TEST-RECLASS',date:'2025-12-29',phase:'regular',flow:null,cashCode:null,legs:[
    {account:'242',side:'D',amount:'1'},{account:'156',side:'C',amount:'1'}]});
  }
  const actual=engine.build(a), control=engine.build(source.input());
  assert.equal(actual.ok,true);
  assert.deepEqual(actual.totals,control.totals);
  assert.deepEqual(actual.income,control.income);
  assert.equal(actual.cash.ending,1390000000n);
  assert.equal(actual.accounts.find(x=>x.id==='156').ending,249999999n);
  assert.equal(actual.accounts.find(x=>x.id==='242').ending,60000001n);
  assert.throws(()=>frame.guard(actual),new RegExp('CĐKT 156.*'+when));
 });
}

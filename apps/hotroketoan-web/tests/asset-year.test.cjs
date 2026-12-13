'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('../dist/asset-year.js');
const f=k=>A.sample[k].map((row,i)=>({line:i+2,...Object.fromEntries(A.cols[k].map((c,j)=>[c,row[j]]))}));
const opts={company:'DV-MAU',year:'2025',confirmed:true};
test('retire gross and released accumulation separately; recover independent net total',()=>{
 const r=A.compare(f('register'),f('ledger'),opts);
 assert.deepEqual(r.a,{cost:270n,accum:132n,net:138n});assert.deepEqual(r.b,r.a);
 assert.deepEqual(r.rows.map(x=>x.x.line),[2,3]);assert.equal(r.bad,0);
});
test('equal totals do not clear two opposite row errors',()=>{
 const b=f('ledger');b[0].nguyen_gia_cuoi='121';b[1].nguyen_gia_cuoi='149';
 const r=A.compare(f('register'),b,opts);
 assert.equal(r.bad,2);assert.deepEqual(r.a,r.b);
});
test('missing row is not zero and different period is blocked',()=>{
 const b=f('ledger');b.pop();assert.equal(A.compare(f('register'),b,opts).rows[1].status,'Thiếu sổ cuối năm');
 b[0].nam='2024';assert.throws(()=>A.compare(f('register'),b,opts),/Không cùng/);
});
test('one source identifier, duplicates, blank values and impossibilities blocked',()=>{
 const go=(side,patch)=>{
  const a=f('register'),b=f('ledger');Object.assign((side==='register'?a:b)[0],patch);
  return ()=>A.compare(a,b,opts);
 };
 assert.throws(go('register',{hao_mon_giam:''}),/đủ số/);
 assert.throws(go('register',{hao_mon_giam:'21'}),/không hợp lệ/);
 assert.throws(go('ledger',{ma_ts:'TS-002'}),/Trùng/);
 const b=f('ledger').map(x=>({...x,nguon:'TS-DOC-LAP'}));
 assert.throws(()=>A.compare(f('register'),b,opts),/cùng mã nguồn/);
});

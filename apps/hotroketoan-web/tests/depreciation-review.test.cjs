'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),d=require('../dist/depreciation-review.js');
const period='2026-03',company='DV-MAU',meta={don_vi:company,ky:period,line:2};
const a=(id='TS-0001',extra={})=>({...meta,ma_ts:id,thang_bat_dau:'2026-02',so_thang:'3',co_so_khau_hao:'100',...extra});
const l=(id='TS-0001',extra={})=>({...meta,ma_ts:id,luy_ke_dau:'33',phat_sinh:'33',luy_ke_cuoi:'66',...extra});
const run=(assets=[a()],ledger=[l()],opts={})=>d.compare({assets,ledger,company,period,...opts});
test('independent monthly cumulative values for 100/3, cap and future start',()=>{
 const r=run([a(),a('TS-0002',{thang_bat_dau:'2025-12',co_so_khau_hao:'90'}),a('TS-0003',{thang_bat_dau:'2026-04'})],
 [l(),l('TS-0002',{luy_ke_dau:'90',phat_sinh:'0',luy_ke_cuoi:'90'}),l('TS-0003',{luy_ke_dau:'0',phat_sinh:'0',luy_ke_cuoi:'0'})]);
 assert.equal(r.mismatches,0);assert.deepEqual(r.totals,[123n,123n,33n,33n,156n,156n]);
 const k={ky:'2026-04'};
 assert.deepEqual(run([a('TS-0001',k)],[l('TS-0001',{...k,luy_ke_dau:'66',phat_sinh:'34',luy_ke_cuoi:'100'})],{period:k.ky}).rows[0].slice(3,9),[66n,66n,34n,34n,100n,100n]);
});
test('offsetting per-asset differences cannot pass because totals match',()=>{
 const r=run([a(),a('TS-0002')],[l('TS-0001',{phat_sinh:'34',luy_ke_cuoi:'67'}),l('TS-0002',{phat_sinh:'32',luy_ke_cuoi:'65'})]);
 assert.equal(r.mismatches,2);assert.deepEqual(r.totals,[66n,66n,66n,66n,132n,132n]);
 assert.deepEqual(r.rows.map(x=>x.slice(9,12)),[[0n,1n,1n],[0n,-1n,-1n]]);
});
test('invalid scope, missing value and inconsistent ledger are blocking',()=>{
 for(const changes of [{ky:'2026-04'},{don_vi:'DV-KHAC'},{phat_sinh:''},{luy_ke_cuoi:'65'},{luy_ke_dau:'-1'},{luy_ke_dau:'1.2'}])assert.equal(run([a()],[l('TS-0001',changes)]).blocked,true);
});
test('duplicates or unmatched asset IDs block in either direction',()=>{
 for(const [assets,ledger] of [[[a(),a()],[l()]],[[a()],[l(),l()]],[[a(),a('TS-0002')],[l()]],[[a()],[l(),l('TS-0002')]]])assert.equal(run(assets,ledger).blocked,true);
});
test('exact integer 18 digit amounts and different day/schedule structures',()=>{
 const n='987654321098765432',r=run([a('TS-0001',{thang_bat_dau:period,so_thang:'1',co_so_khau_hao:n})],[l('TS-0001',{luy_ke_dau:'0',phat_sinh:n,luy_ke_cuoi:n})]);
 assert.equal(r.mismatches,0);assert.equal(r.rows[0][8],987654321098765432n);
 for(const extra of [{thang_bat_dau:'2026-03-01'},{so_thang:'0'},{co_so_khau_hao:''}])assert.equal(run([a('TS-0001',extra)]).blocked,true);
});

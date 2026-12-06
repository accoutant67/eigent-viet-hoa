'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{compare,tables}=require('../dist/opening-review.js');
const scope={entity:'DV-MAU',regime:'TT133-2016',priorDate:'2025-09-30',currentDate:'2025-10-01'};
const vals=[['131','KH-0001',100,0],['131','KH-0002',50,0],['331','NCC-0001',0,150]];
function src(date,rows=vals){return rows.map(([tai_khoan,doi_tuong,no,co],i)=>({tai_khoan,doi_tuong,du_no:String(no),du_co:String(co),don_vi:scope.entity,che_do:scope.regime,ngay:date,line:i+2}));}
function run(a=src(scope.priorDate),b=src(scope.currentDate)){return compare({...scope,prior:a,current:b});}
test('continuous non-calendar dates and exact counterparty equality regardless of row order',()=>{
 const r=run(undefined,src(scope.currentDate).reverse());assert.equal(r.mismatches,0);
 assert.deepEqual(r.rows[0],['131','KH-0001',2,2,100n,0n,100n,0n,0n,0n,'Khớp']);
 assert.deepEqual(Object.keys(tables(r)),['DoiChieu','PhamVi']);
});
test('opposite 1 VND errors survive an equal net and equal grand totals',()=>{
 const r=run(undefined,src(scope.currentDate,[['131','KH-0001',99,0],['131','KH-0002',51,0],vals[2]]));
 assert.deepEqual(r.rows.map(x=>x.slice(8,11)),[[-1n,0n,'Chênh'],[1n,0n,'Chênh'],[0n,0n,'Khớp']]);
});
test('net balance can also hide moved debit and credit on each key',()=>{
 const r=run(undefined,src(scope.currentDate,[['131','KH-0001',101,1],...vals.slice(1)]));
 assert.equal(r.mismatches,1);assert.deepEqual(r.rows[0].slice(8,10),[1n,1n]);
});
test('missing, scope changed and unbalanced are each blocked',()=>{
 for(const data of [src(scope.currentDate,vals.slice(1)),...['ngay','don_vi','che_do','du_co'].map(k=>src(scope.currentDate).map((x,i)=>i?x:{...x,[k]:''})),src(scope.currentDate,[['131','KH-0001',99,0],...vals.slice(1)])])assert.equal(run(undefined,data).blocked,true);
 assert.throws(()=>compare({...scope,priorDate:'2025-09-29',prior:[],current:[]}),/liền nhau/);
});
test('duplicate, mixing totals with detail, or parent and child cannot pass',()=>{
 for(const extra of [vals[0],['131','TONG',0,0],['1311','TONG',0,0]])assert.equal(run(undefined,src(scope.currentDate,[...vals,extra])).blocked,true);
});

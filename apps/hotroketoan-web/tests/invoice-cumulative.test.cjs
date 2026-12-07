'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const L=require('../dist/invoice-cumulative.js');
const scope=L.scope('0000000001','2026-Q4');
const draft=(no,extra={})=>({
 source:'a-'+no+'.xml', sha:no.padStart(64,'0'), ngay:'2026-10-01',so:no,ky_hieu:'C26TAA',mau_so:'1',
 mst_ban:'0000000001',mst_mua:'0000000002',tien_te:'VND',tien_hang:'100',tien_thue:'0',tong:'100',
 rateEvidence:'{"codes":["0%"],"incomplete":false}',error:'',...extra
});
test('scope verifies quarter and model separates otherwise equal identity',()=>{
 const a=draft('7'), b=draft('007',{mau_so:'2'}), x=L.review(scope,[a,b]);
 assert.equal(x.totals.BAN.count,2);assert.equal(x.totals.BAN.base,20000n);
 assert.equal(x.coverage,'TAM_TINH');assert.equal(x.taxReady,false);
});
test('same bytes identical replay ignored; same key conflicting bytes quarantined',()=>{
 const a=draft('7'), copy={...a,source:'renamed.xml'};
 assert.equal(L.review(scope,[a,copy,a]).repeats,1);
 assert.equal(L.review(scope,[a,copy,a]).totals.BAN.count,1);
 const b=draft('007',{tien_hang:'200',tong:'200'});
 const changed=L.review(scope,[a,b]);assert.equal(changed.totals.BAN.count,0);
 assert.equal(changed.problems.length,2);
 assert.throws(()=>L.review(scope,[a,{...a,tong:'300'}]),/mâu thuẫn/);
});
test('missing, outside scope, reviewed adjustment, unknown duty and currency never final',()=>{
 const a=draft('7'), b=draft('8',{mst_ban:'0000000003',mst_mua:'0000000001'});
 const manifest=[{...a,chieu:'BAN',trang_thai:'GOC_DA_XAC_NHAN'},{...b,chieu:'MUA',trang_thai:'CAN_RA'}];
 const y=L.review(scope,[a],manifest);assert.equal(y.missing.length,1);
 const x=L.review(scope,[a,b],manifest);assert.equal(x.coverage,'TAM_TINH');assert.equal(x.totals.MUA.count,0);
 assert.equal(L.review(scope,[draft('1',{ngay:'2026-09-30'}),draft('2',{tien_te:'USD'}),draft('3',{rateEvidence:''})]).problems.length,3);
});
test('300 records in seven batches, one repeat, exact separate totals',()=>{
 const records=Array.from({length:300},(_,i)=>draft(String(i+1),i%2===0?{}:{mst_ban:'0000000003',mst_mua:'0000000001'}));
 let prev=[];
 for(let pos=0;pos<records.length;pos+=48){
  const r=L.review(scope,[...prev,...records.slice(pos,pos+48),...(pos?[records[pos-1]]:[])]);
  const sheets=Object.entries(L.workbook(r)).map(([name,rows])=>({name,rows}));
  prev=L.reopen(sheets,scope);
 }
 const x=L.review(scope,prev);assert.equal(x.records.length,300);assert.equal(x.totals.BAN.base,1500000n);
 assert.equal(x.totals.MUA.base,1500000n);
});

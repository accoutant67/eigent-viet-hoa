'use strict';
const t=require('node:test'),a=require('node:assert/strict'),I=require('../dist/invoice-core'),C=require('../dist/invoice-two-source');
const ctx={period:'2026-07',buyer:'0000000002',confirmed:true};
const row=(so,extra={})=>({source:'gia.xlsx',line:2,so,ngay:'2026-07-02',ky_hieu:'TESTA',mst_ban:'0000000001',mst_mua:'0000000002',tien_hang:'1000',tien_thue:'80',tong:'1080',...extra});
t('match invoice exactly across two sides, preserve both raw identifiers and report all exceptions',()=>{
 const r=C.reconcile([row('0001'),row('0002'),row('0003'),row('0005'),row('5')],
  [row('1',{ky_hieu:'testa'}),row('0002',{tien_hang:'1001',tong:'1081'}),row('0004'),row('0005')],ctx);
 a.deepEqual(r.totals,{MATCH:1,NO_LEDGER:1,NO_SECOND:1,DIFFERENCE:1,HOLD:1});
 a.equal(r.rows.find(x=>x.code==='MATCH').from[0].so,'0001');
 a.equal(r.rows.find(x=>x.code==='MATCH').to[0].so,'1');
 a.match(r.rows.find(x=>x.code==='DIFFERENCE').why,/Tiền hàng.*Tổng tiền/);
 a.equal(C.sheets(r)['Dong nguon'].length,10);
});
t('do not cross branch, period, buyer, or mark unmatched rows missing when a source ID is unreadable',()=>{
 const wrongRight=row('3',{ngay:'2026-08-01',mst_mua:'0000000003'});
 const r=C.reconcile([row('1',{mst_ban:'0000000001-001'}),row('3'),row('4',{mst_ban:''})],[row('1'),wrongRight],ctx);
 a.equal(r.totals.MATCH,0);a.equal(r.totals.HOLD,4);
 a.equal(r.totals.NO_LEDGER+r.totals.NO_SECOND,0);
 a.ok(r.rows.some(x=>x.why.includes('ngoài kỳ')));
 a.throws(()=>C.reconcile([row('1')],[row('1')],{...ctx,confirmed:false}),/xác nhận/);
 a.throws(()=>C.reconcile([],[row('1')],ctx),/mỗi nguồn/);
});
t('exact decimal source values are compared with BigInt, never rounded first',()=>{
 const r=C.reconcile([row('1',{tien_hang:'99999999999999.90',tien_thue:'0.09',tong:'99999999999999.99'})],[row('1',{tien_hang:'99999999999999.89',tien_thue:'0.09',tong:'99999999999999.98'})],ctx);
 a.equal(r.totals.DIFFERENCE,1);
});

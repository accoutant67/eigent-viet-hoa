'use strict';
const {test}=require('node:test'), a=require('node:assert/strict');
const C=require('../dist/invoice-core.js'), two=require('../dist/invoice-two-source.js');
const header=[...C.fields,'mst_mua'];
const row=['2026-07-02','0001','TESTA','0000000001',6500,0,6500,'0000000002'];
const seen=(currency)=>C.tabular([[...header,' TIEN_TE '],[...row,currency]],'gia-lap.xlsx');
test('Excel currency cannot be silently dropped; explicit VND and no currency remain numerically checked',()=>{
 a.deepEqual(C.analyze(seen(' usd '),'2026-07')[0].flags.map(x=>x.code),['TIEN_TE']);
 a.match(C.exportRows(C.analyze(seen('USD'),'2026-07'))[1][11],/USD/);
 for(const contents of [seen('VND'),seen(''),C.tabular([header,row],'cu.xlsx')])
  a.equal(C.analyze(contents,'2026-07')[0].flags.length,0);
 a.throws(()=>C.tabular([[...header,'tien_te',' TIEN_TE '],[...row,'VND','USD']],'ambiguous.xlsx'),/tien_te bị trùng/);
});
test('same identifier and same numbers in USD and VND cannot qualify as a match',()=>{
 const result=two.reconcile(seen('USD'),seen('VND'),{period:'2026-07',buyer:'0000000002',confirmed:true});
 a.equal(result.totals.MATCH,0);
 a.equal(result.totals.HOLD,1);
 a.match(result.rows[0].why,/USD/);
});

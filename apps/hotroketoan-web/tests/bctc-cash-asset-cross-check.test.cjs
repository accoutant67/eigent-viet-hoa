'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const L=require('../dist/kiem-bctc-core.js');
const book=all=>Object.entries(all).map(([name,rows])=>({name,rows}));
function data(begin,end){
 const scope=['TEST-VND','2025-01-01','2025-12-31','VND','BANK-A','1121'];
 const p=[L.head,scope];
 const report=book({
  TamDoiChieu:[L.specs.report.TamDoiChieu,['TAI_SAN','100','100'],['NO_PHAI_TRA','0','0'],['VON_CHU','100','100'],
    ['TIEN_VA_TUONG_DUONG',String(begin),String(end)],['TIEN_GUI_TK_KIEM','100','100']],PhamVi:p
 });
 return {report,journal:book({NhatKy:[L.specs.journal.NhatKy],PhamVi:p}),
  bank:book({SoDu:[L.specs.bank.SoDu,['100','100']],SaoKe:[L.specs.bank.SaoKe],PhamVi:p})};
}
test('separate period alerts on cash above total assets despite reconciled bank balances',()=>{
 for(const [a,b,expect] of [[100,100,0],[101,100,1],[100,101,1],[101,101,2]]){
  const result=L.examine(data(a,b));
  assert.equal(result.differences,expect);
  const next=result.checks.filter(x=>x.label.includes('vượt tổng tài sản'));
  assert.equal(next.length,2);
  for(const x of next.filter(x=>!x.ok)){
    assert.equal(x.delta,1n);assert.match(x.source,/dòng 5 .*dòng 2/);
  }
  assert.equal(result.movements.length,0);
 }
});

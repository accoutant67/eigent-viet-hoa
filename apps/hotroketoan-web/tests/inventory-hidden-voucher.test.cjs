const test = require('node:test');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const I = require(process.env.INVENTORY_CORE ? resolve(process.env.INVENTORY_CORE) : '../dist/inventory-core.js');
const opening = [I.definitions[0], ['0007', 'Cái', '10', '14'], ['0008', 'Cái', '15', '16']];
const receipt = (id='PN-0007', line='1', item='0007', qty='4') =>
 ['2026-09-03', id, line, item, 'Cái', 'NHAP', qty];
const normal = receipt();
const unrelated = receipt('PN-0008','1','0008','1');
const evaluate = (...data) => I.report(opening,[I.definitions[1],...data],'2026-09');
for (const [name, code] of [['zero-width space','PN-00\u200B07'], ['invisible joiner','PN-00\u034F07'], ['direction marker','PN-00\u206607']]) {
 test(name + ' holds the affected item and keeps unrelated stock independently reconciled', () => {
  for (const [i, data] of [[3,[normal,receipt(code),unrelated]], [2,[receipt(code),normal,unrelated]]]) {
   const r=evaluate(...data);
   assert.deepEqual(r.summary.map(a=>[a[0],a[5],a[8]]),[['0007','','Giữ để rà'],['0008','16','Khớp']]);
   assert.deepEqual(r.errors.map(a=>a.slice(0,3)),[['Nhập xuất',i,'0007']]);
   assert.match(r.errors[0][3],/ký tự ẩn/);
   assert.equal(r.audit.length,1);
   assert.equal(r.audit[0][4],'0008');
  }
 });
}
test('literal leading zeros and two valid voucher lines are not collapsed', () => {
 const r=evaluate(normal,receipt('PN-0007','2','0007','2'),unrelated);
 assert.equal(r.errors.length,0);
 assert.deepEqual(r.summary.map(a=>[a[0],a[5]]),[['0007','16'],['0008','16']]);
 assert.equal(r.audit.length,3);
});

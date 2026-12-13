'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), T=require('../dist/tax-filing.js');
const plan=(slot,period='monthly',type='first',form='05/KK-TNCN',year='2026')=>T.guidePlan({form,year,period,slot,type});
test('April–June cannot be routed as first monthly 05/KK filings; March remains unchanged',()=>{
 for(const m of [4,5,6]){
  const p=plan(m);
  assert.equal(p.status,'hold');
  assert.equal(p.route,undefined);
  assert.match(p.notes[0],new RegExp('tháng '+m+'/2026'));
  assert.ok(p.refs.some(r=>r.url.includes('217646')));
 }
 assert.equal(plan(3).procedure,'2.002235');
});
test('April amendment and Q2 reference acceptance, without assuming or changing periods',()=>{
 const a=plan(4,'monthly','supplement');
 assert.equal(a.procedure,'1.008327'); assert.match(a.notes[0],/đã được cơ quan Thuế chấp nhận/);
 for (const kind of ['first','supplement']){
  const q=plan(2,'quarterly',kind);
  assert.match(q.notes[0],/nếu.*chấp nhận.*tháng 5 và tháng 6/);
  assert.match(q.notes[0],/Không cộng lại tháng 4/);
  assert.match(q.notes[1],/không tự suy/);
  assert.equal(q.procedure,kind==='first'?'2.002235':'1.008327');
 }
});
test('Bounded to 2026 Q2 and 05/KK; not generalized to VAT, 2025 or Q3',()=>{
 for (const p of [plan(2,'quarterly','first','01/GTGT'),plan(2,'quarterly','first','05/KK-TNCN','2025'),plan(3,'quarterly')])
  assert.doesNotMatch(p.notes.join(' '),/Không cộng lại tháng 4/);
});

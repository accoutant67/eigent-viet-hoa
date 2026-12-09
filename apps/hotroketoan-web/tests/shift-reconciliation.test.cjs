'use strict';
const {test} = require('node:test');
const a = require('node:assert/strict');
const {reconcile} = require('../dist/shift-reconciliation.js');
const row = (employeeId,date,start,end) => ({employeeId,date,start,end});
test('split overnight duration and user-supplied holiday at midnight',()=>{
 const result = reconcile([row('001','2026-12-31','22:00','02:00')],{holidays:['2027-01-01']});
 a.equal(result.ok,true);
 a.deepEqual(result.shifts[0].dayParts,[
  {date:'2026-12-31',minutes:120,holiday:false},
  {date:'2027-01-01',minutes:120,holiday:true}
 ]);
 a.deepEqual(result.employees,[{employeeId:'001',invalidCount:0,conflictedCount:0,reconciled:true,minutes:240,holidayMinutes:120}]);
 a.equal(reconcile([row('001','2027-01-01','00:00','01:00')]).employees[0].holidayMinutes,0);
});
test('flag cross-midnight overlap only within same exact employee ID, withhold conflicted totals',()=>{
 const result = reconcile([
  row('001','2026-12-04','22:00','02:00'), row('1','2026-12-05','00:00','02:30'),
  row('001','2026-12-05','01:00','01:30'), row('001','2026-12-05','02:00','04:00')
 ]);
 a.deepEqual(result.conflicts,[{employeeId:'001',rows:[1,3],overlapMinutes:30}]);
 a.deepEqual(result.shifts.map(x=>x.conflict),[true,false,true,false]);
 a.deepEqual(result.employees.map(x=>[x.employeeId,x.minutes]),[['001',null],['1',150]]);
});
test('adjacent shifts are not overlaps and exact midnight has no next-day minutes',()=>{
 const result = reconcile([row('001','2026-12-04','20:00','00:00'),row('001','2026-12-05','00:00','02:00')]);
 a.equal(result.ok,true);
 a.equal(result.shifts[0].dayParts.length,1);
 a.equal(result.employees[0].minutes,360);
});
test('duplicates and nested overlaps are flagged with stable source row numbers',()=>{
 const result = reconcile([row('001','2026-12-05','09:00','10:00'),
  row('001','2026-12-05','08:00','12:00'),row('001','2026-12-05','09:00','10:00')]);
 a.deepEqual(result.conflicts.map(x=>x.rows),[[2,1],[2,3]]);
 a.equal(result.employees[0].conflictedCount,3);
});
test('reject invalid dates, equal times, numeric IDs and invalid holiday settings',()=>{
 const result = reconcile([row('001','','22:00','02:00'),row('001','2026-02-30','08:00','12:00'),
  row('001','2026-02-28','08:00','08:00'),row(1,'2026-02-28','08:00','24:00'),
  row('001','2026-02-28','08:00','12:00')]);
 a.equal(result.ok,false);
 a.deepEqual(result.invalid.map(x=>x.rowNumber),[1,2,3,4]);
 a.equal(result.employees[0].invalidCount,3);
 a.equal(result.employees[0].minutes,null);
 a.throws(()=>reconcile([],{holidays:['2026-02-29']}),/Ngày nghỉ/);
});

'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),q=require('../dist/qtt-tt80-frame.js');
const base={residentIncome:'30000000',residentTax:'1200000',nonresidentIncome:'8000000',nonresidentTax:'1600000'};
test('TT80 counts and amounts; residence and contract follow fixed fixture',()=>{
 assert.deepEqual(q.calc(base),{'16':2,'17':1,'18':2,'19':1,'20':1,'23':38000000,'24':30000000,'25':8000000,'28':38000000,'29':30000000,'30':8000000,'31':2800000,'32':1200000,'33':1600000});
 assert.equal(q.calc({...base,residentIncome:'30000010'})['23'],38000010);
 assert.equal(q.calc({...base,residentTax:'0'})['31'],1600000);
});
test('explicit zero withholding changes sums without reducing employee roster',()=>{
 const outputs=(x)=>['16','17','18','19','20','28','29','30'].map(k=>q.calc(x)[k]);
 assert.deepEqual(outputs({...base,residentTax:'0'}),[2,1,1,0,1,8000000,0,8000000]);
 assert.deepEqual(outputs({...base,nonresidentTax:'0'}),[2,1,1,1,0,30000000,30000000,0]);
 assert.deepEqual(outputs({...base,residentTax:'0',nonresidentTax:'0'}),[2,1,0,0,0,0,0,0]);
});
test('missing never becomes zero; refuse malformed or impossible withheld',()=>{
 for(const v of ['','01','1,000','1.2','-1',12,undefined])assert.throws(()=>q.calc({...base,residentTax:v}),/Điền đủ/);
 assert.throws(()=>q.calc({...base,residentIncome:'0'}),/dương/);
 assert.throws(()=>q.calc({...base,nonresidentTax:'9000000'}),/vượt/);
});

test('The second eligible resident stays on flat appendix but rolls into resident main form',()=>{
 const x={residentIncome:'30000000',residentTax:'1200000',nonresidentIncome:'8000000',nonresidentTax:'800000',flatType:'resident'};
 const r=q.calc(x);
 assert.deepEqual(['16','17','18','19','20','23','24','25','28','29','30','31','32','33'].map(k=>r[k]),
  [2,1,2,2,0,38000000,38000000,0,38000000,38000000,0,2000000,2000000,0]);
 assert.throws(()=>q.calc({...x,flatType:'unknown'}),/ngoài phạm vi/);
 assert.throws(()=>q.calc({...x,nonresidentTax:'0'}),/chưa xác nhận trường hợp 0/);
});

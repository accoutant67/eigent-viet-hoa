'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),q=require('../dist/qtt-tt80-frame.js');
const base={residentIncome:'30000000',residentTax:'1200000',nonresidentIncome:'8000000',nonresidentTax:'1600000'};
test('six TT80 amounts only; residence follows verified fixture',()=>{
 assert.deepEqual(q.calc(base),{'23':38000000,'24':30000000,'25':8000000,'31':2800000,'32':1200000,'33':1600000});
 assert.equal(q.calc({...base,residentIncome:'30000010'})['23'],38000010);
 assert.equal(q.calc({...base,residentTax:'0'})['31'],1600000);
});
test('missing never becomes zero; refuse malformed or impossible withheld',()=>{
 for(const v of ['','01','1,000','1.2','-1',12,undefined])assert.throws(()=>q.calc({...base,residentTax:v}),/Điền đủ/);
 assert.throws(()=>q.calc({...base,residentIncome:'0'}),/dương/);
 assert.throws(()=>q.calc({...base,nonresidentTax:'9000000'}),/vượt/);
});

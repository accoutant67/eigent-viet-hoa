'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const T=require('../dist/tndn-core.js'),K=T.keys;
const header=[...T.header.slice(0,3),'',...T.header.slice(3)];
const src=[
 ['2025-01-01','DT',K[0],'','90000000','R01'],
 ['2025-01-02','CP',K[1],'','50000000','R02'],
 ['2025-01-03','DC1',K[2],'','2000000','R03'],
 ['2025-01-04','DC2',K[3],'','1000000','R04'],
 ['2025-01-05','LO',K[4],'','6000000','R05'],
 ['2025-01-06','NOP',K[5],'','3000000','R06'],
];
const review=rows=>T.review(T.fromRows([header,...rows],'fixture.xlsx'),'2025',true);
test('unheaded data next to the adjustment amount does not get silently dropped',()=>{
 const a1=src.map(r=>r.slice());a1[2][3]='99000000';
 const r=review(a1);
 a.equal(r.held,1);a.equal(r.accepted,5);
 a.equal(r.accounting,40000000n);a.equal(r.adjusted,null);a.equal(r.after,null);
 const x=r.ledger[2];
 a.equal(x.line,4);a.equal(x.so_tien,'2000000');a.equal(x.flags[0].code,'COT_THIEU_TIEU_DE');
 a.match(T.traceRows(r)[3].at(-1),/D4/);
});
test('blank spacer, named supplementary column, and required inputs remain distinct',()=>{
 const control=review(src);
 a.equal(control.held,0);a.equal(control.accounting,40000000n);a.equal(control.adjusted,41000000n);a.equal(control.after,35000000n);
 const named=header.slice();named[3]='ghi_chu_noi_bo';
 const withNote=src.map(r=>r.slice());withNote[2][3]='đã kiểm';
 a.equal(T.review(T.fromRows([named,...withNote],'fixture.xlsx'),'2025',true).after,35000000n);
});
test('another row with the same id is still held even if one has unheaded data',()=>{
 const repeated=src[2].slice();repeated[3]='8000000';
 const r=review([...src,repeated]);
 a.equal(r.held,2);
 a.deepEqual(r.ledger[2].flags.map(f=>f.code),['TRUNG']);
 a.deepEqual(r.ledger.at(-1).flags.map(f=>f.code),['COT_THIEU_TIEU_DE','TRUNG']);
});

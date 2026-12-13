'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const J=require('../dist/journal-engine');
const E=require('../dist/engine');
const sources=[
 ['2026-07-03','BL-01','1','156','Nợ','250000'],
 ['2026-07-03','BL-01','2','331','Có','200000'],
 ['2026-07-03','BL-01','3','112','Co','50000'],
 ['2026-07-05','BL-02','1','112','NO','450000'],
 ['2026-07-05','BL-02','2','331','Nợ','50000'],
 ['2026-07-05','BL-02','3','511','Có','500000']
];
const csv=rows=>E.safeCsv([J.legCols,...rows]);
const defs=()=>J.parse(E.safeCsv([J.accounts,...J.seedAccounts]),J.accounts,E.csv);
const check=rows=>{
 const p=J.parsePostings(csv(rows),E.csv);
 a.equal(p.legs,true);
 return J.review(p.rows,defs(),'2026-07',p.legs);
};
test('Two synthetic vouchers, one-to-many and many-to-one, independently reconcile to 750,000 movements and 1,650,000 ending each side',()=>{
 const x=check(sources);
 a.equal(x.out,true);
 a.equal(x.accepted,6);
 a.deepEqual(x.totals,[null,1000000n,1000000n,750000n,750000n,1650000n,1650000n]);
 a.deepEqual(x.lines.find(r=>r[0]==='331'),['331',0n,0n,50000n,200000n,0n,150000n]);
 a.deepEqual(E.csv(J.result(x,E.safeCsv)).at(-1),['TONG','1000000','1000000','750000','750000','1650000','1650000']);
});
test('One-dong imbalance omits entire voucher, keeps unrelated voucher in review, and blocks all export',()=>{
 const bad=sources.map(r=>[...r]);
 bad[2][5]='49999';
 const x=check(bad);
 a.equal(x.out,false);a.equal(x.accepted,3);
 a.deepEqual(x.totals.slice(3,5),[500000n,500000n]);
 a.equal(x.lines.find(r=>r[0]==='156')[3],0n);
 a.match(x.issues[0].reason,/Nợ 250000 VND, Có 249999 VND/);
 a.throws(()=>J.result(x,E.safeCsv),/Cần xử lý/);
});
test('Repeated row, invalid side/account, date mismatch, out-of-month, and one-sided voucher each block the full voucher',()=>{
 for(const [i,col,v,msg] of [
  [2,2,'2',/rà trùng/],
  [2,4,'both',/Bên phải/],
  [2,3,'BAD',/không thuộc/],
  [2,0,'2026-07-04',/khác ngày/],
  [2,0,'2026-08-03',/ngoài kỳ/]
 ]){
  const bad=sources.map(r=>[...r]);bad[i][col]=v;
  const x=check(bad);
  a.equal(x.out,false);a.equal(x.accepted,3);a.match(x.issues[0].reason,msg);
 }
 const x=check(sources.slice(0,1));
 a.equal(x.accepted,0);a.match(x.issues[0].reason,/Có 0 VND/);
});
test('Similar different numbered lines remain intact and require affirmative acknowledgement',()=>{
 const rows=sources.map(r=>[...r]);
 rows[0][5]='500000';
 rows.push(['2026-07-03','BL-01','4','112','Có','50000'],['2026-07-03','BL-01','5','331','Có','200000']);
 const x=check(rows);
 a.equal(x.out,true);a.equal(x.accepted,8);a.equal(x.warnings.length,2);
 a.throws(()=>J.result(x,E.safeCsv),/xác nhận/);
 a.equal(x.totals[3],1000000n);
 a.ok(J.result(x,E.safeCsv,true));
});
test('Existing pair format auto-detects unchanged; hybrid header fails explicitly',()=>{
 const old=J.parsePostings(E.safeCsv([J.cols,...J.seedPosts]),E.csv);
 a.equal(old.legs,false);
 a.equal(J.review(old.rows,defs(),'2026-07',old.legs).out,true);
 a.throws(()=>J.parsePostings(E.safeCsv([[...J.cols,'ben'],[...J.seedPosts[0],'Nợ']]),E.csv),/Sai tiêu đề/);
});

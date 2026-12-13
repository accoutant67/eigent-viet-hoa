'use strict';
const a=require('node:assert/strict');
const J=require('../dist/journal-engine');
const map=(rows,c)=>rows.map((r,i)=>Object.fromEntries([...r.map((v,j)=>[c[j],v]),['line',i+1]]));
let n=0;const test=(name,fn)=>{fn();console.log('PASS',name);n++;};
const p=map(J.seedPosts,J.cols),p2=()=>p.map(o=>({...o})),d=map(J.seedAccounts,J.accounts),d2=()=>d.map(o=>({...o}));
const go=(post=p,def=d,period='2026-07')=>J.review(post,def,period);
const serialize=rows=>rows.map(r=>r.join(',')).join('\n');
test('Golden journal: movement 1,000,000 each; opening 1,000,000 each; closing 1,500,000 each',()=>{
 const x=go();a.equal(x.accepted,3);a.equal(x.out,true);a.deepEqual(x.totals,[null,1000000n,1000000n,1000000n,1000000n,1500000n,1500000n]);
 a.deepEqual(x.lines.find(r=>r[0]==='112'),['112',1000000n,0n,500000n,250000n,1250000n,0n]);
});
test('Missing opening -> null balances, not fabricated numbers',()=>{
 const defs=d2();defs.forEach(r=>{r.du_no_dau='';r.du_co_dau='';});
 const x=go(p,defs);a.equal(x.out,true);a.equal(x.opening,false);a.equal(x.totals[1],null);a.equal(x.totals[5],null);
});
test('Unbalanced opening and mixed missing opening both block',()=>{
 const defs=d2();defs[0].du_no_dau='1';a.equal(go(p,defs).out,false);
 defs[0].du_no_dau='';defs[0].du_co_dau='';a.equal(go(p,defs).out,false);
});
test('Unknown account, invalid calendar date and out-of-period block',()=>{
 const q=p2();q[0].tai_khoan_no='CUSTOM';a.match(go(q).issues[0].reason,/không thuộc/);
 q[0].ngay='2026-02-29';a.match(go(q).issues[0].reason,/Ngày không hợp lệ/);
 q[0].ngay='2026-08-01';a.equal(go(q).out,false);
});
test('Duplicate receipt+line blocks; similar content needs explicit warning approval',()=>{
 const q=p2();q.push({...q[0],line:4});a.match(go(q).issues[0].reason,/rà trùng/);
 q[3].dong='2';const x=go(q);a.equal(x.out,true);a.equal(x.warnings.length,1);
 a.throws(()=>J.result(x,serialize),/xác nhận/);a.match(J.result(x,serialize,true),/TONG/);
});
test('Negative, decimal, numeric formulas, zero and thousands separators rejected',()=>{
 for(const bad of ['-1','0','3.3','=1+2','1,000']){const q=p2();q[0].so_tien=bad;const x=go(q);a.equal(x.out,false);a.match(x.issues[0].reason,/nguyên dương/);}
});
test('Same account and malformed source CSV block',()=>{
 const q=p2();q[0].tai_khoan_co=q[0].tai_khoan_no;a.match(go(q).issues[0].reason,/trùng nhau/);
 const parse=(x,c)=>J.parse('',c,()=>x);a.throws(()=>parse([['ngay','ngay'],['x']],J.cols),/tiêu đề/);
 a.throws(()=>parse([J.cols,['2026-07-01']],J.cols),/Số cột/);
});
test('CSV accepts reordered headers and preserves leading zeros in account IDs',()=>{
 const rev=[...J.cols].reverse(), row=[...J.seedPosts[0]].reverse();const x=J.parse('',J.cols,()=>[rev,row]);a.deepEqual(x,[p[0]]);
 const q=p2(),def=d2();q[0].tai_khoan_no='00156';def[1].tai_khoan='00156';const x2=go(q,def);
 a.equal(x2.out,true);a.equal(x2.lines.find(x=>x[0]==='00156')[3],250000n);
});
test('Exact sums above MAX_SAFE_INTEGER retain integer precision',()=>{
 const large=Array.from({length:10000},(_,i)=>({...p[0],dong:String(i+1),chung_tu:'CT'+i,so_tien:'9000000000001',line:i+1}));
 const x=go(large);a.equal(x.out,true);a.equal(x.totals[3],90000000000010000n);
});
console.log(n+' test groups passed');

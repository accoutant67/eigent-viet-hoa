'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{candidate}=require('../dist/tax-calendar');
const c=(period,frequency='monthly',obligation='routine-tax-return')=>candidate({period,frequency,obligation});
test('candidate dates for supported regular monthly and quarterly filing, not adjusted',()=>{
 for(const [period,frequency,wanted] of [
 ['2026-07','monthly','2026-08-20'],['2026-08','monthly','2026-09-20'],['2026-12','monthly','2027-01-20'],
 ['2026-Q3','quarterly','2026-10-31'],['2026-Q4','quarterly','2027-01-31']]){
  const x=c(period,frequency);a.equal(x.candidateDate,wanted);a.equal(x.finalDate,null);a.equal(x.requiresReview,true);a.match(x.source,/https:\/\/vanban\.chinhphu\.vn/);
 }
});
test('reject historical, future, unpadded, out-of-range, unknown cycle or other obligations',()=>{
 for(const [p,f,o] of [['2026-06'],['2026-7'],['2026-13'],['2026-Q2','quarterly'],['2027-Q1','quarterly'],['2026','annual'],['2026-07','monthly','tax-payment'],['2026-07','monthly','household-tax']])a.throws(()=>c(p,f,o));
});

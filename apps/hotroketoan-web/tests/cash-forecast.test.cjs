'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{forecast}=require('../dist/cash-forecast-core');
test('13 weeks independent cash control, no-activity carry, delayed receipt and outside horizon',()=>{
 const x=forecast('2026-12-07','1000',[
  {id:'A',date:'2026-12-07',side:'THU',amount:'500',scenarioDate:'2026-12-14'},
  {id:'B',date:'2026-12-13',side:'CHI',amount:'1200'},
  {id:'C',date:'2027-03-07',side:'THU',amount:'60',scenarioDate:'2027-03-08'}
 ]);
 a.equal(x.weeks.length,13);
 a.deepEqual(x.weeks.map(w=>[w.base.open,w.base.in,w.base.out,w.base.close,w.alt.close,w.difference]).slice(0,3),[
 [1000n,500n,1200n,300n,-200n,-500n],[300n,0n,0n,300n,300n,0n],[300n,0n,0n,300n,300n,0n]]);
 a.equal(x.weeks[12].end,'2027-03-07');a.equal(x.weeks[12].base.close,360n);a.equal(x.weeks[12].alt.close,300n);
 a.equal(x.lowestScenario,-200n);a.deepEqual(x.outside,[{line:4,id:'C',base:12,alt:null}]);
});
test('duplicate or invalid row freezes the whole forecast instead of showing partial numbers',()=>{
 const x=forecast('2026-12-07','0',[
 {id:'001',date:'2026-12-07',side:'THU',amount:'1'},{id:'001',date:'2026-12-32',side:'CHI',amount:'2.2'}
 ]);
 a.equal(x.blocked,true);a.equal(x.issues.length,2);a.equal(x.weeks.length,0);a.match(x.issues[1].reason,/Ngày.*VND/);
 a.throws(()=>forecast('2026-12-08','0',[]),/thứ Hai/);a.throws(()=>forecast('2026-12-07','',[]),/số dư/);
});
test('balances beyond JS safe integer remain exact',()=>{
 const r=forecast('2026-12-07','0',Array.from({length:15},(_,i)=>({id:'c'+i,date:'2026-12-07',side:'THU',amount:'999999999999999'})));
 a.equal(r.weeks.at(-1).base.close,14999999999999985n);
});

'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),S=require('../dist/annual-book-sample'),B=require('../dist/annual-book');
const X=require('../dist/xlsx-workflow'),L=require('../dist/mst-vendor/xlsx.full.min.js');
const u=n=>BigInt(n)*100000n;
test('Independent TT133 case: full-year journal reaches the separately computed B01, B02, B03 and schedules',()=>{
 const r=B.build(S.input());a.equal(r.ok,true);
 for(const [s,expected] of Object.entries({opening:[18000,3000,15000,10000],ending:[28300,4700,23600,13900]}))a.deepEqual(Object.values(r.totals[s]),expected.map(u));
 a.deepEqual([r.income.sales,r.income.cost,r.income.gross,r.income.admin,r.income.pretax,r.income.tax,r.income.pat],[12000,3500,8500,4000,4500,900,3600].map(u));
 a.deepEqual([r.cash.operating,r.cash.investing,r.cash.financing,r.cash.move,r.cash.ending],[2200,-3300,5000,3900,13900].map(u));
 const codes={'01':9900,'02':-4500,'03':-1800,'05':-500,'07':-900,'21':-3300,'31':5000};
 for(const [key,val] of Object.entries(r.cash.indicators))a.equal(val,u(codes[key]??0),key);
 a.equal(r.accounts.reduce((n,x)=>n+x.d,0n),u(76800));a.equal(r.accounts.reduce((n,x)=>n+x.c,0n),u(76800));
 for(const [id,ending] of Object.entries({'2111':11000,'2141':-3000,'242':600,'334':0,'3383':0,'33311':-200,'3334':-400,'911':0,'4212':-3600}))
  a.equal(r.accounts.find(x=>x.id===id).ending,u(ending),id);
});
test('Altered evidence, period, account hierarchy and closing cannot obtain a validated ledger',()=>{
 const cases=[
  ['UNBALANCED',s=>s.journal[0].legs[0].amount='500000001'],
  ['CASH_REGISTER',s=>s.cashRegister.rows[0].amount='500000001'],
  ['CASH_REGISTER',s=>s.cashRegister.rows.pop()],
  ['CASH_REGISTER',s=>{s.journal[11].flow='operating';s.journal[11].cashCode='02';}],
  ['SOURCES',s=>s.cashRegister.entityRef='OTHER'],
  ['PARENT_CHILD',s=>s.accounts.push({id:'211',kind:'ppe',debit:'0',credit:'0'})],
  ['UNCLOSED',s=>s.journal.pop()],
  ['NONCASH',s=>s.journal[12].flow='operating'],
  ['VOUCHER',s=>s.journal[2].date='2026-01-01']
 ];
 for(const [code,mutate] of cases){const s=S.input();mutate(s);const r=B.build(s);
  a.equal(r.ok,false);a.equal(r.issues[0].code,code);a.throws(()=>S.workbook(s,r));}
});
test('Internal transfer is checked against both cash legs and leaves all B03 lines unchanged',()=>{
 const s=S.input(),prior=B.build(s),date='2025-11-01';
 const legs=[{account:'112',side:'D',amount:'20000000'},{account:'111',side:'C',amount:'20000000'}];
 s.journal.push({id:'CK01',date,phase:'regular',flow:'internal',legs});
 s.cashRegister.rows.push(...legs.map((r,i)=>({...r,id:'CK01/'+(i+1),date})));
 const r=B.build(s);a.equal(r.ok,true);a.deepEqual(r.cash,prior.cash);
 a.equal(r.accounts.find(r=>r.id==='111').ending,u(800));
});
test('Eight worksheet Excel opens again and keeps signs, line codes, and amounts',()=>{
 const s=S.input(),r=B.build(s),bytes=L.write(X.workbook(S.workbook(s,r),L),{type:'buffer',bookType:'xlsx'}),w=L.read(bytes,{type:'buffer'});
 a.equal(w.SheetNames.length,8);
 const asRows=name=>L.utils.sheet_to_json(w.Sheets[name],{header:1});
 a.deepEqual(asRows('B01 soat xet')[1],['Tài sản',1800000000,2830000000]);
 a.ok(asRows('B02 soat xet').some(r=>r[0]==='Sau thuế'&&r[1]===360000000));
 a.ok(asRows('B03 soat xet').some(r=>r[0]==='21'&&r[1]===-330000000));
 a.ok(asRows('Lich so lieu cho B09').some(r=>r[0]==='Hao mòn lũy kế'&&r[4]===-300000000));
});

test('Exact frame rejects jointly misclassified CT19, no change to generic prepared-journal intake',()=>{
 const F=require('../dist/bctc-private-frame-runtime');
 a.doesNotThrow(()=>F.guard(B.build(S.input())));
 for(const [flow,code] of [['financing','34'],['operating','07'],['investing','21']]){
  const s=S.input(),v=s.journal.find(x=>x.id==='CT19');v.flow=flow;v.cashCode=code;
  s.cashRegister.rows.find(r=>r.id==='CT19/2').cashCode=code;
  const r=B.build(s);a.equal(r.ok,true);a.equal(r.cash.move,390000000n);
  a.equal(r.cash.ending,1390000000n);a.throws(()=>F.guard(r),/CT19\/2.*\[05\]/);
 }
 const noRow=B.build(S.input());noRow.audit=noRow.audit.filter(r=>r.id!=='CT19/2');a.throws(()=>F.guard(noRow),/Thiếu.*CT19\/2/);
 const invalidSum=B.build(S.input());invalidSum.cash.indicators['05']=0n;a.throws(()=>F.guard(invalidSum),/\[05\]/);
});

test('Synthetic TT133 cannot hide account 821 in admin even when closing and after-tax balance',()=>{
 const good=S.input(), actual=B.build(good);
 a.equal(actual.ok,true);
 a.deepEqual([actual.income.admin,actual.income.pretax,actual.income.tax,actual.income.pat],[4000,4500,900,3600].map(u));
 a.equal(actual.accounts.find(r=>r.id==='3334').ending,-u(400));
 a.equal(actual.cash.indicators['05'],-u(500));
 const a821=good.accounts.find(r=>r.id==='821');
 a821.kind='admin';
 const bad=B.build(good);
 a.equal(bad.ok,false);a.equal(bad.issues[0].code,'B02_TAX_MAPPING');a.equal(bad.issues[0].ref,'821');
 a.throws(()=>S.workbook(good,bad));
 a821.kind='incomeTax';
 const admin=good.accounts.find(r=>r.id==='6422');admin.kind='incomeTax';
 const mixed=B.build(good);
 a.equal(mixed.ok,false);a.equal(mixed.issues[0].ref,'6422');
});

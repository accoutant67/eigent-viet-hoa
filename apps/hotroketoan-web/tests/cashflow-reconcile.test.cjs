'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {reconcile}=require('../dist/cashflow-reconcile');
const period={start:'2026-01-01',end:'2026-12-31'};
const move=(id,category,direction,amount,props={})=>({
 id,category,direction,amount,date:'2026-06-20',cashAccount:'112-01',evidenceRef:'CT-'+id,approved:true,...props
});
const inputs=rows=>({period,sourceRef:'LEDGER-2026',cashScopeRef:'TIEN-VND',complete:true,
 b01:{...period,sourceRef:'B01-2026',cashScopeRef:'TIEN-VND',currency:'VND',approved:true,opening:'1000000',closing:'1100000'},rows});
const core=()=>[
 move('01','operating','in','500000'),move('02','operating','out','280000'),
 move('03','investing','out','160000'),move('04','financing','out','300000'),move('05','financing','in','340000')
];
test('Synthetic B03 arithmetic: operating +220k, investing -160k, financing +40k reconciles to independent B01',()=>{
 const q=reconcile(inputs(core()));
 a.equal(q.ok,true);
 a.deepEqual(q.totals,{operating:{in:500000n,out:280000n,net:220000n},investing:{in:0n,out:160000n,net:-160000n},financing:{in:340000n,out:300000n,net:40000n}});
 a.deepEqual([q.opening,q.movement,q.closing,q.calculatedClosing,q.difference],[1000000n,100000n,1100000n,1100000n,0n]);
 a.equal(q.audit.length,5);a.equal(q.evidence.b01,'B01-2026');
});
test('Confirmed noncash and paired cash transfers are visible in audit but all excluded from movement',()=>{
 const q=reconcile(inputs([...core(),move('06','noncash',null,'0',{cashAccount:null}),
 move('07','internal','out','999999',{transferId:'CT01'}),move('08','internal','in','999999',{transferId:'ct01',cashAccount:'111-01'})]));
 a.equal(q.ok,true);a.equal(q.movement,100000n);a.deepEqual(q.excluded,{noncash:1,internal:2});
 a.deepEqual(q.audit.filter(x=>!x.included).map(x=>[x.line,x.id]),[[6,'06'],[7,'07'],[8,'08']]);
});
test('A transfer cannot be ignored solely because memo says so or balances net across unrelated IDs',()=>{
 const left=move('06','internal','out','80',{transferId:'T-1'});
 for(const moves of [
  [left], [left,move('07','internal','in','80',{transferId:'T-2',cashAccount:'111'})],
  [left,move('07','internal','in','80',{transferId:'T-1'})],
  [left,move('07','internal','in','70',{transferId:'T-1',cashAccount:'111'})],
  [left,move('07','internal','out','80',{transferId:'T-1',cashAccount:'111'})]
 ]){
  const q=reconcile(inputs([...core(),...moves]));
  a.equal(q.ok,false);a.ok(q.errors.every(x=>x.code==='UNBALANCED_TRANSFER'));a.equal(q.totals,undefined);
 }
});
test('Missing approval, unclear class, bad date, duplicate IDs, and cash marked noncash block totals',()=>{
 const rows=[
  move('06','operating','out','1',{approved:false}),
  move('07','memo','out','1',{memo:'VAT input'}),
  move('08','operating','out','1',{date:'2025-12-31'}),
  move('04','investing','out','40'),
  move('09','noncash','out','4'),
  move('10','operating','in','1',{evidenceRef:''})
 ];
 const q=reconcile(inputs([...core(),...rows]));
 a.equal(q.ok,false);
 a.deepEqual(q.errors.map(x=>x.code),['UNVERIFIED_CLASS','UNVERIFIED_CLASS','OUT_OF_PERIOD','DUPLICATE_ID','NONCASH_CONTRADICTION','UNVERIFIED_CLASS']);
 a.equal(q.movement,undefined);
});
test('With valid complete rows, B01 discrepancy remains visible and no plug is inserted',()=>{
 const x=inputs(core());x.b01.closing='1099000';
 const q=reconcile(x);
 a.equal(q.ok,false);a.equal(q.errors[0].code,'UNBALANCED_B01');
 a.equal(q.calculatedClosing,1100000n);a.equal(q.difference,-1000n);a.equal(q.audit.length,5);
});
test('B01 must be independent, approved, explicitly same date range and same cash scope',()=>{
 for(const [change,code] of [
  [x=>{x.b01.sourceRef=x.sourceRef;},'B01_NOT_INDEPENDENT'],[x=>{x.b01.approved=false;},'UNCONFIRMED_B01'],
  [x=>{x.b01.start='2026-01-02';},'B01_SCOPE_MISMATCH'],[x=>{x.b01.cashScopeRef='OTHER';},'B01_SCOPE_MISMATCH'],
  [x=>{x.b01.opening='';},'BAD_B01_BALANCE'],[x=>{x.complete=false;},'UNCONFIRMED_SOURCE']
 ]){
  const x=inputs(core());change(x);const q=reconcile(x);a.equal(q.ok,false);a.ok(q.errors.some(e=>e.code===code));
 }
});
test('Exact VND integers at precision above JS Number, and zero from confirmed empty ledger only',()=>{
 const x=inputs([move('01','operating','in','9007199254740993')]);
 x.b01.opening='2';x.b01.closing='9007199254740995';
 a.equal(reconcile(x).calculatedClosing,9007199254740995n);
 const empty=inputs([]);empty.b01.opening='0';empty.b01.closing='0';
 a.equal(reconcile(empty).ok,true);a.equal(reconcile(empty).movement,0n);
 empty.b01.closing='';a.equal(reconcile(empty).ok,false);
});
const independent=rows=>({...period,currency:'VND',approved:true,cashScopeRef:'TIEN-VND',sourceRef:'INDEPENDENT-CASHBOOK',
 rows:rows.map(({id,date,cashAccount,direction,amount})=>({id,date,cashAccount,direction,amount}))});
test('The independent cashbook catches missing transactions even when they net to zero',()=>{
 const rows=[...core(),move('06','operating','in','8500'),move('07','operating','out','8500')];
 const x=inputs(rows);x.register=independent(rows);
 a.equal(reconcile(x).registerVerified,true);
 x.rows=core();
 const q=reconcile(x);
 a.equal(q.difference,0n);a.equal(q.registerVerified,false);a.equal(q.ok,false);
 a.deepEqual(q.errors.map(e=>e.code),['CASH_REGISTER_MISSING','CASH_REGISTER_MISSING']);
});
test('A dropped cash payment cannot be hidden by editing the printed ending amount',()=>{
 const rows=[...core(),move('06','operating','out','37500')];
 const x=inputs(core());x.b01.closing='1062500';x.register=independent(rows);
 const q=reconcile(x);a.equal(q.ok,false);
 a.deepEqual(q.errors.map(e=>e.code),['CASH_REGISTER_MISSING','UNBALANCED_B01']);
});
test('Cashbook scope and transaction fields must match independently',()=>{
 const x=inputs(core());x.register=independent(core());
 x.register.rows[0].cashAccount='111';
 a.equal(reconcile(x).errors[0].code,'CASH_REGISTER_MISMATCH');
 x.register.sourceRef=x.sourceRef;
 a.equal(reconcile(x).errors[0].code,'CASH_REGISTER_SCOPE');
 a.equal(reconcile(inputs(core())).registerVerified,false);
});

test('Independent split rejects operating/investing swapped despite identical overall cash',()=>{
 const {reconcile}=require('../dist/cashflow-reconcile.js');
 const start='2025-01-01',end='2025-12-31',date='2025-12-14',cashScopeRef='RANGE-FY2025';
 const row=(id,category,direction,amount,cashAccount,extra={})=>({id,date,category,direction,amount,cashAccount,approved:true,evidenceRef:'VOUCHER-'+id,...extra});
 const rows=[row('INT-OUT','internal','out','10','112',{transferId:'P1'}),
  row('INT-IN','internal','in','10','1281-2M',{transferId:'P1'}),
  row('FIXED-6M','investing','out','20','112'),row('TAX','operating','out','5','112')];
 const p={rows,period:{start,end},complete:true,sourceRef:'B03-JOURNAL',cashScopeRef,
  b01:{start,end,approved:true,sourceRef:'CLOSE-B01',cashScopeRef,currency:'VND',opening:'110',closing:'85'},
  register:{start,end,approved:true,sourceRef:'BANK-INDEPENDENT',cashScopeRef,currency:'VND',categoriesReviewed:true,classificationRef:'APPROVED-35-SPLIT',
   rows:rows.map(({id,date,direction,amount,cashAccount,category})=>({id,date,direction,amount,cashAccount,category}))}};
 const ok=reconcile(p);
 if(!ok.ok)throw Error(JSON.stringify(ok.errors));
 if(ok.totals.operating.net!==-5n||ok.totals.investing.net!==-20n||ok.closing!==85n||ok.movement!==-25n)throw Error('Independent 35 debit oracle differs');
 const swapped=reconcile({...p,rows:rows.map(x=>x.id==='TAX'?{...x,category:'investing'}:x.id==='FIXED-6M'?{...x,category:'operating'}:x)});
 if(swapped.ok||swapped.errors.filter(e=>e.code==='CASH_CLASS_MISMATCH').length!==2||swapped.difference!==0n)throw Error('Same total hid misclassification');
 const aggregate={...p.register,rows:[row('AGG','investing','out','35','112')]};
 if(reconcile({...p,register:aggregate}).ok)throw Error('Aggregate not decomposed');
 const replay=classificationRef=>reconcile({...p,register:{...p.register,classificationRef}});
 if(!replay('BANK-INDEPENDENT').errors.some(x=>x.code==='CASH_CLASS_SOURCE'))throw Error('Evidence must be independent');
});

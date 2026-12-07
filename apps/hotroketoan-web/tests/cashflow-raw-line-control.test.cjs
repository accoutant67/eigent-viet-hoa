'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {reconcile}=require('../dist/cashflow-reconcile.js');
const period={start:'2025-01-01',end:'2025-12-31'};
const row=(id,category,direction,amount,bankTxnRef,account='112-01')=>({
 id,category,direction,amount,bankTxnRef,date:'2025-03-05',cashAccount:account,evidenceRef:'CHUNG-TU-2025',approved:true
});
const main=()=>[
 row('001','operating','in','10000000','PAGE1-L1'),
 row('002','operating','out','4000000','PAGE1-L2'),
 row('003','investing','out','2000000','PAGE1-L3')
];
function input(rows){
 return {period,sourceRef:'LEDGER-2025',cashScopeRef:'VND-SCOPE',complete:true,
 b01:{...period,currency:'VND',cashScopeRef:'VND-SCOPE',sourceRef:'B01-2025',approved:true,opening:'100000000',closing:'104000000'},
 rows,register:{...period,cashScopeRef:'VND-SCOPE',currency:'VND',approved:true,sourceRef:'REGISTER-2025',
 categoriesReviewed:true,classificationRef:'CLASS-2025',bankLinesReviewed:true,bankEvidenceRef:'BANK-STATEMENT-1',
 rows:rows.map(({id,date,cashAccount,direction,amount,category,bankTxnRef})=>({id,date,cashAccount,direction,amount,category,bankTxnRef}))}};
}

test('B03 independently confirmed monthly source lines give 6m / -2m and closing 104m',()=>{
 const q=reconcile(input(main()));
 a.equal(q.ok,true);a.equal(q.cashLinesVerified,true);a.equal(q.registerVerified,true);
 a.deepEqual(q.audit.map(z=>z.bankTxnRef),['PAGE1-L1','PAGE1-L2','PAGE1-L3']);
 a.equal(q.evidence.bankEvidence,'BANK-STATEMENT-1');
 a.deepEqual([q.totals.operating.net,q.totals.investing.net,q.calculatedClosing,q.difference],[6000000n,-2000000n,104000000n,0n]);
});

test('same cash row cannot count again under two IDs, opposite directions and activities even when end balances agree',()=>{
 const q=reconcile(input([...main(),row('010','operating','in','10000000','page1-l1'),row('011','investing','out','10000000','PAGE1-L1')]));
 a.equal(q.ok,false);
 a.equal(q.registerVerified,false);
 a.equal(q.totals,undefined);
 a.ok(q.errors.some(e=>e.code==='CASH_LINE_DUPLICATE'&&e.line===4));
 a.ok(q.errors.some(e=>e.code==='CASH_LINE_DUPLICATE'&&e.line===5));
});

test('require independent source and full exact pairing when raw line identity is used',()=>{
 let x=input(main()); x.register.rows[1].bankTxnRef=x.register.rows[0].bankTxnRef;
 a.ok(reconcile(x).errors.some(e=>e.code==='CASH_LINE_REGISTER_DUPLICATE'));
 x=input(main()); x.register.rows[1].bankTxnRef='PAGE1-L9';
 a.ok(reconcile(x).errors.some(e=>e.code==='CASH_LINE_REF_MISMATCH'));
 x=input(main());x.register.bankEvidenceRef=x.register.classificationRef;
 a.ok(reconcile(x).errors.some(e=>e.code==='CASH_LINE_SCOPE'));
 x=input(main());delete x.rows[0].bankTxnRef;
 a.ok(reconcile(x).errors.some(e=>e.code==='CASH_LINE_REF'));
 x=input(main());delete x.register.rows[0].bankTxnRef;
 a.ok(reconcile(x).errors.some(e=>e.code==='CASH_LINE_REF'));
 x=input(main());delete x.register;
 a.ok(reconcile(x).errors.some(e=>e.code==='CASH_LINE_SCOPE'));
});

test('same line number on two verified accounts is not a duplicate; batch receipt label may repeat',()=>{
 const three=main();three[1].bankTxnRef='PAGE1-L1';three[1].cashAccount='112-02';
 const q=reconcile(input(three));
 a.equal(q.ok,true);a.equal(q.cashLinesVerified,true);a.equal(q.totals.operating.net,6000000n);
});

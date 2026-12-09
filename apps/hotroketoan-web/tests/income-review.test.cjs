'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const I=require('../dist/income-review-engine');

function fixture(){
 const entries=[
  ['RETAIL','SALES','0','3000'],
  ['RETURNS','SALES_REDUCTIONS','120','20'],
  ['ISSUES','COST_OF_SALES','1300','50'],
  ['INTEREST-INC','FINANCIAL_INCOME','0','60'],
  ['INTEREST-EXP','FINANCIAL_EXPENSE','50','0'],
  ['SELL','SELLING_EXPENSE','200','0'],
  ['ADMIN','ADMIN_EXPENSE','250','0'],
  ['OTHER','OTHER_INCOME','0','80'],
  ['LOSSES','OTHER_EXPENSE','40','0'],
  ['TAX-C','CURRENT_TAX','260','20'],
  ['TAX-D','DEFERRED_TAX','0','10']
 ];
 return {
  movements:entries.map(([account,,debit,credit],i)=>({account,debit,credit,ref:'Sổ giả lập / dòng '+(i+1)})),
  mapping:entries.map(([account,group])=>({account,group})),
  controls:[
   {group:'SALES',state:'ROWS',debit:'0',credit:'3000'},
   {group:'SALES_REDUCTIONS',state:'ROWS',debit:'120',credit:'20'},
   {group:'COST_OF_SALES',state:'ROWS',debit:'1300',credit:'50'},
   {group:'FINANCIAL_INCOME',state:'ROWS',debit:'0',credit:'60'},
   {group:'FINANCIAL_EXPENSE',state:'ROWS',debit:'50',credit:'0'},
   {group:'SELLING_EXPENSE',state:'ROWS',debit:'200',credit:'0'},
   {group:'ADMIN_EXPENSE',state:'ROWS',debit:'250',credit:'0'},
   {group:'OTHER_INCOME',state:'ROWS',debit:'0',credit:'80'},
   {group:'OTHER_EXPENSE',state:'ROWS',debit:'40',credit:'0'},
   {group:'CURRENT_TAX',state:'ROWS',debit:'260',credit:'20'},
   {group:'DEFERRED_TAX',state:'ROWS',debit:'0',credit:'10'}
  ].map((c,i)=>({...c,ref:'Đối chứng vị trí '+(i+1)})),
  approval:{mappingReviewed:true,evidenceReviewed:true,basis:'POSTED_PRE_CLOSE',scopeRef:'Đơn vị giả lập riêng',periodRef:'07/2026'}
 };
}
function block(x,code,key){
 const actual=I.review(x);
 a.equal(actual.out,false);
 a.equal(actual.report,null);
 a.ok(actual.issues.some(i=>i.code===code&&(key===undefined||i.key===key)),JSON.stringify(actual.issues));
 return actual;
}
function omit(f,account,group,state){
 f.movements=f.movements.filter(m=>m.account!==account);f.mapping=f.mapping.filter(m=>m.account!==account);
 const c=f.controls.find(r=>r.group===group);
 c.state=state;
 c.debit=state==='ZERO'?'0':'';
 c.credit=c.debit;
}
test('Exact synthetic P&L from four signed tiers and current/deferred tax, total 1,020 after tax',()=>{
 const x=I.review(fixture());
 a.equal(x.out,true);a.equal(x.mode,'INTERNAL_AFTER_TAX');
 a.deepEqual(x.report,{netSales:2900n,gross:1650n,operations:1210n,other:40n,pretax:1250n,currentTax:240n,deferredTax:-10n,tax:230n,aftertax:1020n});
 a.deepEqual(x.trace.find(t=>t.account==='RETURNS'),{account:'RETURNS',group:'SALES_REDUCTIONS',amount:100n,debit:120n,credit:20n,sourceLine:2,mappingLine:2,ref:'Sổ giả lập / dòng 2'});
});
test('Unknown tax does not zero the amount, fabricate a rate or label pre-tax as PAT',()=>{
 const f=fixture();omit(f,'TAX-C','CURRENT_TAX','UNKNOWN');omit(f,'TAX-D','DEFERRED_TAX','UNKNOWN');
 const x=I.review(f);
 a.equal(x.out,true);a.equal(x.mode,'PRE_TAX_ONLY');
 a.equal(x.report.pretax,1250n);
 for(const k of ['currentTax','deferredTax','tax','aftertax'])a.equal(x.report[k],null);
 const partial=fixture();omit(partial,'TAX-D','DEFERRED_TAX','UNKNOWN');
 const p=I.review(partial);a.equal(p.report.currentTax,240n);a.equal(p.report.aftertax,null);
});
test('Ledger with missing or contradictory coverage does not silently treat missing line as zero',()=>{
 const f=fixture();f.controls.pop();
 block(f,'CONTROL_MISSING','DEFERRED_TAX');
 const bad=fixture();omit(bad,'OTHER','OTHER_INCOME','UNKNOWN');
 block(bad,'CONTROL_UNKNOWN','OTHER_INCOME');
 const zero=fixture();omit(zero,'TAX-D','DEFERRED_TAX','ZERO');
 const z=I.review(zero);a.equal(z.out,true);a.equal(z.report.deferredTax,0n);a.equal(z.report.aftertax,1010n);
 const conflict=fixture();Object.assign(conflict.controls.at(-1),{state:'ZERO',debit:'0',credit:'0'});
 block(conflict,'CONTROL_ZERO_CONFLICT','DEFERRED_TAX');
});
test('Same net after a one-dong discrepancy on each side still blocks gross control',()=>{
 const f=fixture();f.movements[1].debit='121';f.movements[1].credit='21';
 const x=block(f,'CONTROL_MISMATCH','SALES_REDUCTIONS');
 a.equal(x.trace[1].amount,100n);
});
test('Mapping omissions, wrong or duplicate classification, duplicate accounts and unapproved current basis all fail',()=>{
 let f=fixture();f.mapping.shift();block(f,'MAPPING_MISSING','RETAIL');
 f=fixture();f.mapping[0].group='__proto__';block(f,'MAPPING_GROUP','RETAIL');
 f=fixture();f.mapping.push({account:'retail',group:'OTHER_INCOME'});block(f,'MAPPING_DUPLICATE','RETAIL');
 f=fixture();f.movements.push({...f.movements[0],account:'retail'});block(f,'SOURCE_DUPLICATE','RETAIL');
 f=fixture();f.approval.basis='POST_CLOSE';block(f,'SOURCE_NOT_APPROVED');
 f=fixture();f.approval.mappingReviewed=false;block(f,'MAPPING_NOT_APPROVED');
});
test('Malformed inputs and missing provenance block; large amounts remain exact',()=>{
 let f=fixture();f.movements[0].credit='=2500+500';block(f,'SOURCE_AMOUNT','RETAIL');
 f=fixture();f.movements[0].ref=' ';block(f,'SOURCE_REFERENCE','RETAIL');
 f=fixture();f.controls[0].ref='';block(f,'CONTROL_REFERENCE','SALES');
 f=fixture();f.movements[0].credit='1000000000000000000';f.controls[0].credit=f.movements[0].credit;
 const x=I.review(f);a.equal(x.out,true);a.equal(x.report.aftertax,999999999999998020n);
});
test('A copied ledger reference is not an independent control, even when all amounts match',()=>{
 const f=fixture();
 f.controls[0].ref='  SỔ   GIẢ LẬP / DÒNG 1  '.normalize('NFD');
 block(f,'CONTROL_NOT_INDEPENDENT','SALES');
 f.controls[0].ref='Sổ đối chứng tổng bán hàng đã duyệt';
 a.equal(I.review(f).report.aftertax,1020n);
});
test('Sales parent and detail cannot pass even when duplicate gross totals are also reflected in controls',()=>{
 const f=fixture();
 f.movements[0].account='511';
 f.mapping[0].account='511';
 f.movements.push({account:'5111',debit:'0',credit:'3000',ref:'Chi tiết 5111'});
 f.mapping.push({account:'5111',group:'SALES'});
 f.controls[0].credit='6000';
 const x=block(f,'SOURCE_ACCOUNT_LEVELS','5111');
 a.equal(x.groupStatus.SALES.amount,6000n); // the apparent reconciliation alone would have cleared it
 f.movements.shift();f.mapping.shift();f.controls[0].credit='3000';
 a.equal(I.review(f).report.aftertax,1020n);
});

test('Numeric hierarchy remains active when a detailed account also has a separator suffix',()=>{
 for(const suffix of ['-01','.01','/01','_01']){
  const f=fixture(),child='5111'+suffix;
  f.movements[0].account='511'; f.mapping[0].account='511';
  f.movements.push({account:child,debit:'0',credit:'3000',ref:'Sổ chi tiết / '+child});
  f.mapping.push({account:child,group:'SALES'});
  f.controls[0].credit='6000';
  const x=block(f,'SOURCE_ACCOUNT_LEVELS',child);
  a.equal(x.groupStatus.SALES.amount,6000n);
  f.movements.shift(); f.mapping.shift(); f.controls[0].credit='3000';
  a.equal(I.review(f).report.aftertax,1020n);
 }
});

test('Separate numeric branches and bare alphanumeric identifiers are not presumed to be detail accounts',()=>{
 for(const [parent,child] of [['5112','5111-01'],['511','5111A'],['5111-11','5111-1']]){
  const f=fixture();
  f.movements[0].account=parent; f.mapping[0].account=parent;
  f.movements[0].credit='1900';
  f.movements.push({account:child,debit:'0',credit:'1100',ref:'Mục riêng / '+child});
  f.mapping.push({account:child,group:'SALES'});
  const x=I.review(f);
  a.deepEqual(x.issues,[]);
  a.equal(x.report.aftertax,1020n);
 }
});

function tradeCutoffFixture({day='16',posted=true}={}){
 const f=fixture();
 for(const [a,g] of [['INTEREST-INC','FINANCIAL_INCOME'],['INTEREST-EXP','FINANCIAL_EXPENSE'],
  ['SELL','SELLING_EXPENSE'],['OTHER','OTHER_INCOME'],['LOSSES','OTHER_EXPENSE']])omit(f,a,g,'ZERO');
 omit(f,'TAX-C','CURRENT_TAX','UNKNOWN');omit(f,'TAX-D','DEFERRED_TAX','UNKNOWN');
 function values(acct,group,debit,credit){
  Object.assign(f.movements.find(x=>x.account===acct),{debit,credit});
  Object.assign(f.controls.find(x=>x.group===group),{debit,credit});
 }
 values('RETAIL','SALES','0','12000000');
 values('ISSUES','COST_OF_SALES','6000000','0');
 values('ADMIN','ADMIN_EXPENSE','1000000','0');
 if(posted)values('RETURNS','SALES_REDUCTIONS','1000000','0');
 else omit(f,'RETURNS','SALES_REDUCTIONS','ZERO');
 f.approval.periodRef='2025-01-01/2025-12-31';
 f.tradeReductionCutoff={reviewed:true,regime:'TT133-2016',reportYear:'2025',scopeRef:f.approval.scopeRef,
  onlyQualifyingReduction:true,kind:'TRADE_ALLOWANCE',sale:{on:'2024-12-19',timezone:'Asia/Ho_Chi_Minh',ref:'Chứng từ bán 2024'},
  event:{on:'2025-03-'+day,timezone:'Asia/Ho_Chi_Minh',ref:'Quyết định giảm giá giả lập',amount:'1000000'},
  issuance:{on:'2025-03-15',timezone:'Asia/Ho_Chi_Minh',ref:'Bằng chứng phát hành BCTC 2024'}};
 return f;
}

test('TT133 optional cutoff evidence differentiates the dates even when the copied movement and control agree',()=>{
 const prior=I.review(tradeCutoffFixture({day:'14',posted:false}));
 const current=I.review(tradeCutoffFixture({day:'16',posted:true}));
 for(const [x,expected,pretax] of [[prior,0n,5000000n],[current,1000000n,4000000n]]){
  a.equal(x.out,true);
  a.equal(x.groupStatus.SALES_REDUCTIONS.amount,expected);
  a.equal(x.report.pretax,pretax);
  a.equal(x.report.aftertax,null);
 }
 block(tradeCutoffFixture({day:'14',posted:true}),'TRADE_CUTOFF_MISMATCH','SALES_REDUCTIONS');
 block(tradeCutoffFixture({day:'16',posted:false}),'TRADE_CUTOFF_MISMATCH','SALES_REDUCTIONS');
});

test('TT133 cutoff fails closed for same calendar day, missing, copied or incompatible evidence',()=>{
 block(tradeCutoffFixture({day:'15'}),'TRADE_CUTOFF_SAME_DAY');
 const f=tradeCutoffFixture(),e=f.tradeReductionCutoff;
 const rejects=[
  {event:{...e.event,timezone:'UTC'}}, {regime:'TT99-2025'}, {scopeRef:'Sai đơn vị'},
  {onlyQualifyingReduction:false}, {kind:'PAYMENT_DISCOUNT'}, {sale:{...e.sale,on:'2023-12-19'}},
  {issuance:{...e.issuance,on:'2025-02-29'}}, {event:{...e.event,amount:''}},
  {issuance:null}, {reportYear:'2026'}
 ];
 for(const change of rejects)block({...f,tradeReductionCutoff:{...e,...change}},'TRADE_CUTOFF_EVIDENCE');
 for(const ref of [f.controls[1].ref, f.movements[1].ref, e.sale.ref]){
  block({...f,tradeReductionCutoff:{...e,event:{...e.event,ref}}},'TRADE_CUTOFF_NOT_INDEPENDENT');
 }
 block({...f,tradeReductionCutoff:null},'TRADE_CUTOFF_EVIDENCE');
 delete f.tradeReductionCutoff;
 a.equal(I.review(f).out,true);
});

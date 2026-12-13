'use strict';
const a=require('node:assert/strict'),t=require('node:test'),{assess,disclosureSections}=require('../dist/bctc-readiness.js');
const identity={entity:'Đơn vị giả A',regime:'TT99-2025',start:'2026-01-01',end:'2026-12-31'};
const profile={...identity,scope:'separate-annual',goingConcern:true,submitToTax:true,confirmed:true};
const p=(name,extra={})=>({...identity,reviewed:true,ref:'synthetic-'+name,...extra});
const b=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,p(k,{locked:k==='closing'})]));
const b01={assetsOpen:'100',liabilitiesOpen:'0',equityOpen:'100',assetsClose:'115',liabilitiesClose:'0',equityClose:'115',cashOpen:'100',cashClose:'87'};
const b02={profitBeforeTax:'15',tax:'0',profitAfterTax:'15'},b03={opening:'100',movement:'-13',closing:'87'};
const amounts={'financial-position':b01,'profit-and-loss':b02,'cash-flow':b03};
const b09=[...disclosureSections,'cash-flow'].map(id=>({id,status:'documented',reviewed:true,ref:'Danh sách giả '+id,detail:'Nội dung đã rà '+id,...(amounts[id]?{amounts:amounts[id]}:{})}));
const parts={B01:p('B01',b01),B02:p('B02',b02),B03:p('B03',b03),B09:p('B09',{linksVerified:true,sections:b09})};
t('a complete synthetic TT99 review package stays explicitly non-filing',()=>a.deepEqual(assess(profile,b,parts),{status:'ready-for-review',expected:['B01','B02','B03','B09'],issues:[],mayFile:false}));
t('VAT returns only cannot substitute for locked books or expected reports',()=>{
 const r=assess(profile,{}, {VAT:p('VAT')});a.equal(r.status,'blocked');a.ok(r.issues.some(e=>e.code==='BOOK_JOURNAL'));a.ok(r.issues.some(e=>e.code==='PART_B01'));a.ok(r.issues.some(e=>e.code==='NOT_LOCKED'));
});
t('cross-reports block bad entity, 1 đồng cash gap, missing separate tax, and unapproved disclosures',()=>{
 const r=assess(profile,b,{...parts,B01:{...parts.B01,entity:'Đơn vị giả B'},B02:{...parts.B02,tax:null},B03:{...parts.B03,closing:'88'},B09:{...parts.B09,linksVerified:false}});
 for(const k of ['PART_B01','B02_TAX','B03_CASH','B09_REFERENCES'])a.ok(r.issues.some(e=>e.code===k));
});
t('TT133 tax filing needs F01, but B03 is optional when not provided',()=>{
 const id={...identity,regime:'TT133-2016'},book=Object.fromEntries(Object.entries(b).map(([k,v])=>[k,{...v,...id}]));
 const p133=Object.fromEntries(['B01','B02','B09'].map(k=>[k,{...parts[k],...id}]));
 p133.B09.sections=b09.filter(s=>s.id!=='cash-flow');
 const prof={...profile,...id,b01:'B01b-DNN'};
 a.deepEqual(assess(prof,book,p133).expected,['B01','B02','B09','F01']);
 a.equal(assess(prof,book,p133).status,'blocked');
 a.equal(assess({...prof,submitToTax:false},book,p133).status,'ready-for-review');
});
t('does not guess nonstandard year or TT99 start from filing/closing year',()=>{
 const r=assess({...profile,start:'2025-07-01',end:'2026-06-30'},b,parts);
 a.ok(r.issues.some(e=>e.code==='TT99_START'));
 a.ok(assess({...profile,end:'2026-10-31'},b,parts).issues.some(e=>e.code==='NON_STANDARD_YEAR'));
});
function expectB09(sections,code){
 const r=assess(profile,b,{...parts,B09:p('B09',{linksVerified:true,sections})});
 a.equal(r.status,'blocked');a.equal(r.mayFile,false);
 a.ok(r.issues.some(e=>e.code===code),JSON.stringify(r.issues));
}
t('B09 cannot clear from a checkbox without evidence',()=>{
 expectB09(undefined,'B09_EVIDENCE');expectB09([],'B09_EVIDENCE');
});
t('B09 rejects missing cash, duplicates, wrong scope and unreviewed disclosures',()=>{
 expectB09(b09.filter(r=>r.id!=='cash-flow'),'B09_SECTION_MISSING');
 expectB09([...b09,b09[0]],'B09_DUPLICATE');
 expectB09(b09.map(r=>r.id==='basis'?{...r,scope:{...identity,entity:'Sai đơn vị'}}:r),'B09_SECTION_EVIDENCE');
 expectB09(b09.map(r=>r.id==='policies'?{...r,reviewed:false}:r),'B09_SECTION_EVIDENCE');
});
t('B09 rejects any one-VND gap with an approved report',()=>{
 for(const [id,key,value] of [['financial-position','assetsClose','114'],['profit-and-loss','profitAfterTax','14'],['cash-flow','closing','88']])
  expectB09(b09.map(r=>r.id===id?{...r,amounts:{...r.amounts,[key]:value}}:r),'B09_AMOUNT_MISMATCH');
});
t('Only an optional B09 item can be inapplicable with cited reason',()=>{
 const x=b09.map(r=>r.id==='litigation'?{...r,status:'not-applicable',detail:'Đã xác nhận không phát sinh.'}:r);
 a.equal(assess(profile,b,{...parts,B09:p('B09',{linksVerified:true,sections:x})}).status,'ready-for-review');
 expectB09(b09.map(r=>r.id==='policies'?{...r,status:'not-applicable'}:r),'B09_NOT_APPLICABLE');
 expectB09(b09.map(r=>r.id==='litigation'?{...r,status:'not-applicable',detail:' '}:r),'B09_SECTION_EVIDENCE');
});

function b01a(){
 const id={...identity,regime:'TT133-2016'},book=Object.fromEntries(Object.entries(b).map(([k,v])=>[k,{...v,...id}]));
 const x=Object.fromEntries(['B01','B02','B09'].map(k=>[k,{...parts[k],...id}]));
 const p0={...profile,...id,b01:'B01a-DNN',submitToTax:false};
 const financial={...b09.find(s=>s.id==='financial-position'),amounts:{...b01,assetsClose:'101',liabilitiesClose:'1',equityClose:'100',receivablesClose:'1',customerAdvancesClose:'1'}};
 financial.customerBalancesClose={reviewed:true,scope:id,ref:'Chi tiết TK 131 giả',
   rows:[{party:'ALPHA',ref:'Sổ alpha chứng từ A',debitClose:'1',creditClose:'0'},
         {party:'BETA',ref:'Sổ beta chứng từ B',debitClose:'0',creditClose:'1'}]};
 x.B09.sections=b09.filter(s=>s.id!=='cash-flow').map(s=>s.id===financial.id?financial:s);
 Object.assign(x.B01,financial.amounts);
 return {p0,book,x,financial};
}
t('B01a gross customer balances reject a balanced offset of two customers',()=>{
 const {p0,book,x,financial}=b01a();
 a.equal(assess(p0,book,x).status,'ready-for-review');
 const offset={assetsClose:'100',liabilitiesClose:'0',equityClose:'100',receivablesClose:'0',customerAdvancesClose:'0'};
 Object.assign(x.B01,offset);
 Object.assign(financial.amounts,offset); // aggregate titles agree; party ledger stays independent.
 const y=assess(p0,book,x);
 a.equal(y.status,'blocked');a.equal(y.mayFile,false);
 for(const c of ['131','312'])a.ok(y.issues.some(e=>e.code==='B09_CUSTOMER_GROSS'&&e.detail.includes('['+c+']')));
 a.ok(!y.issues.some(e=>['B01_CLOSE','B09_AMOUNT_MISMATCH'].includes(e.code)));
});
t('B01a evidence is not implicit zero; reviewed zero and exact party keys are separate',()=>{
 const {p0,book,x,financial}=b01a(), prior=financial.customerBalancesClose;
 delete financial.customerBalancesClose;
 a.ok(assess(p0,book,x).issues.some(e=>e.code==='B09_CUSTOMER_EVIDENCE'));
 financial.customerBalancesClose={...prior,rows:[...prior.rows,{...prior.rows[1],party:' beta '}]};
 a.ok(assess(p0,book,x).issues.some(e=>e.code==='B09_CUSTOMER_ROW'));
 financial.customerBalancesClose={...prior,rows:[]};
 a.ok(assess(p0,book,x).issues.some(e=>e.code==='B09_CUSTOMER_EVIDENCE'));
 Object.assign(x.B01,{assetsClose:'100',liabilitiesClose:'0',receivablesClose:'0',customerAdvancesClose:'0'});
 Object.assign(financial.amounts,{assetsClose:'100',liabilitiesClose:'0',receivablesClose:'0',customerAdvancesClose:'0'});
 financial.customerBalancesClose.confirmedZero=true;
 a.equal(assess(p0,book,x).status,'ready-for-review');
});

t('TT133 B01a cannot exchange one đồng of contributed capital for retained profit under unchanged equity',()=>{
 const {p0,book,x,financial}=b01a();
 const visible={capitalOpen:'100',capitalClose:'100',retainedEarningsOpen:'0',retainedEarningsClose:'15',assetsClose:'116',equityClose:'115'};
 Object.assign(x.B01,visible);Object.assign(financial.amounts,visible);
 financial.equityRollforward={reviewed:true,onlyContributedAndRetained:true,scope:financial.customerBalancesClose.scope,ref:'EQUITY - nguồn riêng',
  capital:{open:'100',increase:'0',decrease:'0',close:'100',ref:'chi tiết 4111'},retained:{open:'0',increase:'15',decrease:'0',close:'15',ref:'chi tiết 421'}};
 a.equal(assess(p0,book,x).status,'ready-for-review');
 x.B01.capitalClose='101';x.B01.retainedEarningsClose='14';
 const bad=assess(p0,book,x);a.equal(bad.status,'blocked');a.equal(bad.mayFile,false);
 a.equal(bad.issues.filter(e=>e.code==='B09_EQUITY_LINE').length,2);
 x.B01.capitalClose='100';x.B01.retainedEarningsClose='15';
 delete financial.equityRollforward;
 a.ok(assess(p0,book,x).issues.some(e=>e.code==='B09_EQUITY_EVIDENCE'));
});
t('Two-component B09 permits retained losses and does not infer retained movement from B02',()=>{
 const {p0,book,x,financial}=b01a();
 const values={capitalOpen:'110',capitalClose:'110',retainedEarningsOpen:'-10',retainedEarningsClose:'-5',assetsClose:'106',equityClose:'105'};
 Object.assign(x.B01,values);Object.assign(financial.amounts,values);
 financial.equityRollforward={reviewed:true,onlyContributedAndRetained:true,scope:financial.customerBalancesClose.scope,ref:'INDEP-EQUITY',
  capital:{open:'110',increase:'0',decrease:'0',close:'110',ref:'r4111'},retained:{open:'-10',increase:'15',decrease:'10',close:'-5',ref:'r421'}};
 a.equal(assess(p0,book,x).status,'ready-for-review');
 financial.equityRollforward.retained.decrease='9';
 a.ok(assess(p0,book,x).issues.some(e=>e.code==='B09_EQUITY_MOVEMENT'));
});

function cashFixture(open,close,proof){
 const {p0,book,x,financial}=b01a();
 const period={start:"2025-01-01",end:"2025-12-31"};
 for(const x0 of [p0,...Object.values(book),...Object.values(x),financial.customerBalancesClose.scope])Object.assign(x0,period);
 Object.assign(financial.amounts,{assetsOpen:'110',assetsClose:'110',liabilitiesClose:'0',equityOpen:'110',equityClose:'110',
  receivablesClose:'0',customerAdvancesClose:'0',cashOpen:open,cashClose:close});
 Object.assign(x.B01,financial.amounts);
 Object.assign(financial.customerBalancesClose,{rows:[],confirmedZero:true});
 const b03={opening:open,closing:close,movement:String(BigInt(close)-BigInt(open))};
 x.B03={...p('B03',b03),...financial.customerBalancesClose.scope};
 x.B09.sections.push({...b09.find(s=>s.id==='cash-flow'),amounts:b03});
 financial.cashInstruments={reviewed:true,ref:'Sổ tiền và điều khoản ngân hàng giả đã rà',scope:financial.customerBalancesClose.scope,...proof};
 return {p0,book,x,financial};
}
const paper=(n,kind,extra={})=>({id:kind,kind,ref:'Chứng từ độc lập giả '+kind,amount:n,...extra});
const snapshots=(open,close)=>({
 opening:{asOf:'2024-12-31',ref:'Bảng kiểm đầu kỳ',rows:open},
 closing:{asOf:'2025-12-31',ref:'Bảng kiểm cuối kỳ',rows:close}
});
const qualifying={convertibleToKnownCash:true,insignificantValueRisk:true,unrestricted:true};
t('TT133 B01a cannot put an 18-month deposit in both cash totals just because one month remains',()=>{
 const rows=[paper('100','cash'),paper('10','term-deposit',{placed:'2024-07-31',maturity:'2026-01-31',...qualifying})];
 const proof=snapshots(rows,rows);
 const ok=cashFixture('100','100',proof);
 a.equal(assess(ok.p0,ok.book,ok.x).status,'ready-for-review');
 const bad=cashFixture('110','110',proof);
 const result=assess(bad.p0,bad.book,bad.x);
 a.equal(result.status,'blocked');a.equal(result.mayFile,false);
 a.equal(result.issues.filter(e=>e.code==='B09_CASH_SCOPE').length,2);
 a.ok(!result.issues.some(e=>['B01_CLOSE','B03_CASH','B09_AMOUNT_MISMATCH'].includes(e.code)));
});
t('Short original term requires evidence: qualifying, explicitly nonqualifying and unknown remain distinct',()=>{
 const open=[paper('110','cash')], close=flags=>[paper('100','cash'),paper('10','term-deposit',{placed:'2025-11-15',maturity:'2026-01-15',...flags})];
 for(const [ending,flags] of [['110',qualifying],['100',{...qualifying,convertibleToKnownCash:false}]]){
  const e=cashFixture('110',ending,snapshots(open,close(flags)));
  a.equal(assess(e.p0,e.book,e.x).status,'ready-for-review');
 }
 const e=cashFixture('110','100',snapshots(open,close({unrestricted:true})));
 a.ok(assess(e.p0,e.book,e.x).issues.some(x=>x.code==='B09_CASH_QUALIFICATION'));
 e.financial.cashInstruments.closing.asOf='2025-12-30';
 a.ok(assess(e.p0,e.book,e.x).issues.some(x=>x.code==='B09_CASH_SNAPSHOT'));
});

'use strict';
const t=require('node:test'),a=require('node:assert/strict'),E=require('../dist/engine'),B=require('../dist/balance-reconcile-engine'),I=require('../dist/income-review-engine'),F=require('../dist/cashflow-reconcile'),G=require('../dist/bctc-readiness');
const context={entity:'Đơn vị giả A',regime:'TT99-2025',start:'2026-01-01',end:'2026-12-31'};
const proof=(ref,other)=>({...context,reviewed:true,ref,...other});
function chain(taxUnknown=false){
 const tb='tai_khoan,du_no_dau,du_co_dau,phat_sinh_no,phat_sinh_co,du_no_cuoi,du_co_cuoi\n112,0,0,110,23,87,0\n131,0,0,30,10,20,0\n156,0,0,20,12,8,0\n411,0,0,0,100,0,100\n421,0,0,0,15,0,15';
 const map='tai_khoan,nhom,tinh_chat\n112,TAI_SAN,THONG_THUONG\n131,TAI_SAN,THONG_THUONG\n156,TAI_SAN,THONG_THUONG\n411,VON_CHU_SO_HUU,THONG_THUONG\n421,VON_CHU_SO_HUU,THONG_THUONG';
 const balance=B.reconcile(B.parse(tb,B.sourceCols,E.csv),B.parse(map,B.mappingCols,E.csv),{mappingApproved:true});
 a.equal(balance.out,true);
 const income=I.review({movements:[{account:'511',debit:'0',credit:'30',ref:'Ledger-Sales'},{account:'632',debit:'12',credit:'0',ref:'Ledger-Cost'},{account:'642',debit:'3',credit:'0',ref:'Ledger-Expenses'}],mapping:[{account:'511',group:'SALES'},{account:'632',group:'COST_OF_SALES'},{account:'642',group:'ADMIN_EXPENSE'}],
  controls:I.ids.map(k=>{const amounts={SALES:['0','30'],COST_OF_SALES:['12','0'],ADMIN_EXPENSE:['3','0']};
   return taxUnknown&&['CURRENT_TAX','DEFERRED_TAX'].includes(k)?{group:k,state:'UNKNOWN',ref:'Synthetic-unknown-tax'}:{group:k,state:amounts[k]?'ROWS':'ZERO',debit:amounts[k]?.[0]??'0',credit:amounts[k]?.[1]??'0',ref:'Independent Control '+k};}),
  approval:{mappingReviewed:true,evidenceReviewed:true,basis:'POSTED_PRE_CLOSE',periodRef:'2026',scopeRef:'Synthetic company'}});
 a.equal(income.out,true);a.equal(income.report.pretax,15n);
 const cash=(id,direction,amount,category)=>({id,direction,amount,category,date:'2026-08-01',cashAccount:'112',approved:true,evidenceRef:'Voucher-'+id});
 const b01=proof('B01',{assetsOpen:balance.groups.TAI_SAN.opening,assetsClose:balance.groups.TAI_SAN.closing,liabilitiesOpen:balance.groups.NO_PHAI_TRA.opening,liabilitiesClose:balance.groups.NO_PHAI_TRA.closing,equityOpen:balance.groups.VON_CHU_SO_HUU.opening,equityClose:balance.groups.VON_CHU_SO_HUU.closing,cashOpen:'0',cashClose:'87'});
 const flow=F.reconcile({period:{start:context.start,end:context.end},complete:true,sourceRef:'CashJournal',cashScopeRef:'cash-112',
  b01:{approved:true,currency:'VND',start:context.start,end:context.end,cashScopeRef:'cash-112',sourceRef:'ApprovedB01',opening:b01.cashOpen,closing:b01.cashClose},
  rows:[cash('A','in','100','financing'),cash('B','out','20','operating'),cash('C','in','10','operating'),cash('D','out','3','operating')]});
 a.equal(flow.ok,true);a.equal(flow.totals.operating.net,-13n);a.equal(flow.totals.financing.net,100n);
 const book=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,proof(k,{locked:k==='closing'})]));
 const b02=proof('B02',{profitBeforeTax:income.report.pretax,tax:income.report.tax,profitAfterTax:income.report.aftertax});
 const b03=proof('B03',{opening:flow.opening,movement:flow.movement,closing:flow.closing});
 const amounts={'financial-position':b01,'profit-and-loss':b02,'cash-flow':b03};
 const notes=[...G.disclosureSections,'cash-flow'].map(id=>({id,status:'documented',reviewed:true,ref:'B09-synthetic-'+id,detail:'Synthetic reviewed '+id,...(amounts[id]?{amounts:amounts[id]}:{})}));
 const decisions=G.assess({...context,scope:'separate-annual',goingConcern:true,submitToTax:false,confirmed:true},book,{
 B01:b01,B02:b02,B03:b03,
 // Only an explicitly marked synthetic review fixture, no auto-generated disclosures.
 B09:proof('B09-training-checklist',{linksVerified:true,sections:notes})});
 return {balance,income,flow,decisions};
}
t('synthetic booked figures reconcile across B01, B02, B03; checklist does not authorize filing',()=>{
 const b=chain();a.equal(b.balance.groups.TAI_SAN.closing,115n);a.equal(b.income.report.aftertax,15n);a.equal(b.flow.closing,87n);
 a.equal(b.decisions.status,'ready-for-review');a.equal(b.decisions.mayFile,false);
});
t('identical exercise with tax missing keeps PBT but blocks complete review',()=>{
 const b=chain(true);a.equal(b.income.report.aftertax,null);a.equal(b.decisions.status,'blocked');a.ok(b.decisions.issues.some(e=>e.code==='B02_TAX'));
});

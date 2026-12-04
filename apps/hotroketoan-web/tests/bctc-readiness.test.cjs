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

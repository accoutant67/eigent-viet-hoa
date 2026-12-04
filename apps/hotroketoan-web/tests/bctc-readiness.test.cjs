'use strict';
const a=require('node:assert/strict'),t=require('node:test'),{assess}=require('../dist/bctc-readiness.js');
const identity={entity:'Đơn vị giả A',regime:'TT99-2025',start:'2026-01-01',end:'2026-12-31'};
const profile={...identity,scope:'separate-annual',goingConcern:true,submitToTax:true,confirmed:true};
const p=(name,extra={})=>({...identity,reviewed:true,ref:'synthetic-'+name,...extra});
const b=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,p(k,{locked:k==='closing'})]));
const parts={B01:p('B01',{assetsOpen:'100',liabilitiesOpen:'0',equityOpen:'100',assetsClose:'115',liabilitiesClose:'0',equityClose:'115',cashOpen:'100',cashClose:'87'}),B02:p('B02',{profitBeforeTax:'15',tax:'0',profitAfterTax:'15'}),B03:p('B03',{opening:'100',movement:'-13',closing:'87'}),B09:p('B09',{linksVerified:true})};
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

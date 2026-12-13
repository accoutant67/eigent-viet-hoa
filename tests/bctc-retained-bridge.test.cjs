'use strict';
const a=require('node:assert/strict'),test=require('node:test');
const {assess,disclosureSections}=require('../dist/bctc-readiness.js');
function fixture({posted='7',pat='7',motion='7',mode='proof'}={}){
 const scope={entity:'CTY GIA LAP',start:'2025-01-01',end:'2025-12-31',regime:'TT133-2016'};
 const src=(ref,x={})=>({...scope,ref,reviewed:true,...x});
 const book=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,src(k,{locked:true})]));
 const end=15n+BigInt(motion),e=String(100n+end);
 const f={assetsOpen:'115',assetsClose:e,liabilitiesOpen:'0',liabilitiesClose:'0',equityOpen:'115',equityClose:e,capitalOpen:'100',capitalClose:'100',retainedEarningsOpen:'15',retainedEarningsClose:String(end),receivablesClose:'0',customerAdvancesClose:'0'};
 const p={profitBeforeTax:String(BigInt(pat)+2n),tax:'2',profitAfterTax:pat};
 const equityRollforward={reviewed:true,scope,ref:'gross-equity',onlyContributedAndRetained:true,capital:{ref:'proof-capital',open:'100',increase:'0',decrease:'0',close:'100'},retained:{ref:'proof-retained',open:'15',increase:motion.startsWith('-')?'0':motion,decrease:motion.startsWith('-')?motion.slice(1):'0',close:String(end)}};
 if(mode!=='no-proof')equityRollforward.retainedOnlyClosing={scope:mode==='wrong-scope'?{...scope,end:'2024-12-31'}:scope,reviewed:true,onlyProfitLossPosting:mode!=='other-movements',posted:mode==='missing-amount'?undefined:posted,ref:mode==='same-ref'?' b02-report ':'journal-911-to-421'};
 const extras={'profit-and-loss':{amounts:p},'financial-position':{amounts:f,equityRollforward,customerBalancesClose:{scope,reviewed:true,ref:'proof-no-customer-balances',rows:[],confirmedZero:true}}};
 const sections=disclosureSections.map(id=>({id,ref:'section-'+id,detail:'synthetic reviewed',reviewed:true,status:'documented',...extras[id]}));
 return [{...scope,b01:'B01a-DNN',scope:'separate-annual',goingConcern:true,confirmed:true,submitToTax:false},book,{B01:src('b01-report',f),B02:src('b02-report',p),B09:src('b09-report',{linksVerified:true,sections})}];
}
const errors=o=>assess(...fixture(o)).issues.map(y=>y.code);
test('reviewed closing-only TK 421 matches positive, negative and zero',()=>{for(const n of ['7','-7','0'])a.deepEqual(errors({posted:n,pat:n,motion:n}),[]);});
test('mirrored B02/B09 8 does not match posted 7',()=>a.deepEqual(errors({pat:'8'}),['B09_RETAINED_CLOSING_MISMATCH']));
test('B01a/B09 motion 6 does not match posted 7',()=>a.deepEqual(errors({motion:'6'}),['B09_RETAINED_CLOSING_MISMATCH']));
test('invalid posting proof blocked',()=>{for(const mode of ['wrong-scope','other-movements','same-ref','missing-amount'])a.deepEqual(errors({mode}),['B09_RETAINED_CLOSING_EVIDENCE']);});
test('missing proof does not assume no other movements',()=>a.deepEqual(errors({mode:'no-proof',pat:'8'}),[]));
test('an independent proof cannot be a mirror under a section, report or rollforward reference',()=>{
 for(const ref of ['b01-report','b09-report','section-profit-and-loss','gross-equity','proof-retained']){
  const x=fixture(),f=x[2].B09.sections.find(y=>y.id==='financial-position');
  f.equityRollforward.retainedOnlyClosing.ref=' '+ref+' ';
  a.deepEqual(assess(...x).issues.map(y=>y.code),['B09_RETAINED_CLOSING_EVIDENCE']);
 }
});
test('only documented exact zero is zero; the direction of a closing loss cannot silently flip',()=>{
 a.deepEqual(errors({posted:'7',pat:'-7',motion:'-7'}),['B09_RETAINED_CLOSING_MISMATCH']);
 a.deepEqual(errors({posted:'0',pat:'0',motion:'0'}),[]);
 a.deepEqual(errors({posted:'0.00',pat:'0',motion:'0'}),['B09_RETAINED_CLOSING_EVIDENCE']);
 a.deepEqual(errors({posted:'9007199254740991',pat:'9007199254740992',motion:'9007199254740991'}),['B09_RETAINED_CLOSING_MISMATCH']);
});

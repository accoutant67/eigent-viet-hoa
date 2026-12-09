'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path');
const X=require(p.resolve(process.env.XLSX ?? 'dist/mst-vendor/xlsx.full.min.js'));
const {assess,disclosureSections}=require(p.resolve(process.env.CORE));
const d=process.env.DATA,patch=!!process.env.PATCHED,id={entity:'ĐƠN VỊ TEST GIẢ LẬP',regime:'TT133-2016',start:'2025-01-01',end:'2025-12-31'};
const prof={...id,b01:'B01a-DNN',scope:'separate-annual',goingConcern:true,submitToTax:false,confirmed:true};
const mk=(ref,rest={})=>({...id,reviewed:true,ref,...rest});
const book=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,mk(k,{locked:k==='closing'})]));
function context(tag){
 const s=X.read(fs.readFileSync(p.join(d,'tax-payable-'+tag+'.xlsx'))).Sheets['01'];
 for(const [row,code] of [[68,300],[71,313],[73,315]])a.equal(s['N'+row].v,code);
 const out={}; for(const [col,when] of [['W','Open'],['R','Close']]){
  for(const [name,row] of [['assets',66],['liabilities',68],['equity',79],['statePayables',71]])
   out[name+when]=String(s[col+row].v);
 }
 Object.assign(out,{receivablesClose:'0',customerAdvancesClose:'0'});
 const financial={id:'financial-position',status:'documented',reviewed:true,ref:'B09 gia lap',detail:'Muc vi du',
  amounts:{...out},customerBalancesClose:{reviewed:true,scope:id,ref:'Kho 131 xac nhan 0',rows:[],confirmedZero:true},
  statePayables:{reviewed:true,scope:id,ref:'SC 333 độc lập',only33311_3334_3335:true,rows:[
    {account:'33311',openDebit:'0',openCredit:'2000000',closeDebit:'2000000',closeCredit:'0',ref:'GTGT-DOC'},
    {account:'3334',openDebit:'0',openCredit:'2000000',closeDebit:'0',closeCredit:'5000000',ref:'TNDN-DOC'},
    {account:'3335',openDebit:'0',openCredit:'1000000',closeDebit:'0',closeCredit:'3000000',ref:'TNCN-DOC'}]}};
 const pbt={profitBeforeTax:'15',tax:'0',profitAfterTax:'15'};
 const sections=disclosureSections.map(k=>k===financial.id?financial:{id:k,status:'documented',reviewed:true,ref:k,detail:'Nguon gia lap',...(k==='profit-and-loss'?{amounts:pbt}:{})});
 return {financial,s,parts:{B01:mk('B01',out),B02:mk('B02',pbt),B09:mk('B09',{linksVerified:true,sections})}};
}
const run=x=>assess(prof,book,x);
test('Reviewed source uses gross credit, never offsets credit with VAT debit',()=>{
 const {parts}=context('good');
 a.deepEqual([parts.B01.statePayablesOpen,parts.B01.statePayablesClose],['5000000','8000000']);
 a.equal(run(parts).status,'ready-for-review');
});
test('Wrong 6m net [313] and +2m [315] leave liabilities and total intact',()=>{
 const {parts,s}=context('shift'), g=context('good');
 a.deepEqual([s.R71.v,s.R73.v], [6000000,2000000]);
 a.deepEqual([g.s.R71.v,g.s.R73.v], [8000000,0]);
 for(const k of ['R68','R87'])a.equal(s[k].v,g.s[k].v);
 const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');a.equal(r.mayFile,false);
 if(patch)a.deepEqual(r.issues.map(x=>[x.code,x.detail.match(/\[(\d+)\]/)[1]]),[['B09_STATE_PAYABLES_LINE','313']]);
 console.log('offset',r.status,r.issues.map(x=>x.detail));
});
for(const kind of ['missing','wrong scope','report reference reused','missing explicit amount','duplicate account','use aggregate parent','both sides nonzero','scope not approved']){
 test(kind,()=>{
  const {parts,financial}=context('good'), proof=financial.statePayables;
  if(kind==='missing')delete financial.statePayables;
  if(kind==='wrong scope')proof.scope={...id,start:'2024-01-01'};
  if(kind==='report reference reused')proof.ref=parts.B01.ref;
  if(kind==='missing explicit amount')delete proof.rows[0].closeCredit;
  if(kind==='duplicate account')proof.rows[0].account='3334';
  if(kind==='use aggregate parent')proof.rows[0].account='3331';
  if(kind==='both sides nonzero')proof.rows[0].closeCredit='1';
  if(kind==='scope not approved')proof.only33311_3334_3335=false;
  const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');
  if(patch)a.ok(r.issues.some(x=>x.code.startsWith('B09_STATE_PAYABLES_')));
 });
}
test('Explicit zero only matches if both reports confirm; absent hints keep prior scope',()=>{
 const {parts,financial}=context('good');
 financial.statePayables.rows.forEach(row=>row.closeCredit='0');
 parts.B01.statePayablesClose=financial.amounts.statePayablesClose='0';
 a.equal(run(parts).status,'ready-for-review');
 delete financial.statePayables;
 for(const k of ['statePayablesOpen','statePayablesClose']){delete parts.B01[k];delete financial.amounts[k];}
 a.equal(run(parts).status,'ready-for-review');
});

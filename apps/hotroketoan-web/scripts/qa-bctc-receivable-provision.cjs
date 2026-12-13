'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path');
const X=require(p.resolve(process.env.XLSX ?? 'qa0000-0912-root/review/dist/mst-vendor/xlsx.full.min.js'));
const {assess,disclosureSections}=require(p.resolve(process.env.CORE));
const d=process.env.DATA,patch=!!process.env.PATCHED,id={entity:'ĐƠN VỊ TEST GIẢ LẬP',regime:'TT133-2016',start:'2025-01-01',end:'2025-12-31'};
const prof={...id,b01:'B01a-DNN',scope:'separate-annual',goingConcern:true,submitToTax:false,confirmed:true};
const mk=(ref,rest={})=>({...id,reviewed:true,ref,...rest});
const book=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,mk(k,{locked:k==='closing'})]));
function context(tag){
 const s=X.read(fs.readFileSync(p.join(d,'allowance-evidence-'+tag+'.xlsx'))).Sheets['01'];
 for(const [row,code] of [[46,130],[50,134],[52,136]])a.equal(s['N'+row].v,code);
 const out={}; for(const [col,when] of [['W','Open'],['R','Close']]){
  for(const [name,row] of [['assets',66],['liabilities',68],['equity',79],['receivableAllowance',52]])
   out[name+when]=String(s[col+row].v);
 }
 Object.assign(out,{receivablesClose:'0',customerAdvancesClose:'0'});
 const financial={id:'financial-position',status:'documented',reviewed:true,ref:'B09 gia lap',detail:'Muc vi du',
  amounts:{...out},customerBalancesClose:{reviewed:true,scope:id,ref:'Kho 131 xac nhan 0',rows:[],confirmedZero:true},
  receivableAllowance:{reviewed:true,scope:id,ref:'SC 2293 độc lập',credit2293Open:'1000000',credit2293Close:'2000000'}};
 const pbt={profitBeforeTax:'15',tax:'0',profitAfterTax:'15'};
 const sections=disclosureSections.map(k=>k===financial.id?financial:{id:k,status:'documented',reviewed:true,ref:k,detail:'Nguon gia lap',...(k==='profit-and-loss'?{amounts:pbt}:{})});
 return {financial,s,parts:{B01:mk('B01',out),B02:mk('B02',pbt),B09:mk('B09',{linksVerified:true,sections})}};
}
const run=x=>assess(prof,book,x);
test('Reviewed source preserves signed opening/closing [136] on native B01a and B09',()=>{
 const {parts}=context('good');
 a.deepEqual([parts.B01.receivableAllowanceOpen,parts.B01.receivableAllowanceClose],['-1000000','-2000000']);
 a.equal(run(parts).status,'ready-for-review');
});
test('Offsetting phantom [134]/[136] leaves native [130] and total assets identical',()=>{
 const {parts,s}=context('shift'), g=context('good');
 a.deepEqual([s.R50.v,s.R52.v], [12000000,-4000000]);
 a.deepEqual([g.s.R50.v,g.s.R52.v], [10000000,-2000000]);
 for(const k of ['R46','R66','R87'])a.equal(s[k].v,g.s[k].v);
 const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');a.equal(r.mayFile,false);
 if(patch)a.deepEqual(r.issues.map(x=>[x.code,x.detail.match(/\[(\d+)\]/)[1]]),[['B09_RECEIVABLE_ALLOWANCE_LINE','136']]);
 console.log('offset',r.status,r.issues.map(x=>x.detail));
});
for(const kind of ['missing','wrong scope','report reference reused','missing explicit amount','negative sign on ledger credit','zero is not implicit']){
 test(kind,()=>{
  const {parts,financial}=context('good'), proof=financial.receivableAllowance;
  if(kind==='missing')delete financial.receivableAllowance;
  if(kind==='wrong scope')proof.scope={...id,start:'2024-01-01'};
  if(kind==='report reference reused')proof.ref=parts.B01.ref;
  if(kind==='missing explicit amount')delete proof.credit2293Open;
  if(kind==='negative sign on ledger credit')proof.credit2293Close='-2000000';
  if(kind==='zero is not implicit')proof.credit2293Close='0';
  const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');
  if(patch)a.ok(r.issues.some(x=>x.code.startsWith('B09_RECEIVABLE_ALLOWANCE_')));
 });
}
test('Explicit zero passes only if both reports confirm it; opt-out lasts outside declared fields',()=>{
 const {parts,financial}=context('good');
 financial.receivableAllowance.credit2293Close='0';
 parts.B01.receivableAllowanceClose=financial.amounts.receivableAllowanceClose='0';
 a.equal(run(parts).status,'ready-for-review');
 delete financial.receivableAllowance;
 for(const k of ['receivableAllowanceOpen','receivableAllowanceClose']){delete parts.B01[k];delete financial.amounts[k];}
 a.equal(run(parts).status,'ready-for-review');
});

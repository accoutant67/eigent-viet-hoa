'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path');
const X=require(p.resolve(process.env.XLSX ?? 'qa0100-0912-root/review/dist/mst-vendor/xlsx.full.min.js'));
const {assess,disclosureSections}=require(p.resolve(process.env.CORE));
const d=process.env.DATA,patch=!!process.env.PATCHED,id={entity:'ĐƠN VỊ TEST GIẢ LẬP',regime:'TT133-2016',start:'2025-01-01',end:'2025-12-31'};
const prof={...id,b01:'B01a-DNN',scope:'separate-annual',goingConcern:true,submitToTax:false,confirmed:true};
const mk=(ref,rest={})=>({...id,reviewed:true,ref,...rest});
const book=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,mk(k,{locked:k==='closing'})]));
function context(tag){
 const s=X.read(fs.readFileSync(p.join(d,'finance-lease-'+tag+'.xlsx'))).Sheets['01'];
 for(const [row,code] of [[68,300],[74,316],[73,315]])a.equal(s['N'+row].v,code);
 const out={}; for(const [col,when] of [['W','Open'],['R','Close']]){
  for(const [name,row] of [['assets',66],['liabilities',68],['equity',79],['borrowingsAndFinanceLeases',74]])
   out[name+when]=String(s[col+row].v);
 }
 Object.assign(out,{receivablesClose:'0',customerAdvancesClose:'0'});
 const financial={id:'financial-position',status:'documented',reviewed:true,ref:'B09 gia lap',detail:'Muc vi du',
  amounts:{...out},customerBalancesClose:{reviewed:true,scope:id,ref:'Kho 131 xac nhan 0',rows:[],confirmedZero:true},
  borrowingsAndFinanceLeases:{reviewed:true,scope:id,ref:'SC 341 độc lập',noDebtClassifiedPreferenceShares:true,
   open:{credit3411:'30000000',credit3412:'5000000'},close:{credit3411:'42000000',credit3412:'8000000'}}};
 const pbt={profitBeforeTax:'15',tax:'0',profitAfterTax:'15'};
 const sections=disclosureSections.map(k=>k===financial.id?financial:{id:k,status:'documented',reviewed:true,ref:k,detail:'Nguon gia lap',...(k==='profit-and-loss'?{amounts:pbt}:{})});
 return {financial,s,parts:{B01:mk('B01',out),B02:mk('B02',pbt),B09:mk('B09',{linksVerified:true,sections})}};
}
const run=x=>assess(prof,book,x);
test('Reviewed loans 42m and financial lease 8m tie to native 50m B01a/B09',()=>{
 const {parts}=context('good');
 a.deepEqual([parts.B01.borrowingsAndFinanceLeasesOpen,parts.B01.borrowingsAndFinanceLeasesClose],['35000000','50000000']);
 a.equal(run(parts).status,'ready-for-review');
});
test('8m lease hidden in [315] while total debt/assets ties',()=>{
 const {parts,s}=context('shift'),g=context('good');
 a.deepEqual([s.R74.v,s.R73.v], [42000000,8000000]);
 a.deepEqual([g.s.R74.v,g.s.R73.v], [50000000,0]);
 for(const k of ['R68','R87'])a.equal(s[k].v,g.s[k].v);
 const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');a.equal(r.mayFile,false);
 if(patch)a.deepEqual(r.issues.map(x=>[x.code,x.detail.match(/\[(\d+)\]/)[1]]),[['B09_BORROWINGS_LINE','316']]);
 console.log('offset',r.status,r.issues.map(x=>x.detail));
});
for(const kind of ['missing','wrong scope','report reference reused','missing explicit amount','use aggregate parent','negative balance','preferred shares debt outside scope']){
 test(kind,()=>{
  const {parts,financial}=context('good'), proof=financial.borrowingsAndFinanceLeases;
  if(kind==='missing')delete financial.borrowingsAndFinanceLeases;
  if(kind==='wrong scope')proof.scope={...id,start:'2024-01-01'};
  if(kind==='report reference reused')proof.ref=parts.B01.ref;
  if(kind==='missing explicit amount')delete proof.close.credit3412;
  if(kind==='use aggregate parent')proof.close.credit341='50000000';
  if(kind==='negative balance')proof.close.credit3412='-8000000';
  if(kind==='preferred shares debt outside scope')proof.noDebtClassifiedPreferenceShares=false;
  const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');
  if(patch)a.ok(r.issues.some(x=>x.code.startsWith('B09_BORROWINGS_')));
 });
}
test('Explicit zero and untriggered prior scope kept separate',()=>{
 const {parts,financial}=context('good');
 financial.borrowingsAndFinanceLeases.close.credit3411=financial.borrowingsAndFinanceLeases.close.credit3412='0';
 parts.B01.borrowingsAndFinanceLeasesClose=financial.amounts.borrowingsAndFinanceLeasesClose='0';
 a.equal(run(parts).status,'ready-for-review');
 delete financial.borrowingsAndFinanceLeases;
 for(const k of ['borrowingsAndFinanceLeasesOpen','borrowingsAndFinanceLeasesClose']){delete parts.B01[k];delete financial.amounts[k];}
 a.equal(run(parts).status,'ready-for-review');
});

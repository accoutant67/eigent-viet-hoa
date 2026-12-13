'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path');
const X=require(p.resolve(process.env.XLSX ?? p.join(__dirname,'../dist/mst-vendor/xlsx.full.min.js')));
const {assess,disclosureSections}=require(p.resolve(process.env.CORE ?? p.join(__dirname,'../dist/bctc-readiness.js')));
const d=process.env.DATA,patch=!!process.env.PATCHED,id={entity:'ĐƠN VỊ TEST GIẢ LẬP',regime:'TT133-2016',start:'2025-01-01',end:'2025-12-31'};
const prof={...id,b01:'B01a-DNN',scope:'separate-annual',goingConcern:true,submitToTax:false,confirmed:true};
const mk=(ref,rest={})=>({...id,reviewed:true,ref,...rest});
const book=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,mk(k,{locked:k==='closing'})]));
function context(tag){
 const s=X.read(fs.readFileSync(p.join(d,'ppe-evidence-'+tag+'.xlsx'))).Sheets['01'];
 for(const [row,code] of [[56,150],[57,151],[58,152]])a.equal(s['N'+row].v,code);
 const out={}; for(const [col,when] of [['W','Open'],['R','Close']]){
  for(const [name,row] of [['assets',66],['liabilities',68],['equity',79],['fixedAssetNet',56],['fixedAssetCost',57],['fixedAssetAccumulated',58]])
   out[name+when]=String(s[col+row].v);
 }
 Object.assign(out,{receivablesClose:'0',customerAdvancesClose:'0'});
 const financial={id:'financial-position',status:'documented',reviewed:true,ref:'B09 gia lap',detail:'Muc vi du',
  amounts:{...out},customerBalancesClose:{reviewed:true,scope:id,ref:'Kho 131 xac nhan 0',rows:[],confirmedZero:true},
  fixedAssetBalances:{reviewed:true,scope:id,ref:'SC TSCĐ giả độc lập',
   open:{cost211:'250000000',accum2141:'48000000',accum2142:'0',accum2143:'2000000'},
   close:{cost211:'275000000',accum2141:'52000000',accum2142:'0',accum2143:'3000000'}}};
 const pbt={profitBeforeTax:'15',tax:'0',profitAfterTax:'15'};
 const sections=disclosureSections.map(k=>k===financial.id?financial:{id:k,status:'documented',reviewed:true,ref:k,detail:'Nguon gia lap',...(k==='profit-and-loss'?{amounts:pbt}:{})});
 return {financial,parts:{B01:mk('B01',out),B02:mk('B02',pbt),B09:mk('B09',{linksVerified:true,sections})}};
}
const run=x=>assess(prof,book,x);
test('Reviewed opening and closing matches exact native balances',()=>{
 const {parts}=context('good');
 a.deepEqual([parts.B01.fixedAssetNetClose,parts.B01.fixedAssetCostClose,parts.B01.fixedAssetAccumulatedClose],['220000000','275000000','-55000000']);
 a.equal(run(parts).status,'ready-for-review');
});
test('Offsetting phantom cost/depreciation keeps net and B01/B09 totals unchanged',()=>{
 const {parts}=context('shift');
 a.deepEqual([parts.B01.fixedAssetNetClose,parts.B01.fixedAssetCostClose,parts.B01.fixedAssetAccumulatedClose],['220000000','280000000','-60000000']);
 const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');a.equal(r.mayFile,false);
 if(patch)a.deepEqual(r.issues.map(x=>[x.code,x.detail.match(/\[(\d+)\]/)[1]]),[['B09_FIXED_ASSET_LINE','151'],['B09_FIXED_ASSET_LINE','152']]);
 console.log('offset',r.status,r.issues.map(x=>x.detail));
});
for(const kind of ['missing','wrong scope','report reference reused','missing explicit zero','BĐSĐT excluded','amortization above cost']){
 test(kind,()=>{
  const {parts,financial}=context('good'), proof=financial.fixedAssetBalances;
  if(kind==='missing')delete financial.fixedAssetBalances;
  if(kind==='wrong scope')proof.scope={...id,start:'2024-01-01'};
  if(kind==='report reference reused')proof.ref=parts.B01.ref;
  if(kind==='missing explicit zero')delete proof.close.accum2142;
  if(kind==='BĐSĐT excluded')proof.close.accum2147='2000000';
  if(kind==='amortization above cost')proof.close.accum2141='300000000';
  const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');
  if(patch)a.ok(r.issues.some(x=>x.code.startsWith('B09_FIXED_ASSET_')));
 });
}
test('No declared opt-in values leaves earlier scopes unchanged',()=>{
 const {parts,financial}=context('good');
 delete financial.fixedAssetBalances;
 for(const k of Object.keys(parts.B01).filter(k=>k.startsWith('fixedAsset'))){
  delete parts.B01[k];delete financial.amounts[k];
 }
 a.equal(run(parts).status,'ready-for-review');
});

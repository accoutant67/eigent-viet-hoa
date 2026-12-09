'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path');
const X=require(p.join(__dirname,'../dist/mst-vendor/xlsx.full.min.js'));
const {assess,disclosureSections}=require(p.resolve(process.env.CORE||p.join(__dirname,'../dist/bctc-readiness.js')));
const d=process.env.DATA,patch=!!process.env.PATCHED,id={entity:'ĐƠN VỊ TEST GIẢ LẬP',regime:'TT133-2016',start:'2025-01-01',end:'2025-12-31'};
const prof={...id,b01:'B01a-DNN',scope:'separate-annual',goingConcern:true,submitToTax:false,confirmed:true};
const mk=(ref,rest={})=>({...id,reviewed:true,ref,...rest});
const book=Object.fromEntries(['opening','journal','reconciliations','adjusting','closing'].map(k=>[k,mk(k,{locked:k==='closing'})]));
function context(tag){
 const s=X.read(fs.readFileSync(p.join(d,'supplier-'+tag+'.xlsx'))).Sheets['01'];
 for(const [row,code] of [[48,132],[69,311]])a.equal(s['N'+row].v,code);
 const out={}; for(const [col,when] of [['W','Open'],['R','Close']]){
  for(const [name,row] of [['assets',66],['liabilities',68],['equity',79]])
   out[name+when]=String(s[col+row].v);
 }
 Object.assign(out,{supplierAdvancesClose:String(s.R48.v),supplierPayablesClose:String(s.R69.v),receivablesClose:'0',customerAdvancesClose:'0'});
 const financial={id:'financial-position',status:'documented',reviewed:true,ref:'B09 gia lap',detail:'Muc vi du',
  amounts:{...out},customerBalancesClose:{reviewed:true,scope:id,ref:'Kho 131 xac nhan 0',rows:[],confirmedZero:true},
  supplierBalancesClose:{reviewed:true,scope:id,ref:'Doi chung TK331 da ra soat',
   rows:[{party:'NCC-A',debitClose:'30000000',creditClose:'0',ref:'CT-A'},
         {party:'NCC-B',debitClose:'0',creditClose:'50000000',ref:'CT-B'},
         {party:'NCC-C',debitClose:'0',creditClose:'20000000',ref:'CT-C'}]}};
 const pbt={profitBeforeTax:'15',tax:'0',profitAfterTax:'15'};
 const sections=disclosureSections.map(k=>k===financial.id?financial:{id:k,status:'documented',reviewed:true,ref:k,detail:'Nguon gia lap',...(k==='profit-and-loss'?{amounts:pbt}:{})});
 return {financial,parts:{B01:mk('B01',out),B02:mk('B02',pbt),B09:mk('B09',{linksVerified:true,sections})}};
}
const run=x=>assess(prof,book,x);
test('reviewed per-party gross 30m/70m from a separately calculated worksheet matches native B01 and B09',()=>{
 const {parts}=context('gross');
 a.deepEqual([parts.B01.supplierAdvancesClose,parts.B01.supplierPayablesClose],['30000000','70000000']);
 a.equal(run(parts).status,'ready-for-review');
});
test('native B01 and B09 agree on wrong net 0m/40m and remain balanced, but vendor ledger differs',()=>{
 const {parts}=context('net');a.deepEqual([parts.B01.supplierAdvancesClose,parts.B01.supplierPayablesClose],['0','40000000']);
 const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');a.equal(r.mayFile,false);
 if(patch)a.deepEqual(r.issues.map(x=>[x.code,x.detail.match(/\[(\d+)\]/)[1]]),[['B09_SUPPLIER_GROSS','132'],['B09_SUPPLIER_GROSS','311']]);
 console.log('offset',r.status,r.issues.map(x=>x.detail));
});
for(const kind of ['missing','wrong scope','report reference reused','duplicate party','unsupported both sides']){
 test(kind,()=>{
  const {parts,financial}=context('gross'), proof=financial.supplierBalancesClose;
  if(kind==='missing')delete financial.supplierBalancesClose;
  if(kind==='wrong scope')proof.scope={...id,start:'2024-01-01'};
  if(kind==='report reference reused')proof.ref=parts.B01.ref;
  if(kind==='duplicate party')proof.rows[1].party=' ncc-a ';
  if(kind==='unsupported both sides')proof.rows[1].debitClose='1';
  const r=run(parts);a.equal(r.status,patch?'blocked':'ready-for-review');
  if(patch)a.ok(r.issues.some(x=>x.code.startsWith('B09_SUPPLIER_')));
 });
}
test('intentional explicit zero accepted; optional unprovided fields remain unchanged',()=>{
 const {parts,financial}=context('gross');
 const fields=['supplierAdvancesClose','supplierPayablesClose'];
 for(const k of fields){parts.B01[k]='0';financial.amounts[k]='0';}
 Object.assign(financial.supplierBalancesClose,{rows:[],confirmedZero:true});
 a.equal(run(parts).status,'ready-for-review');
 delete financial.supplierBalancesClose;
 for(const k of fields){delete parts.B01[k];delete financial.amounts[k];}
 a.equal(run(parts).status,'ready-for-review');
});

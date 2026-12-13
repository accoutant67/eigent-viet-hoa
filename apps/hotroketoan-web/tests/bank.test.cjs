'use strict';
const A=require('node:assert/strict'),B=require('../dist/bank-engine'),E=require('../dist/engine');
const p=(data,name='Nguồn')=>B.parse(E.safeCsv([B.headers,...data]),E.csv,name);
const go=(bank,inv)=>B.reconcile(p(bank,'Sao kê'),p(inv,'Hóa đơn'));
const r=go(B.samples.bank,B.samples.invoices);
let total=0;const t=(name,fn)=>{fn();total++;console.log('PASS',name);};
t('Golden dual totals, exact amount, all 7 status groups',()=>{
 A.equal(r.ok,true);A.deepEqual(r.totals,{bank:1565000n,invoices:1730000n,exact:700000n});
 A.deepEqual(r.counts,{exact:1,ambiguous:1,partial:1,excess:1,bankOnly:1,invoiceOnly:1,missing:2});
});
t('No matching by same amount when reference differs or is missing',()=>{
 const x=go([['B1','AB1','100'],['B2','','200']],[['I1','AB2','100'],['I2','','200']]);
 A.equal(x.counts.exact,0);A.equal(x.counts.missing,2);A.equal(x.counts.bankOnly,1);A.equal(x.counts.invoiceOnly,1);
});
t('Reference preserves zeros and normalized whitespace/case only',()=>{
 const x=go([['B1','00  10','100'],['B2',' a1   0002 ','200']],[['I1','0  10','100'],['I2','A1 0002','200']]);
 A.equal(x.counts.exact,1);A.equal(x.totals.exact,200n);
 const bad=go([['B1','Straße','100']],[['I1','STRASSE','100']]);A.equal(bad.ok,false);
});
t('Ambiguous same reference blocks exact even when amounts can be summed',()=>{
 const x=go([['B1','DUP','50'],['B2','DUP','25'],['B3','NOSIDE','12'],['B4','NOSIDE','13']],[['I1','DUP','75']]);
 A.equal(x.counts.exact,0);A.equal(x.counts.ambiguous,2);A.equal(x.subtotals.ambiguous.bank,100n);
});
t('Partial and excess remain separate and are not counted as exact',()=>{
 const x=go([['B1','R1','50'],['B2','R2','130']],[['I1','R1','75'],['I2','R2','100']]);
 A.equal(x.counts.partial,1);A.equal(x.counts.excess,1);A.equal(x.totals.exact,0n);
});
t('Invalid amount, malicious syntax and duplicate source ID block export',()=>{
 for(const value of ['-1','0','01.00','1,000','=1+2']){
  const x=go([['B1','A',value]],[['I1','A','7']]);A.equal(x.ok,false);A.throws(()=>B.report(x,E.safeCsv));
 }
 const x=go([['B1','A','4'],['b1','B','3']],[]);A.equal(x.ok,false);A.match(x.errors[0].reason,/ID nguồn bị lặp/);
});
t('One empty source works; both empty blocked; bad headers do not pass',()=>{
 A.equal(go([],[]).ok,false);A.equal(go([['B1','R1','7']],[]).counts.bankOnly,1);
 A.throws(()=>B.parse('xxx,tham_chieu,so_tien\nB1,A,4',E.csv,'Sao kê'),/3 cột/);
});
t('Output has every source row and totals conserved without duplicate grouping',()=>{
 const rows=E.csv(B.report(r,E.safeCsv));A.equal(rows.length,14);
 A.deepEqual(rows[0],['nhom','trang_thai','tham_chieu','nguon','dong_nguon','id','so_tien']);
 for(const type of ['SAO_KE','HOA_DON']){const matched=rows.slice(1).filter(a=>a[3]===type);const x=type==='SAO_KE'?r.totals.bank:r.totals.invoices;A.equal(matched.reduce((v,row)=>v+BigInt(row[6]),0n),x);A.equal(new Set(matched.map(row=>row[4])).size,matched.length);}
});
console.log(total+' test groups passed');
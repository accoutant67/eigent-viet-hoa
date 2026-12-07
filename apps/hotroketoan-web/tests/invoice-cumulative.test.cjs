'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const L=require('../dist/invoice-cumulative.js');
const scope=L.scope('0000000001','2026-Q4');
const draft=(no,extra={})=>({
 source:'a-'+no+'.xml', sha:require('node:crypto').createHash('sha256').update(no).digest('hex'), ngay:'2026-10-01',so:no,ky_hieu:'C26TAA',mau_so:'1',
 mst_ban:'0000000001',mst_mua:'0000000002',tien_te:'VND',tien_hang:'100',tien_thue:'0',tong:'100',
 rateEvidence:'{"codes":["0%"],"incomplete":false}',error:'',...extra
});
test('scope verifies quarter and model separates otherwise equal identity',()=>{
 const a=draft('7'), b=draft('007',{mau_so:'2'}), x=L.review(scope,[a,b]);
 assert.equal(x.totals.BAN.count,2);assert.equal(x.totals.BAN.base,20000n);
 assert.equal(x.coverage,'TAM_TINH');assert.equal(x.taxReady,false);
});
test('same bytes identical replay ignored; same key conflicting bytes quarantined',()=>{
 const a=draft('7'), copy={...a,source:'renamed.xml'};
 assert.equal(L.review(scope,[a,copy,a]).repeats,1);
 assert.equal(L.review(scope,[a,copy,a]).totals.BAN.count,1);
 const b=draft('007',{tien_hang:'200',tong:'200'});
 const changed=L.review(scope,[a,b]);assert.equal(changed.totals.BAN.count,0);
 assert.equal(changed.problems.length,2);
 assert.throws(()=>L.review(scope,[a,{...a,tong:'300'}]),/mâu thuẫn/);
});
test('missing, outside scope, reviewed adjustment, unknown duty and currency never final',()=>{
 const a=draft('7'), b=draft('8',{mst_ban:'0000000003',mst_mua:'0000000001'});
 const manifest=[{...a,chieu:'BAN',trang_thai:'GOC_DA_XAC_NHAN'},{...b,chieu:'MUA',trang_thai:'CAN_RA'}];
 const y=L.review(scope,[a],manifest);assert.equal(y.missing.length,1);
 const x=L.review(scope,[a,b],manifest);assert.equal(x.coverage,'TAM_TINH');assert.equal(x.totals.MUA.count,0);
 assert.equal(L.review(scope,[draft('1',{ngay:'2026-09-30'}),draft('2',{tien_te:'USD'}),draft('3',{rateEvidence:''})]).problems.length,3);
});
test('300 records in seven batches, one repeat, exact separate totals',()=>{
 const records=Array.from({length:300},(_,i)=>draft(String(i+1),i%2===0?{}:{mst_ban:'0000000003',mst_mua:'0000000001'}));
 let prev=[];
 for(let pos=0;pos<records.length;pos+=48){
  const r=L.review(scope,[...prev,...records.slice(pos,pos+48),...(pos?[records[pos-1]]:[])]);
  const sheets=Object.entries(L.workbook(r)).map(([name,rows])=>({name,rows}));
  prev=L.reopen(sheets,scope);
 }
 const x=L.review(scope,prev);assert.equal(x.records.length,300);assert.equal(x.totals.BAN.base,1500000n);
 assert.equal(x.totals.MUA.base,1500000n);
});

const groups=(entries,lineCodes=entries.map(g=>g[0]))=>JSON.stringify({
 codes:[...new Set([...entries.map(g=>g[0]),...lineCodes])],incomplete:false,lineCodes,
 groups:entries.map(([code,base,tax])=>({code,declared:code,base,tax}))
});
const mixed=(no,rateEvidence,extra={})=>draft(no,{tien_hang:'6000000',tien_thue:'510000',tong:'6510000',rateEvidence,...extra});
const three=[['5%','1000000','50000'],['8%','2000000','160000'],['10%','3000000','300000']];
test('one invoice can contribute to each declared group without tripling the document total',()=>{
 const a=mixed('7',groups(three)), x=L.review(scope,[a,{...a,source:'copy.xml'}]);
 assert.equal(x.totals.BAN.count,1);assert.equal(x.repeats,1);
 assert.equal(x.totals.BAN.tax,51000000n); assert.equal(x.rateProblems.length,0);
 assert.deepEqual(L.workbook(x).NhomMaGoc.slice(1),[
  ['BAN','5%',1,1000000,50000],['BAN','8%',1,2000000,160000],['BAN','10%',1,3000000,300000]
 ]);
 assert.equal(x.taxReady,false);
});
test('group base or tax differs by one VND, duplicated rate or mismatched evidence: no partial split',()=>{
 const scenarios=[
  groups([three[0],three[1],['10%','3000001','300000']]),
  groups([three[0],three[1],['10%','3000000','299999']]),
  groups([...three,['10%','0','0']]),
  groups(three,['5%','10%']),
  '{"codes":["5%","8%","10%"],"incomplete":false,"groups":[],"lineCodes":["5%","8%","10%"]}'
 ];
 for(const ev of scenarios){
  const x=L.review(scope,[mixed('7',ev)]);
  assert.equal(x.totals.BAN.tax,51000000n);assert.equal(x.rateProblems.length,1);
  assert.equal(x.buckets.length,0);assert.equal(x.taxReady,false);
 }
});
test('preserve 0%, KCT and buyer/seller directions without inferring tax eligibility',()=>{
 const rates=[['0%','100','0'],['KCT','100','0']];
 const sell=draft('1',{tien_hang:'200',tong:'200',rateEvidence:groups(rates)});
 const buy={...sell,source:'buy.xml',sha:'2'.padStart(64,'0'),mst_ban:'0000000003',mst_mua:'0000000001'};
 const x=L.review(scope,[sell,buy]);
 assert.deepEqual(x.buckets.map(b=>[b.dir,b.code]),[['BAN','0%'],['BAN','KCT'],['MUA','0%'],['MUA','KCT']]);
 assert.equal(x.taxReady,false);
});
test('changed rate summaries cannot be imported back as raw evidence',()=>{
 const a=mixed('7',groups(three)), x=L.review(scope,[a]), result=L.workbook(x);
 result.NhomMaGoc[1][4]=999;
 const sheets=Object.entries(result).map(([name,rows])=>({name,rows}));
 const y=L.review(scope,L.reopen(sheets,scope));
 assert.equal(L.workbook(y).NhomMaGoc[1][4],50000);
});
test('the same XML hash cannot be resumed as two different invoices after an Excel edit',()=>{
 const source=draft('7',{tien_hang:'400000',tong:'400000'});
 // Keep original digest, but edit the saved row to a different invoice number and filename.
 const changed={...source,so:'8',source:'renamed.xml'};
 assert.throws(()=>L.review(scope,[changed,source]),/cùng dấu XML nhưng khác dữ liệu/);
 assert.throws(()=>L.review(scope,[source,changed]),/cùng dấu XML nhưng khác dữ liệu/);
 const copy={...source,source:'renamed.xml'};
 const legal=L.review(scope,[source,copy,draft('8')]);
 assert.equal(legal.totals.BAN.count,2);
 assert.equal(legal.totals.BAN.base,40010000n);
 assert.equal(legal.repeats,1);
});
test('fractional source totals reach Excel as exact text and later integer totals as numbers',()=>{
 const frac=draft('42',{tien_hang:'100.25',tien_thue:'5.01',tong:'105.26',rateEvidence:groups([['5%','100.25','5.01']])});
 const integer=draft('43',{tien_hang:'99.75',tien_thue:'4.99',tong:'104.74',rateEvidence:groups([['5%','99.75','4.99']])});
 const x=L.workbook(L.review(scope,[frac]));
 const y=L.workbook(L.review(scope,[...L.reopen(Object.entries(x).map(([name,rows])=>({name,rows})),scope),integer]));
 assert.deepEqual(x.NhomMaGoc[1].slice(3,5),['100.25','5.01']);
 assert.deepEqual(y.NhomMaGoc[1].slice(3,5),[200,10]);
 const serialize=require('../dist/xlsx-workflow.js');
 const fake={
   utils:{book_new:()=>({}),aoa_to_sheet:r=>r,book_append_sheet:(b,r,n)=>{b[n]=r;}}
 };
 assert.equal(serialize.workbook(x,fake).NhomMaGoc[1][3],'100.25');
 assert.equal(serialize.workbook(y,fake).NhomMaGoc[1][4],10);
});

test('resumed Q4 purchase needs a well-formed buyer MST before hyphen normalization',()=>{
 const incoming=(no,day,buyer,amount)=>draft(no,{ngay:day,mst_ban:'0000000002',mst_mua:buyer,
  tien_hang:amount,tong:amount,rateEvidence:groups([['0%',amount,'0']])});
 const ready=L.review(scope,[incoming('401','2026-10-01','0000000001','500000')]);
 const start=L.reopen(Object.entries(L.workbook(ready)).map(([name,rows])=>({name,rows})),scope);
 const result=L.review(scope,[...start,
  incoming('402','2026-12-31','00000-00001','400000'),
  incoming('403','2027-01-01','0000000001','800000'),
  incoming('404','2026-12-31','0000000009','700000')]);
 assert.deepEqual(result.totals.MUA,{base:50000000n,tax:0n,gross:50000000n,count:1});
 assert.equal(result.problems.length,3);
 assert.match(result.problems.find(p=>p.r.so==='402').reason,/MST/);
 assert.deepEqual(L.workbook(result).TongHop[3],['MUA',1,'500000','0','500000']);
 assert.equal(result.taxReady,false);
});

test('valid branch spellings match exactly; blank or foreign buyer does not block seller scope',()=>{
 const x=L.review(L.scope('0000000001-001','2026-Q4'),[
  draft('411',{mst_ban:'0000000002',mst_mua:'0000000001-001'}),
  draft('412',{mst_ban:'0000000002',mst_mua:'0000000001001'}),
  draft('413',{mst_ban:'0000000002',mst_mua:'0000000001'})
 ]);
 assert.equal(x.totals.MUA.count,2);assert.equal(x.problems.length,1);
 const y=L.review(scope,[draft('414',{mst_mua:''}),draft('415',{mst_mua:'FOREIGN-789'}),draft('416',{mst_mua:'0000000001'})]);
 assert.equal(y.totals.BAN.count,2);assert.equal(y.problems.length,1);
});

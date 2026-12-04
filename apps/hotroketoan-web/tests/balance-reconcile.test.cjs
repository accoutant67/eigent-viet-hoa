'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const B=require('../dist/balance-reconcile-engine');
const E=require('../dist/engine');
const sample=[
 ['112','600','0','0','100','500','0'],
 ['211','1000','0','200','0','1200','0'],
 ['214','0','200','0','100','0','300'],
 ['331','0','400','100','200','0','500'],
 ['411','0','1000','100','0','0','900'],
 ['TONG','1600','1600','400','400','1700','1700']
];
const map=[
 ['112','TAI_SAN','THONG_THUONG'],
 ['211','TAI_SAN','THONG_THUONG'],
 ['214','TAI_SAN','GIAM_TRU'],
 ['331','NO_PHAI_TRA','THONG_THUONG'],
 ['411','VON_CHU_SO_HUU','THONG_THUONG']
];
const parse=(r,c)=>B.parse(E.safeCsv([c,...r]),c,E.csv);
const run=(source=sample,mapping=map,approved=true)=>B.reconcile(parse(source,B.sourceCols),parse(mapping,B.mappingCols),{mappingApproved:approved});
const copy=arr=>arr.map(row=>[...row]);
const lacks=(x,c)=>{a.equal(x.out,false);a.ok(x.issues.find(i=>i.code===c));a.throws(()=>B.output(x));};
test('Independently calculated opening and closing both 1,400, asset contra account retained as -300',()=>{
 const x=run();
 a.equal(x.out,true);
 a.deepEqual(x.sourceControl,{opening:0n,movement:0n,closing:0n});
 a.deepEqual(x.groups,{
  TAI_SAN:{opening:1400n,closing:1400n},
  NO_PHAI_TRA:{opening:400n,closing:500n},
  VON_CHU_SO_HUU:{opening:1000n,closing:900n}
 });
 a.deepEqual(x.difference,{opening:0n,closing:0n});
 a.deepEqual(x.trace[2],{account:'214',sourceLine:4,mappingLine:4,group:'TAI_SAN',nature:'GIAM_TRU',opening:-200n,closing:-300n});
 a.deepEqual(E.csv(B.output(x)).find(r=>r[0]==='214'),['214','4','4','TAI_SAN','GIAM_TRU','-200','-300']);
});
test('Missing approval and missing/ambiguous/wrong mapping all block despite source values balancing',()=>{
 lacks(run(sample,map,false),'MAP_APPROVAL');
 const missing=run(sample,map.slice(1));
 lacks(missing,'MAP_MISSING');
 a.deepEqual(missing.difference,{opening:-600n,closing:-500n});
 lacks(run(sample,[...map,[...map[1]]]),'MAP_DUPLICATE');
 lacks(run(sample,[...map,['001','TAI_SAN','THONG_THUONG']]),'MAP_UNUSED');
 const wrong=copy(map);wrong[2][2]='THONG_THUONG';
 lacks(run(sample,wrong),'MAP_SIDE');
 wrong[2][2]='KHAC';
 lacks(run(sample,wrong),'MAP_TYPE');
});
test('Source ending discrepancy, roll-forward mismatch and incorrect declared TONG are distinct',()=>{
 const s=copy(sample);s[0][5]='499';
 const x=run(s);
 lacks(x,'SOURCE_ROLL_FORWARD');lacks(x,'SOURCE_UNBALANCED');lacks(x,'SOURCE_TOTAL_ROW');
 a.equal(x.sourceControl.closing,-1n);
 const totals=copy(sample);totals.at(-1)[5]='1699';
 lacks(run(totals),'SOURCE_TOTAL_ROW');
 a.equal(run(sample.slice(0,-1)).out,true);
 lacks(run([...sample,sample[0]]),'SOURCE_AFTER_TOTAL');
});
test('No auto-zero, formulas, duplicate codes, or simultaneous debit/credit opening balances',()=>{
 for(const value of ['', '2.5', '=2+3', '-1','1,000']){
  const s=copy(sample);s[0][3]=value;
  lacks(run(s),'SOURCE_AMOUNT');
 }
 const both=copy(sample);both[0][1]='610';both[0][2]='10';
 lacks(run(both),'SOURCE_BOTH_SIDES');
 lacks(run([...sample.slice(0,-1),sample[0]]),'SOURCE_DUPLICATE');
});
test('Journal working-paper export as input: open unclassified account blocks, fully mapped capital entry reconciles',()=>{
 const J=require('../dist/journal-engine');
 const review=J.review(J.parsePostings(E.safeCsv([J.cols,...J.seedPosts]),E.csv).rows,
  J.parse(E.safeCsv([J.accounts,...J.seedAccounts]),J.accounts,E.csv),'2026-07');
 const rows=B.parse(J.result(review,E.safeCsv),B.sourceCols,E.csv);
 const privateIllustrativeMap=[
  ['112','TAI_SAN','THONG_THUONG'],['156','TAI_SAN','THONG_THUONG'],['331','NO_PHAI_TRA','THONG_THUONG'],['411','VON_CHU_SO_HUU','THONG_THUONG']
 ];
 lacks(B.reconcile(rows,parse(privateIllustrativeMap,B.mappingCols),{mappingApproved:true}),'MAP_MISSING'); // e.g. close/review account 511 first.
 const posted=J.review(J.parsePostings(E.safeCsv([J.cols,['2026-07-03','CT01','1','112','411','250']]),E.csv).rows,
  J.parse(E.safeCsv([J.accounts,['112','600','0'],['411','0','600']]),J.accounts,E.csv),'2026-07');
 const finalRows=B.parse(J.result(posted,E.safeCsv),B.sourceCols,E.csv);
 const x=B.reconcile(finalRows,parse([privateIllustrativeMap[0],privateIllustrativeMap[3]],B.mappingCols),{mappingApproved:true});
 a.equal(x.out,true);
 a.equal(x.groups.TAI_SAN.closing,850n);
 a.equal(x.groups.VON_CHU_SO_HUU.closing,850n);
});
test('Large integer amounts and physical CSV row positions with blank lines are preserved',()=>{
 const x=run([
  ['001','1000000000000000000','0','0','0','1000000000000000000','0'],
  ['002','0','1000000000000000000','0','0','0','1000000000000000000']
 ],[['001','TAI_SAN','THONG_THUONG'],['002','VON_CHU_SO_HUU','THONG_THUONG']]);
 a.equal(x.out,true);
 a.equal(x.groups.TAI_SAN.closing,1000000000000000000n);
 a.equal(B.parse(B.mappingCols.join(',')+'\n\n001,TAI_SAN,THONG_THUONG',B.mappingCols,E.csv)[0].line,3);
});

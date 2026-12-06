'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../dist/vat-tt80-842-demo');
for(const [period,k,repr] of [['2026-Q3','Q','3/2026'],['2026-09','M','09/2026']]){
 test(period+' uses the independent positive-case oracle and an unsigned synthetic envelope',()=>{
  const {ct}=D.draft(period),xml=D.xml(period);
  a.deepEqual([ct['22'],ct['23'],ct['24'],ct['25'],ct['35'],ct['36'],ct['40a'],ct['40'],ct['43']],[1000000,60000000,6000000,6000000,10000000,4000000,3000000,3000000,0]);
  for(const [tag,text] of Object.entries({maTKhai:'842',pbanTKhaiXML:'2.8.3',loaiTKhai:'C',soLan:'0',kieuKy:k,kyKKhai:repr,ct40:'3000000'}))a.ok(xml.includes('<'+tag+'>'+text+'</'+tag+'>'));
  a.match(xml,/KHONG NOP/);a.match(xml,/SKILL-DEMO/);a.doesNotMatch(xml,/<Signature|<PLuc|<!DOCTYPE/);
 });
}
test('Reject unknown period rather than assuming TT80 applies there',()=>{
 a.throws(()=>D.xml('2026-10'),/mô phỏng/);
});
const fake={'22':'1000000','23':'60000000','24':'6000000','25':'6000000','26':'0','29':'20000000','30':'40000000','31':'2000000','32':'100000000','33':'10000000','32a':'0'};
for(const period of ['2025-03','2025-Q1']){
 test(period+' editable synthetic rows, positive-case independent totals',()=>{
  const r=D.input(period,fake).ct;
  a.deepEqual(['27','28','34','35','36','40a','40'].map(k=>r[k]),[160000000,12000000,160000000,12000000,6000000,5000000,5000000]);
  a.equal(D.input(period,{...fake,'25':'5500000'}).ct['40'],5500000);
  a.match(D.xml(period,fake),/<ct40>5000000<\/ct40>/);
 });
}
test('blank, invalid implied tax, over-deduction, zero or carry forward and unpinned scope block',()=>{
 for(const x of [{'29':''},{'22':'6000000'},{'22':'10000000'},{'31':'1999999'},{'25':'6000001'},{'32':'1,000'},{'24':'9999999999999'}]){
  a.throws(()=>D.input('2025-03',{...fake,...x}));
 }
 a.throws(()=>D.input('constructor',fake));a.throws(()=>D.input('2026-10',fake));
});

test('only Q1 2025 has exact-zero and carryforward output from original workbook rules',()=>{
 for(const [opening,payable,remaining] of [['5999999',1,0],['6000000',0,0],['6000001',0,1],['10000000',0,4000000]]){
  const raw={...fake,'22':opening};
  const result=D.input('2025-Q1',raw).ct;
  a.deepEqual(['36','40a','40','41','42','43'].map(k=>result[k]),[6000000,payable,payable,remaining,0,remaining]);
  a.ok(D.xml('2025-Q1',raw).includes('<ct43>'+remaining+'</ct43>'));
 }
 for(const p of ['2025-03','2026-09','2026-Q3'])a.throws(()=>D.input(p,{...fake,'22':'10000000'}),/chưa mở/);
 a.throws(()=>D.input('2025-Q1',Object.fromEntries(D.keys.map(k=>[k,'0']))),/không phát sinh/);
});

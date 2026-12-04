'use strict';
const assert=require('node:assert/strict');
const C=require('../dist/invoice-core.js');
const E=require('../dist/engine.js');
const test=(label,fn)=>{fn();console.log('PASS '+label);};
const fields=C.fields;
test('monthly and quarterly boundary, leap date and invalid rollover',()=>{
 assert(C.period('2026-07')('2026-07-01'));assert(C.period('2026-Q3')('2026-09-30'));
 assert(!C.period('2026-Q3')('2026-10-01'));assert(!C.period('2026-Q3')('2026-09-31'));
 assert(C.period('2028-02')('2028-02-29'));assert(!C.period('2027-02')('2027-02-29'));
 assert.throws(()=>C.period('2026-Q5'),/Nhập kỳ/);
});
test('decimal exactness; rejects formulas, signs, scientific and comma formats',()=>{
 assert.equal(C.money('0.10')+C.money('0.20'),C.money('0.30'));
 for(const bad of ['=1+1','-10','1e4','10,000','100.010','','10000000000000001'])assert.equal(C.money(bad),null);
});
test('sample expected clean, duplicate group and outside period / wrong total',()=>{
 const r=C.analyze(C.sample,'2026-07');
 assert.deepEqual(r.map(x=>x.flags.map(f=>f.code)),[[],['TRUNG'],['TRUNG'],['KY','TONG']]);
});
test('unknown identity, absent numbers, invalid dates and foreign currency require review',()=>{
 const x=C.analyze([{...C.sample[0],ngay:'2026-02-31',so:'',mst_ban:'xyz',tien_thue:'',tien_te:'USD'}],'2026-Q1');
 assert.deepEqual(x[0].flags.map(f=>f.code),['NGAY','DINH_DANH','TIEN_TE','SO_TIEN']);
});
test('a rejected file gives one file error, not manufactured invoice findings',()=>{
 const x=C.analyze([{source:'bad.xml',line:0,ngoai_le:'Tệp lỗi'}],'2026-Q3');
 assert.deepEqual(x[0].flags,[{code:'TEP',info:'Tệp lỗi'}]);
});
test('CSV case-normalized headers, source line and strict row/header shape',()=>{
 const row=['2026-07-01','0001','test','0000000001','0.1','0.2','0.3'];
 const c=E.csv(E.safeCsv([fields.map(x=>x.toUpperCase()),row]));
 const x=C.csv(c,'synthetic.csv');
 assert.equal(x[0].line,2);assert.equal(x[0].so,'0001');
 assert.equal(C.analyze(x,'2026-07')[0].flags.length,0);
 assert.throws(()=>C.csv([fields,[...row,'extra']],'bad.csv'),/cột không khớp/);
 assert.throws(()=>C.csv([[...fields,fields[0]],row],'bad.csv'),/tiêu đề bị trùng/);
 assert.throws(()=>C.csv([fields],'bad.csv'),/không có hóa đơn/);
});
const elm=(localName,textContent='',...children)=>({localName,textContent,children});
const main=elm('DLHDon','',elm('TTChung','',elm('NLap','2026-07-10'),elm('SHDon','0001'),elm('KHHDon','TESTA'),elm('DVTTe','VND')),elm('NDHDon','',elm('NBan','',elm('MST','0000000001')),elm('NMua','',elm('MST','0000000002-001')),elm('TToan','',elm('TgTCThue','100.01'),elm('TgTThue','8.01'),elm('TgTTTBSo','108.02'))));
const dom=tree=>class {parseFromString(){return {documentElement:tree,getElementsByTagNameNS(){return [];},doctype:null};}};
test('XML rejects DTD/entity and syntax, unsupported or ambiguous shape',()=>{
 class NoParse {constructor(){throw Error('Should not parse DTD')}}
 assert.throws(()=>C.xml('x','<!DOCTYPE HDon [<!ENTITY test SYSTEM "file:///fake">]><HDon/>',NoParse),/Từ chối/);
 assert.throws(()=>C.xml('x','<!ENTITY thing "test"><HDon/>',NoParse),/Từ chối/);
 const malformed=class{parseFromString(){return {getElementsByTagNameNS(){return [1]}}}};
 assert.throws(()=>C.xml('x','<HDon',malformed),/không hợp lệ/);
 assert.throws(()=>C.xml('x','<Other/>',dom(elm('Other'))),/Chưa hỗ trợ/);
 assert.throws(()=>C.xml('x','<HDon/>',dom(elm('HDon','',main,main))),/Trùng phần tử/);
});
test('supported XML paths and same-ID detection across CSV/XML',()=>{
 const x=C.xml('fake.xml','<HDon/>',dom(elm('HDon','',main)));
 assert.equal(x[0].tien_hang,'100.01');assert.equal(x[0].so,'0001');
 const all=C.analyze([C.sample[0],...x],'2026-07');
 assert.deepEqual(all.map(x=>x.flags.map(y=>y.code)),[['TRUNG'],['TRUNG']]);
});
test('report preserves source and CSV cells protect formula-looking strings',()=>{
 const x=C.analyze([{...C.sample[0],source:'=TEST.csv',so:'=001'}],'2026-07');
 const out=E.safeCsv(C.exportRows(x));
 assert(out.includes("\"'=TEST.csv\""));
 assert(out.includes("\"'=001\""));
 assert(out.includes('DINH_DANH'));
});

test('purchase audit compares buyer only when explicitly requested; preserves branch digits',()=>{
 const x=C.xml('sample.xml','<HDon/>',dom(elm('HDon','',main)));
 assert.equal(x[0].mst_mua,'0000000002-001');
 assert.equal(C.analyze(x,'2026-07','0000000002001')[0].flags.length,0);
 assert.equal(C.analyze(x,'2026-07','0000000002')[0].flags[0].code,'MST_MUA_LECH');
 assert.throws(()=>C.buyer('invalid'),/MST bên mua/);
 const row=fields.map(k=>C.sample[0][k]);
 const y=C.csv([[...fields,'mst_mua'],[...row,'']],'sample.csv');
 assert.equal(C.analyze(y,'2026-07')[0].flags.length,0);
 assert.equal(C.analyze(y,'2026-07','0000000002')[0].flags[0].code,'MST_MUA_THIEU');
 assert.throws(()=>C.csv([[...fields,'mst_mua','mst_mua'],[...row,'','']],'bad.csv'),/mst_mua/);
 assert.equal(C.exportRows(C.analyze(x,'2026-07'))[1].at(-1),'0000000002-001');
});

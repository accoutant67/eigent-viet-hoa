'use strict';
const t=require('node:test'), a=require('node:assert/strict');
const V=require('../dist/vat-engine.js'),K=require('../dist/vat-audit.js');
const lines=V.fromSheets([{name:'DEMO',rows:[V.header,...V.sample]}]);
const settings={period:'2026-07',version:'TT89',taxpayer:'0000000001',opening:'120000',deductible:'240000',scope:true};
t('Synthetic 01/GTGT independent 18/4 recompute',()=>{const d=V.review(lines,settings);a.deepEqual(K.verify(d),{indicators:18,checkedRows:4});a.equal(d.summary['36'],660000);});
t('Reject tampering in a total or the source net',()=>{let d=V.review(lines,settings);d.summary['35']++;a.throws(()=>K.verify(d),/\[35\]/);d=V.review(lines,settings);d.rows[0].gross++;a.throws(()=>K.verify(d),/tổng tiền/);});
t('Nil [22], [25], [36] stays unconfirmed',()=>{const d=V.review(lines,{...settings,opening:'',deductible:''});a.deepEqual(K.verify(d),{indicators:18,checkedRows:4});a.equal(d.summary['36'],null);d.summary['36']=0;a.throws(()=>K.verify(d),/\[36\]/);});
t('Reject duplicate/held and inconsistent number of rows',()=>{const d=V.review([...lines,lines[0]],settings);a.throws(()=>K.verify(d),/chưa có tập/);const q=V.review(lines,settings);q.lineCount++;a.throws(()=>K.verify(q),/chưa có tập/);});
t('Independent synthetic controls distinguish month, quarter and a confirmed zero',()=>{
 const qLines=lines.map((r,i)=>i===1?{...r,ngay:'2026-09-30'}:r);
 const q=V.review(qLines,{...settings,period:'2026-Q3',opening:'0',deductible:'0'});
 const m=V.review(qLines,{...settings,period:'2026-07',opening:'0',deductible:'0'});
 a.deepEqual(K.verify(q),{indicators:18,checkedRows:4});
 const expected={'22':0,'23':4_000_000,'24':340_000,'25':0,'27':12_000_000,'28':900_000,'34':12_000_000,'35':900_000,'36':900_000};
 for(const [k,v] of Object.entries(expected))a.equal(q.summary[k],v,'manual control '+k);
 a.equal(m.complete,false);a.ok(m.errors.some(e=>/ngoài kỳ/.test(e.reason)));a.throws(()=>K.verify(m),/chưa có tập/);
});
t('Higher input deduction cannot silently alter the result of a synthetic control',()=>{
 const v=V.review(lines,{...settings,deductible:'340001'});
 a.equal(v.complete,false);a.ok(v.errors.some(x=>x.ref==='[25]'&&/vượt/.test(x.reason)));
 a.throws(()=>K.verify(v),/chưa có tập/);
});

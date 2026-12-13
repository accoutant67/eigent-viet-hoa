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
t('Exact Excel limit: per-indicator inputs fit, but a 16-digit derived total blocks both exports',()=>{
 const raw=Array.from({length:101},(_,i)=>['2026-07-02',String(i+1),'CAP','0000000001','0000000002','NORMAL',
  i===100?'100':(i===99?'9999999999998':'9999999999999'),'0',
  i===100?'100':(i===99?'9999999999998':'9999999999999'),i<50?'26':'29','']);
 const wrap=records=>V.fromSheets([{name:'TEST',rows:[V.header,...records]}]);
 const cap=V.review(wrap(raw),settings);
 a.equal(cap.summary['34'],999999999999999);
 a.equal(cap.complete,false,'deductible must not be fabricated when no VAT inputs');
 const opt={...settings,deductible:'0'};
 a.equal(V.review(wrap(raw),opt).complete,true);
 raw[100][6]=raw[100][8]='101';
 const d=V.review(wrap(raw),opt);
 a.equal(d.summary['34'],1000000000000000);
 a.ok(d.summary['26']<1000000000000000&&d.summary['27']<1000000000000000);
 a.equal(d.complete,false);a.ok(d.errors.some(e=>e.ref==='[34]'&&e.reason.includes('15 chữ số')));
 a.throws(()=>V.xlsx({...d,complete:true}),/15 chữ số/);
 a.throws(()=>V.xml({...d,complete:true}),/15 chữ số/);
});

t('Filling a template rejects a derived 16-digit total before attempting to open the template',async()=>{
 const T=require('../dist/vat-template.js');
 await a.rejects(T.fill(null,{version:'TT80',complete:true,errors:[],summary:{'22':0,'25':0,'34':1000000000000000}}),/15 chữ số/);
 await a.rejects(T.fill(null,{version:'TT80',complete:false,summary:{'34':1000000000000000}}),/hoàn thành bước soát/);
});

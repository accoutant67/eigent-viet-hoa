'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const L=require('../dist/aging-engine'),E=require('../dist/engine');
const csv=(h,r)=>E.safeCsv([h,...r]);
const run=(i,p,date=L.samples.cutoff)=>L.analyze(csv(L.invoiceHeaders,i),csv(L.paymentHeaders,p),date,E.csv);
const sample=()=>run(L.samples.invoices,L.samples.payments);
test('As of March 31, 1,550,000 claim minus 700,000 booked cash leaves 850,000',()=>{
 const r=sample();
 a.equal(r.ok,true);
 a.deepEqual(r.totals,{amount:1550000n,paid:700000n,outstanding:850000n});
 a.deepEqual(r.rows.map(x=>[x.id,x.days,x.bucket,x.outstanding]),[
 ['CN01',30,'qua_han_1_30',600000n],['CN02',0,'chua_den_han',250000n],['CN03',6,'da_thu_du',0n]]);
 a.equal(r.omittedPayments,1);
 a.deepEqual(r.paymentTrace.map(p=>[p.line,p.when,p.included]),[[2,'2026-03-31',true],[3,'2026-04-01',false],[4,'2026-03-31',true]]);
 const next=run(L.samples.invoices,L.samples.payments,'2026-04-01');
 a.equal(next.totals.outstanding,750000n);a.equal(next.rows[0].bucket,'qua_han_31_60');
});
test('Exact aging boundaries at 0, 1, 30, 31, 60, 61, 90 and 91 days',()=>{
 const d=['2026-04-01','2026-03-31','2026-03-02','2026-03-01','2026-01-31','2026-01-30','2026-01-01','2025-12-31'];
 const r=run(d.map((due,i)=>['I'+i,'K01','2025-01-01',due,'100']),[],'2026-04-01');
 a.deepEqual(r.rows.map(x=>x.days),[0,1,30,31,60,61,90,91]);
 a.deepEqual(Object.values(r.grouped).map(x=>x.outstanding),[100n,200n,200n,200n,100n,0n]);
});
test('Future invoices and future booked payments excluded without inventing paid status',()=>{
 const r=run([['CN1','KH1','2026-04-01','2026-05-01','100']],[['PT1','CN1','2026-04-03','33']]);
 a.equal(r.ok,true);a.equal(r.rows.length,0);a.equal(r.omittedInvoices,1);a.equal(r.omittedPayments,1);
 a.equal(r.futureInvoices[0].id,'CN1');a.equal(r.paymentTrace[0].included,false);
});
test('Duplicate IDs, orphan, advance or overpayment block export rather than settling an invoice',()=>{
 const i=[['CN1','KH1','2026-03-01','2026-04-01','100']];
 for(const p of [
 [['P1','CN1','2026-03-03','30'],['p1','CN1','2026-03-04','25']],
 [['P1','CN2','2026-03-03','30']],
 [['P1','CN1','2026-02-28','30']],
 [['P1','CN1','2026-03-03','60'],['P2','CN1','2026-03-04','41']]
 ]){
  const r=run(i,p);a.equal(r.ok,false);a.equal(r.totals,undefined);a.throws(()=>L.report(r,E.safeCsv),/Còn lỗi nguồn/);
 }
 a.equal(run([...i,['cn1','KH1','2026-03-01','2026-04-01','100']],[]).ok,false);
});
test('Wrong date, due before recognition, missing amount, formulas and malformed CSV reject',()=>{
 for(const date of ['','2026-02-29','2026-03-32'])a.throws(()=>run(L.samples.invoices,[],date),/Ngày chốt/);
 for(const row of [
 ['CN1','K','2026-02-29','2026-03-03','100'],
 ['CN1','K','2026-03-03','2026-03-01','100'],
 ['CN1','K','2026-03-01','2026-03-03',''],
 ['CN1','K','2026-03-01','2026-03-03','=1+99'],
 ])a.equal(run([row],[]).ok,false);
 const malformed='\ufeff'+L.invoiceHeaders.join(',')+'\nCN1,K,2026-03-01,2026-03-03,"1"00';
 a.throws(()=>L.analyze(malformed,csv(L.paymentHeaders,[]),L.samples.cutoff,E.csv),/ngoặc kép/);
});
test('Safe per-record CSV with preserved leading zeros, conserved totals and no unsafe customer code',()=>{
 const r=run([['01','009','2026-01-01','2026-03-30','999999999999999'],['02','009','2026-01-01','2026-03-30','999999999999999']],[['1','01','2026-03-31','999999999999998']]);
 const rows=E.csv(L.report(r,E.safeCsv));
 a.deepEqual(rows[1].slice(2,4),['01','009']);
 a.equal(rows.slice(1).reduce((s,x)=>s+BigInt(x[8]),0n),1000000000000000n);
 a.equal(r.totals.outstanding,1000000000000000n);
 a.equal(run([['01','=FORMULA','2026-01-01','2026-03-30','100']],[]).ok,false);
});
test('Standalone /aging page handles demo, synthetic file input and actual export click', {skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const {JSDOM,VirtualConsole}=require(process.env.SKILL_TEST_JSDOM),fs=require('node:fs'),path=require('node:path'),dist=path.join(__dirname,'../dist');
 const errors=[],vc=new VirtualConsole().on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(fs.readFileSync(path.join(dist,'aging.html'),'utf8'),{runScripts:'outside-only',url:'https://example.invalid/aging',virtualConsole:vc});
 try{
  const w=dom.window,$=k=>w.document.getElementById(k);
  const X={...require(path.join(dist,'mst-vendor/xlsx.full.min.js'))};
  Object.assign(w,{XLSX:X,TextDecoder,TextEncoder,Blob,DecompressionStream});
  const bytes=b=>X.write(b,{type:'array',bookType:'xlsx'});
  const file=(name,rows)=>{
   const b=X.utils.book_new();X.utils.book_append_sheet(b,X.utils.aoa_to_sheet(rows),'Dữ liệu');
   const arr=bytes(b);return {name:name+'.xlsx',size:arr.byteLength,arrayBuffer:async()=>arr};
  };
  let saved;
  X.writeFile=(b,name)=>{saved={book:X.read(bytes(b),{type:'array'}),name};};
  w.eval(['engine','vat-input','xlsx-workflow','aging-engine','aging-ui'].map(n=>fs.readFileSync(path.join(dist,n+'.js'),'utf8')).join('\n'));
  $('aging-demo').click();
  a.match($('aging-result').textContent,/Còn phải thu: 850\.000/);
  $('aging-export').click();a.equal(saved.name,'gia_lap_tuoi_no_2026-03-31.xlsx');a.equal(saved.book.Sheets[saved.book.SheetNames[0]].I2.v,600000);
  $('aging-date').value='2026-04-01';$('aging-date').dispatchEvent(new w.Event('input'));
  a.equal($('aging-export').disabled,true);
  for(const [name,h,r] of [['invoices',L.invoiceHeaders,L.samples.invoices],['payments',L.paymentHeaders,L.samples.payments]])
   Object.defineProperty($('aging-'+name),'files',{value:[file(name,[h,...r])],configurable:true});
  a.equal($('aging-confirm').checked,false);
  await $('aging-run').onclick();a.match($('aging-status').textContent,/Xác nhận phạm vi/);
  $('aging-confirm').checked=true;await $('aging-run').onclick();
  a.match($('aging-result').textContent,/Còn phải thu: 750\.000/);
  $('aging-export').click();a.equal(saved.name,'tuoi_no_2026-04-01.xlsx');
  a.equal(saved.book.Sheets[saved.book.SheetNames[0]].A2.v,'2026-04-01');
  a.deepEqual(saved.book.SheetNames,['Tuoi no','Pham vi','Vet khoan thu','No ngoai ngay chot']);
  a.equal(saved.book.Sheets['Vet khoan thu'].H3.v,100000);
  a.equal(saved.book.Sheets[saved.book.SheetNames[0]].I2.v,500000);
  Object.defineProperty($('aging-payments'),'files',{value:[{name:'thu.csv',size:10}]});
  $('aging-payments').dispatchEvent(new w.Event('input'));
  $('aging-confirm').checked=true;await $('aging-run').onclick();
  a.match($('aging-status').textContent,/Excel .xlsx/);a.equal($('aging-export').disabled,true);
  w.document.dispatchEvent(new w.CustomEvent('workbench:draft-import',{detail:{extra:{agingV1:{cutoff:'2026-04-01'}}}}));
  a.equal($('aging-confirm').checked,false);a.equal($('aging-export').disabled,true);
  a.deepEqual(errors,[]);
 }finally{dom.window.close();}
});

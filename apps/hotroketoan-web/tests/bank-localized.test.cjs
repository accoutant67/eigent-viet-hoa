'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const B=require('../dist/bank-engine'),E=require('../dist/engine');
const bank='\ufeffSao kê giao dịch giả lập\r\nTừ ngày 01/11/2026\r\n\r\n"Mã tham chiếu";"Tiền vào";"Mã giao dịch"\r\nCK-A;700000;0001\r\nCK-B;400000;0002\r\n';
const inv='Mã công nợ,Còn phải thu,Mã tham chiếu\nCN04,700000,CK-A\nCN05,500000,CK-B\n';
const p=(text,side)=>B.parse(text,E.csv,side==='bank'?'Sao kê':'Hóa đơn',side);
test('Localized CSV accepts named columns after title, retains row IDs and file line addresses',()=>{
 const input=p(bank,'bank'),r=B.reconcile(input,p(inv,'invoice'));
 a.deepEqual(input.rows.map(x=>[x.id,x.line]),[['0001',5],['0002',6]]);
 a.deepEqual(r.totals,{bank:1100000n,invoices:1200000n,exact:700000n});
 a.equal(r.counts.exact,1);a.equal(r.counts.partial,1);
 const out=E.csv(B.report(r,E.safeCsv));
 a.equal(out[1][4],'5');a.equal(out[1][5],'0001');
});
test('Unexpected preamble lines, aliases repeated, opposite side or debit columns are not guessed',()=>{
 a.throws(()=>p('10,CD,500\n'+bank.replace(/^\ufeff/,''),'bank'),/Không bỏ qua giao dịch/);
 for(const text of [inv,bank.replace('Tiền vào','Tiền ra'),bank.replace('Mã giao dịch','Số tham chiếu'),bank.replace('Tiền vào','Tiền vào;Tiền ra')]){
  a.throws(()=>p(text,'bank'),/đúng 3 cột/);
 }
 a.throws(()=>p(bank,'invoice'),/đúng 3 cột/);
});
test('Malformed quotes, totals and amounts with separators never become recognized money',()=>{
 a.throws(()=>p(bank.replace('700000','"700"000'),'bank'),/dòng 5.*ngoặc kép/);
 for(const raw of ['700.000','-700000','0','700 000']){
  const r=B.reconcile(p(bank.replace('700000',raw),'bank'),p(inv,'invoice'));
  a.equal(r.ok,false);a.equal(r.errors[0].line,5);a.throws(()=>B.report(r,E.safeCsv));
 }
 const r=B.reconcile(p(bank+'Tổng cộng;1100000;\r\n','bank'),p(inv,'invoice'));
 a.equal(r.ok,false);a.equal(r.errors[0].line,7);
});
test('Bank HTML drop and upload controls run actual synthetic Excel and clear stale export behind confirmation', {skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const fs=require('node:fs'),path=require('node:path'),{JSDOM,VirtualConsole}=require(process.env.SKILL_TEST_JSDOM);
 const dir=path.join(__dirname,'../dist'), errors=[],vc=new VirtualConsole().on('jsdomError',x=>errors.push(x.message));
 const dom=new JSDOM(fs.readFileSync(path.join(dir,'bank.html'),'utf8'),{runScripts:'outside-only',url:'https://example.invalid/bank',virtualConsole:vc});
 try{
  const w=dom.window,$=id=>w.document.getElementById(id);
  const X={...require(path.join(dir,'mst-vendor/xlsx.full.min.js'))};
  Object.assign(w,{XLSX:X,TextDecoder,TextEncoder,Blob,DecompressionStream});
  const bytes=b=>X.write(b,{type:'array',bookType:'xlsx'});
  const file=(name,rows)=>{
   const b=X.utils.book_new();X.utils.book_append_sheet(b,X.utils.aoa_to_sheet(rows),'Dữ liệu');
   const arr=bytes(b);return {name:name+'.xlsx',size:arr.byteLength,arrayBuffer:async()=>arr};
  };
  let saved;
  X.writeFile=(b,name)=>{saved={book:X.read(bytes(b),{type:'array'}),name};};
  w.eval(['engine','vat-input','xlsx-workflow','bank-engine','bank-ui'].map(n=>fs.readFileSync(path.join(dir,n+'.js'),'utf8')).join('\n'));
  function drop(f){
   const ev=new w.Event('drop',{bubbles:true,cancelable:true});
   Object.defineProperty(ev,'dataTransfer',{value:{files:[f]}});
   $('bank-source-drop').dispatchEvent(ev);
  }
  drop(file('sao-ke-gia-lap',[['Sao kê giao dịch giả lập'],['Từ ngày 01/11/2026'],[],['Mã tham chiếu','Tiền vào','Mã giao dịch'],['CK-A',700000,'0001'],['CK-B',400000,'0002']]));
  const field=$('bank-invoices');
  Object.defineProperty(field,'files',{value:[file('cong-no-gia-lap',[['Mã công nợ','Còn phải thu','Mã tham chiếu'],['CN04',700000,'CK-A'],['CN05',500000,'CK-B']])]});
  field.dispatchEvent(new w.Event('change',{bubbles:true}));
  a.equal($('bank-source-name').textContent,'sao-ke-gia-lap.xlsx');
  await $('bank-run').onclick();
  a.match($('bank-status').textContent,/Xác nhận/);a.equal($('bank-export').disabled,true);
  $('bank-confirm').checked=true;
  await $('bank-run').onclick();
  a.match($('bank-result').textContent,/1\.100\.000/);
  a.match($('bank-result').textContent,/700\.000/);
  $('bank-export').click();a.equal(saved.name,'doi_soat_thu_tien_soat_xet.xlsx');
  const resultSheet=saved.book.Sheets[saved.book.SheetNames[0]];
  a.equal(resultSheet.F2.v,'0001');a.equal(resultSheet.E2.v,5);a.equal(resultSheet.G2.v,700000);
  drop({name:'nham.csv',size:bank.length});
  a.equal($('bank-confirm').checked,false);a.equal($('bank-export').disabled,true);
  $('bank-confirm').checked=true;
  await $('bank-run').onclick();
  a.match($('bank-status').textContent,/Excel .xlsx/);a.equal($('bank-export').disabled,true);
  const invalid=new TextEncoder().encode('id,tham_chieu,so_tien').buffer;
  drop({name:'gia-mao.xlsx',size:invalid.byteLength,arrayBuffer:async()=>invalid});
  $('bank-confirm').checked=true;await $('bank-run').onclick();
  a.match($('bank-status').textContent,/không phải Excel/);a.equal($('bank-export').disabled,true);
  a.deepEqual(errors,[]);
 }finally{dom.window.close();}
});

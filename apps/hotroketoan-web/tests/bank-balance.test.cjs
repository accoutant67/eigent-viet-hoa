'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const bank=require('../dist/bank-engine'), engine=require('../dist/engine');
const head='id,loai,so_tien\n';
const check=(lines,start='1000000',end='1500000')=>bank.checkBalance(head+lines,engine.csv,start,end);
test('Independent ledger: 1m opening plus 700k minus 192k and 8k fee is 1.5m',()=>{
 const x=check('001,VAO,700000\n002,RA,192000\n003,PHI,8000');
 a.deepEqual(x,{ok:true,count:3,errors:[],start:1000000n,end:1500000n,calculated:1500000n,difference:0n,totals:{VAO:700000n,RA:192000n,PHI:8000n}});
});
test('Omitted fee is not invented: mismatch is closing from bank less recalculated closing',()=>{
 const x=check('001,VAO,700000\n002,RA,192000');a.equal(x.ok,false);a.equal(x.calculated,1508000n);a.equal(x.difference,-8000n);a.deepEqual(x.errors,[]);
});
test('Zero is explicit; signed balances, semicolon, quotes and reordered columns work',()=>{
 const x=bank.checkBalance('\ufeff"so_tien";"id";"loai"\r\n"20";"1";"vao"\r\n',engine.csv,'-20','0');
 a.equal(x.ok,true);a.equal(x.calculated,0n);
 a.throws(()=>check('001,VAO,20','','20'),/cả hai số dư/);
});
test('Withhold arithmetic on bad lines, duplicate IDs, invalid amount or type',()=>{
 const x=check('E01,VAO,50\ne01,RA,30\nE02,unknown,10\nE03,PHI,-5\nE04,VAO,=500+1');
 a.equal(x.ok,false);a.deepEqual(x.errors.map(e=>e.line),[3,4,5,6]);a.equal(x.calculated,undefined);
 a.equal(check('').ok,false);
});
test('Malformed quote syntax cannot turn an ambiguous amount into a number',()=>{
 for(const raw of ['01,VAO,"10"0','01,VAO,1"0','01,VAO,"10'])a.throws(()=>check(raw),/dấu ngoặc kép/);
});
test('Large VND totals use exact integer arithmetic',()=>{
 const x=check('01,VAO,9999999999999\n02,VAO,9999999999999','999999999999999','0');
 a.equal(x.calculated,1019999999999997n);a.equal(x.difference,-1019999999999997n);
});
test('Bank page entry: demo, Excel upload mismatch, and stale result cleared on edit',
 {skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const {JSDOM,VirtualConsole}=require(process.env.SKILL_TEST_JSDOM);
 const dist=path.join(__dirname,'../dist'),errors=[];
 const vc=new VirtualConsole().on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM(fs.readFileSync(path.join(dist,'bank.html'),'utf8'),{runScripts:'outside-only',url:'https://example.invalid/bank',virtualConsole:vc});
 try{
  const w=dom.window,$=id=>w.document.getElementById(id);
  const X={...require(path.join(dist,'mst-vendor/xlsx.full.min.js'))};
  Object.assign(w,{XLSX:X,TextDecoder,TextEncoder,Blob,DecompressionStream});
  const bytes=b=>X.write(b,{type:'array',bookType:'xlsx'});
  const file=(name,rows)=>{
   const b=X.utils.book_new();X.utils.book_append_sheet(b,X.utils.aoa_to_sheet(rows),'Dữ liệu');
   const arr=bytes(b);return {name:name+'.xlsx',size:arr.byteLength,arrayBuffer:async()=>arr};
  };
  let saved;
  X.writeFile=(b,name)=>{saved={book:X.read(bytes(b),{type:'array'}),name};};
  w.eval(['engine','vat-input','xlsx-workflow','bank-engine','bank-ui'].map(n=>fs.readFileSync(path.join(dist,n+'.js'),'utf8')).join('\n'));
  const status=$('bank-balance-status'),result=$('bank-balance-result');
  await $('bank-balance-run').onclick();
  a.match(status.textContent,/Xác nhận/);
  $('bank-balance-demo').click();
  a.match(status.textContent,/Giả lập: Khớp số học/);
  a.match(result.textContent,/1\.500\.000/);
  const finish=$('bank-balance-end');finish.value='1491000';finish.dispatchEvent(new w.Event('input'));
  a.equal(result.textContent,'');a.equal(status.textContent,'Chưa kiểm.');
  const open=$('bank-balance-start'),confirm=$('bank-balance-confirm'),input=$('bank-balance-file');
  a.equal(open.value,'');a.equal(confirm.checked,false);
  Object.defineProperty(input,'files',{value:[file('sao-ke-gia-lap',[bank.balanceHeaders,['01','VAO',700000],['02','RA',192000],['03','PHI',8000]])]});
  input.dispatchEvent(new w.Event('change'));a.equal(confirm.checked,false);
  await $('bank-balance-run').onclick();a.match(status.textContent,/Xác nhận/);
  open.value='1000000';open.dispatchEvent(new w.Event('input'));confirm.checked=true;
  confirm.dispatchEvent(new w.Event('change'));
  await $('bank-balance-run').onclick();
  a.match(status.textContent,/Lệch số dư/);
  a.match(result.textContent,/-9\.000/);
  $('bank-balance-download').click();
  a.equal(saved.name,'sao_ke_kiem_so_du_gia_lap.xlsx');
  a.equal(saved.book.Sheets[saved.book.SheetNames[0]].B4.v,'PHI');
  let extra;
  const draftEvent=(name,detail)=>w.document.dispatchEvent(new w.CustomEvent('workbench:draft-'+name,{detail}));
  draftEvent('export',{provide:value=>{extra=value;}});
  a.equal(extra?.bankBalanceV1?.closing,'1491000');
  draftEvent('import',{extra});
  a.equal($('bank-balance-confirm').checked,false);
  a.equal($('bank-balance-end').value,'1491000');
  a.equal(result.textContent,'');
  a.equal($('bank-export').disabled,true);
  $('bank-example').click();
  a.equal($('bank-export').disabled,false);
  a.deepEqual(errors,[]);
 }finally{dom.window.close();}
});

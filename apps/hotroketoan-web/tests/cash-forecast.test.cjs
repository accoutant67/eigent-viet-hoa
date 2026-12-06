'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{forecast}=require('../dist/cash-forecast-core');
test('13 weeks independent cash control, no-activity carry, delayed receipt and outside horizon',()=>{
 const x=forecast('2026-12-07','1000',[
  {id:'A',date:'2026-12-07',side:'THU',amount:'500',scenarioDate:'2026-12-14'},
  {id:'B',date:'2026-12-13',side:'CHI',amount:'1200'},
  {id:'C',date:'2027-03-07',side:'THU',amount:'60',scenarioDate:'2027-03-08'}
 ]);
 a.equal(x.weeks.length,13);
 a.deepEqual(x.weeks.map(w=>[w.base.open,w.base.in,w.base.out,w.base.close,w.alt.close,w.difference]).slice(0,3),[
 [1000n,500n,1200n,300n,-200n,-500n],[300n,0n,0n,300n,300n,0n],[300n,0n,0n,300n,300n,0n]]);
 a.equal(x.weeks[12].end,'2027-03-07');a.equal(x.weeks[12].base.close,360n);a.equal(x.weeks[12].alt.close,300n);
 a.equal(x.lowestScenario,-200n);a.deepEqual(x.outside,[{line:4,id:'C',base:12,alt:null}]);
});
test('duplicate or invalid row freezes the whole forecast instead of showing partial numbers',()=>{
 const x=forecast('2026-12-07','0',[
 {id:'CN-001',date:'2026-12-07',side:'THU',amount:'1'},{id:'cn-001',date:'2026-12-32',side:'CHI',amount:'2.2'}
 ]);
 a.equal(x.blocked,true);a.equal(x.issues.length,2);a.equal(x.weeks.length,0);a.match(x.issues[1].reason,/Ngày.*VND/);
 a.throws(()=>forecast('2026-12-08','0',[]),/thứ Hai/);a.throws(()=>forecast('2026-12-07','',[]),/số dư/);
});
test('balances beyond JS safe integer remain exact',()=>{
 const r=forecast('2026-12-07','0',Array.from({length:15},(_,i)=>({id:'c'+i,date:'2026-12-07',side:'THU',amount:'999999999999999'})));
 a.equal(r.weeks.at(-1).base.close,14999999999999985n);
});
test('Excel input to 13 displayed rows and Excel scenario workbook',{skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const fs=require('node:fs'),path=require('node:path'),{JSDOM}=require(process.env.SKILL_TEST_JSDOM), XLSX=require('../dist/mst-vendor/xlsx.full.min.js');
 const read=n=>fs.readFileSync(path.resolve(__dirname,'../dist',n),'utf8');
 const dom=new JSDOM(read('cash-forecast.html'),{runScripts:'outside-only'});
 try{
  const w=dom.window,$=id=>w.document.getElementById('cash-'+id);
  let captured;Object.assign(w,{TextDecoder,Blob,DecompressionStream});w.XLSX={...XLSX,writeFile:book=>{captured=XLSX.write(book,{type:'buffer',bookType:'xlsx'});}};
  w.eval(['vat-input.js','xlsx-workflow.js','cash-forecast-core.js','cash-forecast-ui.js'].map(read).join('\n'));
  $('sample').click();a.equal($('out').querySelectorAll('tr').length,14);a.match($('status').textContent,/-200 VND/);
  const data=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(data,XLSX.utils.aoa_to_sheet([['id','ngay','loai','so_tien','ngay_kich_ban'],['007','2026-12-07','CHI','1400','2026-12-14']]),'DuKien');
  const bytes=XLSX.write(data,{type:'buffer',bookType:'xlsx'});
  Object.defineProperty($('files'),'files',{value:[{name:'gia-lap.xlsx',size:bytes.length,arrayBuffer:async()=>Uint8Array.from(bytes).buffer}]});
  $('files').dispatchEvent(new w.Event('change'));a.equal($('save').disabled,true);
  a.equal($('start').value,'');a.equal($('opening').value,'');a.equal($('confirm').checked,false);
  $('start').value='2026-12-07';$('opening').value='1000';$('confirm').checked=true;
  await $('run').onclick();$('save').click();
  const book=XLSX.read(captured,{type:'buffer'});
  a.equal(book.Sheets.Nguon.B2.v,'007');a.equal(book.Sheets.DuBao13Tuan.G2.v,-400);a.equal(book.Sheets.DuBao13Tuan.K2.v,1000);
 }finally{dom.window.close();}
});

'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),XLSX=require('../dist/mst-vendor/xlsx.full.min.js');
test('shift CSV → table → workbook preserves ID and holds duplicate employee',{skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM),read=n=>fs.readFileSync(path.resolve(__dirname,'../dist',n),'utf8');
 const dom=new JSDOM(read('shifts.html'),{runScripts:'outside-only'});
 try{
  const w=dom.window,$=id=>w.document.getElementById('shift-'+id);let bytes=null;
  w.TextDecoder=TextDecoder;w.XLSX={...XLSX,writeFile:book=>{bytes=XLSX.write(book,{type:'buffer',bookType:'xlsx'});}};
  w.eval(['engine.js','shift-reconciliation.js','shift-ui.js'].map(read).join('\n'));
  $('demo').click();a.match($('status').textContent,/1 giữ để rà/);
  const csv='ma_nv,ngay,bat_dau,ket_thuc\n007,2026-12-30,22:00,02:00\n\n009,2026-12-31,08:00,11:00\n009,2026-12-31,10:00,12:00';
  Object.defineProperty($('files'),'files',{value:[{name:'gia-lap.csv',size:csv.length,arrayBuffer:async()=>new TextEncoder().encode(csv).buffer}]});
  $('files').dispatchEvent(new w.Event('change'));await $('run').onclick();$('save').click();
  const r=XLSX.read(bytes,{type:'buffer'}),s=r.Sheets;
  a.match($('status').textContent,/1 cặp trùng · 0 dòng nhập sai/);a.equal(s.DoiChieu.A2.v,'007');a.equal(s.DoiChieu.B2.v,240);a.equal(s.DoiChieu.C2.v,120);
  a.equal(s.DoiChieu.B3.v,'');a.equal(s.CanRa.A2.v,'4 và 5');a.equal(s.CanRa.C2.v,'Trùng 60 phút');
 }finally{dom.window.close();}
});

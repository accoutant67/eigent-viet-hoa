'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=name=>fs.readFileSync(require.resolve('../dist/'+name),'utf8');
function harness(file){
 const seen=new Map(),parsed=[];
 function element(){
  const handlers={};
  return {handlers,value:'',textContent:'',disabled:false,checked:false,classList:{add(){},remove(){}},
   addEventListener(n,cb){handlers[n]=cb;},append(){},replaceChildren(){},closest(){return this;}};
 }
 const get=id=>{if(!seen.has(id))seen.set(id,element());return seen.get(id);};
 const scope={document:{getElementById:get,createElement:element,addEventListener(){}},
  VatInput:{getSheets(x){parsed.push(x.name);throw Error('Không đọc được gói Excel.');}},
  VatDraft:{sample:[]},MergeTables:{report(){return {rows:0,validData:0,held:0,failedSources:0,schemaWarnings:[],errors:[],total:null};}}};
 vm.runInNewContext(read(file),scope);
 return {get,parsed};
}
const bad=name=>({name,size:32});
test('VAT rejects non-Excel browser selection, drop and conversion before parsing',async()=>{
 const {get,parsed}=harness('vat.js');
 get('vat-file-buy').handlers.change({target:{files:[bad('input.csv')]}});
 assert.match(get('vat-status').textContent,/Chỉ nhận Excel/);
 get('vat-drop-sell').handlers.drop({preventDefault(){},dataTransfer:{files:[bad('output.tsv')]}});
 assert.match(get('vat-status').textContent,/Chỉ nhận Excel/);
 get('vat-file-convert').handlers.change({target:{files:[bad('input.csv')]}});
 assert.equal(get('vat-convert').disabled,true);
 await get('vat-run').onclick();
 assert.deepEqual(parsed,[]);
 get('vat-file').handlers.change({target:{files:[bad('combined.XLSX')]}});
 await get('vat-run').onclick();
 assert.deepEqual(parsed,['combined.XLSX']);
});
test('Merge rejects a mixed selection before parsing any file; accepts uppercase XLSX',async()=>{
 const {get,parsed}=harness('merge-ui.js');
 get('mg-files').handlers.drop({preventDefault(){},dataTransfer:{files:[bad('ok.xlsx'),bad('legacy.tsv')]}});
 assert.match(get('mg-status').textContent,/Chỉ nhận Excel/);
 await get('mg-run').onclick();
 assert.deepEqual(parsed,[]);
 get('mg-files').handlers.change({target:{files:[bad('ok.XLSX')]}});
 await get('mg-run').onclick();
 assert.deepEqual(parsed,['ok.XLSX']);
});
test('VAT and merge select actual Excel and keep XML labeled internal; no format ZIP affordance',()=>{
 for(const page of ['vat.html','merge.html']){
  const markup=read(page);
  assert.doesNotMatch(markup,/CSV|TSV|Tải ZIP|XML trong ZIP/i);
  for(const tag of markup.matchAll(/<input\b[^>]*type="file"[^>]*>/gi))assert.match(tag[0],/accept="\.xlsx"/i);
 }
 assert.match(read('vat.html'),/Tải XML soát xét/);
 assert.match(read('vat.html'),/không tải vào HTKK/i);
});

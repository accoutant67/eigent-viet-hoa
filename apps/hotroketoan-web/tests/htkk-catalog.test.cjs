'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const data=require('../dist/htkk-catalog-data'),V=require('../dist/htkk-catalog-view');
test('all 260 variants are scoped metadata with stable identities and no company data fields',()=>{
 a.equal(data.length,260);a.equal(new Set(data.map(r=>r.id+'|'+r.from)).size,260);
 for(const row of data){a.deepEqual(Object.keys(row),['id','code','group','title','legal','version','from','to','sheets']);a.ok(Array.isArray(row.sheets));}
});
test('search common form numbers and accentless terms; do not merge TT80 and TT89',()=>{
 const find=(query,form)=>V.filter(data,{query,form});
 a.deepEqual(find('01/GTGT','TT80').map(r=>[r.code,r.version]),[['842','2.8.3']]);
 a.deepEqual(find('01/GTGT','TT89').map(r=>[r.code,r.version]),[['2032','3.0.9']]);
 a.ok(find('thu nhap ca nhan').length>1);
 a.ok(find('05/QTT-TNCN','TT89').some(r=>r.code==='2075'));
 a.equal(find('khongtontai-x3').length,0);
});
test('public catalog UI filters, expands and clears without networking',{skip:!process.env.SKILL_TEST_JSDOM},()=>{
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM),read=f=>fs.readFileSync(path.resolve(__dirname,'../dist',f),'utf8');
 const dom=new JSDOM(read('mau-htkk.html'),{runScripts:'outside-only'});
 try{
  const w=dom.window,$=id=>w.document.getElementById('cat-'+id);
  w.fetch=()=>{throw Error('Local filter must not fetch');};
  w.eval(read('htkk-catalog-data.js')+'\n'+read('htkk-catalog-view.js'));
  a.match($('status').textContent,/260\/260/);
  $('more').click();a.equal($('results').children.length,48);
  $('query').value='01/GTGT';$('form').value='TT89';$('form').dispatchEvent(new w.Event('change'));
  a.match($('status').textContent,/1\/260/);a.match($('results').textContent,/2032.*3\.0\.9/s);
  $('results').querySelector('summary').click();a.equal($('results').querySelector('details').open,true);
  $('clear').click();a.match($('status').textContent,/260\/260/);
 }finally{dom.window.close();}
});

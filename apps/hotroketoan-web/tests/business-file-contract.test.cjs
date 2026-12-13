'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const load=n=>fs.readFileSync(path.join(root,n),'utf8');
t('visible business file pickers use only Excel and XML',()=>{
 for(const name of ['vat','invoice','tncn','tndn','merge','bank','aging','bctc','payroll','journal','master-data','inventory','shifts','cash-forecast','excel-xml']){
  const html=load(name+'.html'),accept=[...html.matchAll(/accept="([^"]+)"/g)].map(m=>m[1]);
  a.ok(accept.length,name);for(const rule of accept)for(const type of rule.split(','))a.match(type,/^(?:\.(?:xlsx?|xml)|application\/(?:vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet|vnd\.ms-excel|xml))$/,name);
  a.doesNotMatch(html,/\b(?:CSV|TSV)\b/i,name);
 }
});
t('numeric result affordances do not name text or archive files',()=>{
 for(const f of ['app.js','progress.js','vat.js','tncn-ui.js','tndn-ui.js','bank-ui.js','aging-ui.js','bctc-ui.js','payroll-ui.js','journal-ui.js','invoice-ui.js','master-data-ui.js','inventory-ui.js','cash-forecast-ui.js','shift-ui.js']){
  a.doesNotMatch(load(f),/\.(?:csv|tsv|txt|zip)['"]|text\/(?:csv|tab-separated-values)/i,f);
 }
});

'use strict';
const {test}=require('node:test');
const {match,doesNotMatch}=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const asset=(p)=>readFileSync(require('node:path').join(__dirname,'../dist',p),'utf8');
test('document print CSS hides editable UI only in print, keeps deliberate export and explains an empty print',()=>{
 const css=asset('document-print.css'),at=css.indexOf('@media print{');
 doesNotMatch(css.slice(0,at),/body>header,body>main/);
 match(css.slice(at),/body>header,body>main\{display:none!important\}/);
 match(css.slice(at),/body:has\(#dc-print:empty\)::before\{content:"Chưa có bản in\./);
 match(css.slice(at),/#dc-print:not\(:empty\)\{display:block;page:skill-document/);
 match(asset('document.html'),/document-print\.css\?v=in-ban-da-tao-20261209/);
});

'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const D=require('../dist/document-core.js'),V=require('../dist/vat-engine.js');
const base={dossier:'Thông báo hóa đơn điện tử đã lập sai',notice:'04/SS-HĐĐT',company:'CÔNG TY GIẢ LẬP KIỂM THỬ',taxId:'0012345678',recipient:'Cơ quan thuế giả lập',place:'Đồng Nai',date:'2026-12-04',representative:'Người ký giả lập',format:'docx',invoice:{flow:'notice',kind:'coded',code:'A'.repeat(34),model:'1',series:'C26TAA',number:'00001721',date:'2026-11-20',mistake:'address',wrong:'Số 1 & nhà A',right:'Số 2 <nhà B>',confirmed:true}};
const req=(top={},inv={})=>({...base,...top,invoice:{...base.invoice,...inv}});
test('Routing finds invoice without requiring the owner to search elsewhere',()=>{
 a.equal(D.routing(base),'invoice');a.equal(D.routing({...base,dossier:'Xử lý hóa đơn đã thay thế',body:'Khai bổ sung tờ khai GTGT'}),'invoice');
});
test('Produces editable Word Appendix III, nine columns, correct order, zeros, escaping and unambiguous draft label',()=>{
 const x=D.prepareInvoice04(base);let out;D.invoice04Word(x,b=>out=b);
 const xml=out['word/document.xml'];a.equal((xml.split("</w:tblGrid>")[0].match(/<w:gridCol /g)||[]).length,9);
 for(const r of [/04\/SS-HĐĐT/,/CHƯA KÝ/,/C26TAA/,/00001721/,/20\/11\/2026/,/Số 1 &amp; nhà A/,/Số 2 &lt;nhà B&gt;/,/ngày 04 tháng 12 năm 2026/])a.match(xml,r);
 a.match(x.source,/#page=50$/);
 const bytes=Buffer.from(D.invoice04Word(x,V.zip));a.equal(bytes.readUInt32LE(),0x04034b50);
 if(process.env.DOC04_TEST_OUT)fs.writeFileSync(process.env.DOC04_TEST_OUT,bytes);
});
test('Uncoded invoice has a genuinely blank CQT code cell and remains eligible',()=>{
 const result=D.prepareInvoice04(req({},{kind:'uncoded',series:'K26TAA',code:''}));
 a.equal(result.code,'');a.match(result.type,/Không có/);
});
test('Screenshot branch, other procedures and contradictory free text stay blocked',()=>{
 for(const v of [req({body:'đã lập hóa đơn thay thế và cần khai bổ sung tờ khai'}),req({notice:'01/TB-BSTT-NNT'}),req({},{flow:'other'}),req({body:'Sai mã số thuế người mua'})])a.throws(()=>D.prepareInvoice04(v));
});
test('Missing or conflicting input cannot produce a file',()=>{
 for(const [top,inv] of [[{company:''},{}],[{taxId:'12'},{}],[{date:'2026-02-30'},{}],[{format:'pdf'},{}],[{}, {flow:''}],[{}, {confirmed:false}],[{}, {date:'2026-06-20'}],[{}, {date:'2026-12-08'}],[{}, {series:'C25TAA'}],[{}, {series:'C26MAA'}],[{}, {kind:'uncoded'}],[{}, {code:''}],[{}, {number:'00000000'}],[{}, {right:'Số 1 & nhà A'}],[{}, {mistake:'constructor'}]])a.throws(()=>D.prepareInvoice04(req(top,inv)));
});

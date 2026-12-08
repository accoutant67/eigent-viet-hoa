'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const D=require('../dist/document-core');
test('Only general Word packages have the default PAGE header and a different first page',()=>{
 let parts;
 const d=D.makeRequest({dossier:'Công văn đối chiếu',company:'Công ty Giả Lập',taxId:'0123456701',address:'Địa chỉ thử',recipient:'Đơn vị thử',representative:'Người ký thử',place:'Đồng Nai',date:'2026-12-08',number:'126',body:'Đã đối chiếu 02 phiếu mã 000045.',format:'docx'});
 D.make(d,p=>parts=p);
 a.match(parts['word/document.xml'],/<w:headerReference w:type="default" r:id="rIdPageHeader"\/>/);
 a.match(parts['word/document.xml'],/<w:titlePg\/>/);
 a.doesNotMatch(parts['word/document.xml'],/<w:headerReference w:type="first"/);
 a.match(parts['[Content_Types].xml'],/word\/header1.xml/);
 a.match(parts['word/_rels/document.xml.rels'],/Id="rIdPageHeader".*Target="header1.xml"/);
 a.match(parts['word/header1.xml'],/<w:jc w:val="center"\/>.*<w:fldSimple w:instr="PAGE">.*<w:sz w:val="26"\/>/);
 for(const other of [
  p=>D.checklistWord({kind:'checklist',title:'Đối chiếu giả lập',checklist:['Kiểm tra'],sources:[{label:'Nguồn',url:'https://vanban.chinhphu.vn/'}]},p),
  p=>D.transcriptionWord(['Bản đánh máy giả lập'],p)
 ]){
  other(p=>parts=p);a.equal(parts['word/header1.xml'],undefined);a.doesNotMatch(parts['word/document.xml'],/<w:titlePg\/>/);
 }
});

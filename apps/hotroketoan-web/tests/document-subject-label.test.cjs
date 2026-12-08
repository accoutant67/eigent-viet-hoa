'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core');
const form={company:'Công ty Giả Lập',taxId:'0123456701',address:'Địa chỉ thử',recipient:'Đơn vị thử',representative:'Người ký thử',place:'Đồng Nai',date:'2026-12-08',number:'126',format:'docx',body:'Đề nghị xác nhận 02 phiếu mã 000045 trước ngày 18/12.'};
test('Only remove duplicate labels in trích yếu; preserve exact raw title and output facts',()=>{
 for(const [dossier,subject] of [
  ['V/v dời lịch làm việc','dời lịch làm việc'],
  ['Về việc: Đổi lịch họp','Đổi lịch họp'],
  ['Công văn: Đối chiếu chứng từ','Đối chiếu chứng từ'],
  ['Công văn: V/v: Đối chiếu chứng từ','Đối chiếu chứng từ'],
  ['Công văn V/v: Đối chiếu chứng từ','Đối chiếu chứng từ'],
  ['Công văn đề nghị đối chiếu chứng từ','đề nghị đối chiếu chứng từ'],
 ]){
  const doc=D.generalRequest({...form,dossier});
  a.equal(doc.dossier,dossier);
  a.equal(D.subject(doc),subject);
  assertWord(doc,subject);
 }
 function assertWord(doc,subject){ D.make(doc,parts=>{
  a.ok(parts['word/document.xml'].includes('V/v: '+subject+'</w:t>'));
  a.ok(parts['word/document.xml'].includes('000045'));
 }); }
});
test('Non-matching, ambiguous, and prescribed titles are not enabled by presentation cleanup',()=>{
 const base={...form,dossier:'V/v dời lịch làm việc'};
 a.equal(D.generalRequest({...base,notice:'Thông báo số 03/TB-CQT'}),null);
 a.equal(D.generalRequest({...base,dossier:'V/v: Hồ sơ đề nghị hoàn thuế'}),null);
 const titled=D.generalRequest({...base,dossier:'Thông báo: Đối chiếu chứng từ'});
 a.equal(D.subject(titled),'Thông báo: Đối chiếu chứng từ');
 a.ok(titled.titled);a.equal(D.subject({dossier:'Công văn:'}),'Công văn:');
});

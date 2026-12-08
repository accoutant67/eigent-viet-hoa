'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core');
const src='Bên em đã đối chiếu 02 phiếu mã 000045, mong quý đơn vị phản hồi trước ngày 18/12 nhé.';
const inForm={dossier:'Công văn đề nghị đối chiếu chứng từ',body:src,number:'126',company:'Công ty Giả Lập',taxId:'0123456701',address:'Địa chỉ thử',recipient:'Đơn vị thử',representative:'Người ký thử',place:'Đồng Nai',date:'2026-12-08',format:'docx'};
test('One-line ordinary request gains its own paragraph without inventing facts',()=>{
 const expected='Công ty đã đối chiếu 02 phiếu mã 000045.\nCông ty kính mong quý đơn vị phản hồi trước ngày 18/12.\nTrân trọng.';
 for(const f of [D.generalRequest,D.makeRequest]){
  const result=f(inForm);a.equal(result.body,expected);a.equal(result.number,'126');
 }
});
test('Reported or quoted speech, implicit audience, formal notices, and non-letter scope retain routing',()=>{
 for(const body of ['Đối tác cho biết, mong quý đơn vị phản hồi.','Công ty ghi nhận lời nhắn “Đã nhận, mong quý đơn vị phản hồi.”','Công ty đã đối chiếu 02 phiếu, mong phản hồi.']){
  a.equal(D.generalRequest({...inForm,body}).body,body+(body.endsWith('”')?'.':'')+'\nTrân trọng.');
 }
 a.equal(D.generalRequest({...inForm,notice:'03/TB-CQT'}),null);
 a.equal(D.generalRequest({...inForm,dossier:'Công văn nộp tờ khai 01/GTGT'}),null);
 a.throws(()=>D.generalRequest({...inForm,body:''}),/thiếu nội dung/iu);
 a.doesNotMatch(D.generalRequest({...inForm,dossier:'Biên bản đối chiếu'}).body,/kính mong/iu);
 a.doesNotMatch(D.generalRequest({...inForm,dossier:'Công văn giải trình chứng từ nội bộ'}).body,/kính mong quý đơn vị/iu);
});

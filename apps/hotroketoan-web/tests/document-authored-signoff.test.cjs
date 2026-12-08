'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core');
const form={dossier:'Công văn đối chiếu chứng từ',company:'Công ty Giả Lập',taxId:'0123456701',address:'Địa chỉ thử',recipient:'Đơn vị thử',representative:'Người ký thử',place:'Đồng Nai',date:'2026-12-08',number:'126',format:'docx'};
test('Preserve an exact final authored closing once, after the request',()=>{
 const factual='Đã đối chiếu 02 phiếu mã 000045.';
 for(const closing of ['Trân trọng.','Trân trọng kính chào.','Xin trân trọng cảm ơn.','']){
  const body=factual+'\nĐề nghị xác nhận trước ngày 18/12.'+(closing?'\n'+closing:'');
  const expected=factual+'\nCông ty kính đề nghị xác nhận trước ngày 18/12.\n'+(closing||'Trân trọng.');
  for(const f of [D.generalRequest,D.makeRequest]){const r=f({...form,body});a.equal(r.body,expected);a.equal(r.number,'126');}
 }
});
test('Sign-off-only cannot generate; mixed and quoted facts, typed forms and prescribed gates remain',()=>{
 for(const method of [D.generalRequest,D.makeRequest])a.throws(()=>method({...form,body:'Trân trọng.\nXin trân trọng cảm ơn.'}),/Thiếu nội dung văn bản/);
 const body='Công ty ghi nhận email “Trân trọng.”\nTrân trọng.\nSau đó nhận phiếu 000045.';
 const prose=D.generalRequest({...form,body}).body;
 a.equal(prose,body+'\nTrân trọng.');
 const compound='Đã nhận 02 chứng từ. Trân trọng đề nghị quý đơn vị xác nhận.';
 a.equal(D.generalRequest({...form,body:compound}).body,compound+'\nTrân trọng.');
 a.equal(D.generalRequest({...form,body,notice:'Thông báo số 03/TB-CQT'}),null);
 a.equal(D.generalRequest({...form,body:'Đã đối chiếu.\nTrân trọng.',dossier:'Thông báo: Đối chiếu'}).body,'Đã đối chiếu.\nTrân trọng.');
});

'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core');
const form={dossier:'Công văn đối chiếu chứng từ',company:'Công ty Giả Lập',taxId:'0123456701',address:'Địa chỉ thử',recipient:'Đơn vị thử',representative:'Người ký thử',place:'Đồng Nai',date:'2026-12-08',number:'126',format:'docx'};
test('Keep pasted evidence markers and indentation with text, order, IDs and amounts intact',()=>{
 const body='Bên em đối chiếu 03 dòng:\n- Phiếu 000045: 2.500,75 đồng.\n  • Phiếu 000046: 1.200,25 đồng.\n3) Phiếu 000047: 500,00 đồng.\nĐề nghị kiểm tra.';
 const expected='Công ty đối chiếu 03 dòng:\n- Phiếu 000045: 2.500,75 đồng.\n  • Phiếu 000046: 1.200,25 đồng.\n3) Phiếu 000047: 500,00 đồng.\nCông ty kính đề nghị kiểm tra.\nTrân trọng.';
 for(const f of [D.generalRequest,D.makeRequest]){
  const doc=f({...form,body});a.equal(doc.body,expected);
 }
});
test('Pasted listed note remains on its row; prescribed and titled routes not opened',()=>{
 const body='– Bên em giữ bản đối chiếu “Đã nhận; đề nghị hỗ trợ.”\n1. Ngày hẹn 18/12.\nĐề nghị xác nhận.';
 const q=D.generalRequest({...form,body});
 a.equal(q.body,'– Công ty giữ bản đối chiếu “Đã nhận; đề nghị hỗ trợ.”\n1. Ngày hẹn 18/12.\nCông ty kính đề nghị xác nhận.\nTrân trọng.');
 a.equal(D.generalRequest({...form,body,notice:'Thông báo số 03/TB-CQT'}),null);
 a.equal(D.generalRequest({...form,body:'– Tờ khai 01/GTGT phải theo mẫu.'}),null);
 a.ok(D.generalRequest({...form,dossier:'Biên bản đối chiếu',body}).titled);
});

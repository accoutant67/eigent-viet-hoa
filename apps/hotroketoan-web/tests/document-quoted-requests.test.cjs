'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core');
test('Never turn a quoted request into a request made by the sender',()=>{
 for(const [left,right] of [['“','”'],['"','"'],['‘','’'],['«','»'],['“','']]){
  const original='Đối tác ghi nguyên văn '+left+'Đã nhận; đề nghị hỗ trợ trước ngày 18/12.'+right;
  const result=D.administrativeBody(original);
  a.ok(result.includes(original),result);
  a.doesNotMatch(result,/Công ty kính đề nghị/u);
 }
 const original='Đối tác viết "Đã nhận. Mong quý đơn vị phản hồi". Đề nghị xác nhận ngày nhận.';
 a.equal(D.administrativeBody(original),'Đối tác viết "Đã nhận. Mong quý đơn vị phản hồi".\nCông ty kính đề nghị xác nhận ngày nhận.\nTrân trọng.');
 a.equal(D.administrativeBody('Đã nhận; đề nghị hỗ trợ trước ngày 18/12.'),'Đã nhận.\nCông ty kính đề nghị hỗ trợ trước ngày 18/12.\nTrân trọng.');
});
test('The whitespace shortcut cannot transform a quoted request into the own request',()=>{
 const s='Đối tác ghi “Đơn vị muốn được quý cơ quan hướng dẫn thủ tục.”';
 const text=D.administrativeBody(s);
 a.ok(text.includes(s));
 a.doesNotMatch(text,/Công ty kính/u);
});

'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const H=require('../dist/help-chat-dialogue-core');
const rows=H.build(require('../dist/workflow-registry').records);
const ask=(q,previous='',previousDoc='')=>H.converse(rows,q,{previous,previousDoc,turn:2});
test('named 04/SS Word stays separate from generic exports and legal filing',()=>{
 const r=ask('Soạn văn bản 04/SS-HĐĐT xuất Word được không?');
 a.equal(r.rows[0].route,'/document');a.equal(r.rows[0].docVariant,'invoice-notice-04');
 a.match(r.text,/Word chưa ký.*không thay tệp nộp điện tử/);a.doesNotMatch(r.text,/in lưu PDF/);
 a.match(r.text,/cho bên bán/); a.match(ask('Mình là bên mua thì sao?','van-ban','invoice-notice-04').text,/dành cho bên bán/);
 const f=ask('Thế file này nộp được không?',r.rows[0].id,r.rows[0].docVariant);
 a.match(f.text,/không thay tệp nộp điện tử/);a.doesNotMatch(f.text,/đã nộp thành công/);
 for(const q of ['Nếu sai số tiền bằng số thì sao?','Nếu MST sai thì sao?','Đã thay thế rồi thì xuất được không?'])
  a.match(ask(q,'van-ban','invoice-notice-04').text,/không dùng nút xuất 04\/SS-HĐĐT/);
 a.match(ask('Vậy đủ điều kiện xuất chưa?','van-ban','invoice-notice-04').text,/chưa xem hóa đơn.*không xác nhận/);
});
test('private info, BHXH and generic cover letter do not receive an 04/SS follow-up',()=>{
 a.equal(ask('Soạn 04/SS-HĐĐT cho MST 012345678912').kind,'private');
 a.equal(ask('BHXH 600 cần gì?','van-ban','invoice-notice-04').rows[0].route,'/bhxh');
 a.doesNotMatch(ask('Còn công văn giải trình gửi kèm xuất Word?','van-ban','invoice-notice-04').text,/Web chỉ xuất Word cho hóa đơn/);
});

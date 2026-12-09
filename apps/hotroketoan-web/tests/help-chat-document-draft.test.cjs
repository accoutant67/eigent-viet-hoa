'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const H=require('../dist/help-chat-dialogue-core');
const rows=H.build(require('../dist/workflow-registry').records);
const ask=(q,previous='van-ban',previousDoc='')=>H.converse(rows,q,{previous,previousDoc,turn:2});
test('document draft help points to the exact save and reopen controls',()=>{
 for(const [q,part] of [
 ['Vậy lưu bản nháp được không?',/Lưu thông tin trên thiết bị.*Lưu bản nháp.*không giữ tệp đính kèm/],
 ['Nạp lại bản nháp ở đâu?',/Nạp bản nháp vào biểu mẫu/],
 ['Lưu thông tin công ty ở đâu?',/Lưu thông tin công ty.*không phải lưu cả bản nháp/],
 ['Bạn biết tôi đã lưu chưa?',/không xem được dữ liệu đã lưu.*chưa chắc là phiên bản bạn vừa sửa/],
 ['Lưu bản nháp là đã nộp chưa?',/^Không\..*không gửi hay nộp/],
 ['Đổi máy có thấy bản nháp không?',/không tự đồng bộ/],
 ['Bản nháp có được mã hóa không?',/không nên lưu trên máy dùng chung/],
 ]){
  const r=ask(q,'van-ban','salary');
  a.equal(r.rows[0].route,'/document');a.equal(r.rows[0].docVariant,'salary');
  a.match(r.text,part,q);
 }
 assertGeneric();
 function assertGeneric(){a.notEqual(ask('Lưu bản nháp ở đâu?','bhxh').rows?.[0]?.route,'/document');}
});
test('only a named document can override another topic; privacy remains separate',()=>{
 const x=ask('Lưu bản nháp công văn ở đâu?','bhxh');
 a.equal(x.rows[0].route,'/document');
 a.equal(ask('Lưu bản nháp văn bản 012345678912').kind,'private');
});

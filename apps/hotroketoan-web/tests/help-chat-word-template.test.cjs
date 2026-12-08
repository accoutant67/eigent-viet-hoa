'use strict';
const a=require('node:assert/strict'),{test}=require('node:test');
const H=require('../dist/help-chat-dialogue-core'),data=H.build(require('../dist/workflow-registry').records);
const context={previous:'van-ban',previousDoc:'marked-word-template'};
test('A DOCX upload and its follow-ups match the real marker-based form',()=>{
 const start=H.converse(data,'Tôi có mẫu Word sẵn, điền thế nào?');
 a.equal(start.rows[0].route,'/document');a.equal(start.rows[0].docVariant,'marked-word-template');
 a.match(start.text,/\{\{TEN_CONG_TY\}\}.*không ghi đè/);
 for(const [q,re] of [
  ['Nếu chưa đánh dấu chỗ điền thì web tự điền được không?',/không tự đoán.*chọn lại/],
  ['Cho mình ví dụ mã điền',/\{\{MA_SO_THUE\}\}/],
  ['Vậy có xuất PDF không?',/chỉ trả bản sao Word/],
  ['Mẫu này có dùng nộp luôn được không?',/không xác nhận tính pháp định/]
 ]){
  const r=H.converse(data,q,context);
  a.equal(r.rows[0].docVariant,'marked-word-template');a.match(r.text,re);
  a.notEqual(H.converse(data,q,{previous:'bhxh'}).rows?.[0]?.docVariant,'marked-word-template');
 }
});
test('Private data and unrelated topics take precedence over marked Word follow-up',()=>{
 a.equal(H.converse(data,'Mẫu Word này cho CCCD 012345678912',context).kind,'private');
 for(const q of ['Tôi có tệp mẫu PDF, soạn như thế nào?','Soạn công văn chung có tải PDF không?','BHXH 600 cần gì?'])
  a.notEqual(H.converse(data,q,context).rows?.[0]?.docVariant,'marked-word-template');
});

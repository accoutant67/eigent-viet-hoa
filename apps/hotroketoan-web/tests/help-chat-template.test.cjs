'use strict';
const a=require('node:assert/strict'),{test}=require('node:test');
const H=require('../dist/help-chat-dialogue-core'),data=H.build(require('../dist/workflow-registry').records);
const context={previous:'van-ban',previousDoc:'transcribed-template'};
test('Distinguish uploaded PDF and image templates from ordinary printing',()=>{
 for(const q of ['Soạn văn bản từ tệp mẫu PDF như thế nào?','Soạn văn bản từ ảnh mẫu như thế nào?']){
  const r=H.converse(data,q);
  a.equal(r.rows[0].docVariant,'transcribed-template');
  a.equal(r.rows[0].route,'/document');
  a.match(r.text,/bản chép Word/);
 }
 for(const q of ['Soạn công văn chung có tải PDF không?','Mẫu Word có ô đánh dấu nào?','BHXH 600 cần gì?'])
  a.notEqual(H.converse(data,q,context).rows?.[0]?.docVariant,'transcribed-template');
});
test('PDF template follow-ups preserve Word-only review and no filing/signature claims',()=>{
 for(const [q,re] of [
  ['Vậy có giữ nguyên bố cục và chữ ký không?',/không bảo đảm giữ nguyên.*chữ ký/],
  ['Vậy có xuất PDF từ mẫu này được không?',/không xuất PDF/],
  ['Vậy file này nộp luôn được không?',/không xác nhận bản chép dùng để nộp/]
 ]){
  a.match(H.converse(data,q,context).text,re);
  a.notEqual(H.converse(data,q,{previous:'bhxh'}).rows?.[0]?.docVariant,'transcribed-template');
 }
 a.equal(H.converse(data,'Tệp mẫu PDF có CCCD 012345678912',context).kind,'private');
});

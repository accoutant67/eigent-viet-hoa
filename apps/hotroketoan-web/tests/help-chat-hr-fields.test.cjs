'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const H=require('../dist/help-chat-dialogue-core');
const data=H.build(require('../dist/workflow-registry').records);
const ask=(q,previousDoc='',previous=previousDoc?'van-ban':'')=>H.converse(data,q,{previous,previousDoc,turn:2});
test('one natural follow-up uses the correct HR decision fields',()=>{
 const start=ask('Tôi muốn soạn quyết định bổ nhiệm');
 a.equal(start.rows[0].docVariant,'appointment');
 a.equal(start.rows[0].route,'/document');
 const next=ask('Cần nhập những thông tin gì?',start.rows[0].docVariant);
 a.match(next.text,/chức danh mới.*thời hạn/);a.doesNotMatch(next.text,/lương cũ/);
 const salary=ask('Còn quyết định tăng lương cần nhập gì?','appointment');
 a.equal(salary.rows[0].docVariant,'salary');
 a.match(salary.text,/lương cũ.*lương mới.*cách ghi mức lương/);a.doesNotMatch(salary.text,/thời hạn/);
 const word=ask('Có xuất Word được không?','salary');
 a.equal(word.rows[0].docVariant,'salary');a.match(word.text,/Word/);
});
test('an HR name alone does not override unrelated intent or force a selection',()=>{
 for(const q of ['Quyết định bổ nhiệm có cần ký số không?','Quyết định tăng lương có sửa được không?','Quyết định tăng lương và quyết định bổ nhiệm có cần ký số không?']){
  const r=ask(q);a.doesNotMatch(r.text??'',/chức danh mới|lương cũ|tăng lương hay bổ nhiệm trước/);
 }
 const r=ask('Quyết định tăng lương và quyết định bổ nhiệm cần nhập gì?');
 a.equal(r.kind,'clarify');a.match(r.text,/tăng lương hay bổ nhiệm/);
});
test('formal, unrelated and private prompts stay outside remembered HR fields',()=>{
 a.equal(ask('Quyết định bổ nhiệm người có CCCD 012345678912 cần nhập gì?','appointment').kind,'private');
 const other=ask('Hồ sơ BHXH 600 cần gì?','appointment');
 a.equal(other.rows[0].id,'bhxh');a.equal(other.rows[0].docVariant,undefined);
 a.doesNotMatch(ask('Còn công văn giải trình cần nhập gì?','salary').text??'',/lương cũ|lương mới/);
 a.doesNotMatch(ask('Tra luật cho trường hợp này','salary').text??'',/lương cũ|lương mới/);
});

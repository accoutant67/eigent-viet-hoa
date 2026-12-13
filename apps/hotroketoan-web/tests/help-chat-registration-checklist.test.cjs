'use strict';
const a=require('node:assert/strict'),{test}=require('node:test');
const H=require('../dist/help-chat-dialogue-core'),data=H.build(require('../dist/workflow-registry').records);
const context={previous:'van-ban',previousDoc:'registration-company'};
test('Formation guidance describes a checklist and never calls it a filing packet',()=>{
 const start=H.converse(data,'Tôi muốn soạn hồ sơ thành lập công ty');
 a.equal(start.rows[0].route,'/document');
 a.equal(start.rows[0].docVariant,'registration-company');a.match(start.text,/bảng rà soát Word.*chưa tạo bộ hồ sơ để nộp/);
 const filing=H.converse(data,'Vậy file Word này nộp được chưa?',context);
 a.equal(filing.rows[0].docVariant,'registration-company');a.match(filing.text,/chưa tạo bộ hồ sơ để nộp/);
 const form=H.converse(data,'Mẫu nào đúng?',context);a.match(form.text,/không tự chốt biểu mẫu/);
 a.equal(H.lawRoute('Mẫu nào đúng?',form.rows[0]),'/tra-luat#doanh-nghiep');
 const hh=H.converse(data,'Còn soạn hồ sơ thành lập hộ kinh doanh thì sao?',context);
 a.equal(hh.rows[0].docVariant,'registration-household');a.match(hh.text,/một cá nhân/);
});
test('Do not infer overlapping paths, swallow topic changes, or expose private data',()=>{
 const r=H.converse(data,'Soạn hồ sơ thành lập công ty hay thành lập hộ kinh doanh?',context);
 a.equal(r.kind,'clarify');a.equal(r.resetContext,true);
 for(const q of ['Tôi muốn soạn hồ sơ chuyển đổi hộ kinh doanh thành công ty','Soạn công văn chung có tải PDF không?','BHXH 600 cần gì?'])
  a.notEqual(H.converse(data,q,context).rows?.[0]?.docVariant,'registration-company');
 a.equal(H.converse(data,'soạn hồ sơ thành lập công ty cho CCCD 012345678912',context).kind,'private');
});

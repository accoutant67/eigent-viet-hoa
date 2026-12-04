'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core.js'),V=require('../dist/vat-engine.js'),fs=require('node:fs');
const info={company:'Công ty TNHH Dịch vụ Giả Lập',recipient:'Cơ quan thuế giả lập',taxId:'0012345678',address:'Số 8, xã Mẫu, tỉnh Mẫu',representative:'Người ký giả lập',signRole:'Giám đốc',number:'012/GL-KT',date:'2026-12-04',place:'Đồng Nai',format:'docx',dossier:'Công văn giải trình gửi kèm về việc xử lý hóa đơn',body:'Do sai sót trong quá trình làm hóa đơn, hóa đơn thay thế số 123 ngày 14/11/2025 đến tận ngày 3/12 mới thay thế dẫn đến xảy ra sai sót trong tờ khai muốn được cơ quan thuế chấp nhận để bổ sung hóa đơn tránh thiệt hại cho công ty.'};
test('Two-column header has number/date on one row, company details after the addressee',()=>{
 const q=D.generalRequest(info),xml=D.make(q,p=>p['word/document.xml']);
 const firstTable=xml.split('</w:tbl>')[0];
 a.match(firstTable,/CÔNG TY TNHH DỊCH VỤ GIẢ LẬP[\s\S]*CỘNG HÒA[\s\S]*<w:tr>[\s\S]*Số: 012\/GL-KT[\s\S]*Đồng Nai, ngày 04 tháng 12 năm 2026/);
 a.doesNotMatch(firstTable,/Mã số thuế|Địa chỉ/);
 a.match(xml,/Kính gửi: Cơ quan thuế giả lập[\s\S]*Tên doanh nghiệp:[\s\S]*Mã số thuế: 0012345678[\s\S]*Địa chỉ trụ sở:[\s\S]*Người đại diện:/);
 a.doesNotMatch(xml,/DỰ THẢO|CHƯA KÝ|không thay biểu mẫu|công văn gửi kèm/i);
 a.match(xml,/Nơi nhận:[\s\S]*GIÁM ĐỐC[\s\S]*Người ký giả lập/);
 if(process.env.ADMIN_TEST_DOC)fs.writeFileSync(process.env.ADMIN_TEST_DOC,D.make(q,V.zip));
});
test('Explanation follows facts, reason, consequences and request, retaining numbers and flagging missing year',()=>{
 const q=D.generalRequest(info),b=q.body;
 a.match(b,/kính trình bày[\s\S]*số 123[\s\S]*ngày 14\/11\/2025[\s\S]*ngày 3\/12[\s\S]*Nguyên nhân phát sinh[\s\S]*Việc này dẫn đến sai sót[\s\S]*kính đề nghị xem xét và hướng dẫn việc bổ sung hóa đơn[\s\S]*Trân trọng/iu);
 a.doesNotMatch(b,/3\/12\/20|căn cứ Luật|đã nộp hồ sơ|đã được chấp nhận|tránh thiệt hại/i);
 a.ok(q.review.some(x=>x.includes('3/12')));a.ok(q.review.some(x=>x.includes('kỳ kê khai')));
 a.match(b,/sai sót trong quá trình lập hóa đơn/i);
});
test('No fabricated attachments, factual claims or mandatory form substitution',()=>{
 const q=D.generalRequest({...info,dossier:'Đề nghị đối chiếu công nợ',body:'Đề nghị đối chiếu số phát sinh theo sao kê tháng 11.'});
 a.ok(q);a.doesNotMatch(q.body,/tài liệu kèm theo|chịu trách nhiệm|cam kết/i);
 a.equal(D.generalRequest({...info,dossier:'Mẫu 01/GTGT'}),null);
});

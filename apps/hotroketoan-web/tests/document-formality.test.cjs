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
 a.match(b,/^Hóa đơn thay thế số 123[\s\S]*ngày 14\/11\/2025[\s\S]*ngày 3\/12[\s\S]*Nguyên nhân là[\s\S]*Việc này dẫn đến sai sót[\s\S]*kính đề nghị xem xét và hướng dẫn việc bổ sung hóa đơn[\s\S]*Trân trọng/iu);
 a.doesNotMatch(b,/3\/12\/20|căn cứ Luật|đã nộp hồ sơ|đã được chấp nhận|tránh thiệt hại/i);
 a.ok(q.review.some(x=>x.includes('3/12')));a.ok(q.review.some(x=>x.includes('kỳ kê khai')));
 a.match(b,/sai sót trong quá trình lập hóa đơn/i);
});
test('No fabricated attachments, factual claims or mandatory form substitution',()=>{
 const q=D.generalRequest({...info,dossier:'Đề nghị đối chiếu công nợ',body:'Đề nghị đối chiếu số phát sinh theo sao kê tháng 11.'});
 a.ok(q);a.doesNotMatch(q.body,/tài liệu kèm theo|chịu trách nhiệm|cam kết/i);
 a.equal(D.generalRequest({...info,dossier:'Mẫu 01/GTGT'}),null);
});
test('A plain business note becomes specific administrative prose without generic introduction',()=>{
 const q=D.generalRequest({...info,dossier:'Công văn đề nghị bổ sung chứng từ',body:'Bên em chưa nhận được 02 biên bản của tháng 11. Mong Quý đơn vị gửi lại trước ngày 10/12/2026 nhé.'});
 a.equal(q.body,'Công ty chưa nhận được 02 biên bản của tháng 11.\nCông ty kính mong Quý đơn vị gửi lại trước ngày 10/12/2026.\nTrân trọng.');
 a.doesNotMatch(q.body,/kính trao đổi|nội dung sau/);
});
test('A request preserves third-party positions, negation, amounts and dates',()=>{
 const q=D.generalRequest({...info,dossier:'Công văn về đối chiếu công nợ',body:'Đối tác đề nghị đối chiếu 15.200.000 đồng. Công ty chưa xác nhận số tiền này. Đề nghị Quý đơn vị gửi bảng đối chiếu ngày 30/11/2026.'});
 a.match(q.body,/^Đối tác đề nghị đối chiếu 15\.200\.000 đồng\. Công ty chưa xác nhận số tiền này\.\nCông ty kính đề nghị Quý đơn vị gửi bảng đối chiếu ngày 30\/11\/2026\./);
 a.doesNotMatch(q.body,/đã thống nhất|thừa nhận|cam kết/);
});
test('Multiple explanations keep their original cause/effect pairing',()=>{
 const q=D.generalRequest({...info,dossier:'Công văn giải trình về chứng từ',body:'Do thiếu phụ lục A, hồ sơ 001 chưa được hoàn thiện.\nVì bản in B bị nhòe, Công ty chưa đối chiếu được hồ sơ 007.\nĐề nghị hướng dẫn bổ sung.'});
 a.match(q.body,/^Do thiếu phụ lục A, hồ sơ 001 chưa được hoàn thiện\.\nVì bản in B bị nhòe, Công ty chưa đối chiếu được hồ sơ 007\.\nCông ty kính đề nghị hướng dẫn bổ sung\./);
});
test('A notice keeps its instructions as instructions, without a mail-style signoff',()=>{
 const q=D.generalRequest({...info,dossier:'Thông báo lịch đối chiếu nội bộ',body:'Đề nghị các phòng gửi chứng từ trước ngày 09/12/2026.\nBộ phận kế toán tổng hợp ngày 10/12/2026.'});
 a.equal(q.body,'Đề nghị các phòng gửi chứng từ trước ngày 09/12/2026.\nBộ phận kế toán tổng hợp ngày 10/12/2026.');
});
test('Do not turn our intended action into a request for the recipient to act',()=>{
 for(const [text,want] of [
  ['Xin được gửi bổ sung phụ lục A.','Công ty xin được gửi bổ sung phụ lục A.'],
  ['Mong được hướng dẫn thủ tục bổ sung.','Công ty kính mong được hướng dẫn thủ tục bổ sung.']
 ])a.match(D.administrativeBody(text),new RegExp('^'+want));
});

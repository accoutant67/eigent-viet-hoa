'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core.js'),P=require('../dist/dossier-plan.js');
const base={company:'Công ty giả lập',format:'docx',recipient:'Cơ quan thử',place:'Hà Nội',date:'2026-12-04',representative:'Người ký giả',dossier:'Đề nghị đối chiếu công nợ',body:'Đề nghị đối chiếu theo biên bản ngày 10/11/2026.',number:'000127/CV-AC'};
const docXml=x=>D.make(x,parts=>parts['word/document.xml']);
test('Common request does not need a template code; entered number stays intact',()=>{
 const d=D.generalRequest(base);a.equal(d.number,'000127/CV-AC');a.equal(d.draftNumber,false);
 a.match(docXml(d),/000127\/CV-AC/);a.match(docXml(d),/ngày 04 tháng 12 năm 2026/);a.doesNotMatch(docXml(d),/DỰ THẢO/);
 const bare=D.generalRequest({...base,number:''});a.match(bare.number,/Số\/ký hiệu/);
});
test('Number is a provisional reference and template does not require it',()=>{
 const fake={getRandomValues(v){v.set([2,1,5,16,23]);return v;}};
 const number=D.suggestNumber('letter',fake);a.equal(number,'0201051017/CV-NHAP');
 a.equal(D.suggestNumber('decision',fake),'0201051017/QĐ-NHAP');
 const out=D.generalRequest({...base,number});a.equal(out.draftNumber,true);a.match(docXml(out),/CV-NHAP/);
});
test('Common titled notice is not rendered as V/v; generic text remains unchanged',()=>{
 const out=D.generalRequest({...base,dossier:'Soạn thông báo lịch nghỉ nội bộ'});
 a.equal(out.titled,true);a.match(docXml(out),/THÔNG BÁO LỊCH NGHỈ NỘI BỘ/);a.doesNotMatch(docXml(out),/V\/v:/);
});
test('Specific forms and existing trade cases keep original routing; no generic substitution',()=>{
 for(const x of [
 {dossier:'Mẫu 01/GTGT'},{dossier:'Thông báo theo Mẫu số 04/SS-HĐĐT'},
 {dossier:'Thông báo hóa đơn điện tử đã lập sai'},{dossier:'Giải trình đã lập hóa đơn thay thế',body:'Khai bổ sung tờ khai GTGT'},
 {dossier:'Hồ sơ thành lập công ty TNHH một thành viên'},{dossier:'Báo cáo quyết toán thuế GTGT'},{dossier:'Thông báo chấm dứt hợp đồng lao động'},
 {dossier:'Đề nghị bổ sung',notice:'04/SS-HĐĐT'}
 ]){
  const data={...base,...x};a.equal(D.generalRequest(data,{hasChecklist:!!P.review(data)}),null,x.dossier);
 }
});
test('Explicit cover letter can describe replacement and supplemental filing without posing as official form',()=>{
 const out=D.generalRequest({...base,dossier:'Công văn giải trình gửi kèm về việc xử lý hóa đơn',body:'Hóa đơn số 001 đã được lập thay thế ngày 21/11. Đề nghị xem xét nội dung kèm hồ sơ khai bổ sung.',notice:'Số 01/TB-CQT'});
 a.equal(out.companion,true);const xml=docXml(out);a.doesNotMatch(xml,/không thay biểu mẫu hoặc hồ sơ bắt buộc/);a.match(xml,/Hóa đơn số 001/);
 a.doesNotMatch(xml,/04\/SS-HĐĐT|01\/TB-CQT/);
});

test('Explicit invoice explanation letter stays a letter for a replaced invoice',()=>{
 const data={...base,dossier:'Công văn giải trình về hóa đơn thay thế',body:'Hóa đơn đã được thay thế. Đề nghị tiếp nhận giải trình kèm hồ sơ khai bổ sung.',invoice:{flow:'other'}};
 const out=D.generalRequest(data,{hasChecklist:true});
 a.equal(out.companion,true);
 a.match(docXml(out),/hóa đơn thay thế/i);
 a.doesNotMatch(docXml(out),/04\/SS-HĐĐT/);
 a.equal(D.generalRequest({...data,dossier:'Mẫu 04/SS-HĐĐT'}),null);
 a.equal(D.generalRequest({...data,notice:'04/SS-HĐĐT'}),null);
 a.equal(D.generalRequest({...data,invoice:{flow:'notice'}}),null);
});

test('Companion prose links verified cause, impact, handling and request, with no invented facts',()=>{
 const bare={...base,dossier:'Công văn giải trình gửi kèm về việc xử lý hóa đơn', body:'Hóa đơn số 001 ngày 20/11/2026 ghi sai địa chỉ người mua.'};
 const x=D.generalRequest({...bare,docCause:'Bộ phận lập hóa đơn dùng địa chỉ cũ.',docImpact:'Thông tin tại hồ sơ kỳ kê khai tháng 11/2026 cần được đối chiếu.',docHandling:'Đã lập hóa đơn thay thế số 002 ngày 21/11/2026.',docRequest:'Đối chiếu địa chỉ người mua trên hóa đơn thay thế.'});
 const parts=['Hóa đơn số 001','Sự việc phát sinh do bộ phận','kỳ kê khai tháng 11/2026','hóa đơn thay thế số 002','kính đề nghị đối chiếu địa chỉ'];
 let prev=-1;for(const str of parts){const at=x.body.indexOf(str);a.ok(at>prev,str);prev=at;}
 a.doesNotMatch(x.body,/đã nộp|cam kết|không làm thay đổi số thuế|Tài liệu kèm theo/i);
 a.equal(x.review.length,0);
 const y=D.generalRequest(bare);a.ok(y.review.some(m=>/nguyên nhân/.test(m)));a.doesNotMatch(y.body,/Sự việc phát sinh do|hóa đơn thay thế số 002/i);
 const z=D.generalRequest({...bare,body:'Hóa đơn số 001 ghi sai địa chỉ. Đã lập hóa đơn thay thế số 002.',docHandling:'Đã lập hóa đơn thay thế số 002.'});
 a.equal([...z.body.matchAll(/thay thế số 002/g)].length,1);
});

test('Labeled rough notes in the main box are ordered without adding outcomes',()=>{
 const x=D.generalRequest({...base,dossier:'Công văn giải trình gửi kèm về hóa đơn',body:'Xử lý: Đang đối chiếu chứng từ.\nHóa đơn số 321 ghi nhầm địa chỉ.\nNguyên nhân: Nhập nhầm địa chỉ cũ.\nĐề nghị: Hướng dẫn cách bổ sung thông tin.'});
 a.match(x.body,/Hóa đơn số 321[^\n]*\nSự việc phát sinh do nhập nhầm địa chỉ cũ[^\n]*\nCông ty đang đối chiếu chứng từ[^\n]*\nCông ty kính đề nghị hướng dẫn/);
 a.doesNotMatch(x.body,/đã đối chiếu|đã nộp/);
});

test('Draft identifiers use a selected 01–09 prefix and semantic initials',()=>{
 a.equal(D.suggestDocumentNumber('Dời lịch làm việc','Người phụ trách đi công tác.'),'01/DLLV');
 a.equal(D.suggestDocumentNumber('Công văn đề nghị bổ sung chứng từ','', '09'),'09/BSCT');
 a.equal(D.suggestDocumentNumber('Công văn','Bổ sung chứng từ.', '07'),'07/BSCT');
 a.equal(D.suggestDocumentNumber('Công văn','','10'),'01/CV');
 const manual=D.generalRequest({...base,number:'07/DLLV'});
 a.equal(manual.draftNumber,false);
 const auto=D.generalRequest({...base,number:'07/DLLV',numberSuggested:true});
 a.equal(auto.draftNumber,true);
 a.match(docXml(auto),/07\/DLLV/);
});

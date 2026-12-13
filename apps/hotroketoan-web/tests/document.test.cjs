'use strict';
const t=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core.js'),V=require('../dist/vat-engine.js');
const basic={kind:'explanation',dossier:'Chứng từ & bổ sung',company:'Công ty Giả Lập\nHS thử',recipient:'Cơ quan <Nhận giả>',body:'Một dòng gốc.\nHai dòng & dấu.',representative:'Người giả lập',confirmed:true};
t('Select general letter by scope and leave unsigned unknown numbering/role',()=>{const q=D.prepare(basic);a.equal(q.method.kind,'explanation');a.equal(q.method.label,'Công văn giải trình chung');a.equal(q.number,'[Số/ký hiệu]');a.equal(q.signRole,'[Chức danh cần kiểm tra]');a.match(q.date,/cần bổ sung/);a.match(q.method.source,/chinhphu\.vn/);});
t('Block statutory shortcuts, unknown kind and no user scope confirmation',()=>{for(const dossier of ['01/GTGT kỳ Q3','Bảng kê đăng ký thuế','Hồ sơ HTKK','Giấy ủy quyền'])a.throws(()=>D.prepare({...basic,dossier}),/mẫu của thủ tục/);a.throws(()=>D.prepare({...basic,kind:'other'}),/mẫu của thủ tục/);a.throws(()=>D.prepare({...basic,confirmed:false}),/Xác nhận/);});
t('Preserve original words and escape XML; valid A4 local DOCX archive',()=>{const q=D.prepare({...basic,date:'2026-12-03'});let raw;D.make(q,parts=>raw=parts);const x=raw['word/document.xml'];a.deepEqual(Object.keys(raw).sort(),['[Content_Types].xml','_rels/.rels','word/_rels/document.xml.rels','word/document.xml','word/header1.xml']);a.match(x,/Chứng từ &amp; bổ sung/);a.match(x,/&lt;Nhận giả&gt;/);a.match(x,/Hai dòng &amp; dấu\./);a.match(x,/ngày 03 tháng 12 năm 2026/);a.match(x,/w:left="1701"/);a.doesNotMatch(x,/DỰ THẢO · CHƯA KÝ/);a.equal(Buffer.from(D.make(q,V.zip)).readUInt32LE(),0x04034b50);});
t('Missing body, invalid dates and oversized company blocks; no silently clipped data',()=>{a.throws(()=>D.prepare({...basic,body:''}),/Thiếu nội dung/);a.throws(()=>D.prepare({...basic,date:'2026-02-30'}),/không tồn tại/);a.throws(()=>D.prepare({...basic,company:Array(22).fill('X').join('\n')}),/20 dòng/);});
t('Official lookup routes by dossier; search query never includes user-entered text',()=>{
 for(const [dossier,key,host] of [
   ['Đăng ký MST 05ĐK-TH bí mật','registration','vpcp.dichvucong.gov.vn'],
   ['BHXH báo tăng bí mật','insurance','baohiemxahoi.gov.vn'],
   ['Quyết toán TNDN bí mật','tax','www.gdt.gov.vn'],
   ['Hợp đồng lao động bí mật','labor','vbpl.vn'],
   ['Hồ sơ lạ bí mật','unknown','dichvucong.gov.vn']
 ]){
   const r=D.lookup('prescribed',dossier);a.equal(r.key,key);a.equal(new URL(r.source).hostname,host);
   const u=new URL(r.search);a.equal(u.origin,'https://www.google.com');a.match(u.searchParams.get('q'),/site:/);
   a.doesNotMatch(u.searchParams.get('q'),/bí mật/);a.throws(()=>D.prepare({...basic,dossier,kind:'prescribed'}),/mẫu của thủ tục/);
 }
 a.equal(D.lookup('letter','Đề nghị bổ sung chứng từ').key,'general');
});
t('DOCX and PDF can use general-letter data; Excel and prescribed formats require source matching',()=>{
 a.equal(D.output('letter','Bổ sung chứng từ','docx').direct,true);
 a.equal(D.output('letter','Bổ sung chứng từ','pdf').direct,true);
 a.equal(D.output('letter','Bổ sung chứng từ','xlsx').direct,false);
 a.equal(D.output('prescribed','BHXH 600','pdf').direct,false);
 a.equal(D.output('letter','Bổ sung chứng từ','__proto__').direct,false);
});
t('Single request fills address and textual tax number, but never falls back for prescribed or unknown records',()=>{
 const q={...basic,dossier:'Công văn đề nghị bổ sung chứng từ',body:'Nội dung kiểm thử.',taxId:'0012345678-012',address:'Địa chỉ & thử',place:'Đồng Nai',date:'2026-11-04',format:'docx'};
 let parts;D.make(D.makeRequest(q),v=>parts=v);
 a.match(parts['word/document.xml'],/Mã số thuế: 0012345678-012/);a.match(parts['word/document.xml'],/Địa chỉ trụ sở: Địa chỉ &amp; thử/);
 for(const dossier of ['Mẫu 03/TNDN','Công văn kèm mẫu số 01','Công văn đăng ký thuế'])a.throws(()=>D.makeRequest({...q,dossier}),/nhập mã mẫu hoặc số thông báo/);
 a.throws(()=>D.makeRequest({...q,dossier:'Hồ sơ điều chỉnh'}),/Ghi tên văn bản cụ thể/);
 a.throws(()=>D.makeRequest({...q,taxId:'9'}),/mã số thuế/);a.throws(()=>D.makeRequest({...q,format:'xlsx'}),/không có mẫu Excel/);
});
t('Public evidence lookup sends only a fixed anonymous GET and stops on a changed source hash',async()=>{
 const verify=D.verifySource;
 const fetcher=async(url,o)=>{a.equal(url,D.evidence.url);a.equal(o.method,'GET');a.equal(o.credentials,'omit');a.equal(o.referrerPolicy,'no-referrer');a.ok(!('body' in o));return new Response(new Uint8Array(D.evidence.size),{headers:{'content-type':'application/pdf'}});};
 const digest={digest:async()=>Buffer.from(D.evidence.sha256,'hex')};
 a.equal(await verify({fetcher,digest}),true);
 await a.rejects(()=>verify({fetcher,digest:{digest:async()=>new Uint8Array(32)}}),/Nguồn đã thay đổi/);
 await a.rejects(()=>verify({fetcher:async()=>new Response('oops'),digest}),/chưa phản hồi/);
});

t('The issued date lands below the national heading, and explanation text is edited without inventing facts',()=>{
 const info={...basic,dossier:'Công văn giải trình về giao dịch cung ứng dịch vụ',company:'Công ty A',taxId:'0123456789',address:'Địa chỉ giả',place:'Đồng Nai',date:'2026-11-04',format:'docx',body:'do bên em chưa tập hợp đủ 03 chứng từ vào ngày 06/10/2026 ạ',enclosures:'Hợp đồng số 01'};
 const d=D.makeRequest(info);a.match(d.body,/Nguyên nhân là Công ty chưa tập hợp đủ 03 chứng từ vào ngày 06\/10\/2026\./);
 a.match(d.body,/Tài liệu kèm theo: Hợp đồng số 01/);a.doesNotMatch(d.body,/chịu trách nhiệm|cam kết|căn cứ Luật|bên em/i);
 let parts;D.make(d,v=>parts=v);
 a.match(parts['word/document.xml'],/CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM[\s\S]*Đồng Nai, ngày 04 tháng 11 năm 2026/);
 for(const x of [{notice:'04/SS-HĐĐT'},{body:'Do hóa đơn lập sai mã số thuế'},{dossier:'Công văn xử lý hóa đơn có sai sót'}])a.throws(()=>D.makeRequest({...info,...x}),/đối chiếu thông báo/);
 a.throws(()=>D.makeRequest({...info,date:''}),/ngày lập văn bản/);
});
t('Invoice and tax-return correction are distinguished; a similar-looking code never selects a legal form',async()=>{
 const x={dossier:'Công văn giải trình',notice:'01/HDDT-HDTT',body:'Hóa đơn thay thế và sai sót trong tờ khai'};
 a.equal(D.routing(x),'invoice');a.match(D.invoiceResult(x).issue,/Chưa xác minh được mã “01\/HDDT-HDTT”/);
 a.equal(D.invoiceResult(x).filing,true);
 a.match(D.invoiceResult({...x,notice:'04/SS-HĐĐT'}).issue,/chưa thể xuất/);
 a.match(D.invoiceResult({...x,notice:'01/TB-BSTT-NNT'}).issue,/không phải một mẫu Word/);
 const opts={fetcher:async(url,o)=>{a.equal(url,D.invoiceEvidence.url);a.ok(!('body' in o));a.ok(!url.includes(x.notice));return new Response(new Uint8Array(D.invoiceEvidence.size),{headers:{'content-type':'application/pdf'}})},digest:{digest:async()=>Buffer.from(D.invoiceEvidence.sha256,'hex')}};
 a.equal(await D.verifySource({...opts,kind:'invoice'}),true);
});


t('Only exact ordinary scheduling titles omit the document prefix; short reason remains sufficient',()=>{
 const q={...basic,dossier:'Dời lịch làm việc',body:'Người phụ trách đi công tác, xin dời lịch sang 18/12.',taxId:'0012345678-012',address:'Địa chỉ thử',place:'Đồng Nai',date:'2026-12-08',format:'docx'};
 a.equal(D.selectRequest(q.dossier,q.body),'letter');
 const plain=D.generalRequest(q),fallback=D.makeRequest(q);
 for(const draft of [plain,fallback]){
  a.match(draft.body,/Người phụ trách đi công tác\.\nCông ty kính đề nghị xem xét dời lịch sang 18\/12\./u);
  a.doesNotMatch(draft.body,/18\/12\/2026|đã đồng ý|đã được chấp thuận/u);
 }
 a.match(D.generalRequest({...q,dossier:'Đổi lịch họp',body:'Bận.'}).body,/Do có việc bận, kính đề nghị xem xét đổi lịch họp\./u);
 a.throws(()=>D.generalRequest({...q,body:''}),/Thiếu nội dung/);
 a.equal(D.generalRequest({...q,dossier:'Dời lịch'}),null);
 for(const bad of [{notice:'01/TB-CQT'},{body:'Theo thông báo của Cục Thuế'},{body:'Xin dời lịch kê khai thuế'},{body:'Xin dời lịch lập hồ sơ BHXH 600'}]){
  a.equal(D.generalRequest({...q,...bad}),null);
  a.throws(()=>D.makeRequest({...q,...bad}),/mã mẫu hoặc số thông báo/);
 }
});

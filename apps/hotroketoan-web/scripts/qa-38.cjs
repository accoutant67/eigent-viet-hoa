'use strict';
// Public capability/acceptance ledger. Source priority and expected outputs are not a
// claim of statutory validity, document availability, or external imports.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {records}=require('../dist/workflow-registry.js');
const {ORIGIN,checkLiveRoute}=require('./qa-live-marker.cjs');
const cases={
 mst:'Đối chiếu 3 Excel với một dòng chưa có MST và một dòng CCCD trùng; chỉ dòng hợp lệ vào 05ĐK-TH .xls, ngoại lệ tách riêng; thử đọc bằng HTKK.',
 'doi-mst':'Hai nhóm có/chưa có MST và một kết quả mâu thuẫn; tổng nhóm khớp tổng đầu vào, giữ ngoại lệ và số 0 đầu; không cho cùng CCCD vào hai nhóm.',
 'to-khai':'Đối chiếu Excel và XML nội bộ với dữ liệu nguồn; ca không phát sinh, mua–bán và sai kỳ; 01/GTGT chỉ đạt khi nhập lại XML trên đúng HTKK Windows.',
 'quyet-toan':'Rà Excel nguồn TNCN và cầu nối TNDN tách riêng, không cộng trùng kỳ; tờ khai pháp định yêu cầu đối chứng HTKK đúng mẫu và năm.',
 'phap-luat':'Tìm một văn bản đang hiệu lực và một văn bản thay thế; dẫn cả hai nguồn gốc, không tự kết luận khi ngày hiệu lực chưa xác minh.',
 'nha-thau':'Hai hợp đồng giả khác phạm vi thực hiện, một thiếu dữ kiện; chỉ tính phương án đã xác minh theo đúng kỳ, trường hợp thiếu phải hỏi lại.',
 'lich-thue':'Cùng một nghiệp vụ khai tháng và quý, có kỳ gặp ngày nghỉ; đối chiếu chính xác hạn với nguồn chính thức, không áp gia hạn thiếu căn cứ.',
 'hoa-don':'Một dòng đúng, trùng, sai tổng và sai kỳ; đủ ngoại lệ, giữ nguyên mã định danh và không kết luận hiệu lực pháp lý chỉ từ tệp.',
 kho:'Hai mã hàng với tồn đầu, nhập và xuất; khớp tồn cuối theo mã, chặn dòng âm/thiếu đơn vị nếu không có căn cứ.',
 'tao-ma':'Hai mô tả gần giống và một mã đã tồn tại; mã sinh không trùng, truy ngược được dòng nguồn, giữ khóa đã đặt.',
 ocr:'Một PDF có chữ và một ảnh mờ; so tên cột/giá trị với bản chuẩn, đánh dấu ô chưa chắc, không thay bằng số suy đoán.',
 'doc-xml':'Một XML có dữ liệu mua/bán và một XML hỏng; phân loại đúng chiều, kiểm số tiền, không trộn dòng hỏng vào tổng.',
 'rui-ro-hd':'Ca trùng, lệch số, lệch ngày và thiếu MST; kết quả là cờ kiểm tra có nguồn, không gắn nhãn doanh nghiệp rủi ro.',
 luong:'Nhiều người có lương và phụ cấp khác nhau; dùng tham số đã duyệt theo kỳ, đối chiếu tổng thực nhận, giữ riêng thuế và bảo hiểm.',
 bhxh:'Mẫu 600 hai người giả với một phụ lục đúng STT, cộng ca thiếu giấy tờ/trùng; đối chứng mẫu đúng build và kiểm nhập VNPT Windows, không ký/gửi.',
 'nhan-su':'Hai người trùng tên nhưng khác CCCD; nhận diện theo khóa, ẩn số định danh trong báo cáo và không tự ghép người.',
 'hop-dong':'Hợp đồng có ngày, đơn vị và người ký; DOCX đúng ô và chặn khi thiếu điều khoản quan trọng, không lấy quyết định thay hợp đồng.',
 'phan-ca':'Ca qua nửa đêm, ngày nghỉ và ca trùng; tính đúng giờ và báo xung đột thay vì cộng hai lần.',
 'hach-toan':'Ca hợp lệ, nhiều dòng Nợ/Có, và lệch; dòng hợp lệ cân và truy được chứng từ; dòng lỗi không vào tổng.',
 'ngan-hang':'Sao kê có số dư đầu, tiền vào, tiền ra, phí và dòng thiếu; tổng khớp số dư cuối hoặc báo rõ chênh lệch.',
 'tai-san':'Tài sản có ngày đưa vào dùng và tài sản thanh lý giữa kỳ; đối chiếu nguyên giá, hao mòn và phần đã ghi giảm, không đoán thời gian.',
 bctc:'Ca Excel giả: đối chiếu sổ, B01/B02/B03 theo kỳ, kiểm từng dòng thu chi với sổ tiền, kiểm thuyết minh theo bằng chứng; báo kỳ và lệch, không tự bù số.',
 'kiem-tra':'Bộ có một lỗi tính và một thiếu nguồn; phát hiện đúng từng loại, xuất nhật ký gắn cột/dòng.',
 'ke-toan-truong':'Một luồng khóa sổ có chứng từ hợp lệ và một bút toán chưa duyệt; không đánh dấu khóa xong nếu còn ngoại lệ.',
 'che-do':'Hai doanh nghiệp mẫu khác kỳ/chế độ; xác định căn cứ và phạm vi trước khi chọn mẫu, không áp cho sai đối tượng.',
 'khop-sao-ke':'Một giao dịch khớp, hai giao dịch cùng tiền và một giao dịch thiếu tham chiếu; chỉ khớp có bằng chứng, không dùng dòng hai lần.',
 'nhac-no':'Hóa đơn trả một phần, khoản đến hạn và quá hạn theo ngày chốt; tuổi nợ khớp dư còn lại, lời nhắc chỉ ở bản nháp.',
 'gop-excel':'Hai nguồn đảo cột, số 0 đầu, khóa trùng và công thức chưa chốt; thống kê nguồn và ngoại lệ, không cộng đôi.',
 'doi-mau':'Một mã đổi tên, một mã tách và một mã mất; ghi nguồn từng ánh xạ và dừng ở trường chưa rõ.',
 'dong-tien':'Bộ 13 tuần dự kiến có thu, chi và tuần không phát sinh; cuối tuần = đầu + thu − chi, đối chiếu với kịch bản đổi ngày.',
 'van-ban':'Tạo công văn DOCX với ngày, số và người ký; mở lại kiểm bố cục; ca có mẫu bắt buộc chưa rõ không tự xuất thay thế.',
 'nghiem-thu':'Biên bản có hạng mục, khối lượng, ngày và người ký; số liệu đúng chứng từ; thiếu khối lượng thì không bịa.',
 'phieu-chi':'Một khoản có chứng từ, một dòng khác đơn vị tiền hoặc thiếu người nhận; tổng tiền khớp, giữ dữ liệu chưa xác minh.',
 'bieu-mau':'Mẫu nhận diện đúng kỳ/phiên bản và mẫu khác cấu trúc; lưu mẫu gốc, không tự thay biểu mẫu khi chưa đối chiếu.',
 'doanh-nghiep':'Hai loại thủ tục đăng ký/thay đổi có mẫu khác nhau; dẫn nguồn đúng kỳ và kiểm mã/địa chỉ, không tự nộp.',
 'quan-ly':'Chọn lưu bản nháp giả rồi tải lại, xóa và mở trình duyệt khác; khôi phục đúng khi đã lưu, không rò sang phiên khác.',
 'ho-kinh-doanh':'Nguồn thu chi của hai hộ trong một kỳ; không trộn hồ sơ, chọn mẫu theo tình huống sau khi kiểm căn cứ.',
 mausbot:'Một tác vụ qua hai mô-đun, một dữ liệu bị chặn; kết quả phải có nhật ký, không tự gửi hồ sơ hoặc đánh dấu thành công khi dừng.'
};
const active=records.filter(r=>r.route&&r.release!=='candidate');
async function checkLive(base){
 if(new URL(base).origin!==ORIGIN)throw Error('Only the project production origin is supported.');
 const routes=[...new Set([...active.map(r=>r.route.split('#')[0]||'/'),'/tndn','/tra-luat','/excel-xml'])];
 const result=await Promise.all(routes.map(route=>checkLiveRoute(route)));
 for(const x of result)console.log(x.ok?'PASS live route':'HOLD live route',x.route,x.detail);
 if(result.some(x=>!x.ok))process.exitCode=1;
 return {checks:routes.length,verifiedRoutes:result.filter(x=>x.ok).length};
}
function matrix(){
 assert.equal(records.length,38);assert.deepEqual(Object.keys(cases).sort(),records.map(x=>x.id).sort());
 const clean=x=>String(x).replaceAll('|','\\|').replace(/[\r\n]/g,' ');
 const count=Object.entries(records.reduce((n,r)=>(n[r.status]=(n[r.status]??0)+1,n),{})).map(([k,n])=>n+' '+k.toLowerCase()).join('; ');
 return '# Bảng nghiệm thu đủ 38 mục\n\nTrạng thái từ danh mục triển khai: '+count+'. Không phải 38 mục đã được nghiệm thu. Cột ca thử là tiêu chí cần đối chiếu bằng dữ liệu giả, không phải kết quả đã đạt. Với HTKK/VNPT, kiểm nội bộ không thay được nhập thật trên đúng phiên bản Windows. Xem [quy trình đối chứng](ACCEPTANCE-BHXH-HTKK.md).\n\n| # | Mục | Trạng thái danh mục | Ca thử tối thiểu |\n|---|---|---|---|\n'+records.map((r,i)=>'| '+(i+1)+' | '+clean(r.title)+' | '+clean(r.status)+' | '+clean(cases[r.id])+' |').join('\n')+'\n';
}
// The registry owns the generated table, not the dated verification notes.
const evidenceHeading='### Bằng chứng bổ sung';
function splitDocument(doc){
 const matches=[...doc.matchAll(/^### Bằng chứng bổ sung(?= |$)/gm)];
 if(matches.length>1)throw Error('Chỉ dùng một mục Bằng chứng bổ sung.');
 if(!matches.length)return {generated:doc,evidence:''};
 const i=matches[0].index;
 if(!doc.slice(0,i).endsWith('\n\n'))throw Error('Cần dòng trống trước mục '+evidenceHeading+'.');
 return {generated:doc.slice(0,i-1),evidence:doc.slice(i-1)};
}
function synchronize(doc){
 return matrix()+splitDocument(doc).evidence;
}
function verifyDocument(doc){
 assert.equal(splitDocument(doc).generated,matrix());
}
if(require.main===module)(async()=>{
 const filename=path.resolve(__dirname,'../docs/QA-38.md');
 if(process.argv.includes('--write'))fs.writeFileSync(filename,synchronize(fs.existsSync(filename)?fs.readFileSync(filename,'utf8'):''));
 else if(process.argv.includes('--verify'))verifyDocument(fs.readFileSync(filename,'utf8'));
 console.log('PASS 38/38 mapped to acceptance scenarios; this is coverage, not usable-completion.');
 if(process.argv.includes('--live'))console.log(await checkLive('https://skillketoan.pages.dev'));
})().catch(err=>{console.error(err.message);process.exitCode=1;});
module.exports={matrix,cases,synchronize,verifyDocument};

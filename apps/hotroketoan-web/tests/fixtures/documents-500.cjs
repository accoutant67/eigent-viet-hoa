'use strict';
/*
 * Synthetic dossier regression matrix, not real customer records.
 * Catalog and expected outcomes are fixed here; runtime outputs are inspected by the test.
 * 100 legacy + 80 dated procedure + 40 insurance + 40 tax + 40 explanatory draft + 40 invalid data
 * + 40 invoice variants + 40 source integrity + 80 HR decisions = 500.
 */
const legacy=require('./documents-100.cjs');
const rows=legacy.map(r=>({...r,scenario:'Hồi quy từ bộ 100',lane:'legacy'}));
function add(group,lane,scenario,want,input,check=''){
 const n=rows.length+1;
 rows.push({id:'HS-'+String(n).padStart(3,'0'),group,lane,scenario,want,check,input:{
  dossier:'Công văn giải trình chứng từ nội bộ',body:'Đề nghị kiểm lại 02 bản chứng từ.',
  company:'ĐƠN VỊ GIẢ LẬP '+n,taxId:String(n).padStart(10,'0'),
  address:'Địa chỉ thử nghiệm '+n,recipient:'Nơi nhận thử nghiệm '+n,
  representative:'Người ký thử nghiệm '+n,place:'Đồng Nai',date:'2026-12-04',format:'docx',...input
 }});
}
// Form numbers and appendix independently prescribed in the 28/2026 consolidation.
// No historical/future form number is asserted as applicable.
const procedure=[
 ['Thành lập hộ kinh doanh','hk-start',1,'II','Một cá nhân trực tiếp đứng tên.','Điều 99'],
 ['Đăng ký thành lập hộ kinh doanh','hk-start',1,'II','Các thành viên hộ gia đình cùng đăng ký.','công chứng hoặc chứng thực'],
 ['Công văn đề nghị thành lập hộ kinh doanh','hk-start',1,'II','Ủy quyền cho tổ chức dịch vụ làm thủ tục.','hợp đồng dịch vụ'],
 ['Thay đổi địa chỉ hộ kinh doanh','hk-change',2,'II','Thay đổi trụ sở trong tỉnh; nội dung thay đổi đã được ghi nhận.','không dùng hồ sơ thành lập mới'],
 ['Tạm ngừng kinh doanh của hộ kinh doanh','hk-change',3,'II','Dự kiến ngừng hoạt động 03 tháng.','thời hạn tạm ngừng'],
 ['Chấm dứt hộ kinh doanh','hk-change',4,'II','Chưa đối chiếu các nghĩa vụ còn lại.','chấm dứt'],
 ['Cấp lại giấy chứng nhận đăng ký hộ kinh doanh','hk-change',5,'II','Giấy chứng nhận đã thất lạc.','cấp xã'],
 ['Dừng thực hiện thủ tục đăng ký hộ kinh doanh','hk-change',6,'II','Yêu cầu đã gửi, chưa có kết quả.','cấp xã'],
 ['Thành lập doanh nghiệp tư nhân','dn-start',1,'I','Cá nhân đứng tên, trụ sở dự kiến tại Đồng Nai.','doanh nghiệp tư nhân'],
 ['Thành lập công ty TNHH một thành viên','dn-start',2,'I','Một tổ chức đứng tên, có người đại diện.','điều lệ'],
 ['Đăng ký thành lập công ty TNHH 2 thành viên','dn-start',3,'I','Người góp vốn trong nước, tỷ lệ 30/70.','phần vốn/cổ phần'],
 ['Đăng ký thành lập công ty cổ phần','dn-start',4,'I','Ba cổ đông sáng lập, đang rà thông tin sở hữu.','chủ sở hữu hưởng lợi'],
 ['Thành lập công ty hợp danh','dn-start',5,'I','Hai thành viên hợp danh cùng đăng ký.','vai trò người ký'],
 ['Chuyển đổi từ hộ kinh doanh thành công ty TNHH một thành viên','dn-start',2,'I','Giấy đăng ký hộ đã có, chưa cập nhật dữ liệu chuyển đổi.','hồ sơ chuyển đổi'],
 ['Thay đổi người đại diện theo pháp luật của công ty','dn-change',13,'I','Thay nhân sự ký và tư cách đại diện.','không lấy mẫu thành lập mới'],
 ['Thay đổi chủ doanh nghiệp tư nhân','dn-change',14,'I','Chủ cũ đang thỏa thuận bàn giao.','giấy tờ về cá nhân'],
 ['Thay đổi chủ sở hữu công ty TNHH một thành viên','dn-change',15,'I','Chuyển toàn bộ phần vốn.','quyết định/nghị quyết'],
 ['Đăng ký chi nhánh công ty','dn-change',17,'I','Chi nhánh thuộc doanh nghiệp tư nhân, chưa chốt địa chỉ.','cơ quan nhận'],
 ['Thay đổi địa chỉ văn phòng đại diện công ty','dn-change',19,'I','Thay địa chỉ và giữ người đứng đầu.','ngày hiệu lực'],
 ['Công văn xin tạm ngừng kinh doanh công ty','dn-change',27,'I','Dự kiến tạm ngừng 06 tháng.','không lấy mẫu thành lập mới']
];
const windows=[
 ['Biên hiệu lực, có ngày lập',{date:'2026-08-21'},'form'],
 ['Hồ sơ có ngày áp dụng đã rà soát',{date:'2026-12-04'},'form'],
 ['Không có MST, không được tự bịa',{date:'2026-12-03',taxId:''},'form'],
 ['Hồ sơ cũ trước thời điểm kiểm phiên bản',{date:'2026-08-20'},'historical'],
 ['Ngày nằm sau mốc rà nguồn',{date:'2026-12-05'},'future'],
 ['Không có ngày, không được chọn mẫu',{date:''},'historical'],
 ['Ngày ISO không tồn tại',{date:'2026-11-31'},'historical'],
 ['Ngày có định dạng khác ISO; không suy đoán',{date:'04/12/2026'},'historical']
];
for(const [i,[dossier,key,num,appendix,body,point]] of procedure.entries())
 for(const [label,extra,mode] of windows.filter((_,j)=>[0,2,3,5].includes((j+i)%8)))
  add('Đăng ký doanh nghiệp & hộ kinh doanh','procedure',label,'checklist',{dossier,body,...extra},{key,num,appendix,point,mode});

const insuranceCases=[
 ['BHXH báo tăng lao động lần đầu','Có 04 nhân sự mới cần kiểm điều kiện tham gia.','D02-LT'],
 ['Báo giảm BHXH do nghỉ việc','Mốc chấm dứt cuối tháng, còn thiếu biên bản bàn giao.','D02-LT'],
 ['Điều chỉnh mức đóng BHXH','Mức đóng tháng tới chưa đối chiếu hợp đồng.','TK3-TS'],
 ['Lập mẫu TK1-TS','Người lao động khai lần đầu với hồ sơ định danh.','TK1-TS'],
 ['Tờ khai đăng ký đơn vị TK3-TS','Cần xác minh mã đơn vị mới.','TK3-TS'],
 ['Lập danh sách D02-LT','Kiểm dòng lao động đã tạm hoãn hợp đồng.','D02-LT'],
 ['Điều chỉnh thông tin bảo hiểm xã hội','Đổi họ tên trong hồ sơ.','xác định biến thể'],
 ['Cấp lại sổ BHXH bị mất','Không cung cấp thông tin để chọn mẫu báo tăng.','xác định biến thể'],
 ['Giải quyết hưởng chế độ thai sản BHXH','Chưa đủ thông tin thời gian nghỉ.','xác định biến thể'],
 ['Hồ sơ BHXH kiểm tra quá trình đóng','Sổ sách nội bộ và dữ liệu cổng chưa khớp.','không đánh dấu tất cả biểu mẫu']
];
const taxCases=[
 ['Đăng ký mã số thuế cá nhân','Khai trực tiếp theo thông tin định danh.','trực tiếp'],
 ['Đăng ký MST lần đầu qua đơn vị','Qua cơ quan trả thu nhập.','cơ quan chi trả'],
 ['Tờ khai 05-ĐK-TH-TCT','Đơn vị tổng hợp thông tin của người lao động.','ủy quyền'],
 ['Đăng ký thuế khi đổi nơi liên hệ','Đã có thông tin đăng ký trong cơ sở dữ liệu.','thay đổi thông tin'],
 ['Tờ khai 01/GTGT','Thuộc kỳ kê khai quý và chưa chọn phiên bản HTKK.','kỳ khai'],
 ['Khai bổ sung 01/KHBS','Sai chỉ tiêu nhưng chưa có bộ tờ khai đã nộp.','hồ sơ đã nộp'],
 ['Quyết toán thuế TNCN 05/QTT','Chưa rõ quyết toán qua tổ chức hay trực tiếp.','đối tượng'],
 ['Tờ khai quyết toán TNDN 03/TNDN','Có chỉ tiêu ưu đãi cần đối chiếu.','HTKK'],
 ['Tờ khai thuế tài nguyên','Chưa rõ loại tài nguyên và kỳ tính thuế.','sắc thuế'],
 ['Công văn đề nghị khai bổ sung thuế','Có quyết định kiểm tra, chưa rõ phạm vi hồ sơ được bổ sung.','không thay tờ khai']
];
const regulatoryVariants=[
 ['Chưa chọn ngày lập và trạng thái kỳ khai',{date:''}],
 ['Có kỳ báo cáo nhưng yêu cầu PDF',{format:'pdf'}],
 ['Không có mã số thuế/mã đơn vị và yêu cầu Word',{taxId:''}],
 ['Yêu cầu Excel; bảng rà không được thành tờ khai',{format:'xlsx'}]
];
for(const [key,group,items] of [['bhx','BHXH: thu, đóng & chế độ',insuranceCases],['tax','Thuế: đăng ký, kê khai & quyết toán',taxCases]])
 for(const [dossier,body,point] of items)for(const [scenario,extra] of regulatoryVariants)
  add(group,'regulatory',scenario,'checklist',{dossier,body,...extra},{key,point});

const letters=[
 ['Công văn giải trình lịch giao hồ sơ','Do bên em ghi nhận 02 biên nhận ngày 08/12/2026 ạ','02 biên nhận'],
 ['Công văn giải trình chênh lệch khảo sát','Bên tôi ghi nhận 2,5% chênh lệch do kiểm riêng 08 câu','2,5%'],
 ['Công văn giải trình về tài liệu bàn giao','Công ty em đã đối chiếu Hợp đồng HD-03&A, còn thiếu 03 bản','HD-03&A'],
 ['Công văn giải trình ghi nhận lô chứng từ','Em kiểm lại mã 000045 và giờ 13:40 nhé','000045'],
 ['Công văn giải trình tổng hợp công nợ','Bên mình kiểm lại số dư 23.500.000 đồng trong sổ','23.500.000'],
 ['Công văn giải trình thông báo nội bộ','Công ty mình đối chiếu mã <LH-01> và 01 ghi chú','<LH-01>'],
 ['Công văn giải trình số kiện hàng','Bên em đối chiếu 51 kiện, thiếu 01 kiện và sẽ rà lại','51 kiện'],
 ['Công văn giải trình chậm bàn giao bản gốc','Công ty em giữ bản ghi “GIAO THỬ 03” và kiểm nhật ký','“GIAO THỬ 03”']
];
const letterModes=[
 ['Giữ nguyên chi tiết trong DOCX',{},'draft'],
 ['Đề nghị PDF được tiếp nhận, không tính là tạo PDF',{format:'pdf'},'draft'],
 ['Tệp kèm đưa vào danh mục, không giả định đã nộp',{enclosures:'Phiếu kiểm mã A&B\nBiên bản <K-4>'},'draft'],
 ['Giữ nguyên chữ số đầu của mã số thuế nhánh',{taxId:'0000003210-002'},'draft'],
 ['Không xuất bảng tính từ nội dung công văn',{format:'xlsx'},'blocked']
];
for(const [dossier,body,point] of letters)for(const [label,extra,want] of letterModes)
 add('Công văn: nội dung & định dạng','letter',label,want,{dossier,body,...extra},point);

const issues=[
 ['Không có tên văn bản',{dossier:''},'tên văn bản'],
 ['Tên văn bản toàn khoảng trắng',{dossier:' \n\t '},'tên văn bản'],
 ['Tên hồ sơ hợp đồng không xác định',{dossier:'Hợp đồng chưa rõ tên'},'ghi tên văn bản cụ thể'],
 ['Thông báo chưa xác định cơ quan nhận',{notice:'ABC-13/ME'},'đối chiếu'],
 ['Mã mẫu bắt buộc ở nội dung',{body:'Điền mẫu bắt buộc của cơ quan theo yêu cầu.'},'mã mẫu hoặc số thông báo của cơ quan nhận'],
 ['Mã thuế 9 chữ số',{taxId:'123456789'},'mã số thuế'],
 ['Mã thuế 11 chữ số',{taxId:'12345678901'},'mã số thuế'],
 ['Mã thuế thiếu hậu tố chi nhánh',{taxId:'0123456789-00'},'mã số thuế'],
 ['Mã thuế có khoảng trắng giữa',{taxId:'01234 56789'},'mã số thuế'],
 ['Mã thuế có chữ',{taxId:'012345678x'},'mã số thuế'],
 ['Mã thuế có chữ số Unicode',{taxId:'０１２３４５６７８９'},'mã số thuế'],
 ['Mã thuế nhập kiểu số bị mất số 0 đầu',{taxId:123456789},'mã số thuế'],
 ['Địa chỉ trống',{address:''},'địa chỉ'],
 ['Địa chỉ dài 451 ký tự',{address:'Đ'.repeat(451)},'địa chỉ'],
 ['Địa danh dài quá giới hạn',{place:'A'.repeat(81)},'địa danh'],
 ['Địa danh trống',{place:'  '},'địa danh'],
 ['Ngày không có',{date:''},'ngày lập'],
 ['Ngày không ký tự đúng ISO',{date:'2026-2-20'},'định dạng'],
 ['Ngày không tồn tại (tháng 2)',{date:'2026-02-29'},'không tồn tại'],
 ['Ngày không tồn tại (tháng 4)',{date:'2026-04-31'},'không tồn tại'],
 ['Ngày có tháng 00',{date:'2026-00-01'},'không tồn tại'],
 ['Ngày có tháng 13',{date:'2026-13-01'},'không tồn tại'],
 ['Ngày có ngày 00',{date:'2026-12-00'},'không tồn tại'],
 ['Ngày kèm múi giờ khi trường chỉ nhận ngày',{date:'2026-12-04T00:00Z'},'ngày lập'],
 ['Không có nội dung',{body:''},'nội dung'],
 ['Nội dung toàn khoảng trắng',{body:' \n\t '},'nội dung'],
 ['Nội dung vượt 8000 ký tự',{body:'ô'.repeat(8001)},'nội dung'],
 ['Tài liệu kèm vượt 700 ký tự',{enclosures:'A'.repeat(701)},'hồ sơ kèm theo'],
 ['Thiếu tên công ty',{company:''},'tên công ty'],
 ['Tên công ty vượt 180 ký tự (giải trình)',{company:'N'.repeat(181)},'tên công ty'],
 ['Thiếu người ký',{representative:''},'người đại diện'],
 ['Người ký vượt 180 ký tự',{representative:'A'.repeat(181)},'người đại diện'],
 ['Thiếu nơi nhận',{recipient:''},'nơi nhận'],
 ['Nơi nhận vượt 250 ký tự',{recipient:'A'.repeat(251)},'nơi nhận'],
 ['Đề nghị xuất định dạng chưa có',{format:'odt'},'không có mẫu Excel'],
 ['Định dạng dạng chuỗi sai hoa/thường',{format:'DOCX'},'không có mẫu Excel'],
 ['Định dạng kiểu dữ liệu sai',{format:{}},'không có mẫu Excel'],
 ['Dòng chức danh vượt giới hạn',{signRole:'A'.repeat(151)},'chức danh'],
 ['Giấy ủy quyền không được biến thành công văn',{dossier:'Công văn lập giấy ủy quyền nhận hộ'},'mã mẫu hoặc số thông báo của cơ quan nhận'],
 ['Thông báo hóa đơn điều chỉnh chưa cho phép xuất trực tiếp',{dossier:'Công văn làm việc',notice:'04/SS-HĐĐT'},'đối chiếu','invoice']
];
for(const [scenario,extra,check,want] of issues)
 add('Kiểm tra dữ liệu đầu vào','invalid',scenario,want||'blocked',extra,check);

const invoiceCases=[
 ['MST của bên mua gõ nhầm, xin điều chỉnh hóa đơn','Rà soát mã số thuế.'],
 ['Thay thế hóa đơn do sai đơn giá','Bên phát hành đề nghị rà soát thông tin.'],
 ['Rà soát hóa đơn kỳ tháng 9','Có yêu cầu đối chiếu tờ khai quý.'],
 ['Hóa đơn lập sai ngày ký','Không suy ra hồ sơ phải nộp.'],
 ['Sửa hóa đơn điện tử xuất nhầm','Chưa xác định báo cáo kèm.'],
 ['Chứng từ giao nhận khi điều chỉnh hóa đơn','Cần tách hồ sơ khai bổ sung.'],
 ['Hóa đơn xuất sai và người nhận chưa xác định','Không có hồ sơ mang tên người nhận.'],
 ['Thay thế hóa đơn và đối chiếu liên kỳ','Tờ khai từng có lần nộp trước.'],
 ['Hủy hóa đơn điện tử chưa giao người nhận','Chưa xác minh tình trạng phát hành.'],
 ['Hóa đơn có sai sót ở nội dung hàng hóa','Rà soát hồ sơ nguồn.']
];
const notices=[
 ['Không có mã mẫu','', 'Chưa đủ căn cứ'],
 ['Mã được biết đặt cách có khoảng trắng','04 / SS-HĐĐT','Thông tư'],
 ['Thông báo của cơ quan không phải mẫu trả lời','01/TB-BSTT-NNT','không phải một mẫu Word'],
 ['Mã gần giống nhưng không tự sửa','01/HDDT-HDTT','Chưa xác minh được']
];
for(const [dossier,body] of invoiceCases)for(const [scenario,notice,check] of notices)
 add('Hóa đơn: phân biệt mã & nghĩa vụ khai','invoice',scenario,'invoice',{dossier,body,notice},{point:check,filing:/tờ khai|khai bổ sung/i.test(body)});

const integrity=[
 ['Tệp nguồn đúng kích thước và chữ ký số đối chiếu','ok',true],
 ['Tệp nguồn đúng nhưng chia thành nhiều đoạn truyền','chunks',true],
 ['Content-Type có phân biệt chữ hoa và tham số','type-params',true],
 ['Content-Type PDF có tham số charset','type-charset',true],
 ['HTTP 403','403',false],
 ['HTTP 404','404',false],
 ['HTTP 429','429',false],
 ['HTTP 500','500',false],
 ['HTTP 503','503',false],
 ['Lỗi kết nối từ fetch','net',false],
 ['Không có body (204)','204',false],
 ['Thiếu Content-Type','no-type',false],
 ['HTML trả về thay PDF','html',false],
 ['JSON trả về thay PDF','json',false],
 ['Tệp hụt 1 byte','short1',false],
 ['Tệp hụt nhiều byte qua nhiều đoạn','short-chunks',false],
 ['Tệp dài thêm byte ở một đoạn','long1',false],
 ['Tệp dài thêm byte ở nhiều đoạn','long-chunks',false],
 ['Kích thước đúng nhưng SHA-256 khác','digest',false],
 ['Máy tính không băm được dữ liệu','bad-digest',false]
];
for(const [kind,dossier] of [['document','Nguồn thể thức Nghị định 30'],['invoice','Nguồn mẫu hóa đơn Thông tư 91']])
 for(const [label,mode,ok] of integrity)
  add('An toàn nguồn biểu mẫu công khai','source',label,ok?'source-ok':'source-blocked',{dossier,kind,mode},label);

const salaryBase={employee:'Nhân sự giả lập Ảnh',position:'Nhân viên kế toán',effective:'2026-12-15',basis:'Biên bản thử nghiệm số 01 & 02',oldSalary:'10000000',newSalary:'11500000',payBasis:'gross',authorityConfirmed:true,reason:'Rà soát nội bộ'};
const roleBase={employee:'Nhân sự giả lập Hiền',position:'Điều phối viên',effective:'2026-12-15',basis:'Biên bản nội bộ thử nghiệm số 06',newPosition:'Tổ trưởng vận hành',term:'indefinite',authorityConfirmed:true,reason:'Kiện toàn nhân sự nội bộ'};
const shared=[
 ['Ngày hiệu lực bằng ngày ban hành',{effective:'2026-12-04'},{},true],
 ['Ngày hiệu lực sau ngày ban hành',{effective:'2027-01-15'},{},true],
 ['Có ghi lý do và căn cứ chứa ký tự XML',{reason:'Nhóm A&B <xác nhận>',basis:'Biên bản <01> & 02'},{},true],
 ['Không điền lý do tùy chọn',{reason:''},{},true],
 ['Không có căn cứ',{basis:''},{},false],
 ['Căn cứ chỉ khoảng trắng',{basis:' \n '},{},false],
 ['Chưa xác nhận thẩm quyền',{authorityConfirmed:false},{},false],
 ['Không khai thẩm quyền',{authorityConfirmed:undefined},{},false],
 ['Không có người được áp dụng',{employee:''},{},false],
 ['Ngày hiệu lực bỏ trống',{effective:''},{},false],
 ['Ngày hiệu lực có định dạng sai',{effective:'12/12/2026'},{},false],
 ['Ngày hiệu lực không tồn tại',{effective:'2027-02-29'},{},false],
 ['Ngày hiệu lực trước ngày ban hành',{effective:'2026-12-03'},{},false],
 ['Ngày ban hành không tồn tại',{},{date:'2026-11-31'},false],
 ['Ngày ban hành bỏ trống',{},{date:''},false],
 ['Không có công ty',{},{company:''},false],
 ['Không có chức danh người ký',{},{signRole:''},false],
 ['Không có tên người ký',{},{representative:''},false],
 ['Không có địa danh',{},{place:''},false],
 ['Không dùng Excel thay quyết định',{},{format:'xlsx'},false],
 ['Không xuất PDF chưa được hỗ trợ',{},{format:'pdf'},false],
 ['Phân biệt định dạng lạ',{},{format:'odt'},false]
];
const salaryScenarios=[
 ['Lương cơ bản tăng hợp lệ',{payBasis:'base'},true],
 ['Tăng đúng 1 đồng',{oldSalary:'8450000',newSalary:'8450001'},true],
 ['Tăng lương với mức nguyên khác',{oldSalary:'15050000',newSalary:'17675000'},true],
 ['Không có loại lương',{payBasis:''},false],
 ['Loại lương thực nhận không được suy sang gross',{payBasis:'net'},false],
 ['Không có chức danh hiện tại',{position:''},false],
 ['Không có lương cũ',{oldSalary:''},false],
 ['Không có lương mới',{newSalary:''},false],
 ['Lương cũ bằng không',{oldSalary:'0'},false],
 ['Lương mới bằng không',{newSalary:'0'},false],
 ['Mức lương giảm, không phải tăng',{newSalary:'9999999'},false],
 ['Hai mức lương bằng nhau',{newSalary:'10000000'},false],
 ['Khai số tiền lương âm',{oldSalary:'-10000000'},false],
 ['Khai số tiền có phần thập phân',{newSalary:'11500000.50'},false],
 ['Khai số tiền theo biểu thức số học',{newSalary:'10000000+1500000'},false],
 ['Khai số tiền có ký hiệu tiền tệ',{newSalary:'11500000 VND'},false],
 ['Khai tiền dạng khoa học',{newSalary:'1.15e7'},false],
 ['Lương mới chỉ có khoảng trắng',{newSalary:'  '},false]
];
const roleScenarios=[
 ['Bổ nhiệm không xác định thời hạn',{term:'indefinite'},true],
 ['Bổ nhiệm có thời hạn đủ thông tin',{term:'fixed',termEnd:'2028-12-15'},true],
 ['Bổ nhiệm lần đầu, không gán chức danh cũ',{position:''},true],
 ['Không khai chức danh bổ nhiệm',{newPosition:''},false],
 ['Chức danh bổ nhiệm toàn khoảng trắng',{newPosition:' \n '},false],
 ['Chức danh không thay đổi',{newPosition:'Điều phối viên'},false],
 ['Không khai loại thời hạn',{term:''},false],
 ['Loại thời hạn không xác định',{term:'unsupported'},false],
 ['Thời hạn cố định không có mốc kết thúc',{term:'fixed'},false],
 ['Ngày kết thúc trước hiệu lực',{term:'fixed',termEnd:'2026-12-14'},false],
 ['Ngày kết thúc không tồn tại',{term:'fixed',termEnd:'2027-06-31'},false],
 ['Ngày kết thúc ghi sai định dạng',{term:'fixed',termEnd:'15/12/2028'},false],
 ['Bổ nhiệm chức danh không dấu cũng không đổi sự kiện',{newPosition:'Phó quản lý Kho'},true],
 ['Thời hạn cố định qua đúng năm nhuận',{term:'fixed',termEnd:'2028-02-29'},true],
 ['Tên chức danh dài nhiều từ vẫn phải giữ nguyên',{newPosition:'Tổ trưởng phụ trách hậu kiểm hồ sơ kế toán và lưu trữ chứng từ'},true],
 ['Lý do khác với căn cứ riêng',{reason:'Thực hiện luân chuyển theo kế hoạch thử nghiệm 12'},true],
 ['Ngày có hiệu lực và kết thúc cùng tháng khác ngày',{effective:'2026-12-06',term:'fixed',termEnd:'2026-12-29'},true],
 ['Người được bổ nhiệm có tên Unicode',{employee:'Nguyễn A (giả lập) – ký hiệu Ắ'},true]
];
for(const [key,title,base,cases] of [
 ['salary-decision','Quyết định tăng lương',salaryBase,salaryScenarios],
 ['appointment-decision','Quyết định bổ nhiệm',roleBase,roleScenarios]
]){
 const group=key==='salary-decision'?'Nhân sự: tăng lương':'Nhân sự: bổ nhiệm';
 for(const [label,hr,outer,ok] of [...shared,...cases.map(([label,hr,ok])=>[label,hr,{},ok])])
  add(group,'hr',label,ok?'hr-draft':'blocked',{dossier:title,signRole:'Giám đốc (giả lập)',hr:{...base,...hr},...outer},key);
}
module.exports=rows;

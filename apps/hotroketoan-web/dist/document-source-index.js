'use strict';
// Public links only. A matched source is not a determination that its form applies.
const DocumentSourceIndex=(()=>{
  const reviewedOn='2026-12-04'; // Asia/Ho_Chi_Minh calendar date
  const gov='https://vanban.chinhphu.vn/?pageid=27160&docid=';
  const hk='https://xaydungchinhsach.chinhphu.vn/bieu-mau-dang-ky-ho-kinh-doanh-11926091009173649.htm';
  const dn='https://xaydungchinhsach.chinhphu.vn/dang-ky-doanh-nghiep-chi-tiet-80-bieu-mau-119260910102204737.htm';
  const bh='https://baohiemxahoi.gov.vn/dich-vu-cong/Pages/default.aspx?ItemId=3';
  const rows=[];
  const add=(id,title,code,url,sourceTitle,type,issuer,effectiveFrom,pattern,applicability,limits,opt={})=>rows.push(Object.freeze({
    id,title,code,url,sourceTitle,type,issuer,effectiveFrom,effectiveUntil:null,reviewedOn,applicability,limits,
    publicAccess:'read-only-public-link',redistribution:'not-asserted',canAutoApply:false,pattern,...opt
  }));
  const reg=(id,title,num,appendix,pattern,extra)=>add(id,title,'Mẫu số '+num+' / Phụ lục '+appendix,appendix==='II'?hk:dn,'VBHN 28/2026/VBHN-TT-BTC; TT 68/2025, sửa đổi bởi TT 121/2026','prescribed','applicant','2026-08-21',pattern,extra,'Đây là số mẫu trong bản sau sửa đổi, không tự suy ra đủ bộ hồ sơ. Đối chiếu NĐ 168/2025, NĐ 296/2026 và thời điểm nộp.',{registration:true});
  reg('house-start','Đề nghị đăng ký hộ kinh doanh',1,'II',/(?:thanh lap|dang ky (?:moi )?|lap)\s*(?:.+?\s)?ho kinh doanh|ho kinh doanh moi/,'Hộ lập mới. Phân biệt cá nhân, các thành viên hộ gia đình và người đi nộp được ủy quyền.');
  reg('house-change','Thay đổi đăng ký hộ kinh doanh',2,'II',/(?:thay doi|doi ten|doi dia chi|cap nhat|bo sung nganh).{0,50}ho kinh doanh/,'Chỉ định danh mẫu; chuyển chủ, thay địa chỉ, sửa thông tin và hồ sơ kèm theo cần kiểm riêng.');
  reg('house-pause','Tạm ngừng hoặc tiếp tục hộ kinh doanh',3,'II',/(?:tam ngung|tiep tuc kinh doanh).{0,60}ho kinh doanh/,'Phân biệt nhánh tạm ngừng/tiếp tục; xác minh thời hạn.');
  reg('house-close','Chấm dứt hộ kinh doanh',4,'II',/cham dut.{0,40}ho kinh doanh/,'Chấm dứt hoạt động của hộ, không phải giải thể công ty.');
  reg('house-reissue','Cấp lại Giấy chứng nhận đăng ký hộ',5,'II',/cap lai.{0,55}ho kinh doanh/,'Cấp lại giấy chứng nhận đăng ký, không phải lập mới.');
  reg('house-withdraw','Dừng thực hiện thủ tục đăng ký hộ',6,'II',/dung thuc hien.{0,55}ho kinh doanh/,'Dừng một hồ sơ đang xử lý; không phải tạm ngừng kinh doanh.');
  reg('company-private','Đăng ký doanh nghiệp tư nhân',1,'I',/(?:thanh lap|dang ky).{0,36}doanh nghiep tu nhan/,'Chọn đúng loại hình; không phải công ty TNHH.');
  reg('company-one','Đăng ký công ty TNHH một thành viên',2,'I',/(?:thanh lap|dang ky|chuyen doi).{0,90}(?:tnhh|trach nhiem huu han).{0,18}(?:mot|1)\s*thanh vien/,'Kiểm chủ sở hữu, quyền đại diện và điều lệ. Chuyển đổi có giấy tờ khác nếu áp dụng.');
  reg('company-many','Đăng ký công ty TNHH hai thành viên trở lên',3,'I',/(?:thanh lap|dang ky|chuyen doi).{0,90}(?:tnhh|trach nhiem huu han).{0,18}(?:hai|2)\s*thanh vien/,'Đối chiếu danh sách thành viên và các hồ sơ kèm theo.');
  reg('company-stock','Đăng ký công ty cổ phần',4,'I',/(?:thanh lap|dang ky).{0,58}cong ty co phan/,'Kiểm danh sách cổ đông thuộc trường hợp áp dụng và các hồ sơ kèm theo.');
  reg('company-partnership','Đăng ký công ty hợp danh',5,'I',/(?:thanh lap|dang ky).{0,58}cong ty hop danh/,'Phân biệt thành viên hợp danh, thành viên góp vốn và thẩm quyền ký.');
  reg('company-rep','Thay đổi người đại diện theo pháp luật',13,'I',/thay doi.{0,32}nguoi dai dien theo phap luat/,'Kiểm đúng công ty và căn cứ thay đổi; khác bổ nhiệm nội bộ.');
  reg('company-owner','Thay đổi chủ sở hữu công ty TNHH một thành viên',15,'I',/thay doi chu so huu.{0,68}(?:tnhh|trach nhiem huu han).{0,18}(?:mot|1)\s*thanh vien/,'Đối chiếu căn cứ chuyển quyền; không phải mẫu thành lập.');
  reg('company-branch','Đăng ký chi nhánh, văn phòng đại diện hoặc lập địa điểm kinh doanh',17,'I',/(?:dang ky|lap|thanh lap).{0,40}(?:chi nhanh|van phong dai dien|dia diem kinh doanh)/,'Kiểm biến thể chi nhánh, văn phòng đại diện hoặc địa điểm kinh doanh.');
  reg('company-branch-change','Thay đổi đăng ký hoạt động đơn vị phụ thuộc',19,'I',/thay doi.{0,45}(?:chi nhanh|van phong dai dien|dia diem kinh doanh)/,'Áp dụng cho thay đổi, không phải đăng ký hoạt động mới.');
  reg('company-pause','Tạm ngừng hoặc tiếp tục hoạt động doanh nghiệp',27,'I',/(?:tam ngung|tiep tuc kinh doanh).{0,60}(?:doanh nghiep|cong ty|chi nhanh|van phong dai dien)/,'Phân biệt thông báo phía doanh nghiệp với giấy xác nhận do cơ quan ban hành.');
  add('register-law','Trình tự đăng ký doanh nghiệp và hộ kinh doanh',null,gov+218986,'Nghị định 296/2026/NĐ-CP sửa đổi Nghị định 168/2025/NĐ-CP','legal','context','2026-07-23',/(?:thanh lap|dang ky|tam ngung|chuyen doi|giai the|thay doi).{0,55}(?:ho kinh doanh|doanh nghiep|cong ty)/,'Nguồn tra điều kiện, chủ thể và thủ tục.','Xem văn bản gốc và sửa đổi; không tự sinh mẫu hay cơ quan tiếp nhận từ tên thủ tục.');
  add('tax-reg','Đăng ký thuế',null,gov+218839,'Thông tư 90/2026/TT-BTC','legal','context','2026-07-01',/dang ky.{0,15}(?:mst|ma so thue|thue)|(?:05\s*[-/]?\s*dk).{0,20}/,'Phân biệt đăng ký trực tiếp, qua cơ quan chi trả, thay đổi và hồ sơ lịch sử.','Chưa xác nhận mẫu chỉ từ số rút gọn; kiểm đúng phụ lục và kênh tiếp nhận.');
  add('tax-file','Kê khai, quyết toán và khai bổ sung thuế','01/KHBS',gov+218974,'Thông tư 89/2026/TT-BTC','legal','context','2026-07-01',/khai bo sung|khbs|quyet toan.{0,12}thue|to khai.{0,16}(?:gtgt|tncn|tndn|thue)/,'Kiểm sắc thuế, đối tượng, kỳ khai, lần nộp và ảnh hưởng chỉ tiêu.','Các mẫu khai bổ sung có quy định chuyển tiếp; không mặc định mẫu mới theo ngày lập hồ sơ. Đối chiếu lộ trình và phiên bản HTKK.',{transition:true});
  const tt91=gov+219006;
  add('invoice-law','Quy định xử lý hóa đơn điện tử',null,tt91,'Thông tư 91/2026/TT-BTC và NĐ 254/2026/NĐ-CP','legal','context','2026-07-01',/(?:hoa don|hddt)(?: dien tu| thay the| dieu chinh| sai| lap sai| xuat sai)?/,'Nhóm nguồn để phân biệt thông báo, xử lý hóa đơn và khai bổ sung.','Không chọn mẫu từ mã không xác minh, không dùng công văn chung để thế chỗ.',{contextBody:true});
  add('invoice-wrong','Thông báo hóa đơn điện tử đã lập sai','04/SS-HĐĐT',tt91,'Thông tư 91/2026/TT-BTC · Phụ lục III','prescribed','applicant','2026-07-01',/(?:lap sai|sai sot|xuat nham|dieu chinh|thay the).{0,45}(?:hoa don|hddt)|(?:hoa don|hddt).{0,35}(?:lap sai|xuat sai|sai sot)/,'Chỉ áp dụng trường hợp và phương thức xử lý được quy định.','Không dùng cho mọi hóa đơn thay thế; kiểm ngày, lý do, loại hóa đơn, thông báo và việc khai bổ sung.');
  add('invoice-authority','Thông báo yêu cầu giải trình, bổ sung thông tin, tài liệu','01/TB-BSTT-NNT',tt91,'Thông tư 91/2026/TT-BTC · Phụ lục IV','prescribed','agency','2026-07-01',/(?:thong bao.{0,45}(?:giai trinh|bo sung).{0,50}(?:hoa don|tu lieu|tai lieu)|giai trinh.{0,45}(?:thong bao|yeu cau).{0,40}hoa don)/,'Thông báo do cơ quan quản lý thuế ban hành.','Không phải mẫu trả lời của người nộp thuế; phải đọc yêu cầu trên thông báo gốc.');
  add('bhx-tk1','Tờ khai tham gia, điều chỉnh thông tin của người tham gia','TK1-TS',bh,'BHXH Việt Nam · dịch vụ đăng ký, điều chỉnh đóng','procedure','applicant',null,/tk1[- ]ts|tham gia.{0,32}bhxh.{0,20}lan dau|dieu chinh.{0,22}thong tin.{0,24}bhxh/,'Kiểm trường hợp người tham gia, không tự yêu cầu mẫu cho mọi lao động.','Đối chiếu tình trạng mã BHXH và hồ sơ hiện hành của thủ tục cụ thể.');
  add('bhx-tk3','Tờ khai đơn vị tham gia, điều chỉnh thông tin','TK3-TS',bh,'BHXH Việt Nam · dịch vụ đăng ký, điều chỉnh đóng','procedure','applicant',null,/tk3[- ]ts|dang ky.{0,30}don vi.{0,25}(?:tham gia|bhxh)|dieu chinh.{0,40}thong tin don vi/,'Biến thể áp dụng với đơn vị, không thay cho tờ khai của người lao động.','Kiểm hướng dẫn của thủ tục và danh sách kèm theo, nếu có.');
  add('bhx-d02','Danh sách lao động tham gia, điều chỉnh đóng','D02-LT',bh,'BHXH Việt Nam · dịch vụ đăng ký, điều chỉnh đóng','procedure','applicant',null,/d02[- ]lt|(?:bao tang|bao giam|dieu chinh muc dong).{0,35}(?:bhxh|bao hiem xa hoi)/,'Kiểm tháng tăng/giảm và biến thể.','Mã gói phần mềm như 600 không tự đồng nghĩa với cùng một danh sách mẫu.');
  add('salary-labor','Căn cứ khi thay đổi tiền lương','Điều 21, 33, 90 BLLĐ',gov+198540,'Bộ luật Lao động 45/2019/QH14','legal','context','2021-01-01',/tang luong|nang luong|dieu chinh (?:muc )?(?:tien )?luong|hop dong lao dong/,'Rà căn cứ nội bộ, thỏa thuận và người có thẩm quyền khi thay đổi nội dung hợp đồng.','Quyết định nội bộ không tự thay thế thỏa thuận sửa đổi hợp đồng; không tự kết luận lương đóng BHXH.');
  add('appointment-authority','Thẩm quyền và hồ sơ bổ nhiệm theo loại hình',null,gov+200447,'Luật Doanh nghiệp 59/2020/QH14 và các sửa đổi','legal','context','2021-01-01',/bo nhiem|mien nhiem|dieu dong nhan su/,'Kiểm chức danh, điều lệ, chủ thể ra quyết định và văn bản nội bộ có thẩm quyền.','Không có mẫu chung phải dùng cho mọi doanh nghiệp; bổ nhiệm nội bộ không đồng nghĩa với thay đổi đăng ký doanh nghiệp.');
  add('clerical','Thể thức công văn và văn bản hành chính','Mẫu 1.5 · Phụ lục III',gov+199378,'Nghị định 30/2020/NĐ-CP','standard','context','2020-03-05',/^(?:cong van|van ban hanh chinh)|the thuc van ban/,'Thể thức văn thư thuộc phạm vi của Nghị định. Doanh nghiệp tư nhân tham khảo khi phù hợp.','Không thay mẫu pháp định chuyên ngành, không được coi là một hồ sơ nộp hợp lệ.',{fallback:true});
  const fold=s=>String(s??'').slice(0,8000).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
  const codeKey=s=>fold(s).replace(/\s/g,'').replace(/[–—]/g,'-');
  function validDate(s){
    if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
    const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
  }
  function statusFor(r,x){
    const applicant=fold(x.applicant);
    const agency=/^(?:agency|authority|co quan|co quan thue|co quan quan ly thue)$/.test(applicant);
    const applicantParty=/^(?:enterprise|company|individual|household|applicant|business|doanh nghiep|cong ty|ca nhan|ho kinh doanh|nguoi nop thue)$/.test(applicant);
    if((r.issuer==='agency'&&applicantParty)||(r.issuer==='applicant'&&agency))return 'issuer-mismatch';
    if(r.type==='standard')return 'reference';
    if(!validDate(x.date))return 'verify-date';
    if(x.date>r.reviewedOn)return 'review-stale';
    if((r.effectiveFrom&&x.date<r.effectiveFrom)||(r.effectiveUntil&&x.date>r.effectiveUntil))return 'outside-date';
    if(r.transition)return 'transition';
    return 'known-reference';
  }
  function match(input={},options={}){
    const x=input??{}, title=fold(x.dossier), body=fold(x.body), exactNotice=codeKey(x.notice);
    if(!title&&!exactNotice)return [];
    const limit=Number.isInteger(options?.limit)?Math.max(0,Math.min(12,options.limit)):4;
    const matches=[];
    for(const row of rows){
      const exact=!!row.code&&!!exactNotice&&codeKey(row.code)===exactNotice;
      const titleHit=row.pattern.test(title);
      // Only explicit topic patterns introspect a description. Never look for short numeric codes in it.
      const contextHit=!!row.contextBody&&row.pattern.test(body)&&/giai trinh|hoa don|thue/.test(title);
      const bodyHit=!row.registration&&!row.fallback&&titleHit&&row.pattern.test(body);
      if(!exact&&!titleHit&&!contextHit)continue;
      const {pattern,registration,fallback,contextBody,...record}=row;
      matches.push({...record,score:(exact?180:0)+(titleHit?(fallback?15:80):0)+((contextHit?32:0)+(bodyHit?8:0)),status:statusFor(row,x)});
    }
    return matches.filter(m=>{
      if(m.id==='house-start'&&matches.some(x=>/^house-(?:change|pause|close|reissue|withdraw)$/.test(x.id)))return false;
      if(m.id==='company-branch'&&matches.some(x=>x.id==='company-branch-change'))return false;
      if(m.id==='clerical'&&matches.some(x=>['prescribed','procedure'].includes(x.type)||['tax-file','tax-reg','register-law','invoice-law'].includes(x.id)))return false;
      return true;
    })
      .sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
  }
  return Object.freeze({reviewedOn,match});
})();
if(typeof module!=='undefined')module.exports=DocumentSourceIndex;

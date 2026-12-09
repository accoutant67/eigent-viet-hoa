'use strict';
const SkillHelp=(()=>{
 const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const words=s=>fold(s).split(' ').filter(w=>w.length>1&&!['toi','lam','the','nao','giup','cho','duoc','cua','mot','voi','can','tren','trong','bao','file','cach','gi','khong','nay','du','theo','muc','ve','da','chua','co','ro','sao','thi','nhu','thu','xuat','nhap'].includes(w));
 const publicExtras=[
 ['mst','Đăng ký MST 05ĐK-TH','/#mst','mst|05dk|05 dk|nibot|ma so thue|bang ke 05|dang ky thue','Chuẩn bị danh sách công nhân, kết quả NIBOT và mẫu Excel 05ĐK-TH trống từ HTKK. Web ghép theo CCCD, tách ngoại lệ, rồi xuất một bản sao .xls đã điền. Chưa nghiệm thu nhập lại trên HTKK Windows.'],
 ['bhxh','Hồ sơ BHXH VNPT','/bhxh','bhxh|bao hiem|vnpt|600|607|608|630|bao tang|bao giam|thai san|thai ky|om dau','Chọn thủ tục 600, 607, 608 hoặc 630a/630b và một mẫu Excel trống đúng loại. Nhập hoặc chọn người lao động, rồi tải Excel theo mẫu. Đã mở đọc 7 tệp giả lập, chưa thử nhập trên VNPT Windows.'],
 ['to-khai','Soát xét 01/GTGT','/vat','gtgt|01 gtgt|excel to xml|doi xml|chuyen xml|vat|soat xet thue','Tải bảng hóa đơn mua vào, bán ra để rà và xuất Excel nội bộ. Web có thể tạo XML soát xét từ Excel của web. XML này không theo schema HTKK và không dùng để nộp.'],
 ['quyet-toan','Rà nguồn quyết toán thuế','/tncn','quyet toan|tncn|tndn|thue thu nhap|05 qtt|03 tndn|tndn 03 tndn|tncn 05 qtt','Rà nguồn TNCN (/tncn) hoặc cầu nối số liệu TNDN (/tndn). Chưa xuất tờ khai quyết toán pháp định, không dùng kết quả như tờ khai nộp thuế.'],
 ['van-ban','Soạn văn bản','/document','van ban|giai trinh|cong van|tang luong|bo nhiem|mau word|pdf|docx|luong moi|soan','Nhập loại văn bản, thông tin công ty, người nhận, ngày và nội dung. Công văn chung có Word và in/lưu PDF; Word mẫu có ô đánh dấu, PDF/ảnh cần đối chiếu bản chép. Quyết định tăng lương/bổ nhiệm cần dữ liệu và căn cứ do bạn cung cấp; biểu mẫu bắt buộc không thay bằng công văn chung.'],
 ['bieu-mau','Thư viện HTKK','/htkk','htkk|bieu mau|thu vien|to khai trang|mau trang|phien ban|mau trong|dong bo mau','Mở thư viện HTKK để kiểm danh mục, đối chiếu biểu mẫu và rà thư mục đã cấp quyền. Không tự đồng bộ thư mục sau khi đóng web. Khả năng nhập file phải được kiểm riêng trên đúng phiên bản HTKK.'],
 ['hoa-don','Kiểm tra hóa đơn','/invoice','kiem tra hoa don|ra soat hoa don|hoa don trung|hoa don sai tong|hoa don xml','Web rà lỗi dữ liệu hóa đơn ở định dạng hỗ trợ và xuất Excel soát xét. Đây là kiểm tra kỹ thuật, không phải xác nhận tình trạng pháp lý hóa đơn.'],
 ['gop-excel','Gộp báo cáo Excel nhiều nguồn','/merge','gop excel|merge excel|gop bang|gop bao cao','Gộp Excel .xlsx cùng cấu trúc cột, giữ ngoại lệ và đối chiếu tổng trong file XLSX. Web gộp giá trị, không tính lại công thức chưa được chốt.'],
 ['ngan-hang','Đối chiếu sao kê ngân hàng','/bank','doi chieu sao ke|sao ke ngan hang|ghep giao dich|khop sao ke','Đối chiếu các giao dịch với chứng từ theo khóa đã khai báo. Không tự ghép giao dịch mơ hồ chỉ vì trùng số tiền hoặc tên.'],
 ['hach-toan','Kiểm nhật ký kế toán','/journal','kiem nhat ky|kiem dinh khoan|kiem so cai|nhat ky chung','Rà nhất quán giữa chứng từ và dòng hạch toán trong phạm vi trang Kiểm nhật ký. Không tự hạch toán khi thiếu nghiệp vụ gốc.'],
 ['phap-luat','Tra luật công khai','/tra-luat','tra luat|phap luat|van ban phap luat|hieu luc|cong luat viet|thong tu|nghi dinh','Tìm theo tên hoặc số hiệu văn bản. Chỉ khi bấm nút tìm, từ khóa mới sang Cổng Luật Việt. Khi áp dụng cho hồ sơ, đối chiếu bản gốc và hiệu lực tại nguồn cơ quan nhà nước.'],
 ['ho-so-da-luu','Hồ sơ đã lưu','/','luu ho so|luu phien|ban nhap|mat du lieu|doi may|du lieu cua toi|bao mat|luu lai|khoa mo','Bấm Hồ sơ đã lưu để chọn hồ sơ hoặc lưu bản nháp có mã hóa trên trình duyệt. Không tự đồng bộ sang máy khác; khung chat không đọc hồ sơ, tệp tải lên hay phiên đã lưu.'],
 ['tien-do','Tiến độ 38 nghiệp vụ','/progress','38 muc|38 nghiep vu|tien do|chuc nang nao|lam duoc nhung gi|kiem thu toan web','Bảng tiến độ cho biết từng chức năng đã xử lý được hay mới có giao diện, định dạng đầu ra và giới hạn. Không phải 38 mục đều đã nghiệm thu.']
 ];
 const publicPaths=new Set(['/', '/#mst','/progress','/vat','/htkk','/bhxh','/document','/tncn','/tndn','/bank','/merge','/invoice','/journal','/tra-luat']);
 const intents=Object.freeze({how:'Hướng dẫn thao tác và đầu vào',output:'Định dạng đầu ra',verify:'Bằng chứng kiểm thử và hạn chế',overview:'Tóm tắt chức năng'});
 function build(records){
  const extra=new Map(publicExtras.map(a=>[a[0],a]));
  const data=records.map(r=>{
   const e=extra.get(r.id);
   return {id:r.id,title:e?.[1]??r.title,route:e?.[2]??(publicPaths.has(r.route)?r.route:'/progress'),aliases:e?.[3]??'',status:r.status,detail:e?.[4]??'',processing:r.processing,output:r.output,test:r.test,blocker:r.blocker};
  });
  for(const [id,title,route,aliases,detail] of publicExtras)if(!data.some(r=>r.id===id))data.push({id,title,route,aliases,status:'Đã có trên web',detail});
  return data;
 }
 function identifyIntent(q){
  const s=fold(q);
  if(/\b(kiem thu|test|dung chuan|chuan chua|chuan khong|nhap duoc|nhap lai|nghiem thu|nop duoc|su dung duoc)\b/.test(s))return 'verify';
  if(/\b(xuat|dau ra|tai ve|dinh dang)\b/.test(s))return 'output';
  if(/\b(cach|thao tac|can|huong dan|bat dau|chuan bi|dau vao)\b/.test(s))return 'how';
  return 'overview';
 }
 function privacyFlag(q){
  return /@|(?:\d[ .-]*){9}/u.test(String(q).normalize('NFKC'));
 }
 function lookup(data,q,previous){
  const s=fold(q), set=new Set(words(s));
  if(!s||privacyFlag(q))return [];
  const result=data.map(x=>{
   const phrases=[fold(x.title),...x.aliases.split('|').map(fold)].filter(Boolean);
   const hit=Math.max(0,...phrases.map(p=>(' '+s+' ').includes(' '+p+' ')?6+Math.min(p.length,35)/5:0));
   const title=new Set(words(x.title+' '+x.aliases));
   const overlap=[...set].filter(w=>title.has(w)).length;
   return {x,score:hit+overlap*1.4};
  }).filter(r=>r.score>=3.6).sort((a,b)=>b.score-a.score);
  if(!result.length&&previous&&/^(?:(?:the |vay |con )?(?:co |da )?(?:xuat|dau ra|nhap duoc|kiem thu|can may|tai ve|file nao|can file|da dung|con hieu luc)|the |vay |con )/.test(s)&&set.size<=4){
   const old=data.find(x=>x.id===previous);if(old)return [old];
  }
  return result.filter(r=>r.score>=result[0].score*.79).slice(0,3).map(r=>r.x);
 }
 function answer(row,intent){
  const how=row.detail||row.processing, out=row.output&&row.output!=='Chưa'?row.output:'';
  let main=how||'Xem trạng thái và hướng dẫn của mục này trên trang tiến độ.';
  if(intent==='output'&&out)main=main+' Đầu ra ghi nhận: '+out.replace(/\.$/,'')+'.';
  if(intent==='verify'&&row.test)main+=' Kiểm thử: '+row.test.replace(/\.$/,'')+'.';
  if(row.blocker&&!row.detail)main+=' Giới hạn: '+row.blocker.replace(/\.$/,'')+'.';
  return main;
 }
 const lawKeys={
  mst:'dang-ky-thue', bhxh:'bhxh', 'to-khai':'gtgt', 'quyet-toan':'tncn', 'hoa-don':'hoa-don',
  'doc-xml':'hoa-don','rui-ro-hd':'hoa-don','van-ban':'van-ban', 'bieu-mau':'khai-thue',
  'nha-thau':'khai-thue','lich-thue':'khai-thue','hop-dong':'lao-dong','luong':'lao-dong',
  'ho-kinh-doanh':'ho-kinh-doanh','doanh-nghiep':'doanh-nghiep'
 };
 function lawRoute(q,row){
  const s=fold(q);
  if(privacyFlag(q)||!(/\b(tra luat|phap luat|can cu|thong tu|nghi dinh|hieu luc|quy dinh|ap dung|dieu khoan|luat nao|mau chuan|mau nao|bat buoc)\b/.test(s)||row?.id==='phap-luat'))return '';
  const key=row?.id==='quyet-toan'&&/\b(tndn|03 tndn)\b/.test(s)?'tndn':lawKeys[row?.id];
  return '/tra-luat'+(key?'#'+key:'');
 }
 return {fold,build,lookup,identifyIntent,privacyFlag,answer,intents,lawRoute};
})();
if(typeof module!=='undefined')module.exports=SkillHelp;

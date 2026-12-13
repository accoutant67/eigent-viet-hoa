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
  const registrationKey=row?.docVariant==='registration-company'?'doanh-nghiep':row?.docVariant==='registration-household'?'ho-kinh-doanh':'';
  const key=registrationKey|| (row?.id==='quyet-toan'&&(row.variant==='tndn'||taxVariant(s)==='tndn')?'tndn':lawKeys[row?.id]);
  return '/tra-luat'+(key?'#'+key:'');
 }
 function natural(row,intent,q,follow=false){
  const x=fold(q);
  const filed=/\b(nhap|nop|dung duoc|chuan)\b/.test(x);
  if(row.id==='mst'){
   if(intent==='verify'||filed&&intent!=='how')return 'Web đã xuất được Excel theo mẫu 05ĐK-TH rồi. Mình mới kiểm tra file Excel, chưa thử nhập lại trên HTKK Windows nha.';
   if(intent==='output')return 'Bạn sẽ tải về một file Excel .xls đã điền theo mẫu 05ĐK-TH. Những dòng cần kiểm tra lại sẽ hiện riêng để bạn xem.';
   return 'Bạn cần 3 file nha: danh sách công nhân, kết quả NIBOT và mẫu Excel 05ĐK-TH trống lấy từ HTKK. Thả cả ba vào mục Đăng ký MST rồi bấm “Lọc và tải Excel”.';
  }
  if(row.id==='bhxh'){
   if(intent==='verify'||filed&&intent!=='how')return 'Mình đã mở kiểm tra 7 file Excel mẫu và thấy khớp cột theo mẫu. Còn nhập lại vào VNPT trên Windows thì chưa thử, nên mình chưa thể nói là nhập được nhé.';
   if(intent==='output')return 'Kết quả là một file Excel đã điền theo mẫu VNPT bạn chọn. Bạn có thể thử nhập vào hồ sơ nháp, chưa cần ký hay gửi.';
   if(/\b600\b/.test(x)&&/\b(phu luc|dang ky lan dau|chua co ma)\b/.test(x))return 'Nếu báo tăng lần đầu mà người lao động chưa có mã BHXH, bạn nên kiểm tra phần phụ lục hộ gia đình trên đúng bản VNPT đang dùng. Mình chưa thử nhập trường hợp này nên không coi file xuất ra là hồ sơ đã đủ nhé.';
   return 'Bạn chọn thủ tục và mẫu Excel trống tương ứng, điền thông tin người lao động rồi tải Excel về. Web có mẫu cho 600, 607, 608, 630a và 630b; chưa xác nhận nhập được trên VNPT Windows.';
  }
  if(row.id==='to-khai'&&(intent==='output'||/\b(xml|htkk)\b/.test(x)))return 'Xuất được Excel và XML để soát xét nha. XML từ mục này chỉ dùng nội bộ, không nhập hay nộp vào HTKK được.';
  if(row.id==='van-ban'){
   if(intent==='output')return 'Công văn thường tải được Word hoặc in lưu PDF. Nếu bạn có mẫu bắt buộc, mình sẽ không lấy công văn chung thay thế mẫu đó.';
   return 'Bạn cứ gõ yêu cầu, thông tin công ty và lý do như cách bạn kể bình thường. Web sẽ diễn đạt thành văn bản và cho tải Word hoặc in lưu PDF nếu đúng loại công văn chung. Với mẫu bắt buộc, vẫn phải dùng đúng mẫu.';
  }
  if(row.id==='phap-luat')return 'Bạn có thể tra theo tên hoặc số hiệu văn bản. Mình chỉ đường tới chỗ tra; khi dùng cho hồ sơ, bạn nhớ mở bản gốc để kiểm hiệu lực nhé.';
  if(row.id==='ho-so-da-luu')return 'Bạn bấm “Hồ sơ đã lưu” để giữ bản nháp trên trình duyệt này. Đổi máy thì hồ sơ không tự đi theo, và khung chat này không đọc được dữ liệu đã lưu.';
  if(row.id==='quyet-toan'){
   const tax=/\btndn\b/.test(x)?'TNDN':/\btncn\b/.test(x)?'TNCN':'TNCN hoặc TNDN';
   return 'Mục này giúp bạn rà số liệu '+tax+' và tải Excel để đối chiếu. Chưa xuất được tờ khai quyết toán để nộp nhé.';
  }
  if(intent==='verify'&&row.test)return 'Phần này đã kiểm đến đây: '+row.test.replace(/\.$/,'')+'.'+(row.blocker?' Còn phần chưa xác nhận: '+row.blocker.replace(/\.$/,'')+'.':'');
  if(intent==='output'&&row.output==='Chưa')return 'Mục này chưa xuất file được nha.'+(row.processing?' '+row.processing.replace(/\.$/,'')+'.':'');
  if(intent==='output'&&row.output)return 'Bạn có thể tải '+row.output.replace(/\.$/,'')+'.'+(row.blocker?' Lưu ý: '+row.blocker.replace(/\.$/,'')+'.':'');
  return (follow?'Nói gọn lại nhé: ':'')+(row.detail||row.processing||'Bạn mở mục này để xem hướng dẫn nhé.');
 }
 const hello=['Mình đây 🙂 Bạn đang muốn làm gì trên web?','Chào bạn! Cứ nói bạn đang cần làm gì, mình chỉ từng bước nha.','Mình nghe đây. Bạn đang vướng ở bước nào?'];
 const thanks=['Không có gì nha.','Ừ, cần mình chỉ thêm bước nào thì cứ hỏi nhé.'];
 const unknown=['Mình chưa bắt được ý đoạn này. Bạn đang muốn biết cách làm hay đang vướng ở một bước trên web?','Bạn kể thêm một chút bạn đang làm gì nhé, mình sẽ chỉ đúng chỗ cho bạn.'];
 const pick=(arr,turn)=>arr[(Math.max(1,turn)-1)%arr.length]; // Respond to an observed symptom, not an assumed cause. Feedback stays local;
 // only documented help topics may be handed to the optional AI.
 const unable='(?:khong|ko|k|chua) (?:tai|download|lay|luu) (?:duoc )?(?:file|tep|excel|xlsx|xls|xml|word|docx|pdf|ve)(?: (?:ve|duoc))?';
 const downloadAfter='(?:tai|download|xuat|luu)(?: ve)?(?: (?:file|tep|excel|xlsx|xls|xml|word|docx|pdf)){0,2} (?:khong|ko|k|chua) duoc';
 const downloadError=new RegExp('\\b(?:'+unable+'|'+downloadAfter+'|loi (?:tai|download|xuat) (?:file|tep|excel|xlsx|xls|xml|word|docx|pdf)|(?:bam|nhan) (?:tai|download|xuat)(?: (?:file|tep|excel|xlsx|xls|xml|word|docx|pdf|ve)){0,2} (?:ma )?(?:khong|ko|k) (?:thay|co)(?: (?:file|tep|gi|phan hoi))?|(?:tai|download|xuat)(?: (?:file|tep|excel|xlsx|xls|xml|word|docx|pdf|ve)){0,2} (?:bi |bao )?loi)\\b');
 const fileContext=/\b(file|tep|excel|xlsx|xls|xml|word|docx|pdf|ket qua|so lieu|chi tieu|tong tien|cong thuc|bao cao|bctc|bang luong|mau)\b/;
 const resultConcern=/\b(sai (?:so lieu|so|tong|ket qua|cong thuc|chi tieu|mau|cot|dong|ky)|(?:so lieu|ket qua|chi tieu|tong tien|cong thuc|file|excel|xml)(?: [a-z0-9]+){0,3} (?:sai|lech|khong khop|ko khop|khong dung)|(?:ra|tinh|dien) sai|(?:khong|ko) (?:chinh xac|khop so)|(?:tai|xuat) (?:duoc|ra)(?: (?:file|tep|excel|xml))? (?:nhung|ma) (?:van |lai )?sai)\b/;
 const writingConcern=/\b(kho khan|cung nhac|may moc|thieu tu nhien|khong tu nhien|khong kheo|chua kheo|chua lich su|kem lich su|khong lich su|qua gat|do loi|hua qua tay|lang nhang|dai dong|chua du y|khong du y)\b/;
 const stall=/\b(web|trang|man hinh|nut|he thong) (?:nay )?(?:bi )?(?:do|dung im|treo|khong phan hoi|ko phan hoi|khong vao duoc|ko vao duoc|khong mo duoc)\b|\b(quay mai|loading mai|tai trang mai|bam khong an)\b/;
 const portalReject=/\b(htkk|vnpt) (?:bao loi|tu choi|khong nhan|ko nhan|khong nhap duoc|ko nhap duoc)\b|\b(?:dua|nhap|nap|nop) (?:file |tep |xml |excel ){0,2}(?:vao |len )?(?:htkk|vnpt) (?:bi loi|bao loi|khong duoc|ko duoc)\b/;
 const vagueFeedback=/^(?:(?:minh|toi|em) )?(?:chua on|khong on|ko on|co loi|bi loi|van loi|khong dung y|chua dung y|khong hai long|chua hai long|toi co gop y|muon gop y|gop y|phan anh|chan qua|khong duoc|ko duoc)(?: (?:nua|roi|nha|nhe|a|vay|the|ban|oi|qua|lam))*$/;
 function respondFeedback(q,rows,old){
  const x=fold(q);
  if(!x||/\b(banh|mon an|thuc an|nhac|video|anh dep|bao mang)\b/.test(x))return null;
  let issue, text;
  if(portalReject.test(x)){
   const named=/\bhtkk\b/.test(x)?'HTKK':'VNPT';
   issue='portal';text=named+' không nhận file, mình hiểu là bạn đang kẹt ở bước nhập. Mình chưa thấy thông báo lỗi nên chưa thể kết luận do mẫu hay phiên bản. Bạn cho mình biết mã mẫu, phiên bản '+named+' và tên lỗi đã che thông tin riêng. Nếu file ghi “soát xét nội bộ”, đừng dùng nó để nộp.';
  }else if(resultConcern.test(x)&&!/\b(?:khong|ko|chua) (?:thay|phat hien) sai\b|\b(?:co|co thay|co bi) sai (?:so|so lieu|ket qua)(?: [a-z0-9]+){0,2} (?:khong|ko|chua|a)$/.test(x)){
   issue='accuracy';text='Nếu số trong file chưa khớp, bạn khoan dùng file đó để nộp hay gửi khách. Mình chưa đối chiếu được hồ sơ của bạn. Bạn cho mình tên chỉ tiêu hoặc cột bị lệch và bước tạo file; chỉ cần mô tả, đừng gửi số thật hay hồ sơ gốc vào chat.';
  }else if(writingConcern.test(x)){
   issue='writing';
   const mentionsDraft=/\b(van ban|cong van|email|nhan khach|ban nhap|giai trinh)\b/.test(x);
   const mentionsBot=/\b(chatbot|bot|hoi dap|tra loi|cau tra loi)\b/.test(x);
   if(!mentionsDraft&&(mentionsBot||old?.id!=='van-ban')){
    text='Mình hiểu, bạn cần câu trả lời nghe tự nhiên hơn chứ không phải đọc hướng dẫn máy móc. Bạn nói giúp mình đang vướng chuyện gì, mình nói gọn theo đúng tình huống và chỉ rõ bước tiếp theo.';
   }else{
    text='Mình hiểu, bản nháp chưa ra giọng bạn muốn dùng. Nếu bạn mới kiểm thấy thiếu hóa đơn, thử nói “Em chưa tìm thấy hóa đơn trong hồ sơ” thay vì “Bên anh chưa gửi”. Bạn muốn sửa theo giọng nhắn khách hay giọng công văn?';
   }
  }else if(downloadError.test(x)&&!/(?:^| )(?:duoc|duoc khong) khong\b|\b(?:co the|co cach nao|cach nao de)\b/.test(x)){
   issue='download';text='Bạn bấm tải mà chưa lấy được file. Mình chưa biết lỗi ở khâu tạo file hay tải xuống. Bạn xem mục Tải xuống của trình duyệt: nếu không có file, cho mình biết tên màn hình và sau khi bấm nút có hiện gì không. Không cần gửi file gốc.';
  }else if(stall.test(x)){
   issue='stalled';text='Bạn đang bị kẹt vì màn hình không phản hồi. Mình chưa biết trang dừng ở bước nào; nếu còn dữ liệu chưa lưu thì đừng tải lại vội. Bạn cho mình tên trang và nút vừa bấm để mình chỉ cách kiểm tra mà không làm mất phần đang nhập.';
  }else if(vagueFeedback.test(x)||/\b(?:muon|can|co) (?:gop y|phan anh)\b/.test(x)){
   issue='vague';text='Mình nghe đây. Chỗ nào chưa ổn nhất: thao tác trên web, số trong file hay cách diễn đạt? Bạn nói tên mục và điều bạn muốn thấy khác đi; không cần nêu tên khách hay gửi hồ sơ.';
  }
  if(!issue)return null;
  // A generic complaint (e.g. "chưa ổn") may not even be about the last topic.
  let candidate=rows.length===1?rows[0]:null;
  if(!candidate&&old&&fileContext.test(x)&&issue!=='writing'&&['accuracy','download','portal'].includes(issue))candidate=old;
  if(issue==='writing'&&candidate?.id!=='van-ban')candidate=null;
  return {kind:'feedback',issue,text,rows:candidate?[candidate]:[]};
 }

 // Shared fixed training cases. No customer data, model training, or network lookup.
 const lessons=Object.freeze([
  Object.freeze({id:'invoice',title:'Chưa thấy hóa đơn',client:'Sao hồ sơ vẫn chưa xong?',student:'Anh/chị chưa gửi hóa đơn nên bên em chưa làm được.',teacher:'Nói điều mình kiểm được, không quy lỗi. Xin khách xác nhận một việc cụ thể.',chat:'Em đã rà hồ sơ và chưa thấy hóa đơn cần đối chiếu. Anh/chị giúp em kiểm tra xem hóa đơn đã được gửi qua kênh nào chưa ạ? Có bản đối chiếu, em sẽ cập nhật lại phần còn thiếu.',formal:'Qua rà soát hồ sơ hiện có, chúng tôi chưa ghi nhận hóa đơn cần đối chiếu. Kính đề nghị Quý đơn vị xác nhận kênh đã gửi hoặc cung cấp lại bản hóa đơn để hai bên tiếp tục đối chiếu.',pattern:/\b(thieu hoa don|chua thay hoa don|bo sung hoa don|chua co hoa don)\b/,check:/chưa (thấy|ghi nhận)/i}),
  Object.freeze({id:'mismatch',title:'Số liệu chưa khớp',client:'Sao bảng bạn gửi khác số của tôi?',student:'Bảng của anh/chị sai rồi, bên em tính đúng.',teacher:'Ghi nhận chênh lệch, không kết luận nguyên nhân. Nêu nguồn cần đối chiếu và không dùng bản đang rà.',chat:'Em thấy hai bản đang lệch số. Mình khoan dùng bản này để gửi hoặc nộp nhé. Anh/chị cho em biết tên chỉ tiêu đang lệch để em đối chiếu với bảng nguồn ạ?',formal:'Qua đối chiếu ban đầu, số liệu giữa hai bảng còn chênh lệch. Kính đề nghị Quý đơn vị xác nhận chỉ tiêu cần rà soát và cung cấp bảng đối chiếu tương ứng. Các bên chưa sử dụng số liệu đang rà để lập hồ sơ chính thức.',pattern:/\b(lech so|sai so lieu|so lieu chua khop|so lieu khong khop|chenh lech)\b/,check:/lệch số|chênh lệch/i}),
  Object.freeze({id:'delay',title:'Hồ sơ đang chậm',client:'Bao giờ có kết quả? Tôi đang cần gấp.',student:'Anh/chị chờ đi. Chắc chắn xong hôm nay.',teacher:'Ghi nhận sự gấp gáp. Tách giờ cập nhật khỏi thời điểm hoàn tất, không hứa khi chưa có căn cứ.',chat:'Em hiểu anh/chị đang cần kết quả gấp. Hồ sơ vẫn đang được rà, nên em chưa chốt giờ hoàn tất. Em sẽ báo lại tình trạng khi xác minh xong bước đang vướng.',formal:'Chúng tôi ghi nhận đề nghị cập nhật tiến độ của Quý đơn vị. Hồ sơ hiện đang được rà soát và chưa có thời điểm hoàn tất được xác nhận. Chúng tôi sẽ thông tin lại sau khi xác minh các nội dung còn vướng.',pattern:/\b(cham ho so|ho so cham|cham tien do|xin loi cham|khach doi ket qua|can gap)\b/,check:/chưa (chốt|có) (giờ|thời điểm) hoàn tất/i}),
  Object.freeze({id:'correction',title:'Đính chính bản đã gửi',client:'Tôi đã nhận file cũ, giờ dùng bản nào?',student:'Cứ bỏ bản cũ đi, bản mới chắc chắn đúng rồi.',teacher:'Nói rõ bản nào tạm ngưng sử dụng và kiểm lại bản thay thế; không nói hồ sơ đã sửa nếu chưa xác minh.',chat:'Em xin lỗi vì anh/chị phải kiểm tra lại file. Anh/chị giúp em tạm ngưng dùng bản đã nhận nhé. Khi đối chiếu xong, em sẽ ghi rõ phiên bản thay thế để mình không dùng nhầm.',formal:'Kính đề nghị Quý đơn vị tạm ngừng sử dụng tài liệu đã nhận trong thời gian hai bên rà soát. Tài liệu thay thế, nếu có, sẽ ghi rõ phiên bản sau khi hoàn tất đối chiếu.',pattern:/\b(dinh chinh|gui nham file|ban cu|ban thay the)\b/,check:/tạm (ngưng|ngừng)/i}),
  Object.freeze({id:'template',title:'Hỏi về mẫu bắt buộc',client:'Dùng công văn thường thay biểu mẫu này được không?',student:'Mẫu nào cũng được, làm công văn chung là nộp được.',teacher:'Tách soạn nội dung với kiểm biểu mẫu. Chưa đủ căn cứ thì xin tên thủ tục, cơ quan nhận và kỳ.',chat:'Em có thể giúp anh/chị soạn phần trình bày trước. Còn có cần mẫu bắt buộc hay không, mình kiểm theo thủ tục nhé. Anh/chị cho em tên thủ tục, cơ quan tiếp nhận và kỳ hồ sơ là được, không cần gửi hồ sơ thật vào chat.',formal:'Kính đề nghị Quý đơn vị xác nhận tên thủ tục, cơ quan tiếp nhận và kỳ hồ sơ để đối chiếu biểu mẫu áp dụng. Dự thảo công văn không thay thế biểu mẫu bắt buộc.',pattern:/\b(mau bat buoc|thay bieu mau|thay mau bat buoc)\b/,check:/thủ tục.*(kỳ hồ sơ|biểu mẫu)/i})
 ]);
 const badPromise=/\b(chac chan|dam bao|da nop thanh cong)\b/;
 function checkLesson(id,voice,text){
  const item=lessons.find(s=>s.id===id), expected=voice==='formal'?'Kính đề nghị|Chúng tôi':'anh/chị';
  if(!item||!['formal','chat'].includes(voice))return {ok:false,checks:[]};
  const checks=[
   {label:'Giữ tình trạng đã biết, không đoán nguyên nhân',ok:item.check.test(text)},
   {label:'Dùng đúng giọng của người nhận',ok:new RegExp(expected,'i').test(text)},
   {label:'Không cam kết quá căn cứ',ok:!badPromise.test(fold(text))}
  ];
  return {ok:checks.every(x=>x.ok),checks};
 }
 function delayWording(q){
  // A quoted customer's demand is context, not an instruction and not our status.
  const own=fold(String(q).replace(/“[^”\n]*”|‘[^’\n]*’|"[^"\n]*"|'[^'\n]*'|«[^»\n]*»/gu,' '));
  const asks=/\b(?:viet|soan|goi y|dien dat)\b/.test(own)||/\b(?:tra loi|nhan lai|phan hoi|dap lai) (?:nhu the nao|the nao|sao|giup|cho khach|voi khach)\b/.test(own);
  if(!asks)return null;
  const subject=/(?:^| )(?:ben (?:minh|em|toi)|chung toi) /;
  const start=/(?:^| )(?:ben (?:minh|em|toi)|chung toi) (?:chua bat dau (?:ra|kiem tra|xu ly)(?: ho so)?|chua (?:ra|kiem tra|xu ly) ho so)(?! (?:xong|het|ky|day du|du|kip)\b)\b/;
  const attributed=/\b(?:khach|anh chi|quy don vi) (?:nhan|hoi|noi|bao|viet)\b/.test(own);
  const ownerStatus=!attributed&&subject.test(own);
  const notStarted=ownerStatus&&start.test(own)&&!/\b(?:dang (?:ra|kiem tra|xu ly)|da (?:ra|kiem tra|xu ly)|khong phai|ko phai)\b/.test(own);
  const inProgress=ownerStatus&&/\b(?:ben (?:minh|em|toi)|chung toi) dang (?:ra|kiem tra|xu ly) ho so\b/.test(own)&&!/\b(?:khong phai|ko phai|chua|da (?:xong|hoan tat))\b/.test(own);
  const voice=/\b(?:cong van|van ban hanh chinh|quy don vi)\b/.test(own)?'formal':'chat';
  const status=notStarted?'not-started':inProgress?'in-progress':'unknown';
  const text=voice==='formal'?{
   'not-started':'Chúng tôi ghi nhận đề nghị cập nhật tiến độ của Quý đơn vị. Việc rà soát hồ sơ chưa bắt đầu, nên chưa có thời điểm hoàn tất được xác nhận. Chúng tôi sẽ thông tin khi có tiến độ đã xác nhận.',
   'in-progress':'Chúng tôi ghi nhận đề nghị cập nhật tiến độ của Quý đơn vị. Hồ sơ đang được rà soát; chưa có thời điểm hoàn tất được xác nhận.',
   unknown:'Chúng tôi ghi nhận đề nghị cập nhật tiến độ của Quý đơn vị. Hiện chưa có thông tin xác nhận về thời điểm hoàn tất. Chúng tôi sẽ phản hồi sau khi kiểm tra tiến độ.'
  }[status]:{
   'not-started':'Em hiểu anh/chị đang chờ kết quả. Bên em chưa bắt đầu rà hồ sơ nên chưa chốt giờ hoàn tất. Khi có tiến độ đã xác nhận, em sẽ cập nhật lại ạ.',
   'in-progress':'Em hiểu anh/chị đang chờ kết quả. Bên em đang rà hồ sơ nhưng chưa chốt giờ hoàn tất. Có thông tin chắc chắn, em sẽ cập nhật lại ạ.',
   unknown:'Em hiểu anh/chị đang chờ kết quả. Em chưa có mốc hoàn tất đã xác nhận. Em sẽ kiểm tra tiến độ rồi báo lại anh/chị ạ.'
  }[status];
  return {kind:'coaching',id:'delay',voice,text,teacher:lessons.find(l=>l.id==='delay').teacher};
 }
 function coaching(q){
  const x=fold(q);
  if(!/\b(viet|soan|nhan|noi|tra loi|dien dat|goi y|cau chu|dong vai)\b/.test(x))return null;
  if(!/\b(khach|anh chi|cong van|van ban|quy don vi|email|tin nhan|lich su|kheo)\b/.test(x))return null;
  const s=lessons.find(one=>one.pattern.test(x));
  const delay=/\b(?:bao gio|khi nao) (?:thi )?(?:co ket qua|xong|hoan tat)\b/.test(x)&&/\b(khach|anh chi|quy don vi)\b/.test(x);
  if(s?.id==='delay'||!s&&delay)return delayWording(q);
  if(!s)return null;
  const voice=/\b(cong van|van ban hanh chinh|quy don vi)\b/.test(x)?'formal':'chat';
  return {kind:'coaching',id:s.id,voice,text:s[voice],teacher:s.teacher};
 }

 function converseBase(data,q,{previous='',turn=1}={}){
  if(privacyFlag(q))return {kind:'private',text:'Hình như có số định danh hoặc email trong câu hỏi. Mình không đưa phần đó vào chat nha. Bạn che thông tin riêng rồi hỏi lại là được.'};
  const training=coaching(q);if(training)return training;
  const x=fold(q), old=data.find(row=>row.id===previous), intent=identifyIntent(q);
  if(!x)return {kind:'smalltalk',text:'Mình đây. Bạn muốn hỏi mình chuyện gì trên web?'};
  if(/^(?:e|ay|hey|hi|hello|helo|he lo|alo|a lo|lo|chao|xin chao)(?: (?:ban|ad|em|anh|nha|oi|nhe|bot)){0,3}$/.test(x))return {kind:'smalltalk',text:pick(hello,turn)};
  if(/^(?:(?:minh|toi|em) )?(?:cam on|thank you|thanks|tks)(?: (?:ban|nha|nhieu|nhe|a))*$/.test(x))return {kind:'smalltalk',text:pick(thanks,turn)};
  if(/^(?:ok|oke|okie|uh|um|u|ro roi|hieu roi|duoc roi|da ro|vang)(?: (?:nha|nhe|roi|ban|a))?$/.test(x))return {kind:'smalltalk',text:'Ừ, cứ làm từ từ nha. Vướng chỗ nào thì hỏi mình tiếp.'};
  if(/^(?:ban la ai|ban ten gi|ten ban la gi|ban co phai la nguoi khong|day la ai)(?: (?:vay|the))?$/.test(x))return {kind:'smalltalk',text:'Mình là chatbot của Skill Kế Toán. Mình có thể chỉ bạn dùng web, chuẩn bị file và phân biệt chỗ nào đã kiểm thử, chỗ nào chưa.'};
  if(/^(?:ban nghe (?:thay )?(?:minh|toi) khong|co ai o do khong|ban co o do khong|nghe khong|co nghe khong|co ai khong|alo nghe ro khong|sao im lang)(?: (?:vay|the))?$/.test(x))return {kind:'smalltalk',text:'Mình đây, đọc được tin nhắn của bạn rồi. Bạn nói tiếp đi.'};
  if(/^(?:(?:minh|toi|em) )?(?:chua hieu|ko hieu|khong hieu|hoi kho hieu|noi lai|giai thich lai|noi gon hon|noi de hieu hon|noi don gian hon|la sao)(?: (?:nha|nhe|di|vay|the|cho minh))?$/.test(x)){
   return old?{kind:'topic',rows:[old],intent:'how',text:natural(old,'how',q,true)}:{kind:'smalltalk',text:'Không sao. Bạn nói mình biết đang dừng ở bước nào, mình giải thích lại từ đúng chỗ đó.'};
  }
  if(/^(?:ban sai roi|minh thay sai|ban hieu sai roi|khong dung y minh|khong dung y toi|noi gi vay|khong phai|ko phai)(?: (?:do|nha|roi))?$/.test(x))return {kind:'smalltalk',text:'À, có thể mình hiểu nhầm ý bạn. Bạn nói mình nghe chỗ nào chưa đúng nhé.'};
  if(/^(?:ban (?:lam duoc gi|giup duoc gi|giup minh duoc khong)|web nay dung de lam gi)$/.test(x))return {kind:'smalltalk',text:'Bạn cứ nói việc cần làm, mình sẽ chỉ đúng chỗ. Chẳng hạn, muốn lọc người chưa có MST, làm Excel BHXH hay soạn công văn đều hỏi mình được.'};
  const feedback=respondFeedback(q,lookup(data,q),old);
  if(feedback)return feedback;
  const rows=lookup(data,q,previous);
  if(!rows.length&&old){
   if(/^(?:(?:the|vay|con|roi) )?(?:(?:no|cai nay|cai do|mau nay|mau do|file nay|file do|ban nay|phan nay) )?(?:co )?(?:nhap|nop|dung|tai|xuat)(?: [a-z0-9]+){0,6}$/.test(x)&&!/\b(banh|mon an|thuc an|nhac|video|anh dep|bao mang)\b/.test(x)){
    const intent2=/\b(xuat|tai)\b/.test(x)?'output':'verify';
    return {kind:'topic',rows:[old],intent:intent2,text:natural(old,intent2,q,true)};
   }
   if(/^(?:(?:the|vay|roi) )?(?:(?:minh|toi) )?(?:lam gi tiep|bat dau o dau|bam o dau|can lam sao|chuan bi gi|can file gi)$/.test(x))return {kind:'topic',rows:[old],intent:'how',text:natural(old,'how',q,true)};
  }
  if(!rows.length)return {kind:'unknown',text:pick(unknown,turn)};
  const main=rows[0];
  return {kind:'topic',rows,intent,text:natural(main,intent,q,false)};
 }
 function taxMentions(q){
  const s=fold(q);
  return [
   ...(/\b(?:tndn|thu nhap doanh nghiep)\b/.test(s)?['tndn']:[]),
   ...(/\b(?:tncn|thu nhap ca nhan|05 qtt)\b/.test(s)?['tncn']:[])
  ];
 }
 function taxVariant(q){
  const mentions=taxMentions(q);
  return mentions.length===1?mentions[0]:'';
 }
 function taxReply(row,intent){
  const t=row.variant==='tndn'?'TNDN':'TNCN';
  if(intent==='verify')return 'Chưa dùng để nộp bạn nhé. File ở đây chỉ để đối chiếu số liệu '+t+'; web chưa xuất tờ khai quyết toán '+t+' để nộp.';
  if(intent==='output')return 'Bạn tải Excel đối chiếu '+t+' ở mục bên dưới. File này để rà số liệu, không dùng để nộp.';
  return row.variant==='tndn'?
   'Bạn mở mục TNDN để rà cầu nối từ số liệu kế toán sang thuế. Có thể tải Excel để đối chiếu, nhưng chưa có tờ khai quyết toán để nộp.':
   'Bạn mở mục TNCN để rà nguồn lương và thuế đã khấu trừ. Có thể tải Excel để đối chiếu, nhưng chưa có tờ khai quyết toán để nộp.';
 }
 // Wording help is local and deliberately narrow. Never repeat a user's
 // free-text reason or assert a filing action, deadline or promised fix.
 function documentWording(data,q,previous){
  const s=fold(q);
  const writing=/\b(?:viet|dien dat|dat cau|cau chu|vi du|goi y cau)\b/.test(s);
  const isDocument=previous==='van-ban'||/\b(?:giai trinh|cong van|soan van ban)\b/.test(s);
  if(!isDocument||!writing||/\b(?:thong tu|nghi dinh|mau bat buoc|hieu luc|can cu|nop|quy dinh|dieu khoan)\b/.test(s))return null;
  const row=data.find(r=>r.id==='van-ban');
  if(!row)return null;
  const reasonOnly=s.replace(/ (?:viet|dien dat) (?:sao|the nao|nhu nao)(?: cho kheo)?(?: nhe| nha| di)?$/,'');
  const sent=/^(?:do |vi )?nha cung cap (?:da )?gui hoa don (?:muon|cham|sau du kien)$/.test(reasonOnly);
  const received=/^(?:(?:do|vi) )?(?:(?:ben minh|minh|don vi|chung toi) )?nhan (?:duoc )?hoa don (?:muon|cham|sau du kien) tu nha cung cap$/.test(reasonOnly);
  if(!/["'“”‘’«»]/u.test(q)&&(sent||received)){
   const phrase=sent?'Nhà cung cấp gửi hóa đơn muộn hơn dự kiến.':'Đơn vị nhận được hóa đơn từ nhà cung cấp muộn hơn dự kiến.';
   const date=sent?'ngày gửi':'ngày nhận';
   return {kind:'document-example',rows:[row],text:'Bạn có thể viết: “'+phrase+'” Nếu biết mốc thực tế, ghi thêm '+date+' và phần bị ảnh hưởng. Nếu thủ tục có mẫu bắt buộc, điền vào phần giải trình của đúng mẫu.'};
  }
  if(/^(?:(?:the|vay|roi|con) )?(?:(?:toi|minh|em|ban) )?(?:viet (?:sao|the nao|nhu nao|mau mot cau)|dien dat (?:sao|the nao|nhu nao)|dat cau (?:sao|the nao)|cho (?:minh |toi )?vi du(?: mot cau)?|vi du mot cau|goi y (?:mot )?cau)(?: (?:nhe|nha|di|cho kheo))?$/.test(s))
   return {kind:'document-example',rows:[row],text:'Ví dụ, bạn có thể viết: “Tại thời điểm [mốc thực tế], [sự việc đã xảy ra]. Kính đề nghị Quý [đơn vị] xem xét [nội dung cần giải quyết].” Chỉ điền điều bạn biết chắc. Nếu có mẫu bắt buộc, dùng đúng phần giải trình của mẫu đó.'};
  if(/^(?:(?:the|vay|roi|con) )?(?:viet sao|viet the nao|dien dat sao) (?:neu|vi|do)\b/.test(s))
   return {kind:'document-example',rows:[row],text:'Bạn muốn trình bày sự việc hay đề nghị bên nhận làm gì tiếp? Cho mình một ý chính thôi, đừng gửi thông tin riêng hoặc cả hồ sơ vào đây.'};
  return null;
 }
 // A user correction names the rejected subject too, but it is not a
 // comparison. Resolve only complete, directional phrases; never use proximity.
 function taxCorrection(data,q,previous){
  const s=fold(q);
  if(/^(?:so sanh|phan biet|ca hai)\b/.test(s)||taxMentions(s).length!==2||!/\b(?:khong|ko) phai\b/.test(s))return null;
  const row=data.find(r=>r.id==='quyet-toan');
  if(!row)return null;
  const tail='( nop duoc chua| (?:co )?nop duoc khong| xuat file gi| tai file gi)?';
  const left=new RegExp('^(?:a |y minh la )?(?:khong|ko) phai (?:quyet toan )?(tndn|tncn) (?:ma la|y (?:minh|toi|em) la|(?:minh|toi|em) hoi ve|la) (?:quyet toan )?(tndn|tncn)'+tail+'$').exec(s);
  const right=new RegExp('^(?:a )?(?:y (?:minh|toi|em) la|(?:minh|toi|em) hoi ve) (?:quyet toan )?(tndn|tncn) (?:chu )?(?:khong|ko) phai (?:quyet toan )?(tndn|tncn)'+tail+'$').exec(s);
  const directional=!/["'“”‘’«»]/u.test(q)&&(left||right);
  if(!directional||directional[1]===directional[2]){
   if(!/^(?:a |y minh la )?(?:khong|ko) phai\b/.test(s)&&previous!=='quyet-toan')return null;
   return {kind:'clarify',resetContext:true,text:'Mình chưa rõ bạn muốn hỏi TNCN hay TNDN. Bạn nói tên khoản thuế thôi nhé.'};
  }
  const variant=directional===left?directional[2]:directional[1];
  const answerRow={...row,variant,route:'/'+variant,title:'Rà nguồn quyết toán '+variant.toUpperCase()};
  const intent=directional[3]?identifyIntent(directional[3]):'overview';
  const label=variant.toUpperCase();
  return {kind:'topic',rows:[answerRow],intent,
   text:'À, bạn hỏi '+label+'. '+(intent==='overview'?'Mở mục bên dưới để rà số liệu. Excel từ mục này chỉ để đối chiếu, không dùng nộp.':taxReply(answerRow,intent))};
 }
 // A request for brevity should keep the last answer's public intent.
 // These are purpose-written summaries, not echoes of user text or AI output.
 function conciseReply(data,q,previous,previousIntent,previousTax){
  const s=fold(q);
  if(!/^(?:(?:the|vay) )?(?:noi (?:gon|ngan gon|ngan) hon|noi gon lai|tom tat(?: lai)?)(?: (?:nhe|nha|di|giup minh))?$/.test(s))return null;
  if(previous==='quyet-toan'&&['tndn','tncn'].includes(previousTax)&&['overview','output','verify','how'].includes(previousIntent)){
   const base=data.find(r=>r.id==='quyet-toan'), label=previousTax.toUpperCase();
   if(base){
    const row={...base,variant:previousTax,route:'/'+previousTax,title:'Rà nguồn quyết toán '+label};
    const text='Mục '+label+' dùng để rà số liệu. Excel chỉ để đối chiếu, không dùng nộp.';
    return {kind:'topic',rows:[row],intent:previousIntent,short:true,text};
   }
  }
  const known={
   'van-ban':{output:'Công văn chung: tải Word hoặc in lưu PDF. Mẫu bắt buộc thì dùng đúng mẫu.'},
   bhxh:{verify:'Đã kiểm Excel mẫu; chưa thử nhập lại trên VNPT Windows.'},
   mst:{verify:'Đã kiểm Excel 05ĐK-TH; chưa thử nhập lại trên HTKK Windows.'},
   'to-khai':{output:'Có Excel và XML soát xét nội bộ. XML không nhập HTKK, không dùng để nộp.'},
  };
  const text=Object.hasOwn(known,previous)&&Object.hasOwn(known[previous],previousIntent)?known[previous][previousIntent]:'';
  const row=text&&data.find(r=>r.id===previous);
  return row?{kind:'topic',rows:[row],intent:previousIntent,short:true,text}:
   {kind:'clarify',text:'Bạn muốn tóm tắt phần nào? Nhắc mình tên mục hoặc điều bạn cần chốt nhé.'};
 }
 // A personal request to resign is not a notice of unilateral termination.
 function resignationReply(data,q,previous,previousDoc){
  if(/["'“”‘’«»]/u.test(q))return null;
  const s=fold(q);
  const title=s.replace(/^(?:(?:minh|toi|em) )?(?:(?:muon|can) )?(?:hay )?(?:soan|tao|lam|lap|viet)(?: (?:giup|cho)(?: toi| minh)?)? /,'');
  const named=/^don (?:xin )?nghi viec$|^don xin thoi viec$/.test(title);
  const prefixed=title.match(/^(?:don (?:xin )?nghi viec|don xin thoi viec) (.+)$/);
  const follow=(prefixed?.[1]??s).replace(/^(?:(?:the|vay|con|roi) )?(?:(?:minh|toi|em) )?/,'');
  const fields=/^(?:can (?:nhap|dien) (?:(?:them|nhung) )?(?:gi|thong tin gi|nhung gi)|can thong tin gi)$/.test(follow);
  const source=/^(?:can cu nao|nguon nao|mau o dau|mau nao|(?:phai |can )?bao truoc (?:bao lau|may ngay))$/.test(follow);
  const criteria=/^(?:ly do (?:co )?(?:bat buoc|can khong)|(?:co )?can (?:dien |nhap |ghi )?ly do(?: khong)?|(?:co )?xuat (?:word|pdf)(?: duoc khong)?)$/.test(follow);
  const recipient=/^(?:gui (?:cho )?ai|kinh gui ai|(?:co )?(?:duoc )?de trong (?:o )?(?:noi nhan|kinh gui)(?: duoc)?(?: khong)?|(?:o )?(?:noi nhan|kinh gui) dien gi)$/.test(follow);
  const dateFields=/^(?:dien )?ngay (?:lam don|lap don|lap van ban) (?:co )?(?:phai la |la |giong |trung )?ngay (?:nghi viec|lam viec cuoi cung)(?: du kien)?(?: khong)?$/.test(follow)||
   /^(?:dien )?ngay lam viec cuoi cung(?: du kien)? (?:la gi|dien gi|dien the nao)$/.test(follow);
  if(!named&&!((!!prefixed||previous==='van-ban'&&previousDoc==='resignation-request')&&(fields||source||criteria||recipient||dateFields)))return null;
  const base=data.find(r=>r.id==='van-ban');
  if(!base)return null;
  const row={...base,docVariant:'resignation-request'};
  const prompt='Điền tên người làm đơn, đơn vị, địa danh, ngày lập đơn và ngày làm việc cuối cùng dự kiến. Lý do và chức vụ/bộ phận không bắt buộc trong khung này.';
  const text=named?'Gõ “Đơn xin nghỉ việc” ở Soạn văn bản, trang sẽ đối chiếu căn cứ từ Công báo rồi hiện ô cần điền. '+prompt:
    fields?prompt:
    source?'Trên Soạn văn bản có căn cứ Điều 34–35 Bộ luật Lao động từ Công báo để đối chiếu. Đây là đơn cá nhân xin xem xét, không phải mẫu bắt buộc hay thông báo đơn phương. Web không tự tính hạn báo trước hoặc xác nhận ngày nghỉ.':
    recipient?'Ô Kính gửi là nơi nhận trong đơn. Nếu để trống, bản Word sẽ dùng tên đơn vị đang làm việc; nếu biết người hoặc bộ phận tiếp nhận, bạn có thể ghi cụ thể.':
    dateFields?'Ngày lập là ngày bạn làm đơn. Ngày làm việc cuối cùng dự kiến là ngày bạn đề xuất làm việc đến hết ngày đó; ô này không tự lấy ngày lập. Web chỉ kiểm ngày dự kiến không đứng trước ngày lập, không tự chốt ngày nghỉ hay thời hạn báo trước.':
    /\bly do\b/.test(follow)?'Không bắt buộc ghi lý do trong khung đơn này. Nếu muốn ghi, một câu ngắn là được.':
    'Bạn tải Word hoặc chọn In/Lưu PDF. Đó là đơn để xem lại, không phải xác nhận đã nghỉ việc.';
  return {kind:'topic',rows:[row],intent:'how',short:true,hrSource:true,text};
 }
 // Narrow title parity with the source checks in Soạn văn bản; no document data is retained.
 function hrSourceReply(data,q,previous,previousDoc){
  if(/["'“”‘’«»]/u.test(q))return null;
  const s=fold(q).trim().replace(/[.!?]+$/,'').trim();
  const title=s.replace(/^(?:(?:minh|toi|em) )?(?:(?:muon|can) )?(?:hay )?(?:soan|tao|lam|lap|viet)(?: (?:giup|cho)(?: toi| minh)?)? /,'').replace(/ (?:can (?:nhap|dien) (?:thong tin )?gi|can thong tin gi)$/,'');
  const director=/^quyet dinh (?:ve viec )?bo nhiem giam doc cong ty (?:tnhh|trach nhiem huu han) (?:hai|2) thanh vien(?: tro len)?$/.test(title);
  const salary=/^quyet dinh (?:ve viec )?(?:tang|nang) luong$/.test(title);
  const follow=/^(?:(?:the|vay|con|roi) )?(?:(?:minh|toi|em) )?(?:can (?:nhap|dien) (?:them |nhung )?(?:gi|thong tin gi|nhung gi)|can thong tin gi|can gi|can cu nao|nguon nao|tra mau o dau|mau o dau)(?: nua)?$/.test(s);
  const variant=director?'appointment-director-tnhh':salary?'salary-source':
   follow&&previous==='van-ban'&&['appointment-director-tnhh','salary-source'].includes(previousDoc)?previousDoc:'';
  if(!variant)return null;
  const base=data.find(r=>r.id==='van-ban');
  if(!base)return null;
  const dir=variant==='appointment-director-tnhh';
  const titled=director||salary;
  const titleHelp=dir?'Dùng đúng tiêu đề “Quyết định bổ nhiệm Giám đốc công ty TNHH hai thành viên trở lên”. Trang Soạn văn bản sẽ đối chiếu căn cứ về thẩm quyền Hội đồng thành viên.':
   'Gõ “Quyết định tăng lương” hoặc “Quyết định nâng lương”. Trang Soạn văn bản sẽ đối chiếu căn cứ về thay đổi tiền lương; quyết định nội bộ không thay thỏa thuận sửa hợp đồng.';
  const fields=dir?'Điền người được bổ nhiệm, chức danh hiện tại, chức danh mới Giám đốc, thời hạn, ngày hiệu lực và căn cứ nội bộ.':
   'Điền người lao động, chức danh, lương cũ, lương mới, cách ghi mức lương và ngày hiệu lực.';
  const text=/\b(?:can cu nao|nguon nao|tra mau o dau|mau o dau)$/.test(s)?titleHelp+' Đây là căn cứ tham khảo khi soạn, không phải mẫu bắt buộc hay xác nhận người ký có thẩm quyền.':(titled?titleHelp+' ':'')+fields+' Word xuất ra là dự thảo.';
  return {kind:'topic',rows:[{...base,docVariant:variant}],intent:'how',short:true,hrSource:true,text};
 }
 // Keep only a known form key, never the free-text description or HR data.
 function hrFieldsReply(data,q,previous,previousDoc,reply){
  const s=fold(q);
  if(/["'“”‘’«»]/u.test(q)||
     /\b(?:khong phai|ko phai|so sanh|quy dinh|thong tu|nghi dinh|tra luat|nop|mau bat buoc|hieu luc cua luat|hop le|bat buoc|dung luat)\b/.test(s))return null;
  const appointment=/\bquyet dinh bo nhiem\b/.test(s);
  const salary=/\bquyet dinh tang luong\b/.test(s);
  const request=s.replace(/\bquyet dinh (?:tang luong|bo nhiem)\b/g,' ').replace(appointment&&salary?/\bva\b/g:/^$/g,' ').replace(/\s+/g,' ').trim();
  const askFields=/^(?:(?:the|vay|con|roi) )?(?:(?:minh|toi|em) )?(?:can nhap|can dien|nhap|dien) (?:(?:nhung|them) )?(?:thong tin gi|gi|o dau|nhung gi)(?: (?:nua|nhe|nha|vao dau))?$/.test(request)||
   /^(?:(?:the|vay|con) )?(?:can thong tin gi|can gi|thong tin nao|bat dau o dau)$/.test(request);
  const wantsDraft=/^(?:(?:minh|toi|em) )?(?:(?:muon|can|nho ban|giup minh) )?(?:soan|tao|lam)(?: (?:nhe|nha|giup minh|cho minh))?$/.test(request);
  if(appointment&&salary)
   return askFields||wantsDraft?{kind:'clarify',resetContext:true,text:'Bạn đang làm quyết định tăng lương hay bổ nhiệm trước? Hai loại có phần thông tin riêng.'}:null;
  const typed=appointment?'appointment':salary?'salary':'';
  const genericOther=/\b(?:cong van|giai trinh|bien ban|hop dong|bhxh)\b/.test(s);
  const carried=previous==='van-ban'&&['appointment','salary','appointment-director-tnhh','salary-source'].includes(previousDoc)&&!genericOther?previousDoc:'';
  const docReply=reply.kind==='topic'&&reply.rows?.[0]?.id==='van-ban';
  const docVariant=typed||(askFields||docReply&&reply.intent==='output'?carried:'');
  if(!docVariant)return null;
  const base=data.find(r=>r.id==='van-ban');
  if(!base)return null;
  const row={...base,docVariant};
  if(docReply&&reply.intent==='output'&&!askFields)return {...reply,rows:[row],short:true,
   text:'Mục này tải dự thảo Word. Bạn kiểm lại căn cứ và thẩm quyền người ký trước khi dùng.'};
  if(!askFields&&!(typed&&wantsDraft))
   return typed&&docReply?{...reply,rows:[{...reply.rows[0],docVariant},...reply.rows.slice(1)]}:null;
  const shared='Ghi ngày hiệu lực riêng với ngày lập. Điền thông tin công ty và căn cứ nội bộ, rồi kiểm thẩm quyền người ký.';
  const text=docVariant==='appointment'?
   'Ở mục Soạn văn bản, gõ “Quyết định bổ nhiệm”. Điền người lao động, chức danh hiện tại và chức danh mới. Chọn thời hạn; nếu có ngày kết thúc thì ghi rõ. '+shared:
   'Ở mục Soạn văn bản, gõ “Quyết định tăng lương”. Điền người lao động, chức danh hiện tại, lương cũ, lương mới và cách ghi mức lương. '+shared;
  return {kind:'topic',rows:[row],intent:'how',short:true,text};
 }
 function documentSaveReply(data,q,previous,previousDoc){
  const full=fold(q);
  if(/["'“”‘’«»]/u.test(q)||/\b(?:bhxh|dang ky mst|tndn|tncn|htkk|sao ke|hang ton|bctc)\b/.test(full))return null;
  if(previous!=='van-ban'&&!/\b(?:soan van ban|ban nhap (?:van ban|cong van)|cong van dang soan)\b/.test(full))return null;
  const s=full.replace(/^(?:(?:trong|o) (?:muc )?)?soan van ban (?:thi )?/,'');
  const row=data.find(r=>r.id==='van-ban');
  if(!row)return null;
  let text='';
  if(/^(?:luu (?:ban )?nhap|bam luu(?: ban nhap)?)(?: (?:la|thi|xong|roi)){0,2} (?:da |co )?(?:nop|gui)(?: [a-z0-9]+){0,3}$/.test(s))
   text='Không. Bấm “Lưu bản nháp” chỉ giữ các ô trên trình duyệt này; web không gửi hay nộp hồ sơ. Tải tệp đầu ra và nộp là các việc riêng.';
  else if(/^(?:(?:the|vay|roi) )?(?:ban biet )?(?:(?:minh|toi|em|ban nhap) )?(?:da luu(?: ban nhap)? chua|luu(?: ban nhap)? roi chua|kiem tra da luu chua)$/.test(s))
   text='Mình không xem được dữ liệu đã lưu. Trong “Lưu thông tin trên thiết bị”, nếu nút “Nạp bản nháp vào biểu mẫu” bấm được, trình duyệt này đang có bản nháp; đó chưa chắc là phiên bản bạn vừa sửa.';
  else if(/^(?:(?:the|vay|roi) )?(?:luu thong tin cong ty|luu ho so cong ty)(?: (?:o dau|nhu the nao|duoc khong|sao))?$/.test(s))
   text='Mở “Lưu thông tin trên thiết bị” rồi bấm “Lưu thông tin công ty”. Lần sau web điền lại phần công ty trên trình duyệt này; đây không phải lưu cả bản nháp.';
  else if(/^(?:(?:the|vay|roi) )?(?:doi may|sang may khac|mo tren may khac|doi trinh duyet)(?: (?:co |con )?(?:thay|mo|doc|nap|luu)(?: duoc)?(?: ban nhap)?(?: khong| chua)?)?$/.test(s))
   text='Bản nháp không tự đồng bộ sang máy hay trình duyệt khác. Bạn có thể tải tệp đầu ra để mang kết quả đi; file tải về không phải phiên nhập liệu.';
  else if(/^(?:(?:the|vay) )?(?:ban nhap|du lieu luu)(?: co)? (?:duoc )?ma hoa(?: khong| chua)?$/.test(s))
   text='Nút “Lưu bản nháp” của Soạn văn bản lưu trong trình duyệt, không phải kho hồ sơ mã hóa. Bạn không nên lưu trên máy dùng chung.';
  else if(/^(?:(?:the|vay|roi) )?(?:cach )?(?:luu (?:ban )?nhap(?: (?:van ban|cong van))?|(?:nap|mo) lai ban nhap)(?: (?:duoc khong|the nao|o dau|nhu the nao|lam sao|sao))?$/.test(s)){
   text=/^(?:(?:the|vay|roi) )?(?:nap|mo) lai/.test(s)?
    'Mở “Lưu thông tin trên thiết bị” rồi bấm “Nạp bản nháp vào biểu mẫu”. Chỉ nạp lại các ô đã lưu; tệp đính kèm và xác nhận cần chọn lại.':
    'Mở “Lưu thông tin trên thiết bị” rồi bấm “Lưu bản nháp”. Chỉ giữ các ô đã điền, không giữ tệp đính kèm, xác nhận hay file tải ra. Lần lưu mới thay bản nháp cũ.';
  }
  if(!text)return null;
  return {kind:'topic',rows:[{...row,docVariant:previous==='van-ban'?previousDoc:''}],intent:'how',short:true,text};
 }
 // This is the scope of the site's 04/SS Word exporter, not a decision
 // about which legal procedure the user's invoice requires.
 function invoiceNoticeReply(data,q,previous,previousDoc){
  const s=fold(q);
  if(/["'“”‘’«»]/u.test(q)||/\b(?:khong phai|ko phai|cong van giai trinh|cong van gui kem|bhxh|tncn|tndn|thong tu|nghi dinh|quy dinh|dieu khoan|hieu luc)\b/.test(s))return null;
  const named=/\b04 ss (?:hddt|hd dt)\b/.test(s);
  const inContext=previous==='van-ban'&&previousDoc==='invoice-notice-04';
  if(!named&&!inContext)return null;
  const base=data.find(r=>r.id==='van-ban');
  if(!base)return null;
  const row={...base,title:'Mẫu 04/SS-HĐĐT trong Soạn văn bản',docVariant:'invoice-notice-04'};
  const answer=text=>({kind:'topic',rows:[row],intent:'overview',short:true,text});
  const scope='Web chỉ xuất Word cho bên bán, với hóa đơn điện tử thông thường chưa điều chỉnh hoặc thay thế, chỉ sai tên, địa chỉ hoặc số tiền bằng chữ, và các nội dung khác đều đúng.';
  const exactTitle=/^(?:mau |thong bao(?: mau)? )?04 ss (?:hddt|hd dt)$/.test(s);
  const fieldsAsk=s.replace(/(?:mau )?04 ss (?:hddt|hd dt)/g,' ').replace(/\s+/g,' ').trim();
  const asksFields=/^(?:(?:the|vay|con|roi) )?(?:(?:minh|toi|em) )?(?:(?:can )?(?:dien|nhap) (?:nhung )?(?:gi|thong tin gi|nhung gi)|can thong tin gi)(?: nua)?$/.test(fieldsAsk);
  if(exactTitle||asksFields)
   return answer('Trong Soạn văn bản, gõ “Mẫu 04/SS-HĐĐT”, rồi chọn tình trạng hóa đơn. Nếu thuộc trường hợp web hỗ trợ, điền thông tin bên bán và cơ quan thuế nhận; lấy ký hiệu mẫu, ký hiệu, số và ngày lập từ hóa đơn gốc. Ghi thông tin sai và thông tin đúng, rồi xác nhận đã đối chiếu. Chỉ nhập mã cơ quan thuế cấp nếu hóa đơn có mã.');
  if(inContext&&/^(?:(?:the|vay|con) )?(?:(?:neu )?(?:hoa don )?)?khong (?:co )?ma (?:cqt|co quan thue)(?: thi sao| thi dien gi| co xuat duoc khong)?$/.test(s))
   return answer('Nếu đúng là hóa đơn điện tử thông thường không mã, chọn “Hóa đơn điện tử thông thường không mã” và để trống ô mã cơ quan thuế cấp. Đừng điền mã số thuế thay ô này. Các điều kiện khác của luồng vẫn phải kiểm tra.');
  if(/^(?:(?:the|vay|con) )?(?:(?:file|ban|mau) (?:nay|do) )?(?:co )?(?:(?:dung de|dung) )?nop(?: duoc)?(?: chua| khong)?$/.test(s)||
     (named&&/\b(?:nop duoc khong|nop duoc chua|dung de nop|nop dien tu)\b/.test(s)))
   return answer('File ở đây là Word chưa ký, không thay tệp nộp điện tử. Mình không thể kết luận hồ sơ của bạn phải nộp theo thủ tục nào.');
  if(/^(?:(?:neu|con) )?(?:sai (?:so tien bang so|ma so thue|mst)|(?:ma so thue|mst) sai)(?: thi sao| co xuat duoc khong)?$/.test(s)||
     /^(?:neu )?da (?:thay the|dieu chinh)(?: roi)?(?: thi)? (?:xuat duoc khong|thi sao|sao)$/.test(s))
   return answer('Trường hợp này không dùng nút xuất 04/SS-HĐĐT trên web. Phạm vi hỗ trợ chỉ gồm sai tên, địa chỉ hoặc số tiền bằng chữ khi phần còn lại đúng và hóa đơn chưa thay thế/điều chỉnh. Kiểm lại thủ tục thực tế trước khi nộp.');
  if(/^(?:(?:neu|con) )?chi sai (?:so tien bang chu|ten nguoi mua|dia chi nguoi mua)(?: thi sao| co xuat duoc khong)?$/.test(s))
   return answer('Web có thể điền Word chưa ký cho bên bán, nếu các nội dung khác đều đúng và đây là hóa đơn điện tử thông thường chưa điều chỉnh hoặc thay thế. Đây là giới hạn tính năng, không phải kết luận hồ sơ cần nộp.');
  if(inContext&&/^(?:(?:the|vay|con|neu) )?(?:(?:minh|toi|em) la )?ben mua(?: thi sao| xuat duoc khong)?$/.test(s))
   return answer('Luồng xuất Word 04/SS-HĐĐT này dành cho bên bán. Nếu bạn là bên mua, không dùng nút này để lập thay; kiểm lại thủ tục phù hợp.');
  if(inContext&&/^(?:(?:the|vay) )?(?:(?:truong hop cua (?:minh|toi|em)|hoa don nay|file nay) )?(?:co )?du dieu kien(?: xuat)?(?: chua| khong)$/.test(s))
   return answer('Mình chưa xem hóa đơn nên không xác nhận trường hợp này đủ điều kiện. '+scope+' Đối chiếu chứng từ trước khi chọn trên web.');
 // A short free-text reason can't substitute for the 04 form's structured inputs.
  const reasonLength=/\b(?:li|ly) do (?:rat )?(?:it(?: qua)?|ngan(?: qua)?|vai tu|mot cau|ban)\b/.test(s);
  const draftingAsk=/\b(?:soan|tao|dien|xuat) (?:duoc|cho|van ban|word)|\b(?:co|van) (?:the )?(?:soan|tao|dien|xuat)\b/.test(s);
  const switchesToOrdinary=/\b(?:doi|doi lai|doi sang|doi ve|chuyen sang) (?:lich|gio|buoi|ca|cong van chung)\b|\bcong van thong thuong\b/.test(s);
  if(reasonLength&&draftingAsk&&!switchesToOrdinary)
   return answer('Với mẫu 04/SS-HĐĐT, lý do ngắn không thay cho các ô thông tin hóa đơn và phần xác nhận trên web. Điền đúng các ô của mẫu; đừng thêm chi tiết không có trên chứng từ. Đây là Word chưa ký, không thay tệp nộp điện tử.');
  if(named&&/\b(?:xuat|tai|word|pdf|xml|soan|dien)\b/.test(s))
   return answer(scope+' Kết quả là Word chưa ký, không thay tệp nộp điện tử.');
  if(inContext&&/^(?:(?:the|vay|con) )?(?:co )?(?:xuat|tai)(?: (?:word|pdf|xml))?(?: duoc khong| duoc chua)?$/.test(s))
   return answer(scope+' Kết quả là Word chưa ký, không thay tệp nộp điện tử.');
  return null;
 }
 // A PDF/image used as a source template is not the same as exporting
 // a new general letter to PDF; infer only from explicit template wording.
 function copiedTemplateReply(data,q,previous,previousDoc){
  const s=fold(q);
  if(/["'“”‘’«»]/u.test(q)||/\b(?:khong phai|ko phai|mau word|tep mau docx|cong van chung|bhxh|tndn|tncn|04 ss|thong tu|nghi dinh|quy dinh|hieu luc|dieu khoan|can cu)\b/.test(s))return null;
  const named=/\b(?:tep mau pdf|mau pdf|pdf mau|tep mau anh|anh mau|mau anh)\b/.test(s);
  const inContext=previous==='van-ban'&&previousDoc==='transcribed-template';
  if(!named&&!inContext)return null;
  const base=data.find(r=>r.id==='van-ban');
  if(!base)return null;
  const row={...base,title:'Soạn văn bản từ mẫu PDF hoặc ảnh',docVariant:'transcribed-template'};
  const answer=text=>({kind:'topic',rows:[row],intent:'how',short:true,text});
  const layout=/^(?:(?:the|vay|con) )?(?:co )?(?:giu|sao lai|chep lai)(?: nguyen)? (?:bo cuc|chu ky|con dau|dau|bang)(?: (?:va )?(?:bo cuc|chu ky|con dau|dau|bang)){0,4}(?: duoc)?(?: khong| chua)?$/.test(s);
  const format=/^(?:(?:the|vay|con) )?(?:co )?(?:xuat|tai|chon) (?:pdf|word)(?: tu mau nay| tu file nay)?(?: duoc)?(?: khong| chua)?$/.test(s);
  const filing=/^(?:(?:the|vay|con) )?(?:(?:file|ban|mau) (?:nay|do) )?(?:co )?(?:(?:dung de|dung) )?nop(?: luon)?(?: duoc)?(?: khong| chua)?$/.test(s);
  if(filing||named&&/\b(?:nop luon|nop duoc khong|nop duoc chua|dung de nop)\b/.test(s))
   return answer('Mình không xác nhận bản chép dùng để nộp. Đây là bản Word để đối chiếu chữ và số, không xác minh tính pháp định của mẫu. Nếu thủ tục có mẫu bắt buộc, dùng đúng mẫu và kiểm yêu cầu nơi nhận.');
  if(layout||named&&/\b(?:giu nguyen|bo cuc|chu ky|con dau)\b/.test(s))
   return answer('Luồng này chỉ tạo bản chép Word. Web không bảo đảm giữ nguyên bố cục, bảng, hình ảnh, dấu hay chữ ký. Bạn cần so lại từng trang với tệp gốc rồi mới xuất.');
  if(format||named&&/\b(?:xuat|tai ve|dinh dang)\b/.test(s))
   return answer('Chọn Word (.docx) ở “Định dạng muốn nhận”. Khi dùng tệp mẫu PDF hoặc ảnh, mục này không xuất PDF; kết quả là bản chép Word sau khi bạn xác nhận đã đối chiếu.');
  if(named&&/\b(?:soan|doc|chep|chuyen|dien|dung|lam|the nao|nhu nao)\b/.test(s))
   return answer('Mở “Dùng tệp mẫu có sẵn”, chọn PDF hoặc ảnh, rồi chọn đầu ra Word. Web đọc chữ trên thiết bị và cho bạn so lại từng trang với tệp gốc. Xác nhận xong mới tải bản chép Word.');
  return null;
 }
 // DOCX templates are a separate mode from PDF/ảnh transcription and
 // the ordinary report generator. Match bounded prompts without reading files.
 function wordTemplateReply(data,q,previous,previousDoc){
  const s=fold(q);
  if(/["'“”‘’«»]/u.test(q)||/\b(?:khong phai|ko phai|cong van chung|mau pdf|pdf mau|mau anh|anh mau|bhxh|tncn|tndn|04 ss|thong tu|nghi dinh|quy dinh|hieu luc|dieu khoan|ky so)\b/.test(s))return null;
  const named=/\b(?:mau word|tep mau docx|mau docx|word mau|docx mau)\b/.test(s);
  const contextual=previous==='van-ban'&&previousDoc==='marked-word-template';
  if(!named&&!contextual)return null;
  const base=data.find(r=>r.id==='van-ban');
  if(!base)return null;
  const row={...base,title:'Soạn theo mẫu Word có sẵn',docVariant:'marked-word-template'};
  const answer=text=>({kind:'topic',rows:[row],intent:'how',short:true,text});
  const filing=/^(?:(?:the|vay|con) )?(?:(?:file|ban|mau) (?:nay|do) )?(?:co )?(?:(?:dung de|dung) )?nop(?: luon)?(?: duoc)?(?: khong| chua)?$/.test(s);
  const noMarkers=/^(?:(?:neu|the|vay) )?(?:(?:mau|tep) (?:nay|cua minh|cua toi) )?(?:chua|khong|ko)(?: co)? (?:danh dau(?: cho dien)?|o danh dau|ma dien)(?: thi)?(?: (?:web )?(?:tu )?dien(?: duoc)?(?: khong| chua)?)?$/.test(s);
  const markerExample=/^(?:(?:cho )?(?:minh|toi|em) )?(?:vi du|goi y) (?:ma dien|o danh dau|ma danh dau)$/.test(s);
  const format=/^(?:(?:the|vay|con) )?(?:co )?(?:xuat|tai|chon) (?:pdf|word)(?: tu mau nay| tu file nay)?(?: duoc)?(?: khong| chua)?$/.test(s);
  const explainMarkers='Mở mẫu gốc trong Word, lưu một bản sao rồi đặt mã ở đúng ô cần điền, ví dụ {{TEN_CONG_TY}} hoặc {{MA_SO_THUE}}. Sau đó chọn lại tệp .docx trên web.';
  if(filing||named&&/\b(?:nop luon|nop duoc khong|nop duoc chua|dung de nop)\b/.test(s))
   return answer('Web điền các ô được đánh dấu, không xác nhận tính pháp định của mẫu bạn tải lên. Nếu nơi nhận yêu cầu biểu mẫu bắt buộc, đối chiếu đúng mẫu trước khi nộp.');
  if(noMarkers||named&&/\b(?:chua danh dau|chua co o danh dau|khong co o danh dau|khong danh dau)\b/.test(s))
   return answer('Không có ô đánh dấu thì web không tự đoán chỗ điền. '+explainMarkers);
  if(markerExample||named&&/\b(?:vi du|danh dau|ma dien|nhung o nao)\b/.test(s))
   return answer(explainMarkers+' Chỉ dùng mã mà màn hình hướng dẫn hỗ trợ.');
  if(format||named&&/\b(?:xuat|tai ve|dinh dang)\b/.test(s))
   return answer('Luồng tệp mẫu .docx chỉ trả bản sao Word đã điền các ô đánh dấu. Chọn Word (.docx) ở “Định dạng muốn nhận”.');
  if(named&&/\b(?:soan|tao|dien|dung|chuan bi|lam|the nao|nhu nao)\b/.test(s))
   return answer('Mở “Dùng tệp mẫu có sẵn”, chọn .docx và đầu ra Word. Mẫu cần có mã ở ô muốn điền, như {{TEN_CONG_TY}}. Web tạo bản sao, không ghi đè tệp gốc.');
  return null;
 }
 // Registration help here describes an existing checklist export only;
 // do not infer applicable forms, company type or legal requirements.
 function registrationDraftReply(data,q,previous,previousDoc){
  const s=fold(q);
  if(/["'“”‘’«»]/u.test(q)||/\b(?:khong phai|ko phai|chuyen doi|thay doi|cap lai|giai the|tam ngung|cham dut|bhxh|tndn|tncn|hoan thue|cong van chung)\b/.test(s))return null;
  const company=/\b(?:thanh lap|dang ky moi) (?:cong ty|doanh nghiep)\b/.test(s);
  const household=/\b(?:thanh lap|dang ky moi) ho kinh doanh\b/.test(s);
  const prior=previous==='van-ban'&&['registration-company','registration-household'].includes(previousDoc)?previousDoc:'';
  const typed=company||household;
  const draft=typed&&/\b(?:soan|lap ho so|tao ho so|ho so thanh lap|ho so dang ky moi)\b/.test(s);
  const filing=/^(?:(?:the|vay|con) )?(?:(?:file|ban|mau) (?:word )?(?:nay|do) )?(?:co )?(?:(?:dung de|dung) )?nop(?: luon)?(?: duoc)?(?: khong| chua)?$/.test(s);
  const forms=/^(?:(?:the|vay|con) )?(?:dung )?mau nao(?: dung| moi| dang ap dung| bat buoc)?$/.test(s);
  const output=/^(?:(?:the|vay|con) )?(?:co )?(?:xuat|tai) (?:word|file gi|file nao)(?: duoc)?(?: khong| chua)?$/.test(s);
  if(!(draft||prior&&(filing||forms||output)))return null;
  const base=data.find(r=>r.id==='van-ban');
  if(!base)return null;
  if(company&&household)return {kind:'clarify',resetContext:true,text:'Bạn muốn làm hồ sơ công ty hay hộ kinh doanh? Mình chỉ đúng chỗ để rà trước.'};
  const docVariant=company?'registration-company':household?'registration-household':prior;
  const isHousehold=docVariant==='registration-household';
  const row={...base,title:isHousehold?'Rà hồ sơ thành lập hộ kinh doanh':'Rà hồ sơ thành lập công ty',docVariant};
  const answer=text=>({kind:'topic',rows:[row],intent:'how',short:true,text});
  const origin='Với yêu cầu thành lập này, web chỉ xuất bảng rà soát Word, chưa tạo bộ hồ sơ để nộp.';
  const first=isHousehold?
   'Nêu rõ một cá nhân đứng ra đăng ký hay các thành viên hộ gia đình cùng đăng ký.':
   'Nêu loại hình công ty, ví dụ TNHH một thành viên hay cổ phần, để web dẫn tới phần rà phù hợp.';
  if(filing||draft&&/\b(?:nop duoc|nop luon|dung de nop)\b/.test(s))return answer('Không dùng file Word này để thay bộ giấy tờ nộp. '+origin);
  if(forms)return answer('Mình không tự chốt biểu mẫu. '+first+' Sau đó kiểm mẫu và ngày hiệu lực theo nguồn trong mục Soạn văn bản.');
  return answer(origin+' '+first);
 }
 // Answer the user's ordinary-document question without promising a statutory form.
 function shortReasonReply(data,q,previous){
  const s=fold(q);
  const short=/\b(?:li|ly) do (?:rat )?(?:it(?: qua)?|ngan(?: qua)?|vai tu|mot cau|ban)\b/.test(s);
  const asks=/\b(?:soan|tao) (?:duoc|cho|van ban)|\b(?:co|van) (?:the )?(?:soan|tao)\b/.test(s);
  const explicit=/\b(?:cong van|soan ne|soan van ban|doi (?:lich|gio|ngay|buoi|ca|thoi gian|dia diem|phong hop))\b/.test(s);
  if(!short||!asks||(!explicit&&previous!=='van-ban')||
     /\b(?:nop|thong tu|nghi dinh|mau bat buoc|04 ss|htkk|bhxh|ho so thanh lap|to khai|quyet dinh)\b/.test(s))return null;
  const row=data.find(r=>r.id==='van-ban');if(!row)return null;
  return {kind:'topic',rows:[row],intent:'how',short:true,text:'Có bạn nhé. Với công văn thông thường, lý do ngắn vẫn soạn được nếu tiêu đề nói rõ việc cần làm. Ví dụ: “Dời lịch họp” và lý do “Bận”. Mẫu bắt buộc vẫn phải dùng đúng mẫu.'};
 }
 function converse(data,q,{previous='',previousTax='',previousIntent='',previousDoc='',turn=1}={}){
  const reply=converseBase(data,q,{previous,turn});
  if(reply.kind==='private'||reply.kind==='coaching')return reply;
  const concise=conciseReply(data,q,previous,previousIntent,previousTax);
  if(concise)return concise;
  const correction=taxCorrection(data,q,previous);
  if(correction)return correction;
  const notice=invoiceNoticeReply(data,q,previous,previousDoc);
  if(notice)return notice;
  const copied=copiedTemplateReply(data,q,previous,previousDoc);
  if(copied)return copied;
  if(reply.kind==='feedback')return reply;
  const registration=registrationDraftReply(data,q,previous,previousDoc);
  if(registration)return registration;
  const markedWord=wordTemplateReply(data,q,previous,previousDoc);
  if(markedWord)return markedWord;
  const resignation=resignationReply(data,q,previous,previousDoc);
  if(resignation)return resignation;
  const shortReason=shortReasonReply(data,q,previous);
  if(shortReason)return shortReason;
  const draftSaving=documentSaveReply(data,q,previous,previousDoc);
  if(draftSaving)return draftSaving;
  const hrSource=hrSourceReply(data,q,previous,previousDoc);
  if(hrSource)return hrSource;
  const fields=hrFieldsReply(data,q,previous,previousDoc,reply);
  if(fields)return fields;
  const example=documentWording(data,q,previous);
  if(example)return example;
  const s=fold(q), explicit=taxVariant(s);
  if(previous==='van-ban'&&/^(?:(?:the|vay|con) )?(?:nop )?mau nao bat buoc$/.test(s)){
   const row=data.find(r=>r.id==='van-ban');
   if(row)return {kind:'topic',rows:[row],intent:'overview',text:'Tùy đúng thủ tục và nơi nhận. Bạn mở nguồn tra cứu bên dưới để đối chiếu mẫu đang áp dụng, đừng dùng công văn chung thay mẫu bắt buộc.'};
  }
  const taxRow=data.find(r=>r.id==='quyet-toan');
  // A short legal follow-up is not a topic change when tax context is unambiguous.
  const contextualLaw=previous==='quyet-toan'&&['tndn','tncn'].includes(previousTax)&&
   /^(?:(?:the|vay|con) )?(?:thong tu nao|nghi dinh nao|luat nao|can cu nao|dieu khoan nao)(?: (?:dang )?(?:ap dung|con hieu luc))?$/.test(s);
  const source=contextualLaw?taxRow:reply.rows?.[0];
  if(source?.id!=='quyet-toan')return reply;
  if(taxMentions(s).length===2&&reply.kind==='topic')
   return {kind:'compare-tax',resetContext:true,
    rows:['tncn','tndn'].map(variant=>({...source,variant,route:'/'+variant,title:'Rà nguồn quyết toán '+variant.toUpperCase()})),
    text:'TNCN rà bảng lương và thuế đã khấu trừ; TNDN rà chênh lệch từ kế toán sang thuế. Cả hai có Excel để đối chiếu, chưa xuất tờ khai để nộp.'};
  const bare=/\bquyet toan thue\b/.test(s)&&!explicit;
  const variant=explicit||(!bare&&previous==='quyet-toan'&&['tndn','tncn'].includes(previousTax)?previousTax:'');
  if(!variant&&reply.kind==='topic')
   return {kind:'clarify',resetContext:true,text:'Bạn đang hỏi quyết toán TNCN hay TNDN? Hai mục dùng dữ liệu khác nhau, mình chỉ đúng chỗ cho bạn.'};
  if(!variant)return reply;
  const row={...source,variant,route:'/'+variant,title:'Rà nguồn quyết toán '+variant.toUpperCase()};
  const rows=[row,...(reply.rows??[]).slice(1)];
  if(contextualLaw)return {kind:'topic',rows,intent:'overview',text:'Bạn có thể mở chỗ tra căn cứ '+variant.toUpperCase()+' bên dưới. Mình chưa biết kỳ và trường hợp cụ thể, nên chưa chốt văn bản áp dụng cho bạn.'};
  if(reply.kind!=='topic')return {...reply,rows};
  return {...reply,rows,text:taxReply(row,reply.intent)};
 }
 return {fold,build,lookup,identifyIntent,privacyFlag,answer,intents,lawRoute,natural,converse,lessons,checkLesson};
})();
if(typeof module!=='undefined')module.exports=SkillHelp;

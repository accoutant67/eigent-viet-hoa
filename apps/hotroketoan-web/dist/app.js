'use strict';
const catalog=[["mst","Thuế","Đăng ký MST 05ĐK-TH","Chọn ba tệp để lọc theo CCCD và tải bảng kê đã điền.","1. Danh sách công nhân|2. NIBOT: danh sách đã có MST cùng kỳ|3. Mẫu 05ĐK-TH trống (.xls)","Bản sao bảng kê 05ĐK-TH .xls đã điền và danh sách dòng cần kiểm tra."],["doi-mst","Thuế","Đối chiếu danh sách có / chưa có MST","Cập nhật hai danh sách mà không thay đổi bố cục.","Danh sách chưa có MST|Kết quả NIBOT|Danh sách đã có MST","Hai bảng theo đúng mẫu gốc và thống kê đối chiếu."],["to-khai","Thuế","Tờ khai thuế","Rà kỳ, chỉ tiêu và đầu vào trước khi lập bản nháp.","Dữ liệu kỳ kê khai|Biểu mẫu hoặc tờ khai","Tờ khai dự thảo và chênh lệch cần kiểm tra."],["quyet-toan","Thuế","Quyết toán thuế","Đối chiếu theo người và kỳ; tách thực lãnh với thu nhập chịu thuế.","Bảng lương hoặc chứng từ|Mẫu quyết toán","Bảng tổng hợp và hồ sơ dự thảo."],["phap-luat","Thuế","Kiểm tra hiệu lực văn bản","Đối chiếu văn bản và biểu mẫu theo đúng kỳ.","Văn bản hoặc hồ sơ cần rà","Bảng căn cứ, thời điểm hiệu lực và tác động."],["nha-thau","Thuế","Thuế nhà thầu nước ngoài","Rà hợp đồng và nghĩa vụ thuế theo bản chất giao dịch.","Hợp đồng và chứng từ thanh toán|Thông tin bên cung cấp","Bảng căn cứ, số tính dự thảo và điểm cần xác minh."],["lich-thue","Thuế","Lịch nghĩa vụ thuế","Lập lịch khai, nộp và quyết toán theo kỳ.","Thông tin năm tài chính và phương pháp kê khai|Các kỳ hoặc loại hồ sơ cần kiểm","Lịch dự kiến, căn cứ và hạn cần xác nhận."],["hoa-don","Hóa đơn & kho","Kiểm tra hóa đơn","Rà nguồn XML/PDF, số hóa đơn, kỳ, thuế và trùng.","Hóa đơn hoặc bảng kê","Danh sách lỗi và bảng kê đối chiếu."],["kho","Hóa đơn & kho","Nhập xuất tồn","Rà tồn theo mã, số lượng, giá và tổng khớp chứng từ.","Workbook kho|Hóa đơn / chứng từ","Bản cập nhật và chênh lệch tồn."],["tao-ma","Hóa đơn & kho","Mã hàng và chứng từ","Giữ mã đã thống nhất và tránh trùng mã mới.","Danh mục mã|Danh sách cần cấp mã","Danh mục đề xuất và trường hợp cần duyệt."],["ocr","Hóa đơn & kho","Trích bảng từ PDF và ảnh","Chuyển chứng từ ra bảng có thể đối chiếu từng dòng.","PDF/ảnh hóa đơn hoặc báo giá","Bảng kê có file, trang nguồn và ngoại lệ."],["doc-xml","Hóa đơn & kho","Đọc hóa đơn XML hàng loạt","Lấy trường và dòng hàng từ hóa đơn XML có sẵn.","Tệp XML hóa đơn nguồn","Bảng mua vào/bán ra và lỗi cần rà."],["rui-ro-hd","Hóa đơn & kho","Rà dấu hiệu rủi ro hóa đơn","Gắn cờ dữ liệu cần người kiểm, không suy đoán vi phạm.","Bảng kê đầu vào và chứng từ|Thông tin doanh nghiệp đã xác minh","Danh sách lý do và trường cần kiểm."],["luong","Nhân sự & lương","Tiền lương và chấm công","Đối chiếu công, thực lãnh, phụ cấp và các khoản trích.","Bảng chấm công / bảng lương|Mẫu đầu ra","Bảng lương hoặc bảng đối chiếu theo kỳ."],["bhxh","Nhân sự & lương","Hồ sơ BHXH","Chuẩn bị tăng, giảm và rà các mẫu 600, 607, 608, 630.","Hồ sơ người lao động|Mẫu BHXH","Bộ dự thảo và danh sách trường thiếu."],["nhan-su","Nhân sự & lương","Hồ sơ nhân sự và CCCD","Đối chiếu định danh và hồ sơ theo đúng đơn vị.","Danh sách lao động|Hồ sơ nguồn","Danh sách đối chiếu, trường hợp mâu thuẫn."],["hop-dong","Nhân sự & lương","Hợp đồng và quyết định","Điền bản sao theo mẫu, giữ bố cục và đúng hiệu lực.","Mẫu Word|Dữ liệu nhân sự","Bộ dự thảo theo người, có kiểm tra đủ hồ sơ."],["phan-ca","Nhân sự & lương","Phân ca làm việc","Kiểm tra khung giờ, lịch bận và số người mỗi ca.","Danh sách và lịch bận|Mẫu lịch","Lịch đề xuất và các ca thiếu người."],["hach-toan","Kế toán & kiểm soát","Hạch toán","Xác định chế độ, số hiệu tài khoản và kiểm Nợ = Có.","Chứng từ nghiệp vụ","Bút toán đề xuất và phần cần xác minh."],["ngan-hang","Kế toán & kiểm soát","Ngân hàng và công nợ","Rà thu chi, khoản đối ứng và chứng từ còn thiếu.","Sao kê|Sổ công nợ hoặc sổ tiền","Bảng đối chiếu và giao dịch chưa khớp."],["tai-san","Kế toán & kiểm soát","Tài sản và công cụ dụng cụ","Rà ghi tăng, giảm, khấu hao hoặc phân bổ.","Danh mục tài sản|Chứng từ","Bảng rà tài sản và bút toán dự thảo."],["bctc","Kế toán & kiểm soát","Báo cáo tài chính","Đối chiếu sổ và chỉ tiêu, không tự chỉnh số cho cân.","Sổ kế toán / cân đối|Mẫu báo cáo","Bản dự thảo và danh mục chênh lệch."],["kiem-tra","Kế toán & kiểm soát","Kiểm tra độc lập","Kiểm tra đủ dòng, công thức, số tổng và cấu trúc.","Tệp đầu ra|Tệp nguồn hoặc mẫu","Báo cáo sai lệch và cách kiểm lại."],["ke-toan-truong","Kế toán & kiểm soát","Rà soát cuối kỳ","Gom các việc cần duyệt trước khi chốt.","Bộ hồ sơ đang rà","Danh sách phát hiện và việc cần xử lý trước."],["che-do","Kế toán & kiểm soát","Chọn chế độ kế toán","Xác định chế độ và bộ sổ theo quy mô, kỳ và phương pháp thuế.","Thông tin quy mô và năm tài chính|Chế độ và báo cáo đang dùng","Ma trận lựa chọn và căn cứ cần xác minh."],["khop-sao-ke","Kế toán & kiểm soát","Ghép sao kê với hóa đơn","Rà các khoản đúng, lệch, gộp, thiếu và chưa xác định.","Sao kê đã xuất|Bảng hóa đơn/công nợ","Bảng ghép có lý do và dòng nguồn."],["nhac-no","Kế toán & kiểm soát","Tuổi nợ và nháp nhắc thanh toán","Lọc theo ngày chốt và tình trạng thu thực tế.","Bảng công nợ có ngày đến hạn|Bảng thanh toán đối chiếu","Bảng tuổi nợ và nháp tin theo từng đối tượng."],["gop-excel","Kế toán & kiểm soát","Gộp báo cáo Excel nhiều nguồn","Gom bảng nhiều kỳ hoặc đơn vị, giữ đường truy ngược.","Các workbook báo cáo|Mẫu đầu ra nếu có","Tệp tổng hợp, tổng đối chiếu và lỗi cấu trúc."],["doi-mau","Kế toán & kiểm soát","Đối chiếu chỉ tiêu khi đổi chế độ","Lập bảng chuyển đổi mẫu cũ–mới theo từng kỳ.","Mẫu cũ|Mẫu mới và văn bản gốc","Bảng ánh xạ, chỉ tiêu chưa đủ căn cứ và việc chuyển đổi."],["dong-tien","Kế toán & kiểm soát","Dòng tiền 13 tuần và ngân sách","Dự báo tiền, thử kịch bản thu chậm và so kế hoạch–thực tế.","Số dư đầu kỳ và lịch thu chi|Kế hoạch hoặc số thực tế","Bảng dòng tiền, tuần thiếu hụt và chênh lệch."],["van-ban","Hồ sơ & văn bản","Công văn và giải trình","Lập dự thảo bám tài liệu và dòng thời gian.","Hồ sơ hoặc thông báo|Mẫu công văn","Dự thảo và chứng cứ còn thiếu."],["nghiem-thu","Hồ sơ & văn bản","Biên bản nghiệm thu","Đối chiếu tên, khối lượng, thời điểm và người ký.","Mẫu biên bản|Chứng từ hoặc hợp đồng","Biên bản dự thảo đúng mẫu."],["phieu-chi","Hồ sơ & văn bản","Bảng kê và phiếu chi","Rà đối tượng, chứng từ và số tiền theo kỳ.","Bảng kê nguồn|Mẫu phiếu chi","Phiếu chi dự thảo, không xác nhận đã chi."],["bieu-mau","Hồ sơ & văn bản","Biểu mẫu và đối chiếu tệp","Giữ tên sheet, định dạng, công thức và vùng in.","Tệp mẫu|Dữ liệu cần điền hoặc bản đối chiếu","Bản sao hoàn chỉnh và ghi chú sai lệch."],["doanh-nghiep","Hồ sơ & văn bản","Hồ sơ pháp lý doanh nghiệp","Rà văn bản theo đúng đơn vị, thời kỳ và thẩm quyền.","Hồ sơ gốc|Mẫu văn bản","Dự thảo hồ sơ và điều kiện cần xác minh."],["quan-ly","Hồ sơ & văn bản","Quản lý và đóng gói hồ sơ","Sắp bộ tệp, đặt tên, kiểm đủ trước khi giao.","Các tệp cần tổ chức","Gói hồ sơ đã kiểm và danh mục tệp."],["ho-kinh-doanh","Hồ sơ & văn bản","Chứng từ và sổ hộ kinh doanh","Tổ chức chứng từ theo hộ, tháng và nhóm hoạt động.","Chứng từ nguồn|Mẫu sổ đang sử dụng","Danh mục có nguồn và dự thảo sổ đúng đối tượng."],["mausbot","Hệ thống","Vận hành MausBot","Theo dõi skill, test và phạm vi XML/HTKK.","Mô tả, log hoặc tệp kiểm thử","Kết quả kiểm thử có phạm vi, không tự merge."]];
const $ = id => document.getElementById(id);
const mk=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const dot='https://chatgpt.com/';
let selected=catalog[0], files=[], run=0;
const localModes={mst:'Đối chiếu tự động', 'to-khai':'Kiểm tra XML tại chỗ','van-ban':'Tạo bản nháp có cấu trúc'};
const workflowRules={"hach-toan": "Kiểm chế độ hiện hành, tính chất tài khoản, tổng Nợ = Có và chứng từ. Không áp danh mục tài khoản của chế độ khác.", "ngan-hang": "Đối chiếu TK 112, số dư và sao kê; tách chưa ghi sổ, phí, chuyển tiếp, trả gộp và khoản chưa rõ. Với 131/331, phân tích tuổi nợ theo hạn thực tế.", "ke-toan-truong": "Kiểm kê và đối chiếu trước, sau đó rà khấu hao, phân bổ, thuế và bút toán kết chuyển; không khóa sổ khi lệch chưa xử lý.", "bctc": "Đối chiếu bảng cân đối phát sinh, tài sản với nguồn vốn và kết quả với thuyết minh; dẫn mẫu đúng chế độ và không tự chỉnh số để cân.", "to-khai": "Xác định mã biểu mẫu, kỳ và phương pháp thuế; phân loại thuế suất và chỉ tiêu theo nguồn chính thức. Chỉ bàn giao XML đã đối chiếu với cấu trúc và kỳ mục tiêu.", "quyet-toan": "Tách TNDN và TNCN; xem điều chỉnh chi phí, chuyển lỗ, tạm nộp nếu thuộc phạm vi. Không tự chọn thuế suất hoặc ưu đãi thiếu hồ sơ.", "luong": "Tách gross/net, bảo hiểm từng bên, thuế khấu trừ và thực lãnh. Chỉ dùng quy định đúng kỳ, không đoán căn cứ bảo hiểm.", "che-do": "Phân biệt chế độ kế toán với phương pháp thuế. Ghi rõ đầu năm tài chính, loại hình và số lao động tham gia BHXH bình quân. Chỉ kết luận sau khi kiểm văn bản gốc đúng kỳ.", "ocr": "Tách PDF có văn bản khỏi trang cần OCR; đánh dấu ô mờ, giữ dữ liệu tiền dạng số, kiểm số lượng × đơn giá, tiền thuế và tổng từng chứng từ.", "doc-xml": "Phân biệt vai trò người mua/bán; phát hiện mã trùng, ngày lệch, thuế suất và sai số học. Tách trường hợp thay thế/điều chỉnh để người dùng xác minh; không kết luận tình trạng pháp lý chỉ từ tệp.", "rui-ro-hd": "Rà tên/MST, ngày lập và ký, trùng số, thông tin bên bán theo danh mục nguồn. Nêu dấu hiệu, dữ liệu hỗ trợ và cách xác minh; không suy rằng doanh nghiệp nằm trong danh sách rủi ro.", "khop-sao-ke": "Chỉ xác nhận khớp chắc khi có bằng chứng từ số tiền, tham chiếu và ngày; không dùng một giao dịch hai lần; xem riêng trả một phần, trả gộp, dòng không có hóa đơn và hóa đơn chưa thấy tiền.", "nhac-no": "Tính số dư còn phải thu, tách đang quá hạn, đến hạn, sắp đến hạn và chưa tới; soạn lời nhắc dựa trên dữ liệu kiểm được, không tự gửi.", "gop-excel": "Chuẩn hóa tiêu đề, kiểu dữ liệu và đơn vị trước khi gộp. Giữ cột file, sheet, dòng nguồn; không cộng dòng tổng vào chi tiết, liệt kê cấu trúc khác, kiểm tổng từng nguồn và tổng gộp.", "doi-mau": "Kiểm văn bản gốc và hiệu lực; ghi mã chỉ tiêu cũ–mới cùng bằng chứng; tách nhóm đổi tên, gộp, tách, bỏ hoặc mới; không đổi sổ giữa kỳ chỉ vì tên mẫu thay.", "ho-kinh-doanh": "Giữ file gốc, đề xuất tên bản sao, tách từng hộ; chỉ chọn mẫu sổ khi kiểm ngành, kỳ, quy mô và chế độ áp dụng. Không tự điền thiếu hoặc giả định ngưỡng.", "nha-thau": "Xem phạm vi dịch vụ, nơi thực hiện, đối tượng, ngoại tệ, điều khoản net/gross và trách nhiệm nộp. Tách các sắc thuế, nêu căn cứ đúng kỳ, không tự áp tỷ lệ khi thiếu thông tin.", "lich-thue": "Phân biệt hạn khai với hạn nộp, ngày nghỉ và gia hạn chỉ khi đủ điều kiện; ghi múi giờ, đối tượng và căn cứ. Không tự tạo lịch nhắc hoặc nộp.", "dong-tien": "Tính số dư cuối = đầu + thu − chi theo tuần; giữ giả định và nguồn, thử biến động thời điểm thu/chi, chỉ giải thích chênh lệch có bằng chứng."};
const addedSkills=new Set(["che-do", "ocr", "doc-xml", "rui-ro-hd", "khop-sao-ke", "nhac-no", "gop-excel", "doi-mau", "ho-kinh-doanh", "nha-thau", "lich-thue", "dong-tien"]);
const learningSource='https://duyailab.com/nghe/ke-toan/';
const fileCap=20*1024*1024;
function action(label,fn,alt=false){const e=mk('button',label,'action'+(alt?' alt':''));e.type='button';e.addEventListener('click',fn);return e;}
function link(label,url){const e=mk('a',label,'action alt');e.href=url;e.target='_blank';e.rel='noopener noreferrer';return e;}
function download(name,txt,type='text/plain;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([txt],{type}));const a=mk('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function copy(txt,status){
  navigator.clipboard?.writeText(txt).then(()=>status.textContent='Đã sao chép. Dán vào chat và đính kèm các tệp nguồn.',()=>showCopy(txt,status));
  if(!navigator.clipboard)showCopy(txt,status);
}
function showCopy(txt,status){status.textContent='Hãy sao chép yêu cầu dưới đây:';const t=mk('textarea');t.value=txt;t.readOnly=true;status.append(t);t.select();}
function choose(row,focus=false){
  if(selected!==row){selected=row;files=[];run++;render();}
  catalogUI();
  if(focus)$('workflow-name')?.focus();
}
function catalogUI(){
  const e=$('catalog');e.replaceChildren();const query=SkillEngine.norm($('search').value), wanted=$('catalog-group')?.value;let group='',count=0;
  const equivalents={mst:'dki dk mã số thuế mất mã NIBOT',bhxh:'VNPT 600 607 608 630 bảo hiểm xã hội','van-ban':'Word PDF docx công văn giải trình','to-khai':'GTGT VAT Excel XML HTKK 01 GTGT','quyet-toan':'TNCN TNDN quyết toán','gop-excel':'merge excel','ngan-hang':'sao kê ngân hàng'};
  const needles=query.split(' ').filter(Boolean);
  for(const row of catalog){
    if(wanted&&row[1]!==wanted)continue;
    const plain=SkillEngine.norm(row.join(' ')+' '+(equivalents[row[0]]||''));
    if(needles.some(needle=>!plain.includes(needle)))continue;
    count++;
    if(group!==row[1]){group=row[1];e.append(mk('h3',group));}
    const b=mk('button',row[2],'item');b.type='button';b.setAttribute('aria-pressed',String(selected===row));b.onclick=()=>choose(row,true);e.append(b);
  }
  const summary=$('catalog-summary');if(summary)summary.textContent=count+' / '+catalog.length+' mục';
  if(!count)e.append(mk('p','Không tìm thấy mục phù hợp. Thử từ khóa ngắn hơn hoặc đổi nhóm.','hint notice'));
}
function xmlDoc(str){if(/<!DOCTYPE|<!ENTITY/i.test(str))throw Error('XML có khai báo DOCTYPE/ENTITY; không mở loại tệp này.');const d=new DOMParser().parseFromString(str,'text/xml');if(d.getElementsByTagName('parsererror').length)throw Error('XML không hợp lệ về cú pháp.');return d;}
async function getSheets(file){
  if(!file)throw Error('Cần danh sách công nhân và kết quả NIBOT.');
  if(!/\.xlsx?$/i.test(file.name))throw Error('Danh sách công nhân và NIBOT phải là Excel (.xlsx hoặc .xls).');
  return MstHtkk.tables(XLSX,new Uint8Array(await file.arrayBuffer()));
}
function render(){
  const [id,group,title,desc,inputLabels,out]=selected; const work=$('work');work.dataset.draftScope=id;
  work.replaceChildren(mk('span',group+' · '+(localModes[id]||(addedSkills.has(id)?'Hướng dẫn thực hành':'Xử lý cùng Skill Kế Toán')),'badge'));
  queueMicrotask(()=>document.dispatchEvent(new Event('workbench:draft-scope')));
  const heading=mk('h2',title);heading.id='workflow-name';heading.tabIndex=-1;work.append(heading,mk('p',desc,'subtitle'));
  const target=typeof WorkflowRegistry!=='undefined'?WorkflowRegistry.get(id):null;
  if(target&&target.release!=='candidate'&&target.route&&target.route!=='/#mst'){const own=mk('div',undefined,'row');const a=mk('a','Mở công cụ · '+target.status,'action');a.href=target.route;own.append(a);work.append(own);}
  if(id==='quyet-toan'){const own=mk('div',undefined,'row');const a=mk('a','Rà nguồn TNDN','action alt');a.href='/tndn.html';own.append(a);work.append(own);}
  if(id!=='mst'){
   work.append(mk('h3','Tệp đầu vào'));
   work.append(mk('p','Tệp chỉ ở trong trình duyệt. Không có tệp nào tự chuyển sang chat.','hint'));
  }else work.append(mk('p','Tệp chỉ được xử lý trên máy bạn.','hint'));
  const status=mk('p','','status'), area=mk('section');status.setAttribute('role','status');area.setAttribute('aria-live','polite');
  const names=[];
  function put(index,arr){
    const can=f=>id==='mst'?(index===2?/\.xls$/i:/\.xlsx?$/i).test(f.name):id==='to-khai'?/\.xml$/i.test(f.name):['van-ban','ocr'].includes(id)||/\.(xlsx?|xml)$/i.test(f.name);
    const valid=arr.filter(f=>f.size<=fileCap&&can(f));
    if(valid.length!==arr.length){status.textContent='Có tệp sai định dạng yêu cầu hoặc vượt 20 MiB.';}
    else status.textContent='';
    files[index]=valid;globalThis.WorkDraftFiles?.note('work-source-'+index,valid);names[index].textContent=valid.map(f=>f.name).join(', ')||'Chưa chọn tệp';
    run++;area.replaceChildren();
  }
  inputLabels.split('|').forEach((label,index)=>{
    const slot=mk('label',undefined,'drop'),input=mk('input');input.type='file';input.id='work-source-'+index;input.multiple=!(id==='mst');
    if(id==='mst'&&index<2)input.accept='.xlsx,.xls';
    if(id==='mst'&&index===2)input.accept='.xls';
    if(id==='to-khai')input.accept='.xml';
    if(!['mst','to-khai','van-ban','ocr'].includes(id))input.accept='.xlsx,.xls,.xml';
    input.onchange=()=>put(index,Array.from(input.files));names[index]=mk('small','Chưa chọn tệp');
    slot.append(mk('strong',label),input,names[index]);slot.ondragover=e=>{e.preventDefault();slot.classList.add('over');};slot.ondragleave=()=>slot.classList.remove('over');
    slot.ondrop=e=>{e.preventDefault();slot.classList.remove('over');const items=Array.from(e.dataTransfer.files);put(index,input.multiple?items:items.slice(0,1));};work.append(slot);
  });
  if(id==='mst'){
    work.append(action('Lọc và tải Excel (.xls)',async()=>{
      const token=++run;
      area.replaceChildren();
      if(!files[0]?.[0]||!files[1]?.[0]||!files[2]?.[0]){status.textContent='Chọn đủ danh sách công nhân, kết quả NIBOT và bảng kê 05ĐK-TH .xls trống.';return;}
      status.textContent='Đang đối chiếu CCCD và điền mẫu trên thiết bị…';
      try{
       const [w,n,blank]=await Promise.all([getSheets(files[0][0]),getSheets(files[1][0]),files[2][0].arrayBuffer()]);
       if(token!==run)return;
       const matched=SkillEngine.processMst(w,n,true), fill=MstHtkk.fill(XLSX,new Uint8Array(blank),matched.candidates,true), count=fill.values.length;
       const review=[...matched.exceptions,...fill.held], bar=mk('div',undefined,'row');
       if(fill.bytes){
        const name='Bang_Ke_05DK_TH_'+count+'_nguoi.xls', get=()=>download(name,fill.bytes,'application/vnd.ms-excel');
        bar.append(action('Tải lại Excel (.xls)',get,true));area.append(bar);get();
       }
       for(const note of matched.warnings)area.append(mk('p',note,'hint'));
       if(review.length){
        const why=mk('details'), totals=new Map();
        for(const row of review)totals.set(row.why,(totals.get(row.why)||0)+1);
        why.append(mk('summary',review.length+' dòng chưa điền · Xem lý do'));
        const list=mk('ul');for(const [reason,n] of [...totals].sort((a,b)=>b[1]-a[1]))list.append(mk('li',n+' · '+reason));why.append(list);
        const refs=mk('details');refs.append(mk('summary','Xem dòng cần sửa trong file nguồn'));
        const rows=mk('ul');for(const row of review.slice(0,200))rows.append(mk('li',row.source+' · '+row.why));refs.append(rows);
        if(review.length>200)refs.append(mk('p','Hiển thị 200 dòng đầu. Sửa dữ liệu nguồn và chạy lại để rà các dòng còn lại.'));
        why.append(refs);area.append(why);
       }
       status.textContent=count?'Đã điền '+count+' người vào bảng kê.':review.length?'Chưa xuất Excel. Xem các dòng cần sửa bên dưới.':'Không có người cần điền vào bảng kê.';
       if(fill.bytes)area.append(mk('p','Chưa thử nhập file vào HTKK.','hint'));

      }catch(e){if(token===run)status.textContent=e?.message||'Không xử lý được ba tệp.';}
    }));
    work.append(status,area);
    return;
  }
  if(id==='to-khai'){
    work.append(action('Kiểm tra cú pháp XML',async()=>{
      const token=++run;const xf=files.flat().filter(f=>/\.xml$/i.test(f.name));
      if(!xf.length){status.textContent='Thả ít nhất một tệp .xml để kiểm tra.';return;}
      status.textContent='Đang đọc XML…';const lines=[];
      for(const f of xf){try{const d=xmlDoc(await f.text()), r=d.documentElement;lines.push(f.name+' | Đọc được XML | Phần tử gốc: '+r.localName+' | Namespace: '+(r.namespaceURI||'(không có)'));}catch(e){lines.push(f.name+' | '+e.message);}}
      if(token!==run)return;const ul=mk('ul');lines.forEach(l=>ul.append(mk('li',l)));
      area.replaceChildren(mk('h3','Kết quả kiểm tra cú pháp'),ul,mk('p','Chưa kiểm XSD, nghiệp vụ, chữ ký hoặc nhập HTKK.','hint'),action('Tải báo cáo Excel',()=>XlsxWorkflow.save('kiem-tra-cu-phap-xml.xlsx',{KiemTra:[['Kết quả kiểm tra cú pháp'],...lines.map(l=>[l])]})));status.textContent='Đã kiểm tra '+xf.length+' tệp XML.';
    }));
  }
  if(id==='van-ban'){
    work.append(mk('h3','Soạn văn bản theo hồ sơ'),mk('p','Chọn Word, PDF hoặc gửi yêu cầu đối chiếu biểu mẫu theo định dạng cơ quan tiếp nhận.'),link('Mở Soạn văn bản','/document.html'));
    return;
  }
  work.append(status,area);
  const guide=mk('div',undefined,'notice');guide.append(mk('h3','Xử lý đầy đủ theo skill'),mk('p','Đầu ra mong muốn: '+out),mk('p','Sao chép yêu cầu, mở chat riêng, dán và đính kèm tệp cần xử lý. Trang không đọc hay tự gửi tệp cho AI ở bước này.'));
  if(workflowRules[id]) guide.append(mk('p','Cần kiểm: '+workflowRules[id]));
  const bar=mk('div',undefined,'row');bar.append(action('Sao chép yêu cầu',()=>{
    const instruction='Dùng '+(id==='mst'?'bot Đăng ký MST':('skill '+title))+' để xử lý các tệp tôi đính kèm. Đầu vào: '+inputLabels.split('|').join(', ')+'. Đầu ra: '+out+' Kiểm tra đúng đơn vị, kỳ và mẫu; giữ nguyên file gốc, báo phần chưa kiểm hoặc mâu thuẫn. Không tự ký, nộp hay gửi hồ sơ.';
    copy(instruction+(workflowRules[id]?' Kiểm riêng: '+workflowRules[id]:''),status);
  },true),link('Mở ChatGPT',dot));if(addedSkills.has(id)) bar.append(link('Nguồn tham khảo',learningSource));guide.append(bar);work.append(guide);
}
const groupSelect=$('catalog-group');
if(groupSelect){
 for(const g of new Set(catalog.map(row=>row[1]))){const option=mk('option',g);option.value=g;groupSelect.append(option);}
 groupSelect.addEventListener('change',catalogUI);
}
$('search').addEventListener('input',catalogUI);
for(const a of document.querySelectorAll('a[href="#mst"]'))a.addEventListener('click',()=>choose(catalog[0]));
window.addEventListener('hashchange',()=>{if(location.hash==='#mst')choose(catalog[0]);});
catalogUI();render();
if(location.hash==='#mst')requestAnimationFrame(()=>$('mst')?.scrollIntoView({block:'start'}));
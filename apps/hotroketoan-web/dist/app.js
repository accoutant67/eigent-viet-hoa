'use strict';
const catalog=[["mst","Thuế","Đăng ký MST 05ĐK-TH","Lọc hồ sơ đăng ký lần đầu từ danh sách công nhân và NIBOT.","Danh sách công nhân|Kết quả NIBOT|Mẫu 05ĐK-TH trống","Ứng viên và ngoại lệ; bản chính cần kiểm mẫu HTKK."],["doi-mst","Thuế","Đối chiếu danh sách có / chưa có MST","Cập nhật hai danh sách mà không thay đổi bố cục.","Danh sách chưa có MST|Kết quả NIBOT|Danh sách đã có MST","Hai bảng theo đúng mẫu gốc và thống kê đối chiếu."],["to-khai","Thuế","Tờ khai thuế","Rà kỳ, chỉ tiêu và đầu vào trước khi lập bản nháp.","Dữ liệu kỳ kê khai|Biểu mẫu hoặc tờ khai","Tờ khai dự thảo và chênh lệch cần kiểm tra."],["quyet-toan","Thuế","Quyết toán thuế","Đối chiếu theo người và kỳ; tách thực lãnh với thu nhập chịu thuế.","Bảng lương hoặc chứng từ|Mẫu quyết toán","Bảng tổng hợp và hồ sơ dự thảo."],["phap-luat","Thuế","Kiểm tra hiệu lực văn bản","Đối chiếu văn bản và biểu mẫu theo đúng kỳ.","Văn bản hoặc hồ sơ cần rà","Bảng căn cứ, thời điểm hiệu lực và tác động."],["nha-thau","Thuế","Thuế nhà thầu nước ngoài","Rà hợp đồng và nghĩa vụ thuế theo bản chất giao dịch.","Hợp đồng và chứng từ thanh toán|Thông tin bên cung cấp","Bảng căn cứ, số tính dự thảo và điểm cần xác minh."],["lich-thue","Thuế","Lịch nghĩa vụ thuế","Lập lịch khai, nộp và quyết toán theo kỳ.","Thông tin năm tài chính và phương pháp kê khai|Các kỳ hoặc loại hồ sơ cần kiểm","Lịch dự kiến, căn cứ và hạn cần xác nhận."],["hoa-don","Hóa đơn & kho","Kiểm tra hóa đơn","Rà nguồn XML/PDF, số hóa đơn, kỳ, thuế và trùng.","Hóa đơn hoặc bảng kê","Danh sách lỗi và bảng kê đối chiếu."],["kho","Hóa đơn & kho","Nhập xuất tồn","Rà tồn theo mã, số lượng, giá và tổng khớp chứng từ.","Workbook kho|Hóa đơn / chứng từ","Bản cập nhật và chênh lệch tồn."],["tao-ma","Hóa đơn & kho","Mã hàng và chứng từ","Giữ mã đã thống nhất và tránh trùng mã mới.","Danh mục mã|Danh sách cần cấp mã","Danh mục đề xuất và trường hợp cần duyệt."],["ocr","Hóa đơn & kho","Trích bảng từ PDF và ảnh","Chuyển chứng từ ra bảng có thể đối chiếu từng dòng.","PDF/ảnh hóa đơn hoặc báo giá","Bảng kê có file, trang nguồn và ngoại lệ."],["doc-xml","Hóa đơn & kho","Đọc hóa đơn XML hàng loạt","Lấy trường và dòng hàng từ hóa đơn XML có sẵn.","Tệp XML hóa đơn nguồn","Bảng mua vào/bán ra và lỗi cần rà."],["rui-ro-hd","Hóa đơn & kho","Rà dấu hiệu rủi ro hóa đơn","Gắn cờ dữ liệu cần người kiểm, không suy đoán vi phạm.","Bảng kê đầu vào và chứng từ|Thông tin doanh nghiệp đã xác minh","Danh sách lý do và trường cần kiểm."],["luong","Nhân sự & lương","Tiền lương và chấm công","Đối chiếu công, thực lãnh, phụ cấp và các khoản trích.","Bảng chấm công / bảng lương|Mẫu đầu ra","Bảng lương hoặc bảng đối chiếu theo kỳ."],["bhxh","Nhân sự & lương","Hồ sơ BHXH","Chuẩn bị tăng, giảm và rà các mẫu 600, 607, 608, 630.","Hồ sơ người lao động|Mẫu BHXH","Bộ dự thảo và danh sách trường thiếu."],["nhan-su","Nhân sự & lương","Hồ sơ nhân sự và CCCD","Đối chiếu định danh và hồ sơ theo đúng đơn vị.","Danh sách lao động|Hồ sơ nguồn","Danh sách đối chiếu, trường hợp mâu thuẫn."],["hop-dong","Nhân sự & lương","Hợp đồng và quyết định","Điền bản sao theo mẫu, giữ bố cục và đúng hiệu lực.","Mẫu Word|Dữ liệu nhân sự","Bộ dự thảo theo người, có kiểm tra đủ hồ sơ."],["phan-ca","Nhân sự & lương","Phân ca làm việc","Kiểm tra khung giờ, lịch bận và số người mỗi ca.","Danh sách và lịch bận|Mẫu lịch","Lịch đề xuất và các ca thiếu người."],["hach-toan","Kế toán & kiểm soát","Hạch toán","Xác định chế độ, số hiệu tài khoản và kiểm Nợ = Có.","Chứng từ nghiệp vụ","Bút toán đề xuất và phần cần xác minh."],["ngan-hang","Kế toán & kiểm soát","Ngân hàng và công nợ","Rà thu chi, khoản đối ứng và chứng từ còn thiếu.","Sao kê|Sổ công nợ hoặc sổ tiền","Bảng đối chiếu và giao dịch chưa khớp."],["tai-san","Kế toán & kiểm soát","Tài sản và công cụ dụng cụ","Rà ghi tăng, giảm, khấu hao hoặc phân bổ.","Danh mục tài sản|Chứng từ","Bảng rà tài sản và bút toán dự thảo."],["bctc","Kế toán & kiểm soát","Báo cáo tài chính","Đối chiếu sổ và chỉ tiêu, không tự chỉnh số cho cân.","Sổ kế toán / cân đối|Mẫu báo cáo","Bản dự thảo và danh mục chênh lệch."],["kiem-tra","Kế toán & kiểm soát","Kiểm tra độc lập","Kiểm tra đủ dòng, công thức, số tổng và cấu trúc.","Tệp đầu ra|Tệp nguồn hoặc mẫu","Báo cáo sai lệch và cách kiểm lại."],["ke-toan-truong","Kế toán & kiểm soát","Rà soát cuối kỳ","Gom các việc cần duyệt trước khi chốt.","Bộ hồ sơ đang rà","Danh sách phát hiện và việc cần xử lý trước."],["che-do","Kế toán & kiểm soát","Chọn chế độ kế toán","Xác định chế độ và bộ sổ theo quy mô, kỳ và phương pháp thuế.","Thông tin quy mô và năm tài chính|Chế độ và báo cáo đang dùng","Ma trận lựa chọn và căn cứ cần xác minh."],["khop-sao-ke","Kế toán & kiểm soát","Ghép sao kê với hóa đơn","Rà các khoản đúng, lệch, gộp, thiếu và chưa xác định.","Sao kê đã xuất|Bảng hóa đơn/công nợ","Bảng ghép có lý do và dòng nguồn."],["nhac-no","Kế toán & kiểm soát","Tuổi nợ và nháp nhắc thanh toán","Lọc theo ngày chốt và tình trạng thu thực tế.","Bảng công nợ có ngày đến hạn|Bảng thanh toán đối chiếu","Bảng tuổi nợ và nháp tin theo từng đối tượng."],["gop-excel","Kế toán & kiểm soát","Gộp báo cáo Excel nhiều nguồn","Gom bảng nhiều kỳ hoặc đơn vị, giữ đường truy ngược.","Các workbook báo cáo|Mẫu đầu ra nếu có","Tệp tổng hợp, tổng đối chiếu và lỗi cấu trúc."],["doi-mau","Kế toán & kiểm soát","Đối chiếu chỉ tiêu khi đổi chế độ","Lập bảng chuyển đổi mẫu cũ–mới theo từng kỳ.","Mẫu cũ|Mẫu mới và văn bản gốc","Bảng ánh xạ, chỉ tiêu chưa đủ căn cứ và việc chuyển đổi."],["dong-tien","Kế toán & kiểm soát","Dòng tiền 13 tuần và ngân sách","Dự báo tiền, thử kịch bản thu chậm và so kế hoạch–thực tế.","Số dư đầu kỳ và lịch thu chi|Kế hoạch hoặc số thực tế","Bảng dòng tiền, tuần thiếu hụt và chênh lệch."],["van-ban","Hồ sơ & văn bản","Công văn và giải trình","Lập dự thảo bám tài liệu và dòng thời gian.","Hồ sơ hoặc thông báo|Mẫu công văn","Dự thảo và chứng cứ còn thiếu."],["nghiem-thu","Hồ sơ & văn bản","Biên bản nghiệm thu","Đối chiếu tên, khối lượng, thời điểm và người ký.","Mẫu biên bản|Chứng từ hoặc hợp đồng","Biên bản dự thảo đúng mẫu."],["phieu-chi","Hồ sơ & văn bản","Bảng kê và phiếu chi","Rà đối tượng, chứng từ và số tiền theo kỳ.","Bảng kê nguồn|Mẫu phiếu chi","Phiếu chi dự thảo, không xác nhận đã chi."],["bieu-mau","Hồ sơ & văn bản","Biểu mẫu và đối chiếu tệp","Giữ tên sheet, định dạng, công thức và vùng in.","Tệp mẫu|Dữ liệu cần điền hoặc bản đối chiếu","Bản sao hoàn chỉnh và ghi chú sai lệch."],["doanh-nghiep","Hồ sơ & văn bản","Hồ sơ pháp lý doanh nghiệp","Rà văn bản theo đúng đơn vị, thời kỳ và thẩm quyền.","Hồ sơ gốc|Mẫu văn bản","Dự thảo hồ sơ và điều kiện cần xác minh."],["quan-ly","Hồ sơ & văn bản","Quản lý và đóng gói hồ sơ","Sắp bộ tệp, đặt tên, kiểm đủ trước khi giao.","Các tệp cần tổ chức","Gói hồ sơ đã kiểm và danh mục tệp."],["ho-kinh-doanh","Hồ sơ & văn bản","Chứng từ và sổ hộ kinh doanh","Tổ chức chứng từ theo hộ, tháng và nhóm hoạt động.","Chứng từ nguồn|Mẫu sổ đang sử dụng","Danh mục có nguồn và dự thảo sổ đúng đối tượng."],["mausbot","Hệ thống","Vận hành MausBot","Theo dõi skill, test và phạm vi XML/HTKK.","Mô tả, log hoặc tệp kiểm thử","Kết quả kiểm thử có phạm vi, không tự merge."]];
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
function catalogUI(){
  const e=$('catalog');e.replaceChildren(); const query=SkillEngine.norm($('search').value); let group='';
  for(const row of catalog){if(query&&!SkillEngine.norm(row.join(' ')).includes(query))continue;if(group!==row[1]){group=row[1];e.append(mk('h3',group));}
    const b=mk('button',row[2],'item');b.type='button';b.setAttribute('aria-pressed',String(selected===row));b.onclick=()=>{selected=row;files=[];run++;render();catalogUI();$('workflow-name').focus();};e.append(b);}
  if(!e.children.length)e.append(mk('p','Không tìm thấy skill phù hợp.','hint notice'));
}
function xmlDoc(str){if(/<!DOCTYPE|<!ENTITY/i.test(str))throw Error('XML có khai báo DOCTYPE/ENTITY; không mở loại tệp này.');const d=new DOMParser().parseFromString(str,'text/xml');if(d.getElementsByTagName('parsererror').length)throw Error('XML không hợp lệ về cú pháp.');return d;}
const els=(d,tag)=>Array.from(d.getElementsByTagNameNS('*',tag));
const decode=new TextDecoder();
async function zipReader(file){
  const buf=await file.arrayBuffer(), v=new DataView(buf);let end=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===buf.byteLength){end=i;break;}
  if(end<0)throw Error('Không đọc được gói Excel.');
  let off=v.getUint32(end+16,true);const count=v.getUint16(end+10,true), entries=new Map();
  if(count>2500)throw Error('Workbook có quá nhiều thành phần.');
  for(let i=0;i<count;i++){
    if(v.getUint32(off,true)!==0x02014b50)throw Error('Gói Excel bị lỗi.');
    const method=v.getUint16(off+10,true), n=v.getUint32(off+20,true), size=v.getUint32(off+24,true), len=v.getUint16(off+28,true), start=v.getUint32(off+42,true);
    const path=decode.decode(new Uint8Array(buf,off+46,len));
    entries.set(path,{method,n,size,start});off+=46+len+v.getUint16(off+30,true)+v.getUint16(off+32,true);
  }
  let total=0;
  return async function(path,optional=false){
    const en=entries.get(path);if(!en){if(optional)return null;throw Error('Thiếu nội dung workbook: '+path);}
    if(en.size>18*1024*1024||total+en.size>45*1024*1024)throw Error('Nội dung Excel quá lớn để xử lý trong trình duyệt.');
    total+=en.size;
    const p=en.start;if(v.getUint32(p,true)!==0x04034b50||v.getUint16(p+6,true)&1)throw Error('Gói Excel bị lỗi hoặc có mật khẩu.');
    const start=p+30+v.getUint16(p+26,true)+v.getUint16(p+28,true);
    const bytes=new Uint8Array(buf,start,en.n);
    if(en.method===0&&bytes.length===en.size)return decode.decode(bytes);
    if(en.method!==8||typeof DecompressionStream==='undefined')throw Error('Định dạng nén không được hỗ trợ; hãy xuất CSV UTF-8.');
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const out=new Uint8Array(en.size);let pos=0;
    try{while(true){const q=await reader.read();if(q.done)break;if(pos+q.value.length>en.size)throw Error('Dữ liệu nén có kích thước bất thường.');out.set(q.value,pos);pos+=q.value.length;}}finally{await reader.cancel().catch(()=>{});}
    if(pos!==en.size)throw Error('Dữ liệu Excel bị thiếu.');return decode.decode(out);
  };
}
const colNo=s=>{let i=0;for(const c of (s.match(/^[A-Z]{1,3}/)||[''])[0])i=i*26+c.charCodeAt(0)-64;return i-1;};
async function getSheets(file){
  if(!file)throw Error('Cần danh sách công nhân và kết quả NIBOT.');
  if(/\.csv$|\.tsv$/i.test(file.name))return [{name:file.name,rows:SkillEngine.csv(await file.text())}];
  if(!/\.xlsx$/i.test(file.name))throw Error('Bước này đọc .xlsx hoặc .csv/.tsv. Mẫu HTKK .xls được giữ nguyên, chưa chỉnh trực tiếp.');
  const read=await zipReader(file);
  const wb=xmlDoc(await read('xl/workbook.xml')), rel=xmlDoc(await read('xl/_rels/workbook.xml.rels'));
  const ss=await read('xl/sharedStrings.xml',true);const strings=ss?els(xmlDoc(ss),'si').map(s=>els(s,'t').map(t=>t.textContent).join('')):[];
  const refs=new Map(els(rel,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const out=[];let n=0;
  for(const sh of els(wb,'sheet')){
    const id=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    const raw=refs.get(id)||'';const path=raw.startsWith('/')?raw.slice(1):'xl/'+raw;
    if(!/^xl\/worksheets\/[^/]+\.xml$/.test(path))throw Error('Có sheet không phải bảng tính tiêu chuẩn.');
    const rows=[];
    for(const r of els(xmlDoc(await read(path)),'row')){
      const at=Number(r.getAttribute('r'))-1;if(!Number.isInteger(at)||at<0||at>50000||++n>50000)throw Error('Workbook vượt giới hạn 50.000 dòng.');
      const row=[];
      for(const c of els(r,'c')){
        const i=colNo(c.getAttribute('r')||''), t=c.getAttribute('t');
        if(i<0||i>=1024)continue;
        const val=els(c,'v')[0]?.textContent||'';
        row[i]=t==='s'?(strings[Number(val)]||''):t==='inlineStr'?els(c,'t').map(k=>k.textContent).join(''):val;
      }rows[at]=Array.from(row,x=>x??'');
    }
    out.push({name:sh.getAttribute('name')||'Sheet',rows:Array.from(rows,r=>r||[])});
  }
  return out;
}
function reportMst(result,area,base){
  const sc=mk('div',undefined,'stats');
  for(const [k,label] of [['source','Dòng công nhân'],['unique','CCCD duy nhất'],['known','Có kết quả MST'],['duplicate','Dòng lặp CCCD'],['claims','Ứng viên dự kiến'],['indeterminate','CCCD cần rà'],['invalid','Dòng sai CCCD'],['badNibot','Dòng NIBOT lỗi mã'],['skipped','Sheet chưa đọc']]){
    const d=mk('div');d.append(mk('b',result.counts[k]),mk('span',label));sc.append(d);
  }
  const aux=mk('div',undefined,'row'), fields=['Họ và tên','CCCD','Ngày sinh (dữ liệu gốc)','Giới tính','Địa chỉ nguồn','Tham chiếu dòng'];
  const map=r=>[r.name,r.id,r.dob,r.sex,r.address,r.source];
  aux.append(action('Tải ứng viên CSV',()=>download(base+'_ung_vien.csv',SkillEngine.safeCsv([fields,...result.candidates.map(map)]),'text/csv;charset=utf-8')),
    action('Tải ngoại lệ CSV',()=>download(base+'_ngoai_le.csv',SkillEngine.safeCsv([[...fields,'Lý do'],...result.exceptions.map(r=>[...map(r),r.why])]),'text/csv;charset=utf-8'),true));
  area.replaceChildren(mk('h3','Kết quả đối chiếu sơ bộ'),sc,aux,mk('p','CSV không phải biểu mẫu HTKK. Chưa xác minh địa chỉ hành chính, chưa điền mẫu .xls, chưa kiểm tra nhập HTKK. Nếu mở CSV trong Excel, hãy nhập cột CCCD dưới dạng Văn bản để giữ số 0 đầu.','hint'));
}
function demo(){
  const w=[['STT','Họ và tên','Số CCCD','Ngày sinh','Giới tính','Địa chỉ'],['1','Người mẫu A','000000000001','01/01/2000','Nam','Địa chỉ mẫu'],['2','Người mẫu B','000000000002','01/01/2000','Nữ','Địa chỉ mẫu'],['3','Người mẫu B','000000000002','01/01/2000','Nữ','Địa chỉ mẫu'],['4','Người mẫu C','000000000003','01/01/2000','Nam','Địa chỉ mẫu'],['5','Người mẫu C','000000000004','01/01/2000','Nam','Địa chỉ mẫu'],['6','Người mẫu D','','01/01/2000','Nữ','Địa chỉ mẫu']];
  const n=[['MST tra cứu','Mã số thuế','Tình trạng'],['000000000001','0000000000','Kết quả thử']];
  return SkillEngine.processMst([{name:'Công nhân giả lập',rows:w}],[{name:'NIBOT giả lập',rows:n}],true);
}
function render(){
  const [id,group,title,desc,inputLabels,out]=selected; const work=$('work');
  work.replaceChildren(mk('span',group+' · '+(localModes[id]||(addedSkills.has(id)?'Hướng dẫn thực hành':'Xử lý cùng Skill Kế Toán')),'badge'));
  const heading=mk('h2',title);heading.id='workflow-name';heading.tabIndex=-1;work.append(heading,mk('p',desc,'subtitle'));
  const target=typeof WorkflowRegistry!=='undefined'?WorkflowRegistry.get(id):null;
  if(target&&target.route&&target.route!=='/#mst'){const own=mk('div',undefined,'row');const a=mk('a','Mở công cụ · '+target.status,'action');a.href=target.route;own.append(a);work.append(own);}
  if(id==='quyet-toan'){const own=mk('div',undefined,'row');const a=mk('a','Rà nguồn TNDN','action alt');a.href='/tndn.html';own.append(a);work.append(own);}
  work.append(mk('h3','Tệp đầu vào'));
  const hint=mk('p','Tệp chỉ ở trong trình duyệt. Không có tệp nào tự chuyển sang chat.','hint');work.append(hint);
  const status=mk('p','','status'), area=mk('section');status.setAttribute('role','status');area.setAttribute('aria-live','polite');
  const names=[];
  function put(index,arr){
    const valid=arr.filter(f=>f.size<=fileCap);
    if(valid.length!==arr.length){status.textContent='Có tệp vượt 20 MiB, chưa nhận tệp đó.';}
    else status.textContent='';
    files[index]=valid;names[index].textContent=valid.map(f=>f.name).join(', ')||'Chưa chọn tệp';
    run++;area.replaceChildren();
  }
  inputLabels.split('|').forEach((label,index)=>{
    const slot=mk('label',undefined,'drop'),input=mk('input');input.type='file';input.multiple=!(id==='mst');
    if(id==='mst'&&index<2)input.accept='.xlsx,.csv,.tsv';
    if(id==='mst'&&index===2)input.accept='.xls,.xlsx';
    input.onchange=()=>put(index,Array.from(input.files));names[index]=mk('small','Chưa chọn tệp');
    slot.append(mk('strong',label),input,names[index]);slot.ondragover=e=>{e.preventDefault();slot.classList.add('over');};slot.ondragleave=()=>slot.classList.remove('over');
    slot.ondrop=e=>{e.preventDefault();slot.classList.remove('over');const items=Array.from(e.dataTransfer.files);put(index,input.multiple?items:items.slice(0,1));};work.append(slot);
  });
  if(id==='mst'){
    const line=mk('label',undefined,'drop');const confirm=mk('input');confirm.type='checkbox';confirm.style.width='auto';line.append(confirm,document.createTextNode(' NIBOT đã bao phủ đầy đủ nhóm có MST của kỳ này'));work.append(line);
    confirm.onchange=()=>{run++;area.replaceChildren();};
    const buttons=mk('div',undefined,'row');
    buttons.append(action('Đối chiếu tại chỗ',async()=>{
      const token=++run;status.textContent='Đang đọc hai bảng…';area.replaceChildren();
      try{const [w,n]=await Promise.all([getSheets(files[0]?.[0]),getSheets(files[1]?.[0])]);if(token!==run)return;reportMst(SkillEngine.processMst(w,n,confirm.checked),area,'05DK_TH_SO_BO');status.textContent='Đã đối chiếu hai tệp. Mẫu HTKK chưa bị sửa.';}catch(e){if(token===run)status.textContent=e?.message||'Không đọc được tệp.';}
    }),action('Thử bằng dữ liệu giả',()=>{run++;reportMst(demo(),area,'GIA_LAP_05DK_TH');status.textContent='Đang xem dữ liệu giả lập.';},true));work.append(buttons);
  }
  if(id==='to-khai'){
    work.append(action('Kiểm tra cú pháp XML',async()=>{
      const token=++run;const xf=files.flat().filter(f=>/\.xml$/i.test(f.name));
      if(!xf.length){status.textContent='Thả ít nhất một tệp .xml để kiểm tra.';return;}
      status.textContent='Đang đọc XML…';const lines=[];
      for(const f of xf){try{const d=xmlDoc(await f.text()), r=d.documentElement;lines.push(f.name+' | Đọc được XML | Phần tử gốc: '+r.localName+' | Namespace: '+(r.namespaceURI||'(không có)'));}catch(e){lines.push(f.name+' | '+e.message);}}
      if(token!==run)return;const ul=mk('ul');lines.forEach(l=>ul.append(mk('li',l)));
      area.replaceChildren(mk('h3','Kết quả kiểm tra cú pháp'),ul,mk('p','Chưa kiểm XSD, nghiệp vụ, chữ ký hoặc nhập HTKK.','hint'),action('Tải báo cáo',()=>download('kiem-tra-cu-phap-xml.txt',lines.join('\n'))));status.textContent='Đã kiểm tra '+xf.length+' tệp XML.';
    }));
  }
  if(id==='van-ban'){
    work.append(mk('h3','Soạn khung công văn / giải trình'));
    const fields=[['donvi','Đơn vị lập'],['noinhan','Kính gửi'],['trichyeu','Trích yếu'],['sukien','Sự việc và căn cứ đã xác minh'],['dexuat','Nội dung giải trình / đề nghị']];
    const inputs={};fields.forEach(([k,l])=>{const p=mk('label',l,'drop');const input=mk('textarea');input.rows=2;input.style.minHeight='0';p.append(input);inputs[k]=input;work.append(p);});
    work.append(action('Tạo khung văn bản',()=>{
      const values=Object.fromEntries(fields.map(([k])=>[k,inputs[k].value.trim()]));
      if(!values.sukien&&!values.dexuat){status.textContent='Nhập sự việc hoặc đề nghị trước khi tạo.';return;}
      const q=k=>values[k]||'[Cần bổ sung]';
      const content=['BẢN NHÁP – CHƯA KÝ',q('donvi'),'Số: [Cần bổ sung]','Ngày: [Cần bổ sung]','','V/v: '+q('trichyeu'),'Kính gửi: '+q('noinhan'),'','1. Sự việc và căn cứ',q('sukien'),'','2. Nội dung giải trình / đề nghị',q('dexuat'),'','Nơi nhận: [Cần bổ sung]','Người ký và chức danh: [Cần xác minh]'].join('\n');
      const pre=mk('textarea');pre.rows=14;pre.value=content;
      area.replaceChildren(mk('h3','Khung văn bản dự thảo'),pre,action('Tải bản nháp TXT',()=>download('cong-van-du-thao.txt',pre.value)));status.textContent='Đã tạo khung từ nội dung bạn nhập; chưa đọc tệp và chưa điền mẫu Word.';
    }));
  }
  work.append(status,area);
  const guide=mk('div',undefined,'notice');guide.append(mk('h3','Xử lý đầy đủ theo skill'),mk('p','Đầu ra mong muốn: '+out),mk('p','Sao chép yêu cầu, mở chat riêng, dán và đính kèm tệp cần xử lý. Trang không đọc hay tự gửi tệp cho AI ở bước này.'));
  if(workflowRules[id]) guide.append(mk('p','Cần kiểm: '+workflowRules[id]));
  const bar=mk('div',undefined,'row');bar.append(action('Sao chép yêu cầu',()=>{
    const instruction='Dùng '+(id==='mst'?'bot Đăng ký MST':('skill '+title))+' để xử lý các tệp tôi đính kèm. Đầu vào: '+inputLabels.split('|').join(', ')+'. Đầu ra: '+out+' Kiểm tra đúng đơn vị, kỳ và mẫu; giữ nguyên file gốc, báo phần chưa kiểm hoặc mâu thuẫn. Không tự ký, nộp hay gửi hồ sơ.';
    copy(instruction+(workflowRules[id]?' Kiểm riêng: '+workflowRules[id]:''),status);
  },true),link('Mở ChatGPT',dot));if(addedSkills.has(id)) bar.append(link('Nguồn tham khảo',learningSource));guide.append(bar);work.append(guide);
}
$('search').addEventListener('input',catalogUI);catalogUI();render();
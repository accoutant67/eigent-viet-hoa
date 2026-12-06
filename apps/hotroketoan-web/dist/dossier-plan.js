'use strict';
const DossierPlan=(()=>{
 const fold=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();
 const src=Object.freeze({
  forms:'https://vanban.chinhphu.vn/?docid=219358&pageid=27160',
  hk:'https://xaydungchinhsach.chinhphu.vn/bieu-mau-dang-ky-ho-kinh-doanh-11926091009173649.htm',
  dn:'https://xaydungchinhsach.chinhphu.vn/dang-ky-doanh-nghiep-chi-tiet-80-bieu-mau-119260910102204737.htm',
  decree:'https://vanban.chinhphu.vn/?docid=214334&pageid=27160',
  amendment:'https://vanban.chinhphu.vn/?docid=218986&pageid=27160',
  tax:'https://vanban.chinhphu.vn/?docid=218974&pageid=27160',
  reg:'https://vanban.chinhphu.vn/?docid=218839&pageid=27160',
  htkk:'https://www.gdt.gov.vn/wps/portal/home/hotrokekhai',
  bhx:'https://baohiemxahoi.gov.vn/dich-vu-cong/Pages/default.aspx?ItemId=3',
  bhxAll:'https://baohiemxahoi.gov.vn/dich-vu-cong/Pages/default.aspx',
  law:'https://vanban.chinhphu.vn/?docid=198540&lang=vi&pageid=27160'
 });
 const links=(...xs)=>xs.map(([label,k])=>({label,url:src[k]}));
 const plan=(key,title,checklist,sources,form=null)=>({kind:'checklist',key,title,form,checklist,sources});
 const mark=(num,appendix)=>num==null?null:'Mẫu số '+num+' · Phụ lục '+appendix+' (tham chiếu 28/2026/VBHN-TT-BTC)';
 const specificHk=/ho kinh doanh/;
 const corporate=/cong ty|doanh nghiep|chi nhanh|van phong dai dien|dia diem kinh doanh/;
 const create=/thanh lap|\blap ho|\blap cong ty|dang ky (?:moi |lan dau )?(?:ho kinh doanh|cong ty|doanh nghiep)|ho kinh doanh moi|lan dau/;
 const modify=/thay doi|doi ten|bo sung nganh|tam ngung|tiep tuc kinh doanh|cham dut|cap lai|dung thuc hien|cap nhat|giai the|thay tru so/;
 function checkedDate(x){const s=String(x.date??'');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'2026-08-21'||s>'2026-12-04')return false;const d=new Date(s+'T00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
 function datedPlan(x,p){
  if(checkedDate(x))return p;
  const guard=x.date&&String(x.date)>'2026-12-04'
   ?'Ngày lập sau mốc rà soát nguồn 04/12/2026. Chỉ hiển thị dạng hồ sơ để tham khảo; cần xác nhận lại hiệu lực theo ngày nộp.'
   :'Chưa xác định được phiên bản theo ngày áp dụng. Không dùng danh mục sau sửa đổi để chốt một hồ sơ lịch sử hoặc thiếu ngày.';
  return {...p,form:null,checklist:[guard,...p.checklist]};
 }
 function registration(x,d,body){
  // Corporate conversion is distinct even if the same request also names a household.
  const conversion=/chuyen doi/.test(d)&&/ho kinh doanh/.test(d)&&/cong ty|doanh nghiep/.test(d);
  const hk=specificHk.test(d)&&!conversion;
  const corp=corporate.test(d)&&!hk;
  if(!hk&&!corp)return null;
  const changed=modify.test(d);
  const created=create.test(d)||conversion;
  if(!changed&&!created&&!/dang ky hoat dong|dang ky van phong|dang ky chi nhanh/.test(d))return null;
  // Requests plainly about discussing a registration rather than making one must not yield legal forms.
  if(/doi chieu hop dong|hoi ve|xin tu van/.test(d))return null;
  const a=hk?'II':'I';
  const references=links(['Danh mục mẫu '+(hk?'hộ kinh doanh':'doanh nghiệp'),hk?'hk':'dn'],['Văn bản hợp nhất 28/2026','forms'],['Nghị định 168/2025','decree'],['Nghị định sửa đổi 296/2026','amendment']);
  let part;
  if(hk&&created&&!changed){
   const b=fold(body);
   const extra=[];
   if(/thanh vien ho gia dinh|gia dinh|cac thanh vien/.test(b)&&!/chua .{0,25}(mot ca nhan|gia dinh)/.test(b)){
    extra.push('Nếu các thành viên hộ gia đình cùng lập hộ: kiểm bản sao văn bản ủy quyền cho một thành viên làm chủ hộ, có công chứng hoặc chứng thực.');
   }else if(/chua (?:chot|xac dinh|ro)/.test(b)||!/mot ca nhan|mot nguoi|ca nhan truc tiep|chu ho nop truc tiep/.test(b)){
    extra.push('Cần xác định một cá nhân tự đăng ký hay các thành viên hộ gia đình cùng đăng ký; thành phần giấy tờ khác nhau.');
   }
   if(/uy quyen cho ca nhan/.test(b))extra.push('Nếu ủy quyền cho cá nhân đi nộp: chuẩn bị văn bản ủy quyền cho cá nhân làm thủ tục. Phân biệt với ủy quyền nội bộ của thành viên hộ gia đình.');
   if(/uy quyen cho to chuc/.test(b))extra.push('Nếu ủy quyền cho tổ chức dịch vụ: kiểm bản sao hợp đồng dịch vụ và giấy giới thiệu cho người thực hiện.');
   extra.push('Kiểm người ký, phương thức xác thực theo cách nộp và giấy tờ thay thế nếu thuộc trường hợp được quy định. Không yêu cầu MST hộ đã được cấp khi lập mới.');
   part=plan('hk-start','Đăng ký thành lập hộ kinh doanh',[
    'Đối chiếu giấy đề nghị đăng ký và thành phần hồ sơ theo Điều 99 Nghị định 168/2025/NĐ-CP cùng văn bản sửa đổi.',
    'Kiểm đúng cơ quan đăng ký kinh doanh cấp xã và thông tin địa bàn: tên hộ, địa chỉ trụ sở, ngành nghề, vốn và thông tin chủ hộ. Đối chiếu điều kiện ngành, nghề và điều kiện thực tế riêng.',
    ...extra
   ],references,mark(1,a));
  }else if(hk){
   const n=/dung thuc hien/.test(d)?6:/cap lai/.test(d)?5:/cham dut/.test(d)?4:/tam ngung|tiep tuc kinh doanh/.test(d)?3:/thay doi|doi ten|bo sung nganh|cap nhat/.test(d)?2:null;
   part=plan('hk-change','Thủ tục sau đăng ký hộ kinh doanh',[
    'Xác minh mã đăng ký hộ, chủ hộ và cơ quan đăng ký kinh doanh cấp xã; không dùng hồ sơ thành lập mới.',
    'Kiểm nội dung yêu cầu và hồ sơ kèm theo tương ứng với biến thể (địa chỉ, chuyển chủ, thời hạn tạm ngừng hoặc chấm dứt).',
    'Mẫu nêu ở đây là mẫu cần đối chiếu trước nộp, không phải giấy xác nhận do cơ quan nhà nước cấp.'
   ],references,mark(n,a));
  }else if(created&&(!changed||conversion)){
   const n=/doanh nghiep tu nhan/.test(d)?1:/hop danh/.test(d)?5:/co phan/.test(d)?4:/hai thanh vien|2 thanh vien/.test(d)?3:/mot thanh vien|1 thanh vien/.test(d)?2:null;
   const items=[];
   if(n===null)items.push('Chưa chốt loại hình: xác định doanh nghiệp tư nhân, TNHH một/hai thành viên, cổ phần hay hợp danh trước khi chọn mẫu.');
   else if(n!==1)items.push('Đối chiếu dự thảo điều lệ, giấy tờ về người/tổ chức và danh sách tương ứng loại hình; kiểm riêng chủ sở hữu hưởng lợi nếu thuộc trường hợp phải kê khai.');
   else items.push('Phân biệt hồ sơ doanh nghiệp tư nhân với hồ sơ công ty có điều lệ.');
   if(n===3||n===4||n===5)items.push('Đối chiếu thành viên hoặc cổ đông theo loại hình, phần vốn/cổ phần và vai trò người ký.');
   if(/nuoc ngoai/.test(d+' '+body))items.push('Nhà đầu tư nước ngoài: kiểm điều kiện đầu tư và giấy tờ áp dụng cho chủ thể nước ngoài; không lấy bộ hồ sơ nội địa thay thế.');
   if(conversion)items.push('Hồ sơ chuyển đổi từ hộ kinh doanh: kiểm giấy chứng nhận đăng ký hộ và các giấy tờ chuyển đổi theo quy định riêng.');
   items.push('Kiểm tên, trụ sở, ngành nghề, vốn, người đại diện và cơ quan đăng ký kinh doanh cấp tỉnh; chưa có mã doanh nghiệp không phải lý do tự tạo một mã.');
   part=plan('dn-start','Đăng ký thành lập doanh nghiệp',items,references,mark(n,a));
  }else{
   const n=/thay doi nguoi dai dien/.test(d)?13:/thay doi chu doanh nghiep tu nhan/.test(d)?14:/thay doi chu so huu.*(?:mot|1) thanh vien/.test(d)?15
    :/thay doi.*(?:chi nhanh|van phong dai dien|dia diem kinh doanh)/.test(d)?19
    :/dang ky (?:hoat dong )?(?:chi nhanh|van phong dai dien)|lap dia diem kinh doanh/.test(d)?17
    :/tam ngung|tiep tuc kinh doanh/.test(d)?27:null;
   part=plan('dn-change','Thủ tục sau đăng ký doanh nghiệp',[
    n===null?'Cần xác định biến thể và chủ thể trước khi chọn mẫu, đặc biệt với chuyển trụ sở, giải thể hoặc thay đổi nhiều nội dung cùng lúc.':'Kiểm đúng tên, mã doanh nghiệp và biến thể của thay đổi, không lấy mẫu thành lập mới.',
    'Đối chiếu quyết định/nghị quyết, biên bản, giấy tờ về cá nhân/tổ chức hoặc giấy ủy quyền nếu thuộc trường hợp áp dụng. Không giả lập chữ ký hoặc quyết định.',
    'Xác định đúng cơ quan nhận, ngày hiệu lực và giấy tờ cần kèm theo.'
   ],references,mark(n,a));
  }
  return datedPlan(x,part);
 }
 function review(x){
  const d=fold(x.dossier), details=fold(x.body), t=d+' '+details+' '+fold(x.notice);
  if(/bhxh|bao hiem xa hoi|\btk1\b|\btk3\b|\bd02\b/.test(d)){
   const special=/cap lai|thai san|nhan than|huong che do|dieu chinh thong tin bao hiem/.test(d);
   return plan('bhx','Hồ sơ bảo hiểm xã hội',special?[
    'Cần xác định biến thể: thủ tục thu/đóng, cấp lại/điều chỉnh sổ, hay hưởng chế độ. Không dùng bộ báo tăng cho mọi trường hợp.'
   ]:[
    'Đối chiếu tháng phát sinh, đối tượng và danh sách lao động; kiểm trùng mã, thông tin và căn cứ của từng người.',
    'Theo thủ tục đăng ký/điều chỉnh đóng, kiểm D02-LT, TK1-TS hoặc TK3-TS theo đối tượng và nội dung phát sinh; không đánh dấu tất cả biểu mẫu là bắt buộc cho mọi người.',
    'Xác minh tài liệu kèm theo và mã thủ tục trên cổng tiếp nhận trước khi nộp.'
   ],special?links(['Danh mục thủ tục BHXH Việt Nam','bhxAll']):links(['Thủ tục đăng ký, điều chỉnh đóng','bhx']));
  }
  if(/dang ky (?:ma so )?thue|dang ky mst|05[ .\/-]*dk/.test(d)){
   return plan('tax','Đăng ký thuế',[
    'Đối chiếu thủ tục đăng ký thuế theo Thông tư 90/2026/TT-BTC và thời điểm áp dụng. Phân biệt cá nhân đăng ký trực tiếp, qua cơ quan chi trả và thay đổi thông tin.',
    'Xác minh đối tượng, ngày hồ sơ, cơ quan nhận, dữ liệu định danh và căn cứ ủy quyền khi áp dụng. Chưa chọn mẫu nộp nếu không xác định được biến thể.'
   ],links(['Thông tư 90/2026/TT-BTC','reg']));
  }
  if(/to khai|\b(?:gtgt|tncn|tndn|khbs)\b|khai bo sung|quyet toan thue/.test(d)&&!/(?:hoa don|hddt)/.test(t)&&!/^cong van va to khai khong ro/.test(d)){
   return plan('tax','Kê khai hoặc khai bổ sung thuế',[
    'Chốt sắc thuế, đối tượng, kỳ khai, lần nộp và hồ sơ đã nộp (nếu bổ sung), sau đó kiểm phiên bản HTKK và lộ trình áp dụng.',
    'Đối chiếu số liệu trước/sau, chỉ tiêu tác động và chứng từ. Văn bản không thay tờ khai hoặc bản giải trình khai bổ sung theo thủ tục.'
   ],links(['Thông tư 89/2026/TT-BTC','tax'],['Cục Thuế · Hỗ trợ kê khai','htkk']));
  }
  return registration(x,d,details);
 }
 function assess(D,x){
  const p=review(x);
  if(p)return p;
  if(D.routing(x)==='invoice')return {kind:'invoice',key:'invoice'};
  try{return {kind:'draft',key:'draft',draft:D.makeRequest(x)};}
  catch(e){return {kind:'blocked',key:'blocked',issue:e.message};}
 }
 return {review,assess};
})();
if(typeof module!=='undefined')module.exports=DossierPlan;

'use strict';
const TaxFiling=(()=>{
 const national='https://dichvucong.gov.vn/';
 const tax='https://dichvucong.gdt.gov.vn/tthc/homelogin';
 const detail=k=>tax+'/chi-tiet-tthc?maTTHC='+k;
 const catalog=tax+'/tthc';
 const release='https://gdt.gov.vn/wps/wcm/connect/gdt%2Bcontent/sa_gdt/htkk/info_sup_declare/d26a7bdf-eb55-48eb-9974-76c575cf6fad';
 const release06='https://www.gdt.gov.vn/wps/wcm/connect/gdt%2Bcontent/sa_gdt/htkk/info_sup_declare/6fc3e16a-d12e-4937-bf34-3f7c38454301';
 const amendment='1.008327';
 const pitTransition='https://gialai.gdt.gov.vn/wps/portal/%21ut/p/z0/JcrNCoJAEADgp_G4zPiDu3s0ilCSoCB0LjHaaluyJq7V4yd0_OADggrI8dv27O3oeFhdU3rFROcHdTkfi-1GYr47lZnc6wjLFAqgfhibf7WPaaIMqB2dN18PVW95YBvgbL0J0JnPHGC7tP6-rIyQTaPVTZiQlUjCSAmOEymaDg3KmDstGV5Pqn9EwxzM/';
 const pitResolution='https://vanban.chinhphu.vn/?classid=1&docid=217646&orggroupid=2&pageid=27160';
 const pitRefs=()=>refs(['Hướng dẫn chuyển kỳ của cơ quan Thuế',pitTransition],['Nghị quyết 66.16/2026/NQ-CP',pitResolution]);
 const guide='https://cdn.thuvienphapluat.vn/uploads/tintuc/2026/12/03/Tai-lieu-huong-dan-Cuc-Thue.pdf';
 const transfer='https://danang.gdt.gov.vn/wps/portal/%21ut/p/z0/JcrRCoIwFADQr_Fx3Klrbo9GEUoSFITuJbbrtJXMxFl9fkKPBw4oqEF5_Xa9Dm70eljdKH6jTBZHcb2cyt02o8X-XOXZQSa04lCC6ofR_Kt7TJPKQeHog_0GqFvtte8jOrtgI-rtZ44oLhjuy8rW2CTt0BC03BAmkg2RKDQxAkWccoyZ7OD1VM0PTZNGjQ%21%21/';
 const law='https://vanban.chinhphu.vn/?classid=1&docid=218974&orggroupid=4&pageid=27160';
 const norm=v=>String(v||'').normalize('NFC').trim().toUpperCase();
 const keys=['05/QTT-TNCN','05/KK-TNCN','06/TNCN','02/QTT-TNCN','01/GTGT','03/TNDN','05-ĐKT-TH','20-ĐKT-TH','01/KHBS'];
 const labels={'05/QTT-TNCN':'Quyết toán TNCN của đơn vị trả thu nhập','05/KK-TNCN':'Khấu trừ TNCN tháng/quý','06/TNCN':'Khấu trừ TNCN với cổ phiếu thưởng, đầu tư vốn và thu nhập khác','02/QTT-TNCN':'Cá nhân tự quyết toán TNCN','01/GTGT':'GTGT phương pháp khấu trừ','03/TNDN':'Quyết toán thuế TNDN','05-ĐKT-TH':'Đăng ký thuế qua bên chi trả','20-ĐKT-TH':'Đăng ký người phụ thuộc qua bên chi trả','01/KHBS':'Khai bổ sung hồ sơ đã nộp'};
 const refs=(...v)=>v.map(([label,url])=>({label,url}));
 const flat=Object.freeze({
  '05/KK-TNCN':['2.002235',['monthly','quarterly'],'Kiểm tra kỳ kê khai, số người, thu nhập và thuế đã khấu trừ; đối chiếu với bảng lương và chứng từ. Đây không phải tờ quyết toán năm.',null],
  '06/TNCN':['1.008340',['monthly','quarterly'],'Dành cho bên khấu trừ đối với cổ phiếu thưởng/ESOP, đầu tư vốn và các nhóm thu nhập khác trong thủ tục. Không dùng thay 05/KK-TNCN cho tiền lương, tiền công thông thường.',null],
  '02/QTT-TNCN':['2.002233',['annual'],'Dành cho cá nhân tự quyết toán. Kiểm tra đúng cơ quan tiếp nhận và chứng từ khấu trừ, giảm trừ theo trường hợp. Không nhầm với 05/QTT của bên trả thu nhập.',null],
  '01/GTGT':['1.007014',['monthly','quarterly'],'Đối chiếu đầu vào, đầu ra, các khoản điều chỉnh và phụ lục theo phát sinh. Chọn tháng hoặc quý đúng chế độ đã xác định. Không tự đổi TT80 sang TT89 khi danh mục có cả hai.',{label:'Mở soát xét GTGT',url:'/vat.html'}],
  '03/TNDN':['1.008346',['annual'],'Đối chiếu số kế toán, điều chỉnh thuế, phụ lục phát sinh và báo cáo tài chính. Rà báo cáo kiểm toán nếu thuộc diện bắt buộc.',{label:'Mở soát xét TNDN',url:'/tndn.html'}]
 });
 const amendmentRefs=()=>refs(['Thủ tục khai bổ sung 1.008327',detail(amendment)],['TT89 và điều khoản chuyển tiếp',law]);
 const amendmentItems=period=>[
  'Sửa tờ khai của '+period+' có sai sót, dùng mẫu áp dụng cho kỳ đó. Đối chiếu với hồ sơ đã nộp và kiểm tra lần bổ sung.',
  'Với hồ sơ bổ sung thông thường của doanh nghiệp/tổ chức, rà 01/KHBS, 01-1/KHBS và chứng từ liên quan nếu có. Cặp mẫu này chuyển từ TT80 sang TT89 theo lộ trình riêng, không căn cứ riêng vào năm của tờ khai chính; web chưa chọn phiên bản thay bạn.',
  'Hộ/cá nhân kinh doanh đã kê khai theo TT18/2026 và hồ sơ giải trình theo 01/VBGT có thành phần khác. Xem đúng nhánh của thủ tục trước khi chuẩn bị.'
 ];
 const amendmentLink={label:'Xem thủ tục và thành phần khai bổ sung',url:detail(amendment)};
 const periodName=(period,slot,y)=>period==='monthly'?'tháng '+slot+'/'+y:period==='quarterly'?'quý '+slot+'/'+y:'năm '+y;
 function family(row){const t=norm(row?.title);return keys.find(k=>new RegExp('(^|[^A-Z0-9-])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^A-Z0-9-]|$)','u').test(t))||'';}
 function guidePlan(input={},rows=[]){
  const sel=rows.find(r=>r.id===input.id);
  const k=input.form||family(sel);
  if(input.conflict&&!keys.includes(k))return {status:'hold',title:'Cần đối chiếu XML',refs:refs(['Danh mục Cổng Thuế',catalog]),notes:[input.conflict],candidate:sel};
  if(!keys.includes(k))return {status:'catalog',title:sel?.title||'Tra danh mục chính thức',refs:refs(['Danh mục Cổng Thuế',catalog]),notes:['Có thể tra mẫu trong danh mục HTKK. Chưa xác minh quy trình riêng cho mẫu này nên web không chọn cổng, phiên bản hay tệp nộp.'],candidate:sel};
  const y=Number(input.year),type=input.type||'',period=input.period||'',slot=Number(input.slot);
  const base={form:k,title:k+' · '+labels[k],candidate:sel};
  const stop=(status,note,reference=refs(['Danh mục Cổng Thuế',catalog]))=>({...base,status,notes:[note],refs:reference});
  if(input.conflict)return stop('hold',input.conflict);
  if(['05-ĐKT-TH','20-ĐKT-TH'].includes(k)){
   if(!['initial','update'].includes(type))return stop('input','Chọn đăng ký lần đầu hoặc thay đổi thông tin không đổi cơ quan thuế quản lý.');
   const procedure=type==='initial'?'1.008498':'1.008503';
   return {...base,status:'verified',procedure,rule:'TT90/2026',route:{label:'Mở Cổng Dịch vụ công Quốc gia',url:national},
    notes:[type==='initial'?'Chọn thủ tục đăng ký thuế lần đầu cho cá nhân/người phụ thuộc.':'Chỉ áp dụng cho thay đổi không đổi cơ quan thuế quản lý trực tiếp và không thuộc ngoại lệ một cửa liên thông.',
    'Dùng đúng loại hồ sơ và ủy quyền; kiểm tra thông tin định danh trước khi điền eForm. Không coi bảng Excel rà soát là tệp nộp.'],
    tool:k==='05-ĐKT-TH'?{label:'Mở đối chiếu danh sách MST',url:'/#mst'}:null,refs:refs(['Thông báo chuyển cổng Cục Thuế',transfer])};
  }
  if(k==='01/KHBS')return {...base,status:'guide',procedure:amendment,route:amendmentLink,
   notes:amendmentItems('kỳ tính thuế'),refs:amendmentRefs()};
  if(!/^20\d{2}$/.test(String(input.year||''))||y<2021||y>2099||!['first','supplement'].includes(type))return stop('input','Chọn năm từ 2021 và loại hồ sơ: lần đầu hoặc bổ sung.');
  const validPeriods=k==='05/QTT-TNCN'?['annual']:flat[k][1];
  if(!validPeriods.includes(period)||period==='monthly'&&(!Number.isInteger(slot)||slot<1||slot>12)||period==='quarterly'&&(!Number.isInteger(slot)||slot<1||slot>4))return stop('input','Chọn đúng loại kỳ và tháng/quý tương ứng.');
  const periodLabel=periodName(period,slot,y);
  const expected=sel&&family(sel)===k?sel:null;
  const pitQ2=k==='05/KK-TNCN'&&y===2026&&period==='quarterly'&&slot===2;
  const pitAprilAmend=k==='05/KK-TNCN'&&y===2026&&period==='monthly'&&slot===4&&type==='supplement';
  if(k==='05/KK-TNCN'&&y===2026&&period==='monthly'&&slot>=4&&slot<=6&&type==='first')
   return stop('hold','Cơ quan Thuế chuyển 05/KK-TNCN từ tháng sang quý từ quý II/2026. Không hướng dẫn nộp lần đầu riêng '+periodLabel+'. Kiểm tra thông báo chấp nhận tháng 4 trước khi tổng hợp quý II; web không tự đổi kỳ.',pitRefs());
  const pitNotes=pitQ2?[
   'Quý II/2026: nếu cơ quan Thuế đã gửi thông báo chấp nhận tờ 05/KK tháng 4/2026, chỉ tổng hợp nghĩa vụ phát sinh tháng 5 và tháng 6/2026 vào tờ quý II. Không cộng lại tháng 4 đã khai.',
   'Nếu chưa xác nhận tình trạng tờ tháng 4, kiểm thông báo của cơ quan Thuế. Web không tự suy đã nộp hoặc loại tháng 4 chỉ từ một tệp XML.'
  ]:pitAprilAmend?[
   'Chỉ dùng nhánh bổ sung tháng 4/2026 nếu tờ tháng 4 đã được cơ quan Thuế chấp nhận. Sửa đúng kỳ đó nếu có sai sót, không cộng lại nghĩa vụ tháng 4 vào quý II.'
  ]:[];
  if(k==='05/QTT-TNCN'){
   const links=refs(['Hướng dẫn Cục Thuế, trang 11',guide+'#page=11'],['Thông báo chuyển cổng',transfer],['Thông báo HTKK 5.8.6',release]);
   const spec=y<2026?'B9':'W1';
   if(input.xml&&expected?.id!==spec)return stop('hold','Mã hoặc phiên bản XML không khớp mẫu quyết toán của kỳ đã xác minh.',links);
   const candidate=rows.find(r=>r.id===spec);
   if(y>=2026&&type==='supplement')return {...base,status:'hold',candidate,procedure:amendment,rule:'Tờ khai chính: TT89/2026',tool:amendmentLink,
    notes:['Thông báo chuyển cổng chỉ xác nhận luồng 05/QTT lần đầu. Web chưa xác minh cổng tiếp nhận sau đăng nhập cho bổ sung từ kỳ 2026.',...amendmentItems(periodLabel)],refs:[...amendmentRefs(),...links]};
   const isNew=y>=2026;
   const notes=isNew?[
    'Đăng nhập VNeID ở Cổng Dịch vụ công Quốc gia. Tìm mã 1.008309 và chọn dịch vụ dành cho đơn vị trả thu nhập.',
    'Chọn kê khai trực tuyến hoặc Nộp XML. PDF hướng dẫn chi tiết eForm; chưa kiểm nạp XML trên phiên đăng nhập.',
    'Đối chiếu phụ lục 05-1, 05-2 và 05-3 theo phát sinh, xem bản điện tử rồi mới ký. Lưu mã hồ sơ để theo dõi chấp nhận.']:
    ['Dùng hồ sơ kỳ cũ theo TT80 trên Cổng Thuế. Không chuyển sang luồng lần đầu từ kỳ 2026.',
     'Rà thu nhập chịu thuế, thuế đã khấu trừ và tổng các phụ lục; không thay thu nhập chịu thuế bằng thực lãnh. Excel dùng đối chiếu, XML kết xuất đúng kỳ từ HTKK.'];
   if(expected&&expected.id!==spec)notes.unshift('Mục danh mục bạn mở khác mẫu xác định theo năm đã chọn. Xem mã và phiên bản đúng bên dưới.');
   const amendmentCase=type==='supplement';
   if(amendmentCase)notes.push(...amendmentItems(periodLabel));
   return {...base,status:amendmentCase?'guide':'verified',candidate,procedure:amendmentCase?amendment:'1.008309',rule:isNew?'TT89/2026':'TT80/2021',route:{label:isNew?'Mở Cổng Dịch vụ công Quốc gia':'Mở Cổng Thuế',url:isNew?national:tax},
    tool:amendmentCase?amendmentLink:null,notes,refs:amendmentCase?[...amendmentRefs(),...links]:links};
  }
  const [procedure,,note,tool]=flat[k];
  const extras=k==='06/TNCN'?[
   'Kỳ cuối trong năm hoặc kỳ có chia, tách, hợp nhất, sáp nhập, giải thể, phá sản hay chấm dứt hoạt động: kiểm tra 06-2/BK-TNCN nếu có cổ phiếu thưởng/ESOP; kiểm tra 06-1/BK-TNCN nếu thuộc nhóm thu nhập còn lại trong thủ tục.',
   'Với trường hợp xổ số điện toán thuộc diện phân bổ, kiểm tra thêm 05-1/PBT-KK-TNCN theo thủ tục.',
   'HTKK 5.7.9 đã bổ sung mẫu TT89. Cổng Thuế nêu lộ trình chuyển riêng cho 06/TNCN, 06-1/BK-TNCN và 05-1/PBT-KK-TNCN theo khoản 2 Điều 99. Đối chiếu đúng kỳ và phiên bản trong HTKK; không lấy ngày phát hành làm mốc.'
  ]:[];
  const links=refs(['Trang thủ tục chính thức của tờ khai',detail(procedure)],['Thông tư 89 và điều khoản chuyển tiếp',law],...(k==='06/TNCN'?[['Thông báo HTKK 5.7.9',release06]]:[]));
  if(type==='supplement')return {...base,status:'guide',procedure:amendment,candidate:expected,route:amendmentLink,tool,
   notes:[...pitNotes,...amendmentItems(periodLabel),note,...extras,'Trang công khai liệt kê nhiều kênh; chưa xác nhận nơi tiếp nhận hồ sơ này sau đăng nhập.'],refs:[...(pitNotes.length?pitRefs():[]),...amendmentRefs(),...links.filter(link=>link.url!==law)]};
  return {...base,status:'guide',procedure,candidate:expected,route:{label:'Mở thủ tục '+procedure+' trên Cổng Thuế',url:detail(procedure)},tool,
   notes:[...pitNotes,note,...extras,'Trang thủ tục công khai đã đối chiếu; phiên bản và cách nạp cụ thể phải khớp kỳ và chức năng đang mở. Không dùng XML chuyển đổi chung để nộp.'],refs:[...(pitNotes.length?pitRefs():[]),...links]};
 }
 function xmlMeta(text,Parser,rows=[]){
  if(typeof text!=='string'||text.length>8*1024*1024||/<\s*!\s*(?:DOCTYPE|ENTITY)/i.test(text))throw Error('XML vượt 8 MB hoặc chứa khai báo không được hỗ trợ.');
  const x=new Parser().parseFromString(text,'application/xml');
  const ns='http://kekhaithue.gdt.gov.vn/TKhaiThue';
  const child=(e,k)=>{const matches=Array.from(e?.children||[]).filter(c=>c.localName===k&&c.namespaceURI===ns);if(matches.length>1)throw Error('XML lặp trường '+k+'; không tự chọn.');return matches[0];};
  const root=x.documentElement;
  if(!root||root.localName!=='HSoThueDTu'||root.namespaceURI!==ns||x.getElementsByTagName('parsererror').length)throw Error('Không nhận diện được XML hồ sơ do HTKK kết xuất. XML chuyển đổi chung không dùng được ở đây.');
  const form=['HSoKhaiThue','TTinChung','TTinTKhaiThue','TKhaiThue'].reduce(child,root);
  if(!form)throw Error('XML không có khối thông tin tờ khai HTKK đã đối chiếu.');
  const val=(e,k)=>child(e,k)?.textContent?.trim()||'';
  const code=val(form,'maTKhai'),version=val(form,'pbanTKhaiXML'), k=child(form,'KyKKhaiThue'), raw=val(k,'kyKKhai'), kind=val(k,'kieuKy'), mode=val(form,'loaiTKhai'), times=val(form,'soLan');
  if(!/^[0-9]{1,12}$/.test(code)||!/^\d{1,3}(?:\.\d{1,3}){1,4}$/.test(version))throw Error('Mã và phiên bản XML không đúng cấu trúc đã đối chiếu.');
  const options=rows.filter(r=>r.code===code&&r.version===version);
  const m=raw.match(/^(?:(\d{1,2})\/)?(20\d{2})$/);
  const period={Y:'annual',Q:'quarterly',M:'monthly'}[kind]||'';
  const slot=m?.[1]||'',year=m?.[2]||'';
  const type=mode==='C'&&times==='0'?'first':mode==='B'&&/^[1-9]\d{0,3}$/.test(times)?'supplement':'';
  let conflict='';
  if(!period||!year||kind==='Y'&&slot||kind==='Q'&&!(+slot>=1&&+slot<=4)||kind==='M'&&!(+slot>=1&&+slot<=12)||!type)conflict='Chưa xác minh được kỳ hoặc lần nộp từ XML. Hãy đối chiếu trong HTKK, không tự suy.';
  if(options.length!==1)conflict='Mã và phiên bản XML không khớp duy nhất trong danh mục. Không tự chọn luồng.';
  return {id:options.length===1?options[0].id:'',form:options.length===1?family(options[0]):'',code,version,period,year,slot,type,conflict,xml:true};
 }
 return {family,guidePlan,xmlMeta,keys,labels,catalog};
})();
if(typeof module!=='undefined')module.exports=TaxFiling;

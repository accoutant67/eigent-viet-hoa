'use strict';
const DocumentDraft=(()=>{
 const SOURCE='https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf#page=48';
 const lawBase='https://vanban.chinhphu.vn/?docid=199378&pageid=27160';
 const taxSource='https://vanban.chinhphu.vn/?classid=1&docid=218974&orggroupid=4&pageid=27160';
 const portal='https://dichvucong.gov.vn/';
 const sourceNote='Tham khảo cách trình bày mẫu 1.5, Phụ lục III Nghị định 30/2020/NĐ-CP. Đối với doanh nghiệp tư nhân, đây là tham khảo thể thức; kiểm tra yêu cầu riêng của cơ quan nhận.';
 const routes=Object.freeze({
  letter:Object.freeze({label:'Công văn hành chính chung',source:SOURCE}),
  explanation:Object.freeze({label:'Công văn giải trình chung',source:SOURCE}),
  prescribed:Object.freeze({label:'Hồ sơ có mẫu bắt buộc hoặc chưa xác định',source:portal})
 });
 const clean=s=>String(s??'').trim();
 const fold=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
 const gates=/(?:\b(?:01\s*[/.-]\s*gtgt|03\s*[/.-]\s*tndn|05\s*[/.-]\s*(?:qtt|dk)|bctc|htkk|tk1\s*[- ]\s*ts|d02\s*[- ]\s*lt|bhxh\s*(?:600|607|608|630)|mau\s+bat\s+buoc|to\s+khai|bang\s+ke\s+dang\s+ky\s+thue|hop\s+dong\s+lao\s+dong|giay\s+uy\s+quyen)\b)/;
 const categorySources=Object.freeze({
  registration:['Đăng ký thuế','https://vpcp.dichvucong.gov.vn/p/home/dvc-chi-tiet-thu-tuc-nganh-doc.html?ma_thu_tuc=1.010241','đăng ký thuế cá nhân qua cơ quan chi trả 05-ĐK-TH-TCT','gdt.gov.vn dichvucong.gov.vn vanban.chinhphu.vn'],
  tax:['Kê khai, quyết toán thuế','https://www.gdt.gov.vn/wps/portal','biểu mẫu kê khai quyết toán thuế','gdt.gov.vn vanban.chinhphu.vn dichvucong.gov.vn'],
  insurance:['Bảo hiểm xã hội','https://baohiemxahoi.gov.vn/dich-vu-cong/Pages/default.aspx?ItemId=3','thành phần hồ sơ đăng ký điều chỉnh đóng BHXH','baohiemxahoi.gov.vn dichvucong.gov.vn'],
  labor:['Hồ sơ lao động','https://vbpl.vn/','quy định nội dung mẫu hợp đồng lao động','vbpl.vn vanban.chinhphu.vn dichvucong.gov.vn'],
  general:['Văn bản hành chính',SOURCE,'mẫu 1.5 công văn Nghị định 30/2020/NĐ-CP','vanban.chinhphu.vn datafiles.chinhphu.vn vbpl.vn'],
  unknown:['Chưa xác định nhóm thủ tục',portal,'biểu mẫu thành phần hồ sơ thủ tục hành chính','dichvucong.gov.vn vanban.chinhphu.vn vbpl.vn']
 });
 const category=d=>{
  d=fold(d);
  if(/dang ky (?:ma so )?thue|dang ky mst|05[\s/.-]*dk/.test(d))return 'registration';
  if(/\bbhxh\b|bao hiem xa hoi|\btk1\b|\bd02\b/.test(d))return 'insurance';
  if(/hop dong lao dong|bao cao lao dong/.test(d))return 'labor';
  if(/\b(?:gtgt|tncn|tndn|htkk|bctc)\b|quyet toan|to khai|khai thue/.test(d))return 'tax';
  return 'unknown';
 };
 function lookup(kind,dossier){
  const k=category(dossier), selected=k==='unknown'&&clean(dossier)&&kind!=='prescribed'&&classify(kind,dossier).allow?'general':k;
  const [label,source,query,hosts]=categorySources[selected];
  // Search URL uses only controlled public terms, never any form field contents.
  const q=query+' ('+hosts.split(' ').map(x=>'site:'+x).join(' OR ')+')';
  return {key:selected,label,source,search:'https://www.google.com/search?'+new URLSearchParams({q})};
 }
 const formats=Object.freeze({docx:'Word (.docx)',pdf:'PDF',xlsx:'Excel (.xlsx)',official:'Theo định dạng cơ quan tiếp nhận yêu cầu'});
 function output(kind,dossier,format){
  return {direct:classify(kind,dossier).allow&&(format==='docx'||format==='pdf'),format:Object.hasOwn(formats,format)?formats[format]:formats.official};
 }
 const invoiceRules='https://vanban.chinhphu.vn/?docid=219006&pageid=27160';
 const invoiceGate=/(?:\b04\s*[/.-]\s*ss\s*[- ]?\s*hddt\b|\b01\s*[/.-]\s*tb\s*[- ]?\s*(?:bstt|rsdt)|(?:sai sot|sua|dieu chinh|thay the|huy|ra soat)\s+(?:hoa don|hddt)|hoa don[^.\n]{0,45}\b(?:lap sai|xuat sai|bi sai|co sai sot|xuat nham|lap nham|sai thong tin|sai ngay|sai ky|sai ma so thue)\b|hddt[^.\n]{0,35}\b(?:lap sai|bi sai|sai sot)\b)/;
 function needsInvoiceCheck(text){return invoiceGate.test(fold(text));}
 function selectRequest(dossier,body=''){
  const d=fold(dossier), detail=fold(body), both=d+' '+detail;
  if(!/^cong van(?:\s|$)/.test(d)||/mau\s+(?:so|bat buoc)|form\s+\d|phu luc\s+(?:[ivx]+|\d+)\b/.test(both)||needsInvoiceCheck(both)||gates.test(detail)||classify('letter',dossier).kind==='prescribed')return 'prescribed';
  return /giai trinh/.test(d)?'explanation':'letter';
 }
 const endSentence=s=>/[.!?…;:]$/.test(s)?s:s+'.';
 function polishedBody(company,body,enclosures){
  const c=company.split(/\r?\n/)[0];
  const prose=body.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>{
   line=line.replace(/^[-–•]\s+/,'')
    .replace(/^(?:em|mình|bên em|bên mình|bên tôi|công ty em|công ty mình)\s+(?:xin\s+)?(?:muốn|nhờ|mong)\s+(?:bên|quý)\s+[^,.;:]{1,100}?(?=\s+(?:xem xét|hỗ trợ|kiểm tra|tiếp nhận)|$)/iu,'Kính đề nghị Quý cơ quan')
    .replace(/(?<![\p{L}\p{N}])(?:bên em|công ty em|công ty mình|bên mình|bên tôi)(?=\s|[,.;:]|$)/giu,()=>c)
    .replace(/^em(?=\s)/iu,()=>c)
    .replace(/\s+(?:ạ|nha|nhé)(?=[.!?…]?$)/iu,'');
   const upper=line.charAt(0).toLocaleUpperCase('vi')+line.slice(1);
   return endSentence(upper);
  });
  const annex=enclosures.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>'– '+x.replace(/^[-–•]\s+/,''));
  const hasRequest=prose.some(p=>/de nghi|kinh mong/.test(fold(p)));
  return [
   c+' kính trình bày nội dung giải trình như sau:',
   ...prose,
   ...(annex.length?['Tài liệu kèm theo:',...annex]:[]),
   ...(hasRequest?[]:['Kính đề nghị xem xét nội dung giải trình nêu trên.']),
   'Trân trọng.'
  ].join('\n');
 }
 const invoiceEvidence=Object.freeze({url:'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/91-btc.signed.pdf',size:3423905,sha256:'3986d7970bd3658ce66523d8f8fcfca22c34abffb807e733b459e4729e06aab6'});
 function routing(x){
  const text=fold([x.dossier,x.body,x.notice].join(' '));
  const form=fold(x.notice).replace(/\s/g,'');
  if(/hoa don|hddt/.test(text)&&(clean(x.notice)||needsInvoiceCheck(text)||/to khai/.test(text)))return 'invoice';
  return 'document';
 }
 function invoiceResult(x){
  const recorded=clean(x.notice);
  const form=fold(recorded).replace(/\s/g,'');
  const known=form==='04/ss-hddt'?'04/SS-HĐĐT':form==='01/tb-bstt-nnt'?'01/TB-BSTT-NNT':null;
  const issue=known==='04/SS-HĐĐT'?'Đã tìm thấy 04/SS-HĐĐT trong danh mục tham chiếu của Thông tư 91/2026/TT-BTC. Đây là mẫu liên quan thông báo/giải trình về hóa đơn; web chưa đủ thông tin để chọn đúng thủ tục và chưa thể xuất mẫu này.'
   :known==='01/TB-BSTT-NNT'?'Đây là mã thông báo của cơ quan quản lý thuế, không phải một mẫu Word giải trình của doanh nghiệp. Cần căn cứ nội dung thông báo để xác định tài liệu trả lời.'
   :recorded?'Chưa xác minh được mã “'+recorded+'” trong danh mục web đã đối chiếu. Hãy kiểm tra mã và tên mẫu trên thông báo gốc; chưa xuất Word để tránh dùng sai biểu mẫu.'
   :'Yêu cầu có nội dung xử lý hóa đơn. Chưa đủ căn cứ để chọn mẫu, nên chưa tạo Word.';
  return {issue,filing:/to khai|khai bo sung/.test(fold(x.dossier+' '+x.body)),source:invoiceRules};
 }
 const evidence=Object.freeze({url:SOURCE.split('#')[0],sha256:'be2514460c953141923579e4a0ddd0249c611643a59514976790dc1d90589178',size:3027818});
 async function verifySource({fetcher=globalThis.fetch,digest=globalThis.crypto?.subtle,kind='document'}={}){
  const proof=kind==='invoice'?invoiceEvidence:evidence;
  const abort=AbortSignal.timeout(18000);
  const res=await fetcher(proof.url,{method:'GET',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:abort});
  if(!res.ok||!res.headers.get('content-type')?.toLowerCase().startsWith('application/pdf')||!res.body)throw Error('Nguồn PDF chính thức chưa phản hồi đúng.');
  const reader=res.body.getReader(),buffer=new Uint8Array(proof.size);
  let offset=0;
  try{
   for(;;){const {value,done}=await reader.read();if(done)break;if(offset+value.byteLength>buffer.byteLength)throw Error('Nguồn đã thay đổi.');buffer.set(value,offset);offset+=value.byteLength;}
  }catch(error){void reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
  if(offset!==buffer.byteLength)throw Error('Nguồn đã thay đổi.');
  const hash=Array.from(new Uint8Array(await digest.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==proof.sha256)throw Error('Nguồn đã thay đổi.');
  return true;
 }
 function makeRequest(x){
  if(!clean(x?.dossier))throw Error('Nhập tên văn bản cần soạn.');
  if(clean(x.notice)||needsInvoiceCheck(x.dossier+' '+x.body))throw Error('Cần đối chiếu thông báo, thủ tục và mẫu đang áp dụng trước khi xuất. Web không dùng công văn chung thay thế.');
  const kind=selectRequest(x.dossier,x.body);
  if(kind==='prescribed')throw Error('Chưa có mẫu đã đối chiếu cho yêu cầu này. Web không tự lấy công văn chung thay thế.');
  if(!output(kind,x.dossier,x.format).direct)throw Error('Công văn này có thể xuất Word hoặc PDF, không có mẫu Excel phù hợp.');
  const taxId=short(x.taxId,'mã số thuế',14), address=short(x.address,'địa chỉ công ty',450);
  if(!/^\d{10}(?:-\d{3})?$/.test(taxId))throw Error('Kiểm tra lại mã số thuế: nhập 10 chữ số hoặc 10 số-3 số.');
  const place=short(x.place,'địa danh lập văn bản',80);
  const issued=short(x.date,'ngày lập văn bản',10);date(issued);
  const body=short(x.body,'nội dung',8000), enclosures=clean(x.enclosures);
  if(enclosures.length>700)throw Error('Danh sách hồ sơ kèm theo quá dài.');
  return prepare({...x,kind,confirmed:true,taxId,address,place,body:kind==='explanation'?polishedBody(short(x.company,'tên công ty',180),body,enclosures):body});
 }
 function classify(kind,dossier){
  const k=Object.hasOwn(routes,kind)?kind:'prescribed',d=fold(dossier);
  if(k==='prescribed'||gates.test(d)||category(d)!=='unknown')return {kind:'prescribed',allow:false,source:categorySources[category(d)][1]};
  return {kind:k,allow:true,source:SOURCE,label:routes[k].label};
 }
 function short(x,label,max){const s=clean(x);if(!s)throw Error('Thiếu '+label+'.');if(s.length>max)throw Error(label+' dài quá '+max+' ký tự.');return s;}
 function date(x){
  const s=clean(x);
  if(!s)return '[Ngày ký cần bổ sung]';
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s))throw Error('Ngày ký không đúng định dạng.');
  const d=new Date(s+'T00:00Z');
  if(Number.isNaN(+d)||d.toISOString().slice(0,10)!==s)throw Error('Ngày ký không tồn tại.');
  return 'ngày '+s.slice(8)+' tháng '+s.slice(5,7)+' năm '+s.slice(0,4);
 }
 function prepare(x){
  const dossier=short(x?.dossier,'hồ sơ/trích yếu',180),method=classify(x.kind,dossier);
  if(!method.allow)throw Error('Loại này cần tra đúng mẫu của thủ tục; không xuất công văn chung thay thế.');
  if(x.confirmed!==true)throw Error('Xác nhận nơi nhận không yêu cầu mẫu riêng trước khi soạn công văn chung.');
  const company=short(x.company,'thông tin công ty',500),to=short(x.recipient,'nơi nhận',250),
  body=short(x.body,'nội dung',9000),representative=short(x.representative,'người đại diện',180);
  if(company.split(/\r?\n/).length>20)throw Error('Thông tin công ty vượt 20 dòng.');
  const taxId=clean(x.taxId), address=clean(x.address);
  const signRole=clean(x.signRole), place=clean(x.place), number=clean(x.number);
  for(const [v,l,len] of [[signRole,'Chức danh',120],[place,'Địa danh',80],[number,'Số/ký hiệu',80]])if(v.length>len)throw Error(l+' quá dài.');
  return {method,company,to,dossier,body,representative,taxId,address,signRole:signRole||'[Chức danh cần kiểm tra]',place:place||'[Địa danh]',number:number||'[Số/ký hiệu]',date:date(x.date)};
 }
 const E=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/[<>&"'']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', word='http://schemas.openxmlformats.org/wordprocessingml/2006/main', ros='http://schemas.openxmlformats.org/officeDocument/2006/relationships',rp='http://schemas.openxmlformats.org/package/2006/relationships';
 function line(t,{align='',size=26,bold=false,italic=false,after=110,before=0}={}){
  return '<w:p><w:pPr>'+ (align?'<w:jc w:val="'+align+'"/>':'')+'<w:spacing w:before="'+before+'" w:after="'+after+'" w:line="300" w:lineRule="auto"/></w:pPr>'+
  '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'+ (bold?'<w:b/>':'')+(italic?'<w:i/>':'')+'<w:color w:val="000000"/><w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+E(t)+'</w:t></w:r></w:p>';
 }
 function block(a,b,left=3900,right=5450){
  return '<w:tbl><w:tblPr><w:tblW w:w="'+(left+right)+'" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="'+left+'"/><w:gridCol w:w="'+right+'"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="'+left+'" w:type="dxa"/></w:tcPr>'+a+'</w:tc><w:tc><w:tcPr><w:tcW w:w="'+right+'" w:type="dxa"/></w:tcPr>'+b+'</w:tc></w:tr></w:tbl>';
 }
 function make(x,zip){
  if(!x?.method?.allow)throw Error('Cần xác minh loại mẫu.');
  const center={align:'center',after:90};
  const company=x.company.split(/\r?\n/).slice(0,20);
  const header=block(company.map((s,i)=>line(i===0?s.toLocaleUpperCase('vi'):s,{...center,bold:i===0,size:26})).join('')+(x.taxId?line('Mã số thuế: '+x.taxId,{...center,size:22}):'')+(x.address?line('Địa chỉ: '+x.address,{...center,size:22}):'')+line('Số: '+x.number,center)+(x.titled?'':line('V/v: '+x.dossier,{...center,size:24})),
   line('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',{...center,bold:true,size:25})+line('Độc lập - Tự do - Hạnh phúc',{...center,bold:true,size:27})+line('________________',center)+line(x.place+', '+x.date,{...center,italic:true,size:24}));
  const body=line('DỰ THẢO · CHƯA KÝ',{align:'center',bold:true,size:22,before:130,after:155})+
    (x.titled?line(x.dossier.toLocaleUpperCase('vi'),{align:'center',bold:true,size:29,after:180}):'')+
    (x.companion?line('Công văn gửi kèm, không thay biểu mẫu hoặc hồ sơ bắt buộc.',{align:'center',italic:true,size:22}):'')+
    line('Kính gửi: '+x.to,{align:'center',after:220})+
    x.body.split(/\r?\n/).map(s=>line(s,{align:'both',after:125})).join('');
  const signing=block(line('Nơi nhận:',{bold:true,italic:true,size:23})+line('- Như trên;',{size:23})+line('- Lưu: [Cần xác định].',{size:23}),
    line(x.signRole.toLocaleUpperCase('vi'),{...center,bold:true})+line(' ',{...center,after:260})+line(' ',{...center,after:160})+line(x.representative,{...center,bold:true}),4550,4800);
  // A4; 30 mm left, 15 mm right, 20 mm top/bottom. No signature or stamp.
  return packageWord(header+body+signing,zip);
 }
 function packageWord(body,zip){
  const doc=xml+'<w:document xmlns:w="'+word+'"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const content={'[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
   '_rels/.rels':xml+'<Relationships xmlns="'+rp+'"><Relationship Id="rId1" Type="'+ros+'/officeDocument" Target="word/document.xml"/></Relationships>','word/document.xml':doc};
  return zip(content);
 }
 function checklistWord(x,zip){
  if(x?.kind!=='checklist'||!Array.isArray(x.checklist)||!x.sources?.length)throw Error('Chưa có bảng rà soát.');
  const body=line('BẢNG RÀ SOÁT HỒ SƠ',{align:'center',bold:true,size:31,before:90,after:160})
   +line('NỘI BỘ · KHÔNG DÙNG NỘP THAY HỒ SƠ',{align:'center',bold:true,size:21,after:240})
   +line(x.title,{bold:true,after:160})
   +(x.form?line('Mẫu cần đối chiếu: '+x.form,{after:170}):line('Chưa chốt biểu mẫu nộp.',{after:170}))
   +x.checklist.map((s,i)=>line((i+1)+'. '+s)).join('')
   +line('Nguồn đối chiếu',{bold:true,before:180})
   +x.sources.map(({label,url})=>line(label+': '+url,{size:22})).join('');
  return packageWord(body,zip);
 }
 function hrWord(x,zip){
  if(x?.kind!=='hr-draft'||!Array.isArray(x.lines)||!x.basis?.length)throw Error('Chưa có dự thảo quyết định hợp lệ.');
  const mid={align:'center',after:90};
  const head=block(line(x.company.toLocaleUpperCase('vi'),{...mid,bold:true})+line('Số: '+x.number,mid),
   line('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',{...mid,bold:true,size:25})+line('Độc lập - Tự do - Hạnh phúc',{...mid,bold:true})+line(x.dateText,{...mid,italic:true}));
  const title=line(x.title,{align:'center',bold:true,before:150,after:160,size:30})+line('DỰ THẢO NỘI BỘ · CHƯA KÝ',{align:'center',bold:true,size:20,after:210});
  const body=x.basis.map(s=>line('Căn cứ: '+s,{italic:true})).join('')+line('QUYẾT ĐỊNH:',{align:'center',bold:true,before:130,after:120})+x.lines.flatMap(s=>s.split(/\r?\n/)).map(s=>line(s,{after:125})).join('');
  const signing=block(line('Nơi nhận:',{bold:true,italic:true,size:23})+line('- Các bên nêu trong quyết định;',{size:23})+line('- Lưu hồ sơ nội bộ.',{size:23}),
   line(x.role.toLocaleUpperCase('vi'),{...mid,bold:true})+line('(Ký, ghi rõ họ tên)',{...mid,italic:true,after:600})+line(x.signer,{...mid,bold:true}),4550,4800);
  return packageWord(head+title+body+signing,zip);
 }
 function transcriptionWord(pages,zip){
  if(!Array.isArray(pages)||pages.length===0||pages.length>12||pages.some(p=>typeof p!=='string'||!p.trim()||p.length>18000)||pages.join('').length>75000)throw Error('Bản chép thiếu trang hoặc vượt phạm vi hỗ trợ.');
  const content=line('BẢN CHÉP ĐỂ ĐỐI CHIẾU, CHƯA XÁC MINH BỐ CỤC',{align:'center',bold:true,after:200})+
   pages.map((p,i)=>(i===0?'':'<w:p><w:r><w:br w:type="page"/></w:r></w:p>')+p.split(/\r?\n/).map(s=>line(s||' ',{after:40})).join('')).join('');
  return packageWord(content,zip);
 }
 const invoice04Url=invoiceEvidence.url+'#page=50';
 function prepareInvoice04(x){
  const v=x.invoice??{};
  const stop=message=>{throw Error(message);};
  if(!v.flow)stop('Chọn tình trạng hóa đơn ở mục “Thông tin để xuất mẫu hóa đơn”, rồi bấm Tạo văn bản.');
  if(v.flow!=='notice')stop('Chưa tạo tệp: hóa đơn đã thay thế/điều chỉnh hoặc cần khai bổ sung không thuộc luồng 04/SS-HĐĐT này.');
  const form=fold(x.notice).replace(/\s/g,'');
  if(form&&form!=='04/ss-hddt')stop('Mã bạn nhập không phải mẫu 04/SS-HĐĐT. Web không tự đổi mã.');
  const description=fold([x.dossier,x.body].join(' '));
  if(/\b(?:thay the|dieu chinh|khai bo sung|to khai|huy hoa don|giai trinh|may tinh tien|sai (?:mst|ma so thue|thue suat|tien thue|so tien bang so|hang hoa))\b/.test(description))
   stop('Nội dung có dấu hiệu thuộc thủ tục khác. Web chưa tạo 04/SS-HĐĐT để tránh dùng sai mẫu.');
  if(x.format!=='docx')stop('Mẫu này xuất bản Word để rà trước khi nộp điện tử. Chọn Word (.docx).');
  if(!Object.hasOwn({coded:1,uncoded:1},v.kind))stop('Chọn loại hóa đơn điện tử thông thường.');
  const taxId=short(x.taxId,'mã số thuế',14);
  if(!/^\d{10}(?:-\d{3})?$/.test(taxId))stop('Kiểm tra định dạng mã số thuế.');
  const signed=short(x.date,'ngày lập văn bản',10), issued=short(v.date,'ngày lập hóa đơn',10);
  date(signed);date(issued);
  if(issued<'2026-07-01'||signed<issued)stop('Chưa hỗ trợ hóa đơn trước 01/07/2026. Ngày lập văn bản không được trước ngày hóa đơn.');
  const model=short(v.model,'ký hiệu mẫu hóa đơn',1), series=short(v.series,'ký hiệu hóa đơn',6).toUpperCase(),
   number=short(v.number,'số hóa đơn',8), code=clean(v.code);
  const special=/^[CK]\d{2}[DT][A-Z]{2}$/;
  if(!/^[1-8]$/.test(model)||!special.test(series)||series.slice(1,3)!==issued.slice(2,4))
   stop('Kiểm tra ký hiệu mẫu và ký hiệu hóa đơn. Phiên bản này chỉ nhận ký hiệu thông thường loại T hoặc D.');
  if(series[0]!== (v.kind==='coded'?'C':'K'))stop('Ký hiệu C/K không khớp loại hóa đơn đã chọn.');
  if(!/^\d{1,8}$/.test(number)||!/[1-9]/.test(number))stop('Số hóa đơn phải có từ 1 đến 8 chữ số và khác 0.');
  if(v.kind==='coded'&&!/^[A-Z\d]{34}$/i.test(code))stop('Nhập đúng mã 34 ký tự của cơ quan thuế trên hóa đơn có mã.');
  if(v.kind==='uncoded'&&code)stop('Hóa đơn không mã thì để trống mã cơ quan thuế.');
  const mistakes={name:'Tên người mua',address:'Địa chỉ người mua',letters:'Số tiền bằng chữ'};
  if(!Object.hasOwn(mistakes,v.mistake))stop('Chọn nội dung sai.');
  const wrong=short(v.wrong,'thông tin ghi sai',180), right=short(v.right,'thông tin đúng',180);
  if(wrong===right)stop('Thông tin đúng phải khác thông tin ghi sai.');
  if(v.confirmed!==true)stop('Xác nhận các nội dung còn lại đã được đối chiếu trước khi tạo.');
  return {kind:'invoice04-word',company:short(x.company,'tên người nộp thuế',180),taxId,to:short(x.recipient,'cơ quan thuế nhận hồ sơ',250),
   place:short(x.place,'địa danh',80),signed:date(signed),representative:short(x.representative,'người đại diện',180),
   code,model,series,number,issued:issued.slice(8)+'/'+issued.slice(5,7)+'/'+issued.slice(0,4),
   type:v.kind==='coded'?'Có mã của CQT':'Không có mã của CQT',
   reason:mistakes[v.mistake]+' ghi trên hóa đơn: “'+wrong+'”; thông tin đúng: “'+right+'”.',source:invoice04Url};
 }
 function invoice04Word(x,zip){
  if(x?.kind!=='invoice04-word')throw Error('Chưa có dữ liệu thông báo đã kiểm tra.');
  const widths=[445,1330,780,890,760,950,870,980,2350], heads=['STT','Mã CQT cấp','Ký hiệu mẫu hóa đơn','Ký hiệu hóa đơn','Số hóa đơn điện tử','Ngày lập hóa đơn','Loại hóa đơn điện tử','Thông báo/ Giải trình','Lý do/Thông báo của CQT'];
  const middle={align:'center',after:80}, meta={size:21,after:75};
  const row=(cells,header=false)=>'<w:tr>'+(header?'<w:trPr><w:tblHeader/></w:trPr>':'')+cells.map((s,i)=>'<w:tc><w:tcPr><w:tcW w:w="'+widths[i]+'" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>'+line(s,{...meta,align:i===8&&!header?'left':'center',bold:header})+'</w:tc>').join('')+'</w:tr>';
  const table='<w:tbl><w:tblPr><w:tblW w:w="9355" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="5"/>').join('')+'</w:tblBorders></w:tblPr><w:tblGrid>'+widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join('')+'</w:tblGrid>'+row(heads,true)+row(heads.map((_,i)=>'('+(i+1)+')'))+row(['1',x.code,x.model,x.series,x.number,x.issued,x.type,'Thông báo',x.reason])+'</w:tbl>';
  return packageWord(
   line('Mẫu số: 04/SS-HĐĐT',{align:'right',bold:true,...meta})+
   line('Phụ lục III kèm theo Thông tư 91/2026/TT-BTC',{align:'right',italic:true,...meta})+
   line('BẢN WORD ĐỂ RÀ · CHƯA KÝ · KHÔNG THAY TỆP NỘP ĐIỆN TỬ',{...middle,size:20,bold:true})+
   line('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',{...middle,bold:true})+
   line('Độc lập - Tự do - Hạnh phúc',{...middle,bold:true})+
   line('THÔNG BÁO HÓA ĐƠN ĐIỆN TỬ ĐÃ LẬP SAI',{...middle,bold:true,before:180})+
   line('Kính gửi: '+x.to,middle)+line('Tên người nộp thuế: '+x.company)+line('Mã số thuế: '+x.taxId)+
   line('Người nộp thuế thông báo về việc hóa đơn điện tử đã lập sai như sau:')+table+
   line('Ghi chú: (2) Để trống nếu hóa đơn không có mã. (8) Ghi “Thông báo” khi người bán chủ động thông báo.',{...meta,before:100})+
   block(line('NGƯỜI MUA',{...middle,bold:true,size:22})+line('(Chữ ký số của người mua nếu có)',{...middle,italic:true,size:20}),
    line(x.place+', '+x.signed,{...middle,size:22})+line('NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP',{...middle,bold:true,size:23})+line('(Chữ ký số, chữ ký điện tử)',{...middle,italic:true,size:20})+line(x.representative,{...middle,bold:true,before:250}),3600,5750),zip);
 }
 // A draft reference is not an issuer's registration number and is never used by statutory forms.
 function suggestNumber(kind,crypto=globalThis.crypto){
  const token=crypto.getRandomValues(new Uint8Array(5));
  return Array.from(token,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()+'/'+(kind==='decision'?'QĐ':'CV')+'-NHAP';
 }
 function generalTitle(v){return clean(v).replace(/^(?:hãy\s+)?(?:soạn|tạo|lập|viết)(?:\s+(?:giúp|cho)\s+(?:tôi|mình))?\s+(?=(?:công văn|văn bản|giải trình|đề nghị|thông báo|báo cáo|biên bản|thư mời|tờ trình)(?:\s|$))/iu,'');}
 function generalKind(x,hasChecklist=false){
  const title=fold(generalTitle(x.dossier)), text=fold(x.body);
  if(!title||gates.test(title)||/\b(?:mau\s*(?:so|bat buoc)|phu luc\s*(?:[ivx]+|\d+)|giay chung nhan|bien ban xu phat|quyet dinh|bao cao tai chinh)\b|\b\d{2}\s*\/\s*[a-z]{2}/.test(title))return null;
  // Explicit separate letter may describe a named tax procedure, but never generates that procedure's form.
  if(/^cong van (?:giai trinh |trinh bay |de nghi )?(?:gui|kem|dinh kem)\b/.test(title))
   return {kind:/giai trinh/.test(title)?'explanation':'letter',companion:true,titled:false};
  if(hasChecklist||clean(x.notice)||routing(x)==='invoice'||needsInvoiceCheck(title+' '+text)||gates.test(text)||category(title)!=='unknown'
   ||/\b(?:khai bo sung|quyet toan thue|hoan thue|bao hiem|dang ky|cap phep|nha nuoc cap)\b/.test(title))return null;
  if(/^(?:cong van|van ban|giai trinh|de nghi|xin)\b/.test(title))return {kind:/giai trinh/.test(title)?'explanation':'letter',companion:false,titled:false};
  if(/^(?:thong bao|bao cao|thu moi|to trinh|bien ban)\b/.test(title))return {kind:'letter',companion:false,titled:true};
  return null;
 }
 function generalRequest(x,{hasChecklist=false}={}){
  const g=generalKind(x,hasChecklist);
  if(!g)return null;
  if(!['docx','pdf'].includes(x.format))throw Error('Khung văn bản chung xuất Word hoặc in/lưu PDF.');
  const title=short(generalTitle(x.dossier),'tên văn bản',180), company=short(x.company,'tên đơn vị',180), body=short(x.body,'nội dung',8000);
  const taxId=clean(x.taxId), address=clean(x.address), enclosures=clean(x.enclosures);
  if(taxId&&!/^\d{10}(?:-\d{3})?$/.test(taxId))throw Error('Kiểm tra lại mã số thuế.');
  if(address.length>450||enclosures.length>700)throw Error('Địa chỉ hoặc danh sách tài liệu vượt giới hạn.');
  const place=short(x.place,'địa danh lập văn bản',80), issued=short(x.date,'ngày lập văn bản',10);date(issued);
  const prose=g.kind==='explanation'?polishedBody(company,body,enclosures)
   :body+(enclosures?'\nTài liệu kèm theo:\n'+enclosures:'');
  const draft=prepare({...x,dossier:'Công văn trao đổi',kind:g.kind,confirmed:true,company,body:prose,place,taxId,address});
  return {...draft,dossier:title,companion:g.companion,titled:g.titled,
   draftNumber:/^[0-9A-F]{10}\/CV-NHAP$/.test(draft.number)};
 }
 return {suggestNumber,generalKind,generalRequest,prepareInvoice04,invoice04Word,invoice04Url,routes,sourceNote,lawBase,taxSource,classify,lookup,output,evidence,invoiceEvidence,verifySource,routing,invoiceResult,invoiceRules,needsInvoiceCheck,selectRequest,makeRequest,prepare,make,checklistWord,hrWord,transcriptionWord};
})();
if(typeof module!=='undefined')module.exports=DocumentDraft;

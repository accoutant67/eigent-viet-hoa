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
 // These exact, ordinary subjects can be written without the leading document name.
 const schedulingTitle=d=>/^(?:(?:ve viec|v\/v)\s*:?\s+)?(?:(?:de nghi|xin)\s+)?(?:doi|doi lai|lui|dieu chinh|sap xep lai) lich (?:lam viec|hop|trao doi)[.!]?$/.test(d);
 const officialSubject=/\b(?:thu tuc|giay moi|theo (?:thong bao|quyet dinh)|cuc thue|thanh tra|kiem tra thue|hoa don|bhxh|hop dong lao dong|mau\s+(?:so|bat buoc)|phu luc\s+(?:[ivx]+|\d+))\b/;
 const schedulingAlias=(title,body)=>schedulingTitle(title)&&category(body)==='unknown'&&!officialSubject.test(body);
 function schedulingBody(raw,kind,dossier){
  if(kind!=='letter'||!schedulingAlias(fold(dossier),fold(raw)))return raw;
  // With a bare reason and an exact scheduling subject, repeat only the submitted subject.
  if(/^bận[.!]?$/iu.test(raw.trim())){
   const goal=dossier.replace(/^(?:(?:về việc|v\/v)\s*:?\s+)?(?:(?:đề nghị|xin)\s+)?/iu,'').replace(/[.!]$/,'').trim().toLocaleLowerCase('vi');
   return 'Do có việc bận, kính đề nghị xem xét '+goal+'.';
  }
  // Only rephrase an explicit appended request, never infer a date or promise the change is approved.
  return raw.replace(/[,;]\s*xin (?=(?:dời|đổi|lùi|điều chỉnh|sắp xếp lại) lịch\b)/iu,'. Đề nghị xem xét ');
 }
 function selectRequest(dossier,body=''){
  const d=fold(dossier), detail=fold(body), both=d+' '+detail;
  if((!/^cong van(?:\s|$)/.test(d)&&!schedulingAlias(d,detail))||/mau\s+(?:so|bat buoc)|form\s+\d|phu luc\s+(?:[ivx]+|\d+)\b/.test(both)||needsInvoiceCheck(both)||gates.test(detail)||classify('letter',dossier).kind==='prescribed')return 'prescribed';
  return /giai trinh/.test(d)?'explanation':'letter';
 }
 function endSentence(s){
  if(/[.!?…;:]$/.test(s))return s;
  if(/[”’»"]$/.test(s)){
   // Do not add a second stop outside a balanced quotation with its own terminal punctuation.
   const ends=new Set(quoteSpans(s).map(([,to])=>to));
   let i=s.length-1;
   while(i>=0&&/[”’»"]/.test(s[i])&&ends.has(i))i--;
   if(i<s.length-1&&/[.!?…]/.test(s[i]??''))return s;
  }
  return s+'.';
 }
 // Keep the submitted facts and names; only normalize familiar spoken phrasing.
 const spoken=(s,company='Công ty')=>s.replace(/^[-–•]\s+/u,'')
   .replace(/^(?:(do|vì)\s+)?(?:bên em|công ty em|công ty mình|bên mình|bên tôi|em)(?=\s|[,.;:]|$)/iu,(_,cause)=>(cause?cause+' ':'')+company)
   .replace(/làm h[oóò][aáà] đơn/giu,'lập hóa đơn')
   .replace(/chưa kịp gửi/giu,'chưa gửi kịp')
   .replace(/đến tận ngày/giu,'đến ngày').replace(/dẫn đến xảy ra/giu,'dẫn đến')
   .replace(/\s+(?:ạ|nha|nhé)(?=[.!?…]?$)/iu,'').trim();
 const sentence=s=>endSentence(s.charAt(0).toLocaleUpperCase('vi')+s.slice(1));
 const requestVerb=/^(?:Công ty\s+)?(?:kính\s+đề nghị|đề nghị|mong(?: muốn)?(?: được)?|muốn được|xin được)\s+/iu;
 const recipientHead=/^(?:(?:quý\s+)?(?:cơ quan(?:\s+thuế)?|đơn vị|công ty|đối tác)|anh\/chị)\s+/iu;
 const actionHead=/^(?:chấp nhận|xem xét|hướng dẫn|kiểm tra|hỗ trợ|phản hồi|xác nhận|đối chiếu|cung cấp|gia hạn|cho phép|bổ sung|tiếp nhận|chấp thuận|thông báo|phối hợp|sắp xếp|gửi|trả lời|giải đáp)(?=\s|[,.;:!?]|$)/iu;
 // Only the sender's request is promoted to a new paragraph, not someone else's cited speech.
 function quoteSpans(raw){
  const spans=[], stack=[], closers={'“':'”','‘':'’','«':'»','"':'"'};
  for(let i=0;i<raw.length;i++){
   const char=raw[i], last=stack[stack.length-1];
   if(last?.[1]===char){stack.pop();spans.push([last[0],i]);}
   else if(Object.hasOwn(closers,char))stack.push([i,closers[char]]);
  }
  for(const [from] of stack)spans.push([from,raw.length]);
  return spans;
 }
 function splitRequest(raw,plainLetter=false){
  // A clear request at the start of the line/sentence, or an explicit first-person request
  // appended to a rough note. Do not split embedded factual claims such as “đã có đề nghị”.
  if(requestVerb.test(raw))return ['',raw];
  const spans=quoteSpans(raw);
  const external=pattern=>[...raw.matchAll(pattern)].find(m=>!spans.some(([from,to])=>from<m.index&&m.index<to));
  let mark=external(/[.;]\s+(?=(?:kính\s+đề nghị|đề nghị|mong(?: muốn)?(?: được)?|muốn được|xin được)\s)/giu);
  if(!mark)mark=external(/\s+(?=muốn được\s+(?:quý\s+)?cơ quan(?:\s+thuế)?\s+(?:chấp nhận|xem xét|hướng dẫn|hỗ trợ))/giu);
  // Ordinary correspondence often has a one-line fact followed by a direct, comma-delimited request.
  // Require both an explicit recipient and a recognized action; do not split a reported/quoted statement.
  if(!mark&&plainLetter){
   for(const comma of raw.matchAll(/,\s+(?=mong\s|đề nghị\s)/giu)){
    const fact=raw.slice(0,comma.index), ask=raw.slice(comma.index+comma[0].length), intent=ask.match(requestVerb)?.[0]??'';
    const audience=ask.slice(intent.length).match(recipientHead)?.[0]??'';
    if(intent&&audience&&actionHead.test(ask.slice(intent.length+audience.length))&&!/[“”"«»]/u.test(raw)&&!/\b(?:noi|bao|viet|nhan|tra loi|cho biet|de nghi|mong)(?:\s|$)/u.test(fold(fact))){
     mark=comma;break;
    }
   }
  }
  return mark?[raw.slice(0,mark.index+(mark[0].startsWith('.')?1:0)).trim(),raw.slice(mark.index+mark[0].length).trim()]:[raw,''];
 }
 function formalRequest(raw,companion,voice){
  const intent=raw.match(requestVerb)?.[0]??'';
  // A quoted action by someone else is not an instruction addressed to the recipient.
  const withRecipient=raw.slice(intent.length).trim();
  const audience=withRecipient.match(recipientHead)?.[0]??'';
  let goal=withRecipient.slice(audience.length);
  if(!goal)return sentence(raw);
  const lowered=goal.charAt(0).toLocaleLowerCase('vi')+goal.slice(1);
  if(!actionHead.test(lowered))return sentence(raw);
  if(companion&&/^(?:chấp nhận|cho phép)(?:\s+để)?\s+(?:bổ sung|điều chỉnh)/iu.test(goal))
   goal=goal.replace(/^(?:chấp nhận|cho phép)(?:\s+để)?\s+/iu,'xem xét và hướng dẫn việc ').replace(/\s+tránh thiệt hại cho công ty[.!]?$/iu,'');
  else goal=lowered;
  // Distinguish asking the recipient to act from asking permission to act ourselves.
  const mode=fold(intent).replace(/^cong ty\s+/,'');
  if(!companion&&!audience&&/^xin duoc$/.test(mode))return endSentence(voice+' xin được '+goal);
  if(!companion&&/^mong/.test(mode))return endSentence(voice+' kính mong '+(!audience&&/duoc$/.test(mode)?'được ':'')+audience+goal);
  if(!companion&&!audience&&mode==='muon duoc')return endSentence(voice+' kính mong được '+goal);
  return endSentence(voice+' kính đề nghị '+(!companion?audience:'')+goal);
 }
 function chronologyNotes(body){
  const s=String(body??''), dates=[...s.matchAll(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?![\d/])/g)];
  if(!/hoa don|thay the|dieu chinh|ke khai/.test(fold(s)))return [];
  const notes=[];
  for(const d of dates){
   if(!d[3]){notes.push('Bổ sung năm cho mốc '+d[0]+' trước khi phát hành. Web không tự suy ra năm.');continue;}
   const check=new Date(Date.UTC(+d[3],+d[2]-1,+d[1]));if(check.getUTCDate()!==+d[1]||check.getUTCMonth()+1!==+d[2])notes.push('Kiểm lại ngày '+d[0]+' trước khi phát hành.');
  }
  if(/hoa don/.test(fold(s))&&/to khai|khai bo sung/.test(fold(s))&&!/(?:ky\s+(?:ke\s+)?khai\s+(?:thang|quy|nam|\d)|quy\s+[iv1-4]+|thang\s+\d{1,2}\s*(?:\/|nam))/.test(fold(s)))notes.push('Chưa có kỳ kê khai cụ thể. Bổ sung kỳ nếu cần xác định hồ sơ khai bổ sung.');
  return [...new Set(notes)];
 }
 function explanationDetails(x={}){
  const fields={docCause:'nguyên nhân',docImpact:'ảnh hưởng',docHandling:'cách xử lý',docRequest:'đề nghị'};
  return Object.fromEntries(Object.entries(fields).map(([key,label])=>{
   const v=clean(x[key]);if(v.length>220)throw Error('Phần '+label+' dài quá 220 ký tự; chuyển phần chi tiết vào ô nội dung.');
   return [key,v];
  }));
 }
 function explanationReview(body,d,companion){
  if(!companion)return [];
  const raw=fold(body),notes=[];
  if(!d.docCause&&!/\b(?:vi|do|nguyen nhan|phat sinh tu|nham lan)\b/.test(raw))notes.push('Nếu đã xác định nguyên nhân, nêu ngắn gọn vì sao sự việc phát sinh.');
  if(!d.docImpact&&!/\b(?:anh huong|dan den|khong lam thay doi|chenh lech|nghia vu thue)\b/.test(raw))notes.push('Nêu việc này ảnh hưởng thế nào đến hồ sơ hoặc số liệu, nếu đã đối chiếu được.');
  if(!d.docHandling&&!/\b(?:da|chua|se|dang) (?:duoc )?(?:thay the|dieu chinh|ra soat|sua|lap|nop|gui)\b/.test(raw))notes.push('Nêu bước đã làm hoặc dự kiến làm, kèm ngày và chứng từ nếu có.');
  if(!d.docRequest&&!/\b(?:de nghi|kinh mong|xin duoc|muon duoc)\b/.test(raw))notes.push('Nêu rõ muốn nơi nhận tiếp nhận, đối chiếu hay hướng dẫn nội dung nào.');
  return notes;
 }
 function administrativeBody(body,{kind='letter',companion=false,enclosures='',titled=false,company='Công ty',details={}}={}){
  const voice=/^công ty(?:\s|$)/iu.test(company)?'Công ty':company;
  const evidenceMarker=/^([ \t]*)([-–•]|[1-9]\d{0,2}[.)])[ \t]+(\S.*)$/u;
  const keepEvidenceList=kind==='letter'&&!companion&&!titled;
  const detail=String(body??'').split(/\r?\n/).map(s=>keepEvidenceList&&evidenceMarker.test(s)?s:spoken(s,voice)).filter(Boolean);
  // A clearly standalone user-authored closing belongs after the request, not among the facts.
  const ordinary=kind==='letter'&&!companion&&!titled;
  const signoff=/^(?:trân trọng(?: kính chào)?|xin trân trọng cảm ơn)[.!]?$/iu;
  if(ordinary&&detail.length&&detail.every(s=>signoff.test(s)))throw Error('Thiếu nội dung văn bản; hãy thêm sự việc hoặc đề nghị trước lời chào kết.');
  const closing=ordinary&&signoff.test(detail.at(-1)??'')?sentence(detail.pop()):'Trân trọng.';
  const out=[], requests=[];
  const explanation=kind==='explanation';
  const labels={'nguyen nhan':'docCause','anh huong':'docImpact','cach xu ly':'docHandling','xu ly':'docHandling','de nghi':'docRequest','kien nghi':'docRequest'};
  const labelled={}, facts=[];
  for(const item of detail){
   const m=explanation&&!titled?item.match(/^([^:]{1,24}):\s*(\S.*)$/u):null;
   const key=m?labels[fold(m[1])]:null;
   if(key&&Object.hasOwn(details,key)) (labelled[key]??=[]).push(m[2]);
   else facts.push(item);
  }
  for(const item of facts){
   // Notices and minutes are not correspondence; retain their submitted sequence.
   if(titled){out.push(sentence(item));continue;}
   const bullet=keepEvidenceList&&item.match(evidenceMarker);
   if(bullet){
    const [,indent,marker,tail]=bullet;
    const content=spoken(tail,voice);
    if(content)out.push(indent+marker+' '+sentence(content));
    else out.push(item);
    continue;
   }
   const [raw,ask]=splitRequest(item,kind==='letter'&&!companion);
   if(ask)requests.push(formalRequest(ask,companion,voice));
   if(!raw)continue;
   const impact=raw.match(/^(.+?\s+mới (?:được )?thay thế)\s+dẫn đến\s+(.+)$/iu);
   const cause=(impact?.[1]??raw).match(/^(?:do|vì)\s+([^,;]+)[,;]\s+(.+)$/iu);
   const dates=(cause?.[2]??impact?.[1]??raw).match(/^((?:h[oó][aá] đơn)(?: (?:gốc|thay thế))? số [\p{L}\d.-]+) ngày (\d{1,2}\/\d{1,2}(?:\/\d{4})?) đến ngày (\d{1,2}\/\d{1,2}(?:\/\d{4})?) mới (?:được )?thay thế([.!])?$/iu);
   if(dates){
    out.push(sentence(dates[1]+' ghi ngày '+dates[2]+'. Việc thay thế được thực hiện vào ngày '+dates[3]));
    if(cause)out.push(sentence('Nguyên nhân là '+cause[1]));
    if(impact)out.push(sentence('Việc này dẫn đến '+impact[2]));
    continue;
   }
   const reason=explanation&&raw.match(/^(?:do|vì)\s+([^,;.!?]+[.]?)$/iu);
   if(reason){out.push(sentence('Nguyên nhân là '+reason[1]));continue;}
   // Preserve the cause next to the event, rather than moving it away from its referent.
   out.push(sentence(raw.replace(/^về việc\s*:\s*/iu,'').replace(/^nội dung sự việc\s*:\s*/iu,'')));
  }
  if(explanation&&!titled){
   const d=explanationDetails(details), original=fold(facts.join('\n'));
   for(const [key,lines] of Object.entries(labelled)){
    const extra=d[key];d[key]=lines.join(' ');
    if(extra&&!fold(d[key]).includes(fold(extra)))d[key]+=' '+extra;
   }
   const more=(value)=>value&&!original.includes(fold(value).replace(/[.!?…]+$/u,''));
   if(more(d.docCause)){
    const cause=spoken(d.docCause,voice);
    const reason=cause.replace(/^(?:do|vì)\s+/iu,'').replace(/^(?:Bộ phận|Nhập|Sử dụng|Chọn|Nhầm lẫn|Sơ suất|Chưa|Thiếu|Lỗi|Sai sót)(?=\s)/u,t=>t[0].toLocaleLowerCase('vi')+t.slice(1));
    out.push(sentence(/^nguyên nhân\b/iu.test(cause)?cause:'Sự việc phát sinh do '+reason));
   }
   if(more(d.docImpact)){
    const impact=spoken(d.docImpact,voice);
    out.push(sentence(impact.replace(/^ảnh hưởng\s*:\s*/iu,'')));
   }
   if(more(d.docHandling)){
    const handling=spoken(d.docHandling,voice);
    const action=/^(?:đã|đang|chưa|sẽ|dự kiến)\s/iu.test(handling)?voice+' '+handling[0].toLocaleLowerCase('vi')+handling.slice(1):handling;
    out.push(sentence(action));
   }
   if(more(d.docRequest)){
    const ask=spoken(d.docRequest,voice);
    const reply=formalRequest(requestVerb.test(ask)?ask:'Đề nghị '+ask,companion,voice);
    requests.push(reply);
   }
  }
  if(enclosures){
   const names=enclosures.split(/\r?\n/).map(clean).filter(Boolean);
   if(names.length)out.push(endSentence('Tài liệu kèm theo: '+names.join('; ')));
  }
  if(requests.length)out.push(...new Set(requests));
  else if(explanation)out.push(voice+' kính đề nghị xem xét nội dung giải trình trên.');
  if(!titled)out.push(closing);
  return out.join('\n');
 }
 const invoiceEvidence=Object.freeze({url:'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/91-btc.signed.pdf',size:3423905,sha256:'3986d7970bd3658ce66523d8f8fcfca22c34abffb807e733b459e4729e06aab6'});
 function invoice04Title(value){
  const title=fold(value).replace(/[–—]/g,'-').replace(/\s+/g,' ').trim()
   .replace(/^(?:hay )?(?:soan|tao|lap|viet)(?: (?:giup|cho)(?: (?:toi|minh))?)? /,'');
  return /^(?:mau(?: so)? )?04\s*\/\s*ss\s*-?\s*hddt$/.test(title)||
   /^thong bao hoa don dien tu (?:da )?lap sai(?:\s*\(\s*04\s*\/\s*ss\s*-?\s*hddt\s*\))?$/.test(title);
 }
 function routing(x){
  const text=fold([x.dossier,x.body,x.notice].join(' '));
  const form=fold(x.notice).replace(/\s/g,'');
  if(invoice04Title(x.dossier))return 'invoice';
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
 const appointmentEvidence=Object.freeze({url:'https://g7.cdnchinhphu.vn/api/download/stream?Url=tm-8mq6BhNw0NbrKRhTDAQWsKg3tuqaY0aWypnY78U6M2BY68Ekp0Gvvr483flbRtj3pIlwJJnq663dx1rDyuCIGPHPBcSBtrEHka4oj6k5X0Q3Uay8pxMRFPAgLoNMdxpPTWEYqkG3qxsz-TxhEWw~~&file_name=2025_1105+%2B+1106_67-VBHN-VPQH.pdf',sha256:'32523c2925b8710d3cdc1a85af36d6a36a6c2a8ecb8192264f36d8e104820aaf',size:758334});
 async function verifySource({fetcher=globalThis.fetch,digest=globalThis.crypto?.subtle,kind='document',signal}={}){
  const proof=kind==='invoice'?invoiceEvidence:kind==='appointment-tnhh'?appointmentEvidence:evidence;
  const abort=AbortSignal.timeout(18000);
  const res=await fetcher(proof.url,{method:'GET',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:signal?AbortSignal.any([signal,abort]):abort});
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
  const askTitle='Ghi tên văn bản cụ thể, ví dụ “Dời lịch làm việc” hoặc “Công văn đề nghị bổ sung chứng từ”.';
  const askOfficial='Ghi tên thủ tục và nhập mã mẫu hoặc số thông báo của cơ quan nhận để đối chiếu trước khi xuất.';
  if(!clean(x?.dossier))throw Error(askTitle);
  if(clean(x.notice))throw Error('Đã có mã mẫu hoặc số thông báo. Ghi thêm tên thủ tục cơ quan nhận yêu cầu để đối chiếu thông báo trước khi xuất.');
  if(needsInvoiceCheck(x.dossier+' '+x.body))throw Error('Nhập mã mẫu hoặc số thông báo của cơ quan thuế để đối chiếu thông báo trước khi xuất.');
  const kind=selectRequest(x.dossier,x.body);
  if(kind==='prescribed'){
   const both=fold(x.dossier+' '+x.body);
   throw Error(gates.test(both)||category(both)!=='unknown'||officialSubject.test(both)?askOfficial:askTitle);
  }
  if(!output(kind,x.dossier,x.format).direct)throw Error('Công văn này có thể xuất Word hoặc PDF, không có mẫu Excel phù hợp.');
  const taxId=short(x.taxId,'mã số thuế',14), address=short(x.address,'địa chỉ công ty',450);
  if(!/^\d{10}(?:-\d{3})?$/.test(taxId))throw Error('Kiểm tra lại mã số thuế: nhập 10 chữ số hoặc 10 số-3 số.');
  const place=short(x.place,'địa danh lập văn bản',80);
  const issued=short(x.date,'ngày lập văn bản',10);date(issued);
  const body=short(x.body,'nội dung',8000), enclosures=clean(x.enclosures);
  if(enclosures.length>700)throw Error('Danh sách hồ sơ kèm theo quá dài.');
  return prepare({...x,kind,confirmed:true,taxId,address,place,body:administrativeBody(schedulingBody(body,kind,x.dossier),{kind,enclosures,company:short(x.company,'tên công ty',180)})});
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
  return 'ngày '+s.slice(8)+' tháng '+(+s.slice(5,7)<=2?s.slice(5,7):String(+s.slice(5,7)))+' năm '+s.slice(0,4);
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
 function line(t,{align='',size=26,bold=false,italic=false,after=110,before=0,indent=0}={}){
  return '<w:p><w:pPr>'+ (align?'<w:jc w:val="'+align+'"/>':'')+ (indent?'<w:ind w:firstLine="'+indent+'"/>':'')+'<w:spacing w:before="'+before+'" w:after="'+after+'" w:line="300" w:lineRule="auto"/></w:pPr>'+
  '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'+ (bold?'<w:b/>':'')+(italic?'<w:i/>':'')+'<w:color w:val="000000"/><w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+E(t)+'</w:t></w:r></w:p>';
 }
 function block(a,b,left=3900,right=5450,second=null){
  const row=(x,y)=>'<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w="'+left+'" w:type="dxa"/></w:tcPr>'+x+'</w:tc><w:tc><w:tcPr><w:tcW w:w="'+right+'" w:type="dxa"/></w:tcPr>'+y+'</w:tc></w:tr>';
  return '<w:tbl><w:tblPr><w:tblW w:w="'+(left+right)+'" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w="'+left+'"/><w:gridCol w:w="'+right+'"/></w:tblGrid>'+row(a,b)+(second?row(...second):'')+'</w:tbl>';
 }
 function subject(x){
  // The common letter already prints “V/v:”; do not repeat a caller-supplied label.
  const raw=x.dossier;
  let brief=raw.replace(/^(?:công văn|văn bản)\s*:\s*(?=\S)/iu,'')
    .replace(/^(?:công văn|văn bản)(?:\s+(?:về việc|v\/v):?)?\s+/iu,'')
    .replace(/^(?:về việc|v\/v)\s*:\s*(?=\S)/iu,'');
  // The only bare-label titles supported without a colon are exact scheduling subjects.
  if(schedulingTitle(fold(brief)))brief=brief.replace(/^(?:về việc|v\/v)\s+(?=\S)/iu,'');
  return (brief||raw).replace(/^(giải trình|trình bày|đề nghị)\s+(?:gửi kèm|đính kèm)\s+/iu,'$1 ');
 }
 function identityLines(x){
  return ['Tên doanh nghiệp: '+x.company.replace(/\r?\n/g,' '),...(x.taxId?['Mã số thuế: '+x.taxId]:[]),
   ...(x.address?['Địa chỉ trụ sở: '+x.address]:[]),...(x.representative?['Người đại diện: '+x.representative]:[])];
 }
 function administrativeHeader(company,number,when,brief=''){
  const mid={align:'center',after:65};
  return block(line(company.toLocaleUpperCase('vi'),{...mid,bold:true,size:26})+line('────────',{...mid,size:19,after:0}),
    line('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',{...mid,bold:true,size:25})+
    line('Độc lập - Tự do - Hạnh phúc',{...mid,bold:true,size:27})+line('─────────────────',{...mid,size:19,after:0}),3900,5450,
    [line('Số: '+number,{...mid,after:120})+(brief?line('V/v: '+brief,{...mid,size:24,after:0}):''),line(when,{...mid,size:26,italic:true,after:0})]);
 }
 function make(x,zip){
  if(!x?.method?.allow)throw Error('Cần xác minh loại mẫu.');
  const center={align:'center',after:90};
  const header=administrativeHeader(x.company.replace(/\r?\n/g,' '),x.number,x.place+', '+x.date,x.titled?'':subject(x));
  const body=(x.titled?line(x.dossier.toLocaleUpperCase('vi'),{align:'center',bold:true,size:28,before:200,after:135}):'')+
    line('Kính gửi: '+x.to,{align:'center',before:x.titled?0:230,after:180})+
    identityLines(x).map(s=>line(s,{align:'left',after:80})).join('')+
    x.body.split(/\r?\n/).map((s,i)=>line(s,{align:'both',after:120,before:i===0?100:0,indent:567})).join('');
  const role=x.signRole==='[Chức danh cần kiểm tra]'?'Người đại diện':x.signRole;
  const signing=block(line('Nơi nhận:',{bold:true,italic:true,size:23})+line('- Như trên;',{size:23})+line('- Lưu.',{size:23}),
    line(role.toLocaleUpperCase('vi'),{...center,bold:true})+line('(Ký, ghi rõ họ tên)',{...center,italic:true,size:23,after:550})+line(x.representative,{...center,bold:true}),4550,4800);
  return packageWord(header+body+signing,zip,{numberPages:true});
 }
 function packageWord(body,zip,{numberPages=false}={}){
  // Normal administrative Word exports alone: field-managed page number on pages after the first.
  const headerRef=numberPages?'<w:headerReference w:type="default" r:id="rIdPageHeader"/>':'';
  const firstPage=numberPages?'<w:titlePg/>':'';
  const doc=xml+'<w:document xmlns:w="'+word+'"'+(numberPages?' xmlns:r="'+ros+'"':'')+'><w:body>'+body+'<w:sectPr>'+headerRef+'<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="850" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/>'+firstPage+'</w:sectPr></w:body></w:document>';
  const content={'[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
   '_rels/.rels':xml+'<Relationships xmlns="'+rp+'"><Relationship Id="rId1" Type="'+ros+'/officeDocument" Target="word/document.xml"/></Relationships>','word/document.xml':doc};
  if(numberPages){
   content['[Content_Types].xml']=content['[Content_Types].xml'].replace('</Types>','<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>');
   content['word/_rels/document.xml.rels']=xml+'<Relationships xmlns="'+rp+'"><Relationship Id="rIdPageHeader" Type="'+ros+'/header" Target="header1.xml"/></Relationships>';
   content['word/header1.xml']=xml+'<w:hdr xmlns:w="'+word+'"><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:fldSimple w:instr="PAGE"><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/></w:rPr><w:t/></w:r></w:fldSimple></w:p></w:hdr>';
  }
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
 function resignationWord(x,zip){
  if(x?.kind!=='resignation-request'||!Array.isArray(x.lines))throw Error('Chưa có đơn xin nghỉ việc.');
  const center={align:'center',bold:true}, right={align:'right'};
  return packageWord(
   line('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',center)+line('Độc lập - Tự do - Hạnh phúc',center)+
   line(x.when,{...right,italic:true,before:130})+line(x.title,{...center,size:31,before:210,after:150})+
   line('Kính gửi: '+x.to,{...center,bold:false,after:170})+
   x.lines.flatMap(s=>s.split(/\r?\n/)).map(s=>line(s,{align:'both',indent:567})).join('')+
   line('NGƯỜI LÀM ĐƠN',{...right,bold:true,before:130})+line('(Ký và ghi rõ họ tên)',{...right,italic:true,after:520})+
   line(x.employee,{...right,bold:true}),zip,{numberPages:true});
 }
 function hrWord(x,zip){
  if(x?.kind!=='hr-draft'||!Array.isArray(x.lines)||!x.basis?.length)throw Error('Chưa có dự thảo quyết định hợp lệ.');
  const mid={align:'center',after:90};
  const head=administrativeHeader(x.company,x.number,x.dateText);
  const title=line(x.title,{align:'center',bold:true,before:210,after:140,size:28})+
   identityLines({...x,representative:null}).map(s=>line(s,{after:75})).join('');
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
 // Draft-only identifier. It is neither a serial registry nor an official form code.
 function suggestDocumentNumber(dossier,body,prefix='01'){
  const plain=fold(generalTitle(dossier)).replace(/^(?:(?:cong van|van ban|ve viec|v\s*\/\s*v|de nghi|xin)[\s:.,-]+)+/,'');
  const part=plain.replace(/^(?:cong van|van ban|de nghi|xin)$/,'');
  const stop=new Set(['va','cua','cho','den','ve','cung','theo','la','mot','voi','tai']);
  const abbrev=t=>(t.match(/[a-z]+/g)||[]).filter(w=>!stop.has(w)).slice(0,8).map(w=>w[0]).join('').toUpperCase();
  const tail=abbrev(part)||abbrev(fold(body).replace(/^(?:do|vi)\s+/,''))||'CV';
  return (/^0[1-9]$/.test(prefix)?prefix:'01')+'/'+tail;
 }
 function generalKind(x,hasChecklist=false){
  const title=fold(generalTitle(x.dossier)), text=fold(x.body);
  if(!title||gates.test(title)||/\b(?:mau\s*(?:so|bat buoc)|phu luc\s*(?:[ivx]+|\d+)|giay chung nhan|bien ban xu phat|quyet dinh|bao cao tai chinh)\b|\b\d{2}\s*\/\s*[a-z]{2}/.test(title))return null;
  // Explicit separate letter may describe a named tax procedure, but never generates that procedure's form.
  if(/^cong van (?:giai trinh |trinh bay |de nghi )?(?:gui|kem|dinh kem)\b/.test(title)||
    (x.invoice?.flow==='other'&&!clean(x.notice)&&/^cong van giai trinh\b/.test(title)&&routing(x)==='invoice'))
   return {kind:/giai trinh/.test(title)?'explanation':'letter',companion:true,titled:false};
  if(hasChecklist||clean(x.notice)||routing(x)==='invoice'||needsInvoiceCheck(title+' '+text)||gates.test(text)||category(title)!=='unknown'
   ||/\b(?:khai bo sung|quyet toan thue|hoan thue|bao hiem|dang ky|cap phep|nha nuoc cap)\b/.test(title))return null;
  if(schedulingAlias(title,text))return {kind:'letter',companion:false,titled:false};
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
  const details=g.kind==='explanation'?explanationDetails(x):{};
  const prose=administrativeBody(schedulingBody(body,g.kind,title),{...g,enclosures,company,details});
  const draft=prepare({...x,dossier:'Công văn trao đổi',kind:g.kind,confirmed:true,company,body:prose,place,taxId,address});
  return {...draft,dossier:title,companion:g.companion,titled:g.titled,review:[...chronologyNotes([body,...Object.values(details)].join('\n')),...explanationReview(body,details,g.companion)],
   draftNumber:x.numberSuggested===true||/^[0-9A-F]{10}\/CV-NHAP$/.test(draft.number)};
 }
 return {administrativeBody,chronologyNotes,subject,identityLines,suggestNumber,suggestDocumentNumber,generalKind,generalRequest,prepareInvoice04,invoice04Word,invoice04Url,routes,sourceNote,lawBase,taxSource,classify,lookup,output,evidence,invoiceEvidence,appointmentEvidence,verifySource,invoice04Title,routing,invoiceResult,invoiceRules,needsInvoiceCheck,selectRequest,makeRequest,prepare,make,checklistWord,hrWord,resignationWord,transcriptionWord};
})();
if(typeof module!=='undefined')module.exports=DocumentDraft;

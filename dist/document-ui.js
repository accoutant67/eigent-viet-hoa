'use strict';
(()=>{
const f=x=>document.getElementById('dc-'+x),e=(tag,t)=>{const el=document.createElement(tag);if(t!=null)el.textContent=t;return el;};
const ids=['dossier','format','company','taxId','address','recipient','representative','place','date','body','number','notice','enclosures','signRole','resignEmployee','resignPosition','resignLast','docCause','docImpact','docHandling','docRequest'];
const hrIds={employee:'hrEmployee',position:'hrPosition',effective:'hrEffective',number:'hrNumber',oldSalary:'hrOldSalary',newSalary:'hrNewSalary',payBasis:'hrPayBasis',newPosition:'hrNewPosition',term:'hrTerm',termEnd:'hrTermEnd',basis:'hrBasis'};
const invIds={flow:'invFlow',kind:'invKind',code:'invCode',model:'invModel',series:'invSeries',number:'invNumber',date:'invDate',mistake:'invMistake',wrong:'invWrong',right:'invRight'};
const invoiceValues=()=>({...Object.fromEntries(Object.entries(invIds).map(([k,id])=>[k,f(id).value])),confirmed:f('invConfirmed').checked});
let suggestedNumber='';
const values=()=>({numberSuggested:!!suggestedNumber&&f('number').value===suggestedNumber,invoice:invoiceValues(),...Object.fromEntries(ids.map(k=>[k,f(k).value])),hr:{...Object.fromEntries(Object.entries(hrIds).map(([k,id])=>[k,f(id).value])),authorityConfirmed:f('hrAuthority').checked,reason:f('body').value}});
let latestResignation=null,latestInvoice=null,latest=null, latestPlan=null, latestHR=null, latestTemplate=null, gen=0;
const clear=()=>{latestResignation=null;latestInvoice=null;latest=null;latestPlan=null;latestHR=null;latestTemplate=null;f('export').hidden=true;f('result').replaceChildren();f('print').replaceChildren();f('status').textContent='';};
const busy=on=>{f('spinner').hidden=!on;f('run').disabled=on;f('run-label').textContent=on?'Đang kiểm tra nguồn và tạo…':'Tạo văn bản';f('result').setAttribute('aria-busy',String(on));};
let resignLookup=null;
function resignationLookup(on){
 const src=f('resign-source'), title=f('dossier').value.trim();
 if(!on){
  resignLookup?.controller.abort();resignLookup=null;
  src.replaceChildren();return;
 }
 if(resignLookup?.title===title)return;
 resignLookup?.controller.abort();
 const controller=new AbortController(),entry={title,controller,promise:null,ok:false};
 resignLookup=entry;
 const show=message=>{
  if(resignLookup!==entry)return;
  const a=e('a',DocumentResignation.source.label);a.href=DocumentResignation.source.url;
  a.target='_blank';a.rel='noopener noreferrer';
  src.replaceChildren(message+' ',a,'.');
 };
 show('Đang đối chiếu căn cứ từ Công báo cho đơn xin nghỉ việc…');
 entry.promise=DocumentResignation.verify({signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
  .then(()=>{entry.ok=true;show('Đã đối chiếu nguồn Công báo. Dùng khung đơn cá nhân tham khảo, không phải mẫu bắt buộc.');return true;})
  .catch(()=>{show('Chưa kiểm tra trực tuyến được nguồn Công báo. Có thể điền thông tin; web không coi đây là mẫu bắt buộc.');return false;});
}
let invoiceLookup=null;
function invoiceSource(on,retry=false){
 const row=f('invoice-source');
 row.hidden=!on;
 if(!on){invoiceLookup?.controller.abort();invoiceLookup=null;row.replaceChildren();return;}
 if(invoiceLookup&&!(retry&&invoiceLookup.failed))return invoiceLookup.promise;
 const controller=new AbortController(), stamp={controller,failed:false,promise:null};
 invoiceLookup=stamp;
 const show=text=>{
  if(invoiceLookup!==stamp)return;
  const a=e('a','Mẫu 04/SS-HĐĐT · Phụ lục III, Thông tư 91/2026/TT-BTC');
  a.href=DocumentDraft.invoice04Url;a.target='_blank';a.rel='noopener noreferrer';
  row.replaceChildren(text+' ',a);
 };
 show('Đang đối chiếu mẫu từ Cổng Chính phủ…');
 stamp.promise=DocumentDraft.verifySource({kind:'invoice',signal:controller.signal})
  .then(()=>{show('Đã đối chiếu nguồn chính thức:');return true;})
  .catch(()=>{stamp.failed=true;show('Chưa xác minh được nguồn. Điền thông tin rồi bấm Tạo văn bản để thử lại.');return false;});
 return stamp.promise;
}
let ordinaryLookup=null;
function ordinarySource(on){
 const row=f('ordinary-source');
 row.hidden=!on;
 if(!on){ordinaryLookup?.controller.abort();ordinaryLookup=null;row.replaceChildren();return;}
 if(ordinaryLookup)return ordinaryLookup;
 const controller=new AbortController(), entry={controller,status:'pending'};
 ordinaryLookup=entry;
 function show(message,state){
  if(ordinaryLookup!==entry)return;
  entry.status=state;
  const a=e('a','Mẫu 1.5, Phụ lục III Nghị định 30/2020/NĐ-CP');
  a.href=DocumentDraft.routes.letter.source;a.target='_blank';a.rel='noopener noreferrer';
  row.replaceChildren(message+' ',a);
 }
 show('Đang đối chiếu thể thức công văn tham khảo:','pending');
 DocumentDraft.verifySource({signal:controller.signal})
  .then(()=>show('Đã đối chiếu khung công văn tham khảo (không phải mẫu nộp bắt buộc):','verified'))
  .catch(()=>show('Chưa đối chiếu trực tuyến được nguồn. Vẫn có thể soạn theo khung tham khảo đã rà:','unverified'));
 return entry;
}
let salaryLookup=null;
function salarySource(on){
 const row=f('salary-source');
 row.hidden=!on;
 if(!on){salaryLookup?.controller.abort();salaryLookup=null;row.replaceChildren();return;}
 if(salaryLookup)return;
 const controller=new AbortController(), entry={controller};
 salaryLookup=entry;
 function show(message){
  if(salaryLookup!==entry)return;
  row.replaceChildren(message+' Bộ luật Lao động hợp nhất 18/VBHN-VPQH · ');
  for(const [i,[article,page]] of [[21,10],[33,14],[90,37]].entries()){
   const a=e('a','Điều '+article);
   a.href=DocumentResignation.source.url.split('#')[0]+'#page='+page;
   a.target='_blank';a.rel='noopener noreferrer';
   if(i)row.append(' · ');
   row.append(a);
  }
 }
 show('Đang đối chiếu căn cứ tham khảo cho quyết định tăng lương:');
 // The same pinned Công báo PDF also contains the salary provisions.
 DocumentResignation.verify({signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])})
  .then(()=>show('Đã đối chiếu căn cứ Công báo. Đây là quyết định nội bộ, không phải mẫu bắt buộc và không thay thỏa thuận sửa hợp đồng:'))
  .catch(()=>show('Chưa xác minh lại được nguồn Công báo. Có thể soạn bản nội bộ nếu đã kiểm căn cứ và thẩm quyền:'));
}
let appointmentLookup=null;
function appointmentSource(on){
 const row=f('appointment-source');
 row.hidden=!on;
 if(!on){appointmentLookup?.controller.abort();appointmentLookup=null;row.replaceChildren();return;}
 if(appointmentLookup)return;
 const controller=new AbortController(), entry={controller};
 appointmentLookup=entry;
 function show(message){
  if(appointmentLookup!==entry)return;
  const a=e('a','Điểm đ khoản 2 Điều 55 · Luật Doanh nghiệp hợp nhất 67/VBHN-VPQH');
  a.href=DocumentDraft.appointmentEvidence.url+'#page=39';a.target='_blank';a.rel='noopener noreferrer';
  row.replaceChildren(message+' ',a);
 }
 show('Đang đối chiếu căn cứ tham khảo cho quyết định bổ nhiệm Giám đốc:');
 DocumentDraft.verifySource({kind:'appointment-tnhh',signal:controller.signal})
  .then(()=>show('Đã đối chiếu Công báo. Với công ty TNHH hai thành viên trở lên, đối chiếu nghị quyết Hội đồng thành viên, điều lệ và thẩm quyền người ký. Đây không phải mẫu đăng ký thay đổi:'))
  .catch(()=>show('Chưa xác minh lại được nguồn trực tuyến. Có thể soạn bản nội bộ nếu đã kiểm căn cứ và thẩm quyền:'));
}
function fields(){
 const hasTemplate=!!f('template').files?.length;
 // The user's own template wins at export; do not run the built-in route's lookup or hide template fields.
 const isResign=!hasTemplate&&DocumentResignation.identify(f('dossier').value), namedInvoice=DocumentDraft.invoice04Title(f('dossier').value);
 const isExactInvoice=!hasTemplate&&namedInvoice, customInvoice=hasTemplate&&namedInvoice;
 f('resign-fields').hidden=!isResign;
 for(const id of ['taxId','address','representative','notice'])f(id).closest('label').hidden=isResign;
 f('address').closest('label').hidden=isResign||isExactInvoice;
 f('supplement-box').hidden=isResign||isExactInvoice;
 invoiceSource(isExactInvoice);
 f('body').closest('label').firstChild.textContent=isResign?'Lý do xin nghỉ (nếu muốn ghi)':'Lý do hoặc nội dung bạn muốn trình bày';
 const src=f('resign-source');
 src.hidden=!isResign;
 resignationLookup(isResign);
 const kind=HrDecisions.identify(f('dossier').value), open=!!kind;
 const data=values(), g=DocumentDraft.generalKind(data,!!DossierPlan.review(data));
 const salaryTitle=data.dossier.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toLowerCase().trim();
 salarySource(kind==='salary-decision'&&
   /^(?:(?:hay )?(?:soan|tao|lap|viet)(?: (?:giup|cho)(?: toi| minh)?)? )?quyet dinh (?:ve viec )?(?:tang luong|nang luong)[.!?]?$/.test(salaryTitle)&&
   !data.notice.trim()&&!(f('template').files?.length));
 appointmentSource(kind==='appointment-decision'&&HrDecisions.appointmentTnhhTitle(data.dossier)&&
   !data.notice.trim()&&!(f('template').files?.length));
 // Source on title for ordinary letters only. Titled records and companion
 // letters retain their own treatment; an uploaded template takes precedence.
 ordinarySource(!!g&&!g.titled&&!g.companion&&!isResign&&!isExactInvoice&&!open&&
   !(f('template').files?.length));
 f('invoice-box').hidden=customInvoice||!!g?.companion||DocumentDraft.routing(data)!=='invoice';
 f('number-box').hidden=!g||open;
 f('explanation-fields').hidden=customInvoice||(g?.kind!=='explanation'&&DocumentDraft.routing(data)!=='invoice');
 if((!g||open||!data.body.trim())&&suggestedNumber&&f('number').value===suggestedNumber){
  f('number').value='';suggestedNumber='';
 }
 if(data.body.trim()){
  if(open&&!f('hrNumber').value&&globalThis.crypto?.getRandomValues)
   f('hrNumber').value=DocumentDraft.suggestNumber('decision');
  if(g&&!open){
   const value=f('number').value;
   if(!value||value===suggestedNumber){
    suggestedNumber=DocumentDraft.suggestDocumentNumber(data.dossier,data.body,value.slice(0,2));
    f('number').value=suggestedNumber;
   }
  }
 }
 f('inv-details').hidden=f('invFlow').value!=='notice';
 f('hr-box').hidden=!open;f('hr-box').open=open;
 f('hrSalary').hidden=kind!=='salary-decision';f('hrAppointment').hidden=kind!=='appointment-decision';
}
for(const id of [...ids,...Object.values(hrIds),...Object.values(invIds),'hrAuthority','invConfirmed','template']) f(id).addEventListener(['template','hrAuthority','invConfirmed','invFlow','invKind','invMistake'].includes(id)?'change':'input',()=>{gen++;clear();busy(false);if(['dossier','notice','body','invFlow','template'].includes(id))fields();});
function finishNumber(){
 const input=f('number'), value=input.value.trim();
 if(!f('number-box').hidden&&/^0[1-9]$/.test(value)){
  suggestedNumber=DocumentDraft.suggestDocumentNumber(f('dossier').value,f('body').value,value);
  input.value=suggestedNumber;
 }
}
f('number').addEventListener('blur',finishNumber);
fields();
function chooseCompanion({generate=false}={}){
 const subject=f('dossier').value.trim();
 if(!/^công văn giải trình gửi kèm(?:\s|$)/iu.test(subject)){
  const topic=subject.replace(/^(?:công văn\s+)?giải trình\s*/iu,'').replace(/^về việc\s*/iu,'').trim();
  const title=topic&&!/\b04\s*\/\s*SS\b/iu.test(topic)
   ?'Công văn giải trình gửi kèm về việc '+topic
   :'Công văn giải trình gửi kèm về việc xử lý hóa đơn';
  f('dossier').value=title.length<=180&&DocumentDraft.generalKind({...values(),dossier:title})?.companion?title:'Công văn giải trình gửi kèm về việc xử lý hóa đơn';
 }
 f('dossier').dispatchEvent(new Event('input',{bubbles:true}));
 if(generate){f('form').requestSubmit();return;}
 f('status').textContent='Đang soạn công văn gửi kèm, không thay tờ khai. Bấm Tạo văn bản để lấy file.';
 f('body').focus();
}
f('companion').addEventListener('click',()=>chooseCompanion());
const dateVal=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v.slice(8)+'/'+v.slice(5,7)+'/'+v.slice(0,4):'';
function templateValues(x){return {
 TEN_CONG_TY:x.company,MA_SO_THUE:x.taxId,DIA_CHI:x.address,KINH_GUI:x.recipient,
 NGUOI_DAI_DIEN:x.representative,DIA_DANH:x.place,NGAY_LAP:dateVal(x.date),NOI_DUNG:x.body,
 CHUC_DANH:x.signRole,HO_SO_DINH_KEM:x.enclosures,TEN_HO_SO:x.dossier,NGAY_HIEU_LUC:dateVal(x.hr.effective),
 TEN_NHAN_VIEN:x.hr.employee,LUONG_CU:x.hr.oldSalary,LUONG_MOI:x.hr.newSalary,CHUC_VU:x.hr.newPosition||x.hr.position,SO_VAN_BAN:x.number||x.hr.number
};}
function sourcesFor(x){
 if(typeof DocumentSourceIndex==='undefined')return;
 const hits=DocumentSourceIndex.match(x,{limit:3});if(!Array.isArray(hits)||hits.length===0)return;
 const panel=e('details'), list=e('ul');panel.append(e('summary','Gợi ý nguồn chính thức để đối chiếu'));
 for(const hit of hits){const parsed=new URL(hit.url);if(parsed.protocol!=='https:')continue;const li=e('li'),a=e('a',hit.code?hit.code+' · '+hit.title:hit.title);a.href=hit.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);if(hit.limits)li.append(e('small',' '+hit.limits));list.append(li);}
 if(list.children.length){panel.append(list);f('result').append(panel);}
}
function fillText(page,values){
 return page.replace(/\{\{([^{}]{1,80})\}\}/g,(original,key)=>String(Object.hasOwn(values,key.trim())?values[key.trim()]??'':'').trim()||original);
}
async function templateAction(file,data,my){
 if(data.format!=='docx'){f('status').textContent='Khi dùng tệp mẫu, hãy chọn đầu ra Word (.docx).';return;}
 const suffix=file.name?.split('.').at(-1)?.toLowerCase();
 busy(true);f('run-label').textContent='Đang đọc tệp mẫu…';
 f('status').textContent='Đang xử lý trên thiết bị. Không gửi tệp hoặc dữ liệu đi.';
 try{
  const map=templateValues(data);
  if(suffix==='docx'){
   if(typeof TemplateDocx==='undefined')throw Error('Trình đọc Word chưa sẵn sàng.');
   const inspection=await TemplateDocx.inspect(file);if(my!==gen)return;
   if(inspection.unknown?.length)throw Error('Mẫu có ô chưa nhận diện: '+inspection.unknown.join(', ')+'. Không sửa nội dung chưa rõ.');
   if(!inspection.keys?.length)throw Error('Mẫu chưa có ô đánh dấu. Thêm mã vào đúng vị trí trong Word, ví dụ {{TEN_CONG_TY}}, rồi chọn lại tệp. Web không tự đoán chỗ điền.');
   const result=await TemplateDocx.fill(file,map,VatDraft.zip);if(my!==gen)return;
   latestTemplate={bytes:result.bytes};
   f('status').textContent='Đã điền các ô được đánh dấu trong bản sao Word. Chưa xác minh tính pháp định của mẫu bạn cung cấp.';
   const items=e('ul');for(const k of result.keys??inspection.keys)items.append(e('li',k+' × '+((result.counts??inspection.counts)?.[k]??1)));
   f('result').append(items);f('export').textContent='Tải bản Word đã điền';f('export').hidden=false;
  }else{
   if(!['pdf','png','jpg','jpeg'].includes(suffix))throw Error('Chỉ hỗ trợ tệp .docx, PDF, PNG và JPG.');
   if(typeof TemplateReading==='undefined')throw Error('Trình đọc PDF/ảnh chưa sẵn sàng.');
   const result=await TemplateReading.read(file,{onProgress:msg=>{if(my===gen&&msg)f('status').textContent=msg;}});if(my!==gen)return;
   const review=e('div');review.className='notice';review.append(e('h2','Bản chép cần đối chiếu'));
   review.append(e('p','So lại từng trang với tệp gốc, nhất là họ tên, số, ngày, chữ trong bảng và phần chữ ký. Bản Word chép lại chữ, không bảo đảm khớp bố cục từng dòng/bảng hoặc giữ hình ảnh, dấu và chữ ký.'));
   if(result.warnings?.length){const warnings=e('ul');for(const w of result.warnings)warnings.append(e('li',String(w)));review.append(warnings);}
   const editors=[];
   for(const [i,p] of result.pages.entries()){const label=e('label','Trang '+(i+1)),editor=e('textarea');editor.className='doc-template-page';editor.rows=9;editor.maxLength=18000;editor.value=fillText(String(p.text??''),map);label.append(editor);review.append(label);editors.push(editor);}
   const label=e('label','Tôi đã so khớp chữ và số với tệp gốc; chấp nhận đây là bản chép, không phải bản sao bố cục.'), confirmed=e('input');confirmed.type='checkbox';label.className='doc-check';label.prepend(confirmed);review.append(label);
   const check=()=>{const ok=confirmed.checked&&editors.every(x=>x.value.trim()&&!/\{\{|\}\}/.test(x.value));f('export').hidden=!ok;f('export').textContent='Tải bản chép Word';};
   for(const editor of editors)editor.addEventListener('input',()=>{confirmed.checked=false;check();});
   confirmed.addEventListener('change',check);
   f('result').append(review);latestTemplate={editors,confirmed};
   f('status').textContent='Đã đọc chữ trong tệp. Chỉ xuất bản chép sau khi bạn đối chiếu.';
  }
 }catch(err){if(my===gen)f('status').textContent=err?.message||'Không đọc được tệp mẫu.';}
 finally{if(my===gen)busy(false);}
}
function view(result){
 const section=e('div');section.className='notice';
 section.append(e('h2',result.company),e('p','Số: '+result.number),e('p',result.place+', '+result.date),
  e(result.titled?'h3':'p',(result.titled?'':'V/v: ')+DocumentDraft.subject(result)),e('p','Kính gửi: '+result.to));
 for(const line of DocumentDraft.identityLines(result))section.append(e('p',line));
 for(const s of result.body.split(/\r?\n/))section.append(e('p',s));
 if(result.review?.length){
  const review=e('aside');review.append(e('h3','Cần kiểm tra trước khi phát hành'));const items=e('ul');
  for(const note of result.review)items.append(e('li',note));review.append(items);f('result').append(review);
 }
 const a=e('a','Xem nguồn tham khảo: Mẫu 1.5');a.href=result.method.source;a.target='_blank';a.rel='noopener noreferrer';
 const note=e('details');note.append(e('summary','Nguồn và phạm vi'),e('p',DocumentDraft.sourceNote),a);
 f('result').append(section,note);
}
const addLink=(title,href)=>{const a=e('a',title);a.href=href;a.target='_blank';a.rel='noopener noreferrer';f('result').append(a);};
f('form').addEventListener('invalid',event=>{
 if(!f('status').textContent){const label=event.target.closest('label')?.firstChild?.textContent?.trim();f('status').textContent=label?'Kiểm tra ô “'+label+'” trước khi tạo.':'Kiểm tra các ô bắt buộc.';}
},true);
f('form').addEventListener('submit',async event=>{
 event.preventDefault();if(f('run').disabled)return;
 const my=++gen;clear();fields();finishNumber();const data=values();
 const file=f('template').files?.[0];if(file){await templateAction(file,data,my);return;}
 if(DocumentResignation.identify(data.dossier)){
  busy(true);
  try{
   await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));if(my!==gen)return;
   const x=DocumentResignation.prepare({...data,notice:''});
   const checked=await resignLookup?.promise;if(my!==gen)return;
   latestResignation=x;
   f('result').append(e('h2',x.title),e('p',x.when),e('p','Kính gửi: '+x.to));
   for(const line of x.lines)f('result').append(e('p',line));
   f('result').append(e('p','Người làm đơn: '+x.employee));
   f('status').textContent=(checked?'Đã đối chiếu nguồn và soạn đơn. ':'Đã soạn theo khung tham khảo đã rà; chưa xác minh lại nguồn trực tuyến. ')+
    'Đây là đề nghị để hai bên trao đổi, không phải thông báo đơn phương hoặc xác nhận đã nghỉ.';
   f('export').textContent=data.format==='pdf'?'In / lưu PDF':'Tải Word';
   f('export').hidden=false;
  }catch(err){if(my===gen)f('status').textContent=err.message;}
  finally{if(my===gen)busy(false);}
  return;
 }
 const hr=HrDecisions.assess(data);
 if(hr){
  if(hr.kind==='blocked'){f('status').textContent=hr.issue;sourcesFor(data);return;}
  latestHR=hr;f('status').textContent='Đã soạn bản dự thảo nội bộ. Kiểm lại thẩm quyền và căn cứ trước khi ký.';
  f('result').append(e('h2',hr.title),e('p',hr.dateText));for(const line of hr.lines)f('result').append(e('p',line));
  addLink('Nguồn pháp luật để đối chiếu',hr.source);sourcesFor(data);
  f('export').textContent='Tải dự thảo Word';f('export').hidden=false;return;
 }
 let common=null;
 try{common=DocumentDraft.generalRequest(data,{hasChecklist:!!DossierPlan.review(data)});}
 catch(err){f('status').textContent=err.message;return;}
 if(common){
  busy(true);
  try{
   await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));if(my!==gen)return;
   latest=common;view(common);
   f('status').textContent=(common.companion?'Đã soạn công văn gửi kèm; không thay hồ sơ bắt buộc.':'Đã soạn theo khung hành chính chung.')+(common.draftNumber?' Số gợi ý dành cho bản nháp; thay theo sổ của đơn vị trước khi phát hành.':'');
   f('export').textContent=data.format==='pdf'?'In / lưu PDF':'Tải Word';f('export').hidden=false;
  }finally{if(my===gen)busy(false);}
  return;
 }
 const assessment=DossierPlan.assess(DocumentDraft,data);
 if(assessment.kind==='checklist'){
  latestPlan=assessment;
  f('status').textContent='Đã lập bảng rà soát. Chưa tạo bộ hồ sơ để nộp.';
  f('result').append(e('h2',assessment.title));
  if(assessment.form)f('result').append(e('p','Mẫu cần đối chiếu: '+assessment.form));
  else f('result').append(e('p','Chưa chốt biểu mẫu nộp.'));
  const list=e('ol');for(const item of assessment.checklist)list.append(e('li',item));
  f('result').append(list);
  const sources=e('details');sources.append(e('summary','Nguồn chính thức'));
  const sl=e('ul');for(const entry of assessment.sources){const li=e('li'),a=e('a',entry.label);a.href=entry.url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);sl.append(li);}sources.append(sl);f('result').append(sources);
  sourcesFor(data);f('export').textContent='Tải bảng rà soát Word';f('export').hidden=false;return;
 }
 if(assessment.kind==='invoice'){
  fields();busy(true);
  try{
   await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));if(my!==gen)return;
   const draft=DocumentDraft.prepareInvoice04(data);
   const checked=await invoiceSource(true,true);if(my!==gen)return;
   if(!checked){f('status').textContent='Không xác minh được nguồn chính thức, chưa tạo mẫu 04/SS-HĐĐT. Bấm Tạo văn bản để thử lại.';return;}
   latestInvoice=DocumentDraft.invoice04Word(draft,VatDraft.zip);
   f('status').textContent='Đã điền mẫu 04/SS-HĐĐT. Đây là bản Word chưa ký, không thay tệp nộp điện tử.';
   f('result').append(e('h2','Thông báo hóa đơn điện tử đã lập sai'),e('p',draft.company+' · Hóa đơn số '+draft.number+' ngày '+draft.issued),e('p',draft.reason));
   f('export').textContent='Tải Word 04/SS-HĐĐT đã điền';f('export').hidden=false;
   const info=e('details'),anchor=e('a','Thông tư 91/2026/TT-BTC · Phụ lục III');anchor.href=draft.source;anchor.target='_blank';anchor.rel='noopener noreferrer';info.append(e('summary','Nguồn biểu mẫu'),anchor);f('result').append(info);
  }catch(err){if(my===gen){
   f('status').textContent=err.message;
   if(data.invoice.flow==='other'){
    if(DocumentDraft.invoiceResult(data).filing)f('result').append(e('p','Nếu cần nộp hồ sơ khai bổ sung, công văn không thay tờ khai.'));
    const companion=e('button','Tạo công văn giải trình Word từ nội dung đã nhập');
    companion.type='button';companion.className='doc-companion';
    companion.onclick=()=>{f('format').value='docx';chooseCompanion({generate:true});};
    f('result').append(companion);
   }
  }}finally{if(my===gen)busy(false);}
  return;
 }
 if(assessment.kind==='blocked'){f('status').textContent=assessment.issue;sourcesFor(data);return;}
 const draft=assessment.draft;
 busy(true);f('status').textContent='Đang đối chiếu bản mẫu tham khảo từ Cổng Chính phủ.';
 try{
  await DocumentDraft.verifySource();if(my!==gen)return;
  latest=draft;view(draft);
  f('status').textContent='Đã đối chiếu thể thức tham khảo và soạn bản dự thảo.';
  f('export').textContent=data.format==='pdf'?'In / lưu PDF':'Tải Word';f('export').hidden=false;
 }catch(err){if(my===gen)f('status').textContent='Không đối chiếu được bản mẫu chính thức. Thử lại sau. Web chưa tạo tệp.';}
 finally{if(my===gen)busy(false);}
});
function downloadWord(bytes,name){
 const a=e('a'),blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();const url=a.href;a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
f('export').onclick=()=>{
 if(latestResignation){
  const x=latestResignation;
  if(f('format').value==='docx'){downloadWord(DocumentDraft.resignationWord(x,VatDraft.zip),'DON_XIN_NGHI_VIEC.docx');return;}
  const mid=e('div'),sign=e('div'),when=e('p',x.when);
  mid.className='doc-print-mid';sign.className='doc-print-sign';
  mid.append(e('strong','CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'),e('p','Độc lập - Tự do - Hạnh phúc'),when,e('h2',x.title),e('p','Kính gửi: '+x.to));
  for(const line of x.lines){const p=e('p',line);p.className='doc-print-body';mid.append(p);}
  const last=e('div');last.append(e('strong','NGƯỜI LÀM ĐƠN'),e('p','(Ký và ghi rõ họ tên)'),e('p',' '),e('strong',x.employee));
  sign.append(e('div'),last);f('print').replaceChildren(mid,sign);
  f('status').textContent='Trong hộp in, chọn Lưu thành PDF nếu thiết bị hỗ trợ.';
  window.print();return;
 }
 if(latestInvoice){downloadWord(latestInvoice,'04-SS-HDDT-BAN-RA.docx');return;}
 if(latestTemplate){
  try{
   if(latestTemplate.bytes)downloadWord(latestTemplate.bytes,'MAU_WORD_DA_DIEN.docx');
   else if(latestTemplate.confirmed.checked){
    const pages=latestTemplate.editors.map(x=>x.value);
    if(pages.some(p=>/\{\{|\}\}/.test(p)))throw Error('Còn ô đánh dấu chưa điền.');
    downloadWord(DocumentDraft.transcriptionWord(pages,VatDraft.zip),'BAN_CHEP_CAN_DOI_CHIEU.docx');
   }
  }catch(err){f('status').textContent=err.message;}return;
 }
 if(latestHR){downloadWord(DocumentDraft.hrWord(latestHR,VatDraft.zip),'QUYET_DINH.docx');return;}
 if(latestPlan){downloadWord(DocumentDraft.checklistWord(latestPlan,VatDraft.zip),'BANG_RA_SOAT_NOI_BO.docx');return;}
 if(!latest)return;
 if(f('format').value==='pdf'){
  const x=latest, head=e('div'),left=e('div'),right=e('div'),serial=e('div'),when=e('div'),sign=e('div');
  head.className='doc-print-head';sign.className='doc-print-sign';
  const leftRule=e('hr'),rightRule=e('hr');leftRule.className='doc-print-rule short';rightRule.className='doc-print-rule';
  left.append(e('strong',x.company.toLocaleUpperCase('vi')),leftRule);
  right.append(e('strong','CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'),e('p','Độc lập - Tự do - Hạnh phúc'),rightRule);
  serial.append(e('p','Số: '+x.number),...(!x.titled?[e('p','V/v: '+DocumentDraft.subject(x))]:[]));
  when.append(e('i',x.place+', '+x.date));head.append(left,right,serial,when);
  const mid=e('div');mid.className='doc-print-mid';
  if(x.titled)mid.append(e('h2',x.dossier.toLocaleUpperCase('vi')));
  mid.append(e('p','Kính gửi: '+x.to));
  for(const line of DocumentDraft.identityLines(x)){const p=e('p',line);p.className='doc-print-identity';mid.append(p);}
  for(const line of x.body.split(/\r?\n/)){const p=e('p',line||' ');p.className='doc-print-body';mid.append(p);}
  const recipients=e('div');recipients.append(e('strong','Nơi nhận:'),e('p','- Như trên;'),e('p','- Lưu.'));
  const signer=e('div');signer.append(e('strong',x.signRole==='[Chức danh cần kiểm tra]'?'NGƯỜI ĐẠI DIỆN':x.signRole.toLocaleUpperCase('vi')),e('p','(Ký, ghi rõ họ tên)'),e('p',' '),e('p',' '),e('strong',x.representative));
  sign.append(recipients,signer);f('print').replaceChildren(head,mid,sign);
  f('status').textContent='Trong hộp in, chọn Lưu thành PDF nếu thiết bị hỗ trợ.';
  window.print();return;
 }
 downloadWord(DocumentDraft.make(latest,VatDraft.zip),'VAN_BAN_HANH_CHINH.docx');
};
})();

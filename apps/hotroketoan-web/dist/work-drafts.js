'use strict';
(() => {
 const n=(tag,t,cls)=>{const x=document.createElement(tag);if(t!=null)x.textContent=t;if(cls)x.className=cls;return x;};
 const btn=(str,fn)=>{const x=n('button',str,'action alt');x.type='button';x.addEventListener('click',fn);return x;};
 const label=(str,x)=>{const l=n('label',str);l.append(x);return l;};
 const own=document.getElementById('work'), main=document.querySelector('main');
 if(!main)return;
 const route=location.pathname.replace(/\.html$/,'').replace(/\/$/,'')||'/';
 const here=route==='/index'?'/':route;
 const scope=()=>own?.dataset?.draftScope?'/workspace/'+own.dataset.draftScope:here;
 const renderRoot=()=>own??main;
 const fieldsByPage={
  '/document':['dc-dossier','dc-format','dc-company','dc-taxId','dc-address','dc-recipient','dc-representative','dc-place','dc-date','dc-body','dc-number','dc-notice','dc-enclosures','dc-signRole','dc-invFlow','dc-invKind','dc-invCode','dc-invModel','dc-invSeries','dc-invNumber','dc-invDate','dc-invMistake','dc-invWrong','dc-invRight','dc-hrEmployee','dc-hrPosition','dc-hrEffective','dc-hrNumber','dc-hrOldSalary','dc-hrNewSalary','dc-hrPayBasis','dc-hrNewPosition','dc-hrTerm','dc-hrTermEnd','dc-hrBasis'],
  '/vat':['vat-period','vat-ver','vat-mst','vat-opening','vat-deduct'],
  '/bhxh':['bhxh-code'],
  '/tncn':['tncn-year'],'/tndn':['tndn-year'],'/invoice':['inv-period'],'/journal':['jour-period'],
  '/merge':['mg-amount','mg-group','mg-unique'],'/htkk':['form-search']
 };
 const organization={company:['dc-company'],taxId:['dc-taxId','vat-mst'],address:['dc-address'],representative:['dc-representative']};
 const choices=()=>Object.fromEntries((fieldsByPage[here]??[]).flatMap(k=>{const el=document.getElementById(k);return el&&['INPUT','SELECT','TEXTAREA'].includes(el.tagName)&&!['password','checkbox','file','hidden'].includes(el.type)?[[k,el]]:[];}));
 const allowedFile=el=>el?.tagName==='INPUT'&&el.type==='file'&&!el.webkitdirectory&&el.id&&/^[a-zA-Z0-9_-]{1,80}$/.test(el.id);
 const fileControls=()=>[...renderRoot().querySelectorAll('input[type=file]')].filter(allowedFile);
 const tracked=new Map();let currentScope=scope();
 const api=Object.freeze({note(id,files){
  const el=document.getElementById(id);if(!allowedFile(el))return;
  const a=Array.from(files??[]);tracked.set(id,a);
 }});
 Object.defineProperty(globalThis,'WorkDraftFiles',{value:api});
 function selectedFiles(el){return tracked.get(el.id)??Array.from(el.files??[]);}
 document.addEventListener('change',e=>{
  if(allowedFile(e.target))api.note(e.target.id,e.target.files);
 },true);
 document.addEventListener('drop',e=>{
  const label=e.target.closest?.('label');const el=label&&(label.control||label.querySelector('input[type=file]'));
  const a=e.dataTransfer?.files;if(allowedFile(el)&&a)api.note(el.id,el.multiple||a.length===1?a:[]);
 },true);
 // Clear tracked source when choosing a built-in demo, or a different home workflow.
 const demos=new Set(['bank-example','mg-sample','inv-example','inv-sample','jour-example','jour-use-seed','tncn-example','tncn-sample','tndn-example','tndn-sample','tndn-demo','vat-example']);
 document.addEventListener('click',e=>{if(demos.has(e.target.closest?.('button')?.id))tracked.clear();},true);
 const panel=n('details',null,'work-draft-panel');panel.id='work-private-drafts';
 const summary=n('summary','Hồ sơ đã lưu');panel.append(summary);
 const desc=n('p','Chọn lại hồ sơ để điền nhanh. Lần đầu dùng, đặt một cụm mật khẩu riêng cho kho. Bản lưu được mã hóa trên trình duyệt này, không lưu mật khẩu đăng nhập hay tự gửi tệp và kết quả.','hint');
 const pw=n('input');pw.type='password';pw.maxLength=256;pw.autocomplete='off';pw.placeholder='Cụm mật khẩu từ 12 ký tự';
 const name=n('input');name.maxLength=80;name.placeholder='Ví dụ: Hồ sơ tháng 11';name.autocomplete='off';
 const picker=n('select');picker.setAttribute('aria-label','Hồ sơ đã lưu cho chức năng này');
 const shared=n('select');shared.setAttribute('aria-label','Thông tin đơn vị từ hồ sơ khác');
 const withFiles=n('input');withFiles.type='checkbox';
 const request=n('p',null,'status');request.setAttribute('role','status');
 const unlocked=n('div');unlocked.hidden=true;
 const passwordRow=n('div',null,'draft-cells');
 const cards=n('div',null,'draft-cells');
 const sharedWrap=n('div',null,'draft-cells');
 let state=null,busy=false;
 const message=s=>{request.textContent=s;};
 function pickScope(){return currentScope===scope();}
 const fmt=t=>new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short'}).format(new Date(t));
 function opt(v,t){const x=n('option',t);x.value=v;return x;}
 function list(preferred){
  if(!state)return;
  const p=preferred??picker.value, records=state.drafts.filter(r=>r.scope===scope()).sort((a,b)=>b.time-a.time);
  picker.replaceChildren(opt('',records.length?'Chọn hồ sơ…':'Chưa có hồ sơ ở mục này'),...records.map(r=>opt(r.id,r.name+' · '+fmt(r.time))));
  if(records.some(r=>r.id===p))picker.value=p;
  const options=state.drafts.filter(d=>d.scope!==scope()&&Object.entries(organization).some(([_,keys])=>keys.some(k=>d.fields[k])&&keys.some(k=>choices()[k])));
  shared.replaceChildren(opt('','Chọn hồ sơ khác…'),...options.map(d=>opt(d.id,d.name+' · '+fmt(d.time))));
  sharedWrap.hidden=!options.length;
  withFiles.disabled=!fileControls().length||typeof DataTransfer!=='function';if(withFiles.disabled)withFiles.checked=false;
  sync();
 }
 function sync(){
  unlocked.hidden=!state;passwordRow.hidden=Boolean(state);unlock.disabled=busy;lock.disabled=busy;
  save.disabled=busy||!state;load.disabled=replace.disabled=drop.disabled=busy||!state||!picker.value;copy.disabled=busy||!shared.value;
 }
 async function run(fn){
  if(busy)return;
  busy=true;sync();try{await fn();}catch(e){message(e.message||'Không thực hiện được thao tác.');}finally{busy=false;sync();}
 }
 function controlSet(el,val){
  if(typeof val!=='string'||el.value===val)return;
  if(el.tagName==='SELECT'&&![...el.options].some(x=>x.value===val))return;
  el.value=val;
  for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}));
 }
 function exportExtra(){
  let data=null;document.dispatchEvent(new CustomEvent('workbench:draft-export',{detail:{provide(p){data=p;}}}));return data;
 }
 async function snapshot(id,oldName=''){
  const selectedScope=scope(), f=Object.fromEntries(Object.entries(choices()).map(([k,e])=>[k,e.value])), extra=exportExtra();
  const alias=name.value.trim()||oldName;
  if(!alias)throw Error('Đặt tên dễ nhớ cho hồ sơ trước khi lưu.');
  const capture=withFiles.checked?fileControls().flatMap(el=>selectedFiles(el).map(file=>({key:el.id,file}))):[];
  if(capture.length>20||capture.reduce((sum,o)=>sum+o.file.size,0)>20*1024*1024)throw Error('Mỗi hồ sơ lưu tối đa 20 tệp và 20 MiB.');
  if(!capture.length&&!Object.values(f).some(x=>x.trim())&&!extra)throw Error('Chưa có thông tin để lưu. Với công cụ chỉ đọc file, chọn “Lưu kèm tệp”.');
  const files=[];
  for(const x of capture)files.push({key:x.key,name:x.file.name,type:x.file.type,bytes:new Uint8Array(await x.file.arrayBuffer())});
  if(scope()!==selectedScope)throw Error('Bạn đã chuyển sang mục khác. Chưa lưu hồ sơ.');
  return {id:id??WorkDraftVault.newId(),scope:selectedScope,name:alias,time:Date.now(),fields:f,extra,files};
 }
 function installFile(el,items){
  const dt=new DataTransfer();
  for(const o of items)dt.items.add(new File([o.bytes],o.name,{type:o.type}));
  el.files=dt.files;el.dispatchEvent(new Event('change',{bubbles:true}));
 }
 async function resume(r){
  const groups=new Map();
  for(const file of r.files){if(!groups.has(file.key))groups.set(file.key,[]);groups.get(file.key).push(file);}
  for(const [k,e] of Object.entries(choices()))if(Object.hasOwn(r.fields,k))controlSet(e,r.fields[k]);
  for(const id of ['vat-scope','vat-approve','tndn-verify','bank-confirm','dc-invConfirmed','dc-hrAuthority']){
   const el=document.getElementById(id);if(el?.checked){el.checked=false;el.dispatchEvent(new Event('change',{bubbles:true}));}
  }
  let count=0;
  const controls=fileControls();
  // Clear old selections before applying saved attachments to avoid mixing companies or periods.
  for(const el of controls)if(selectedFiles(el).length){
   el.value='';api.note(el.id,[]);el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  if(r.files.length){
   if(typeof DataTransfer!=='function')throw Error('Trình duyệt không thể nạp lại tệp cục bộ; thông tin đã được điền.');
   for(const el of controls){
    const a=groups.get(el.id)??[];if(!a.length)continue;
    installFile(el,a);count+=a.length;
   }
  }
  const applied=[];
  document.dispatchEvent(new CustomEvent('workbench:draft-import',{detail:{extra:r.extra,apply(task){applied.push(task);}}}));
  const statuses=await Promise.all(applied);
  name.value=r.name;
  withFiles.checked=Boolean(r.files.length)&&!withFiles.disabled;
  message('Đã mở “'+r.name+'”'+(count?' và '+count+' tệp':'')+'. Kiểm tra lại trước khi xử lý.'+(statuses.some(x=>x==='needs-template')?' Chọn đúng mẫu VNPT để điền lại danh sách.':''));
 }
 const unlock=btn('Tạo hoặc mở kho',()=>void run(async()=>{
  if(!(isSecureContext&&crypto?.subtle&&indexedDB))throw Error('Cần trình duyệt hỗ trợ mã hóa trên HTTPS.');
  const p=pw.value;pw.value='';state=await WorkDraftVault.unlock(p);
  list();message('Đã mở kho trên tab này.');
 }));
 const lock=btn('Khóa kho',()=>{state=null;name.value='';picker.replaceChildren();shared.replaceChildren();withFiles.checked=false;sync();message('Đã khóa kho. Các ô đang mở không bị xóa.');});
 const save=btn('Lưu hồ sơ mới',()=>void run(async()=>{
  const r=await snapshot();await WorkDraftVault.write(state,[...state.drafts,r]);list(r.id);message('Đã lưu “'+r.name+'” trên trình duyệt.');
 }));
 const replace=btn('Cập nhật hồ sơ đã chọn',()=>void run(async()=>{
  const old=state?.drafts.find(r=>r.id===picker.value&&r.scope===scope());if(!old)return;
  const r=await snapshot(old.id,old.name);
  if(!r.files.length&&old.files.length&&!withFiles.checked&&!confirm('Bản cũ có tệp đính kèm. Cập nhật mà không giữ các tệp đó?'))return;
  await WorkDraftVault.write(state,state.drafts.map(x=>x.id===r.id?r:x));list(r.id);message('Đã cập nhật hồ sơ.');
 }));
 const load=btn('Điền lại',()=>void run(async()=>{
  const r=state?.drafts.find(x=>x.id===picker.value&&x.scope===scope());if(!r)return;
  await resume(r);
 }));
 const drop=btn('Xóa bản lưu',()=>void run(async()=>{
  const r=state?.drafts.find(x=>x.id===picker.value&&x.scope===scope());if(!r||!confirm('Xóa bản lưu “'+r.name+'” trên trình duyệt này?'))return;
  await WorkDraftVault.write(state,state.drafts.filter(x=>x.id!==r.id));name.value='';list();message('Đã xóa bản lưu. Không xóa các ô đang nhập hoặc tệp bạn đã tải xuống.');
 }));
 const copy=btn('Dùng thông tin đơn vị',()=>void run(async()=>{
  const r=state?.drafts.find(x=>x.id===shared.value);if(!r)return;
  for(const keys of Object.values(organization)){
   const v=keys.map(k=>r.fields[k]).find(Boolean);if(v)for(const k of keys){const el=choices()[k];if(el)controlSet(el,v);}
  }
  message('Đã điền thông tin đơn vị. Không đổi kỳ, nội dung hồ sơ hoặc tệp.');
 }));
 passwordRow.append(label('Cụm mật khẩu kho hồ sơ',pw),unlock);
 const actions=n('div',null,'row');actions.append(save,load,replace,drop,lock);
 cards.append(label('Tên dễ nhớ',name),label('Hồ sơ của chức năng này',picker));
 sharedWrap.append(label('Dùng lại thông tin đơn vị từ mục khác',shared),copy);
 const attach=label(' Lưu kèm các tệp đã chọn (tùy chọn)',withFiles);attach.className='draft-attach';
 unlocked.append(cards,attach,actions,sharedWrap);
 panel.append(desc,passwordRow,unlocked,request,n('p','Không đồng bộ sang thiết bị khác. Quên cụm mật khẩu hoặc xóa dữ liệu trình duyệt thì không khôi phục được.','hint'));
 panel.classList.add('workspace');
 const hero=main.querySelector('.hero');
 if(hero)hero.after(panel);else main.prepend(panel);
 picker.addEventListener('change',()=>{const item=state?.drafts.find(x=>x.id===picker.value);if(item){name.value=item.name;withFiles.checked=Boolean(item.files.length)&&!withFiles.disabled;}sync();});
 shared.addEventListener('change',sync);
 document.addEventListener('workbench:draft-scope',()=>{
  if(pickScope())return;currentScope=scope();tracked.clear();name.value='';withFiles.checked=false;
  if(state)list();message('');sync();
 });
 sync();
})();

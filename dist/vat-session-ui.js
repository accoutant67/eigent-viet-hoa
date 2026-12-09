'use strict';
(()=>{
 const host=document.getElementById('vat-session');
 if(!host||typeof VatSession==='undefined')return;
 const k=['period','ver','mst','opening','deduct','scope'];
 const els=Object.fromEntries(k.map(i=>[i,document.getElementById('vat-'+i)]));
 const mk=(tag,label,cls)=>{const m=document.createElement(tag);if(label!=null)m.textContent=label;if(cls)m.className=cls;return m;};
 const button=(t,fn,cls='action alt')=>{const b=mk('button',t,cls);b.type='button';b.addEventListener('click',fn);return b;};
 const labelled=(t,node)=>{const l=mk('label',t);l.append(node);return l;};
 const name=mk('input'),phrase=mk('input'),choose=mk('select'),status=mk('p',null,'status');
 name.type='text';name.maxLength=100;name.autocomplete='off';name.placeholder='Ví dụ: ca soát xét tháng 07';
 phrase.type='password';phrase.maxLength=256;phrase.autocomplete='off';phrase.placeholder='Tối thiểu 12 ký tự';phrase.spellcheck=false;
 choose.setAttribute('aria-label','Chọn phiên đã lưu');
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 let busy=false,records=[],generation=0;
 const set=s=>{status.textContent=s;};
 function snapshot(){
  let found=false,source=null,sample=false,pendingSplit=false;
  document.dispatchEvent(new CustomEvent('vat-session-export',{detail:{provide(x){
   if(found)return;found=true;source=x?.source??null;sample=x?.sample===true;pendingSplit=x?.pendingSplit===true;
  }}}));
  if(!found)throw Error('Chưa kết nối được chức năng lưu với biểu mẫu 01/GTGT.');
  if(pendingSplit)throw Error('Bấm Điền bảng kê và xử lý ngoại lệ trước khi lưu hai bảng.');
  return {title:name.value,form:Object.fromEntries(k.map(i=>[i,i==='scope'?els[i].checked:els[i].value])),source,sample};
 }
 async function action(fn){
  if(busy)return;
  busy=true;sync();
  try{await fn();}catch(e){set(e.message||'Không thực hiện được thao tác.');}
  finally{busy=false;sync();}
 }
 function sync(){
  const blocked=!(globalThis.isSecureContext&&globalThis.crypto?.subtle&&globalThis.indexedDB&&k.every(id=>els[id]));
  save.disabled=blocked||busy;
  restore.disabled=drop.disabled=blocked||busy||!choose.value;
  choose.disabled=blocked||busy;
  reload.disabled=blocked||busy;
 }
 function wipePhrase(){const p=phrase.value;phrase.value='';return p;}
 async function reloadList(prefer){
  const n=++generation,next=await VatSession.list(),old=prefer||choose.value;
  if(n!==generation)return;
  records=next;
  const placeholder=mk('option',records.length?'Chọn ngày lưu và mã phiên':'Chưa có phiên đã lưu');
  placeholder.value='';
  choose.replaceChildren(placeholder);
  for(const r of records){
   const label=(r.createdAt?new Date(r.createdAt).toLocaleString('vi-VN'):'Ngày không xác định')+' · '+r.id.slice(0,8);
   const t=mk('option',label);t.value=r.id;choose.append(t);
  }
  if(records.some(r=>r.id===old))choose.value=old;
 }
 const save=button('Lưu phiên đã mã hóa',()=>action(async()=>{
  const secret=wipePhrase(),data=snapshot();
  set('Đang mã hóa trên thiết bị…');const r=await VatSession.seal(data,secret);await VatSession.put(r);
  name.value='';
  try{await reloadList(r.id);}
  catch{set('Đã lưu phiên mã hóa. Bấm Làm mới danh sách để tìm phiên.');return;}
  set('Đã lưu phiên cục bộ. Không gửi dữ liệu lên máy chủ.');
 }),'action');
 const restore=button('Mở phiên',()=>action(async()=>{
  if(!choose.value)return;
  const secret=wipePhrase();
  const rec=await VatSession.get(choose.value);
  if(!rec)throw Error('Không tìm thấy phiên. Làm mới danh sách rồi thử lại.');
  set('Đang mở phiên…');const body=await VatSession.open(rec,secret);
  try{
   if(body.sample)throw Error('Đây là phiên thử cũ. Hãy chọn Excel thực tế để lập kỳ mới. Phiên đã lưu không bị xóa.');
   if(body.source&&!/\.xlsx$/i.test(body.source.name))
    throw Error('Phiên cũ chứa bảng không phải Excel .xlsx. Không thay đổi phiên đã lưu; hãy chọn lại bảng nguồn Excel .xlsx.');
   const source=body.source?new File([body.source.bytes],body.source.name,
    {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}):null;
   // Import resets the previous review and approval; settings populate only after decrypting.
   document.dispatchEvent(new CustomEvent('vat-session-import',{detail:{source,sample:body.sample}}));
   for(const [id,value] of Object.entries(body.form)){
    if(id==='scope')els[id].checked=value;else els[id].value=value;
   }
   set('Đã mở phiên “'+body.title+'”. Bấm Điền bảng kê để tạo kết quả và xác nhận lại.');
  }finally{body.source?.bytes.fill(0);}
 }));
 const drop=button('Xóa phiên',()=>action(async()=>{
  const id=choose.value;if(!id)return;
  if(!window.confirm('Xóa vĩnh viễn bản lưu đã chọn trên trình duyệt này?'))return;
  phrase.value='';await VatSession.delete(id);
  try{await reloadList();}catch{set('Đã xóa phiên. Bấm Làm mới danh sách để cập nhật.');return;}
  set('Đã xóa bản lưu; dữ liệu đang mở hoặc tệp đã tải xuống không bị xóa.');
 }));
 const reload=button('Làm mới danh sách',()=>action(async()=>{await reloadList();set('Đã làm mới danh sách phiên trên thiết bị.');}));
 choose.addEventListener('change',sync);
 const form=mk('div',null,'vat-fields');form.append(labelled('Tên phiên mới',name),labelled('Cụm mật khẩu',phrase),labelled('Phiên trên trình duyệt này',choose));
 const actions=mk('div',null,'row');actions.append(save,restore,drop,reload);
 host.classList.add('workspace','vat-panel');
 host.append(mk('p','LƯU TRÊN THIẾT BỊ','subtag'),mk('h2','Phiên làm việc 01/GTGT'),
  mk('p','Chỉ lưu khi bạn bấm Lưu. Tên phiên, thiết lập, tên và nội dung tệp nguồn được mã hóa. Hai bảng được lưu thành một bảng gộp sau khi đã điền thành công. Kết quả chưa lưu, sẽ tính lại khi mở.','hint'),
  form,actions,status,
  mk('p','Chỉ truy cập trên cùng website, thiết bị và hồ sơ trình duyệt. Không lưu khi dùng thiết bị dùng chung. Xóa dữ liệu trình duyệt hoặc quên mật khẩu thì không khôi phục được. Hãy tải kết quả cần giữ lâu dài.','hint'));
 sync();
 if(!save.disabled)void action(async()=>{await reloadList();});
 else set('Cần trình duyệt hỗ trợ mã hóa và kho lưu cục bộ trên trang HTTPS.');
})();

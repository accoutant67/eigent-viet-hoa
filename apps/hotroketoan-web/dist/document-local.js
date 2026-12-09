'use strict';
const DocumentLocal=(()=>{
 const fields={company:180,taxId:14,address:450,recipient:250,representative:180,place:80,signRole:120,
  dossier:180,resignEmployee:180,resignPosition:180,resignLast:10,number:80,format:6,date:10,body:8000,notice:160,enclosures:700,hrEmployee:180,hrPosition:180,
  hrEffective:10,hrNumber:80,hrOldSalary:14,hrNewSalary:14,hrPayBasis:15,hrNewPosition:180,hrTerm:15,hrTermEnd:10,hrBasis:700,
  invFlow:12,invKind:12,invCode:80,invModel:1,invSeries:6,invNumber:8,invDate:10,invMistake:12,invWrong:180,invRight:180,docCause:220,docImpact:220,docHandling:220,docRequest:220};
 const profile=['company','taxId','address','recipient','representative','place','signRole'];
 const groups=Object.freeze({profile:Object.freeze(profile),draft:Object.freeze(Object.keys(fields))});
 const keys=Object.freeze({profile:'skill-ke-toan:document-company:v1',draft:'skill-ke-toan:document-draft:v1'});
 const options={format:['docx','pdf','xlsx'],hrPayBasis:['','base','gross'],hrTerm:['','fixed','indefinite'],invFlow:['','notice','other'],invKind:['','coded','uncoded'],invMistake:['','name','address','letters']};
 function clean(type,data){
  if(!Object.hasOwn(groups,type))throw Error('Không nhận diện được mục lưu.');
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Không đọc được thông tin đã lưu.');
  const result={};
  for(const id of groups[type]){
   if(!Object.hasOwn(data,id))continue;
   const val=data[id];
   if(typeof val!=='string'||val.length>fields[id]||(options[id]&&!options[id].includes(val)))continue;
   result[id]=val;
  }
  return result;
 }
 function read(storage,type){
  if(!Object.hasOwn(keys,type))throw Error('Không nhận diện được mục lưu.');
  const raw=storage.getItem(keys[type]);
  if(raw===null)return null;
  if(raw.length>42000)throw Error('Thông tin đã lưu vượt giới hạn.');
  const data=JSON.parse(raw);
  if(data?.v!==1)throw Error('Không đọc được phiên bản dữ liệu đã lưu.');
  return clean(type,data.values);
 }
 function save(storage,type,values){
  const s=clean(type,values);
  const useful=Object.entries(s).some(([key,val])=>key!=='format'&&val.trim());
  if(!useful)throw Error('Chưa có thông tin để lưu.');
  storage.setItem(keys[type],JSON.stringify({v:1,values:s}));
 }
 function clear(storage,type){
  if(!Object.hasOwn(keys,type))throw Error('Không nhận diện được mục lưu.');
  storage.removeItem(keys[type]);
 }
 function mount(doc,win){
  const f=id=>doc.getElementById('dc-'+id),status=f('local-status');
  if(!status)return;
  const capture=type=>Object.fromEntries(groups[type].map(id=>[id,f(id)?.value??'']));
  let hasProfile=false,hasDraft=false;
  function display(){
   f('clear-profile').disabled=!hasProfile;
   f('restore-draft').disabled=!hasDraft;
   f('clear-draft').disabled=!hasDraft;
  }
  function set(target,value,event){
   if(!target||target.value===value)return;
   target.value=value;
   target.dispatchEvent(new win.Event(event,{bubbles:true}));
  }
  function restore(values,emptyOnly){
   for(const [id,val] of Object.entries(values)){
    const target=f(id);if(!target||(emptyOnly&&target.value))continue;
    set(target,val,target.tagName==='SELECT'?'change':'input');
   }
   // Recompute both the visible workflow and invalidation of any prior download.
   f('dossier').dispatchEvent(new win.Event('input',{bubbles:true}));
  }
  function act(fn,message='Không truy cập được bộ nhớ trình duyệt. Dữ liệu chưa thay đổi.'){
   try{fn(win.localStorage);display();}
   catch(error){status.textContent=error?.message==='Chưa có thông tin để lưu.'?error.message:message;}
  }
  // Never persist on page load, reload, input, or draft generation.
  act(storage=>{
   hasProfile=storage.getItem(keys.profile)!==null;
   hasDraft=storage.getItem(keys.draft)!==null;
   display();
   const saved=read(storage,'profile');
   if(saved){restore(saved,true);status.textContent='Đã điền thông tin công ty đã lưu trên trình duyệt này.';}
  });
  f('save-profile').addEventListener('click',()=>act(storage=>{
   save(storage,'profile',capture('profile'));hasProfile=true;status.textContent='Đã lưu thông tin công ty; lần sau web tự điền.';
  }));
  f('clear-profile').addEventListener('click',()=>act(storage=>{
   clear(storage,'profile');hasProfile=false;status.textContent='Đã xóa thông tin công ty đã lưu. Các ô đang mở không bị xóa.';
  }));
  f('save-draft').addEventListener('click',()=>act(storage=>{
   save(storage,'draft',capture('draft'));hasDraft=true;status.textContent='Đã lưu một bản nháp trên trình duyệt này.';
  }));
  f('restore-draft').addEventListener('click',()=>act(storage=>{
   const d=read(storage,'draft');if(!d){hasDraft=false;status.textContent='Không còn bản nháp đã lưu.';return;}
   for(const id of ['hrAuthority','invConfirmed']){
    const target=f(id);if(target?.checked){target.checked=false;target.dispatchEvent(new win.Event('change',{bubbles:true}));}
   }
   set(f('template'),'','change');
   restore(d,false);status.textContent='Đã nạp bản nháp. Chọn lại tệp mẫu và xác nhận lại nếu cần.';
  },'Không nạp được bản nháp. Dữ liệu trên biểu mẫu chưa được thay thế.'));
  f('clear-draft').addEventListener('click',()=>act(storage=>{
   clear(storage,'draft');hasDraft=false;status.textContent='Đã xóa bản nháp đã lưu. Các ô đang mở không bị xóa.';
  }));
  display();
 }
 return {groups,keys,read,save,clear,mount};
})();
if(typeof module!=='undefined')module.exports=DocumentLocal;
if(typeof window!=='undefined'&&typeof document!=='undefined')DocumentLocal.mount(document,window);


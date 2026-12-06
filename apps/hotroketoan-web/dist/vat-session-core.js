'use strict';
const VatSession=(()=>{
 const VERSION=1, ITERATIONS=600000, FILE_LIMIT=15*1024*1024, META_LIMIT=4096, RECORD_LIMIT=8, TAG_BYTES=16;
 const DB='skill-ke-toan-vat-sessions', STORE='sessions';
 const text=new TextEncoder(), utf8=new TextDecoder('utf-8',{fatal:true});
 const formKeys={period:7,ver:8,mst:14,opening:13,deduct:13};
 const okId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
 function webcrypto(){const c=globalThis.crypto;if(!c?.subtle||!c.getRandomValues)throw Error('Không hỗ trợ mã hóa. Hãy mở trang bằng HTTPS trên trình duyệt tương thích.');return c;}
 function pass(value){
  if(typeof value!=='string'||value.length<12||value.length>256||!value.trim()){
   throw Error('Cụm mật khẩu cần từ 12 đến 256 ký tự.');
  }
  return value;
 }
 function readForm(form){
  if(!form||typeof form!=='object'||typeof form.scope!=='boolean')throw Error('Dữ liệu kỳ kê khai không hợp lệ.');
  const out={scope:form.scope};
  for(const [k,max] of Object.entries(formKeys)){
   if(typeof form[k]!=='string'||form[k].length>max)throw Error('Dữ liệu kỳ kê khai vượt giới hạn hoặc không hợp lệ.');
   out[k]=form[k];
  }
  return out;
 }
 function filename(value){
  if(typeof value!=='string'||!value||value.length>220||!/\.(csv|xlsx)$/i.test(value)||/[/\\\x00-\x1f\x7f]/.test(value))throw Error('Tên tệp không được hỗ trợ.');
  return value;
 }
 function validate(input){
  const title=typeof input?.title==='string'?input.title.trim():'';
  if(!title||title.length>100||/[\x00-\x1f\x7f]/.test(title))throw Error('Tên phiên cần từ 1 đến 100 ký tự, không có ký tự điều khiển.');
  if(typeof input.sample!=='boolean')throw Error('Trạng thái dữ liệu mẫu không hợp lệ.');
  const source=input.source??null;
  if(source&&(input.sample||!Number.isInteger(source.size)||source.size<1||source.size>FILE_LIMIT||typeof source.arrayBuffer!=='function'))throw Error('Chỉ lưu một CSV hoặc XLSX tối đa 15 MB.');
  return {title,form:readForm(input.form),sample:input.sample,source,sourceName:source?filename(source.name):null};
 }
 function aad(r){return text.encode('skill-ke-toan/vat-session/'+r.version+'/'+r.id+'/'+r.createdAt);}
 function ensureEnvelope(r){
  if(!r||r.version!==VERSION)throw Error('Phiên này dùng định dạng không được hỗ trợ.');
  if(!okId(r.id)||!Number.isSafeInteger(r.createdAt)||r.createdAt<1||r.createdAt>8640000000000000||
     !(r.salt instanceof Uint8Array)||r.salt.byteLength!==16||
     !(r.iv instanceof Uint8Array)||r.iv.byteLength!==12||
     !(r.ciphertext instanceof ArrayBuffer)||r.ciphertext.byteLength<TAG_BYTES+5||r.ciphertext.byteLength>FILE_LIMIT+META_LIMIT+4+TAG_BYTES)throw Error('Phiên đã lưu bị lỗi cấu trúc.');
  return r;
 }
 async function derive(c,secret,salt){
  const material=text.encode(pass(secret));
  try{
   const base=await c.subtle.importKey('raw',material,{name:'PBKDF2'},false,['deriveKey']);
   return await c.subtle.deriveKey({name:'PBKDF2',salt,iterations:ITERATIONS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }finally{material.fill(0);}
 }
 async function seal(payload,secret){
  pass(secret);
  const c=webcrypto(),p=validate(payload);
  const meta=text.encode(JSON.stringify({title:p.title,form:p.form,sample:p.sample,sourceName:p.sourceName}));
  if(meta.length>META_LIMIT)throw Error('Thông tin phiên quá dài.');
  const body=p.source?new Uint8Array(await p.source.arrayBuffer()):new Uint8Array(0);
  try{
   if(body.length!==(p.source?.size??0))throw Error('Không đọc đủ nội dung tệp nguồn.');
   const plain=new Uint8Array(4+meta.length+body.length);
   try{
    new DataView(plain.buffer).setUint32(0,meta.length);
    plain.set(meta,4);plain.set(body,4+meta.length);
    const id=Array.from(c.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
    const r={id,version:VERSION,createdAt:Date.now(),salt:c.getRandomValues(new Uint8Array(16)),iv:c.getRandomValues(new Uint8Array(12))};
    const key=await derive(c,secret,r.salt);
    r.ciphertext=await c.subtle.encrypt({name:'AES-GCM',iv:r.iv,additionalData:aad(r),tagLength:128},key,plain);
    return r;
   }finally{plain.fill(0);meta.fill(0);}
  }finally{body.fill(0);}
 }
 async function open(record,secret){
  const c=webcrypto(),r=ensureEnvelope(record);pass(secret);
  const key=await derive(c,secret,r.salt);
  let decoded;
  try{decoded=await c.subtle.decrypt({name:'AES-GCM',iv:r.iv,additionalData:aad(r),tagLength:128},key,r.ciphertext);}
  catch{throw Error('Cụm mật khẩu không đúng hoặc phiên đã lưu bị hỏng.');}
  const plain=new Uint8Array(decoded);
  try{
   if(plain.length<5)throw Error('Phiên đã lưu bị lỗi nội dung.');
   const n=new DataView(decoded).getUint32(0);
   if(n<1||n>META_LIMIT||n>plain.length-4)throw Error('Phiên đã lưu bị lỗi nội dung.');
   let obj;
   try{obj=JSON.parse(utf8.decode(plain.subarray(4,4+n)));}catch{throw Error('Phiên đã lưu bị lỗi nội dung.');}
   if(!obj||typeof obj.title!=='string'||!obj.title||obj.title.length>100||/[\x00-\x1f\x7f]/.test(obj.title)||typeof obj.sample!=='boolean')throw Error('Phiên đã lưu bị lỗi nội dung.');
   const form=readForm(obj.form), size=plain.length-4-n;
   if(size>FILE_LIMIT||((obj.sourceName===null)!==(size===0))||obj.sample&&size)throw Error('Tệp đã lưu bị lỗi nội dung.');
   const source=size?{name:filename(obj.sourceName),bytes:plain.slice(4+n)}:null;
   return {title:obj.title,form,sample:obj.sample,source};
  }finally{plain.fill(0);}
 }
 function connect(){
  return new Promise((ok,bad)=>{
   if(!globalThis.indexedDB){bad(Error('Trình duyệt không hỗ trợ lưu phiên cục bộ.'));return;}
   let req;
   try{req=globalThis.indexedDB.open(DB,1);}catch{bad(Error('Không mở được kho phiên cục bộ.'));return;}
   let blocked=false;
   req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});
   req.onblocked=()=>{blocked=true;bad(Error('Kho phiên đang bận. Đóng tab cũ rồi thử lại.'));};
   req.onerror=()=>bad(Error('Không mở được kho phiên cục bộ.'));
   req.onsuccess=()=>{if(blocked){req.result.close();return;}req.result.onversionchange=()=>req.result.close();ok(req.result);};
  });
 }
 async function transaction(mode,fn){
  const db=await connect();
  try{return await new Promise((ok,bad)=>{
   const tx=db.transaction(STORE,mode);let result,failure;
   tx.oncomplete=()=>ok(result);
   tx.onabort=()=>bad(failure??Error(tx.error?.name==='QuotaExceededError'?'Không đủ bộ nhớ để lưu phiên.':'Không thực hiện được thao tác lưu phiên cục bộ.'));
   const abort=e=>{failure=e;try{tx.abort();}catch{bad(e);}};
   try{fn(tx.objectStore(STORE),value=>{result=value;},abort);}catch(e){abort(e);}
  });}finally{db.close();}
 }
 async function list(){
  // Use keys and a cursor (no getAll memory spike), and expose only anonymous IDs/timestamps.
  return transaction('readonly',(s,done)=>{
   const rows=[],r=s.openCursor();
   r.onsuccess=()=>{
    const c=r.result;
    if(!c||rows.length>=RECORD_LIMIT){done(rows.sort((a,b)=>b.createdAt-a.createdAt));return;}
    // A malformed record must not break viewing or deletion of other entries.
    if(okId(c.primaryKey))rows.push({id:c.primaryKey,createdAt:Number.isSafeInteger(c.value?.createdAt)&&c.value.createdAt>=1&&c.value.createdAt<=8640000000000000?c.value.createdAt:0});
    c.continue();
   };
  });
 }
 async function get(id){
  if(!okId(id))throw Error('Mã phiên không hợp lệ.');
  return transaction('readonly',(s,done)=>{const r=s.get(id);r.onsuccess=()=>done(r.result??null);});
 }
 async function put(record){
  const r=ensureEnvelope(record);
  return transaction('readwrite',(s,done,abort)=>{
   const count=s.count();
   count.onsuccess=()=>{
    if(count.result>=RECORD_LIMIT){abort(Error('Đã đạt giới hạn 8 phiên. Xóa một phiên cũ trước khi lưu tiếp.'));return;}
    // add never overwrites an existing record (including extraordinarily unlikely collisions).
    const cmd=s.add(r);cmd.onsuccess=()=>done(r.id);
   };
  });
 }
 async function remove(id){
  if(!okId(id))throw Error('Mã phiên không hợp lệ.');
  return transaction('readwrite',(s,done)=>{const r=s.delete(id);r.onsuccess=()=>done(true);});
 }
 return Object.freeze({seal,open,list,get,put,delete:remove,VERSION,FILE_LIMIT,RECORD_LIMIT});
})();
if(typeof module!=='undefined')module.exports=VatSession;

'use strict';
const WorkDraftVault=(()=>{
 const dbName='skill-ke-toan-private-drafts', store='private', id='vault-v1', iterations=600000;
 const maxMeta=2*1024*1024, maxBytes=32*1024*1024, version=1;
 const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
 const fail=()=>Error('Kho bản lưu bị hỏng hoặc không được hỗ trợ.');
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 function secret(p){if(typeof p!=='string'||p.length<12||p.length>256||!p.trim())throw Error('Cụm mật khẩu cần 12–256 ký tự.');return p;}
 async function derive(p,salt){
  const bytes=enc.encode(secret(p));try{
   const base=await crypto.subtle.importKey('raw',bytes,{name:'PBKDF2'},false,['deriveKey']);
   return await crypto.subtle.deriveKey({name:'PBKDF2',iterations,hash:'SHA-256',salt},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }finally{bytes.fill(0);}
 }
 function aad(rev){return enc.encode('SkillKeToan/work-draft/v'+version+'/'+rev);}
 function metadata(drafts){
  if(!Array.isArray(drafts)||drafts.length>16)throw Error('Kho hỗ trợ tối đa 16 bản lưu. Xóa bản cũ để thêm.');
  let length=0;
  const meta=drafts.map(d=>{
   if(!/^[a-f0-9]{32}$/.test(d.id)||!/^\/[a-z0-9/-]*$/.test(d.scope)||typeof d.name!=='string'||!d.name.trim()||d.name.length>80||!Number.isInteger(d.time)||!d.fields||typeof d.fields!=='object'||!Array.isArray(d.files)||d.files.length>20)throw fail();
   const files=d.files.map(f=>{
    if(!/^[a-zA-Z0-9_-]{1,80}$/.test(f.key)||typeof f.name!=='string'||!f.name||f.name.length>220||/[/\\\x00-\x1f\x7f]/.test(f.name)||!(f.bytes instanceof Uint8Array)||typeof f.type!=='string'||f.type.length>160)throw fail();
    length+=f.bytes.length;return {key:f.key,name:f.name,type:f.type,size:f.bytes.length};
   });
   return {id:d.id,scope:d.scope,name:d.name,time:d.time,fields:d.fields,extra:d.extra??null,files};
  });
  if(length>maxBytes)throw Error('Tổng dung lượng các bản lưu vượt 32 MiB. Bỏ chọn lưu kèm tệp hoặc xóa bản cũ.');
  return {length,meta};
 }
 async function seal(drafts,state){
  const {meta,length}=metadata(drafts), json=enc.encode(JSON.stringify(meta));
  if(json.length>maxMeta)throw Error('Nội dung văn bản lưu vượt 2 MiB.');
  const payload=new Uint8Array(4+json.length+length), rev=state.rev+1, iv=random(12);
  new DataView(payload.buffer).setUint32(0,json.length);payload.set(json,4);
  let off=4+json.length;
  for(const d of drafts)for(const f of d.files){payload.set(f.bytes,off);off+=f.bytes.length;}
  try{return {id,version,salt:state.salt,rev,iv,ciphertext:await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(rev)},state.key,payload)};}
  finally{payload.fill(0);json.fill(0);}
 }
 async function unseal(record,key){
  if(!record||record.version!==version||!Number.isSafeInteger(record.rev)||record.rev<1||!(record.salt instanceof Uint8Array)||record.salt.length!==16||!(record.iv instanceof Uint8Array)||record.iv.length!==12||!(record.ciphertext instanceof ArrayBuffer)||record.ciphertext.byteLength>maxBytes+maxMeta+20)throw fail();
  let b;try{b=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:aad(record.rev)},key,record.ciphertext);}catch{throw Error('Cụm mật khẩu không đúng hoặc bản lưu bị hỏng.');}
  const data=new Uint8Array(b);
  try{
   if(data.length<6)throw fail();
   const end=4+new DataView(b).getUint32(0);
   if(end<6||end>data.length||end>maxMeta+4)throw fail();
   const drafts=JSON.parse(dec.decode(data.subarray(4,end)));
   if(!Array.isArray(drafts)||drafts.length>16)throw fail();
   let off=end;
   for(const d of drafts){
    if(!Array.isArray(d.files)||d.files.length>20)throw fail();
    for(const f of d.files){if(!Number.isInteger(f.size)||f.size<0||off+f.size>data.length)throw fail();f.bytes=data.slice(off,off+f.size);off+=f.size;delete f.size;}
   }
   if(off!==data.length)throw fail();
   metadata(drafts);return drafts;
  }finally{data.fill(0);}
 }
 function open(){
  return new Promise((ok,bad)=>{
   const r=indexedDB.open(dbName,1);
   r.onupgradeneeded=()=>r.result.createObjectStore(store,{keyPath:'id'});
   r.onerror=()=>bad(Error('Không mở được kho cục bộ.'));
   r.onblocked=()=>bad(Error('Đóng các tab cũ đang mở kho rồi thử lại.'));
   r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();ok(r.result);};
  });
 }
 async function tx(mode,action){
  const db=await open();try{return await new Promise((ok,bad)=>{
   const t=db.transaction(store,mode);let result,issue;
   t.oncomplete=()=>ok(result);t.onabort=()=>bad(issue||Error('Không ghi được bản lưu; kiểm tra dung lượng trình duyệt.'));
   const s=t.objectStore(store), req=s.get(id);
   req.onsuccess=()=>{try{result=action(s,req.result);}catch(e){issue=e;t.abort();}};
  });}finally{db.close();}
 }
 function commit(record,previous){
  return tx('readwrite',(s,live)=>{
   if((live?.rev??0)!==previous)throw Error('Kho đã đổi ở tab khác. Khóa rồi mở lại trước khi lưu, tránh ghi đè.');
   s.put(record);
  });
 }
 async function unlock(p){
  const live=await tx('readonly',(_,x)=>x);
  const salt=live?.salt??random(16), key=await derive(p,salt), state={key,salt,rev:live?.rev??0,drafts:[]};
  if(live)state.drafts=await unseal(live,key);
  else {const empty=await seal([],state);await commit(empty,0);state.rev=empty.rev;}
  return state;
 }
 async function write(state,drafts){
  const record=await seal(drafts,state);await commit(record,state.rev);
  state.rev=record.rev;state.drafts=drafts;
 }
 const newId=()=>Array.from(random(16),x=>x.toString(16).padStart(2,'0')).join('');
 return {unlock,write,newId,derive,seal,unseal};
})();
if(typeof module!=='undefined')module.exports=WorkDraftVault;

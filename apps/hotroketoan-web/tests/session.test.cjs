'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const {File}=require('node:buffer');
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto,configurable:true});
const Vat=module.exports.VatSessionSource??require(process.argv[2]||'../dist/vat-session-core.js');
const phrase='ao mua may trang 2026';
const form={period:'2026-07',ver:'TT89',mst:'0000000001',opening:'120000',deduct:'240000',scope:true};
const file=new File(['ngày,số\n2026-07-05,1000000'],'danh-sach-gia-lap.csv',{type:'text/csv'});
const payload={title:'Phiên giả lập tháng 07',form,source:file,sample:false};
let encrypted;
test('Round-trip encrypts named session, settings, filename and exact CSV bytes',async()=>{
 encrypted=await Vat.seal(payload,phrase);
 a.equal(encrypted.version,1);
 a.equal(encrypted.salt.byteLength,16);
 a.equal(encrypted.iv.byteLength,12);
 a.deepEqual(Object.keys(encrypted).sort(),['ciphertext','createdAt','id','iv','salt','version']);
 for(const privateText of [payload.title,form.mst,file.name,'1000000',phrase]){
  a.ok(!Buffer.from(encrypted.ciphertext).includes(Buffer.from(privateText)));
 }
 const restored=await Vat.open(encrypted,phrase);
 a.deepEqual(restored.form,form);
 a.equal(restored.title,payload.title);
 a.equal(restored.source.name,file.name);
 a.deepEqual(restored.source.bytes,new Uint8Array(await file.arrayBuffer()));
});
test('Fresh encryption salt, IV, and ID on each save; fixture without a file restores',async()=>{
 const next=await Vat.seal({title:'Mẫu khác',form,source:null,sample:true},phrase);
 a.notDeepEqual(next.salt,encrypted.salt);
 a.notDeepEqual(next.iv,encrypted.iv);
 a.notEqual(next.id,encrypted.id);
 const r=await Vat.open(next,phrase);a.equal(r.sample,true);a.equal(r.source,null);
});
test('Wrong password and tampering are rejected without plaintext',async()=>{
 await a.rejects(Vat.open(encrypted,phrase+'!'),/mật khẩu không đúng/);
 const c=encrypted.ciphertext.slice(0);new Uint8Array(c)[5]^=1;
 await a.rejects(Vat.open({...encrypted,ciphertext:c},phrase),/phiên đã lưu bị hỏng/);
 await a.rejects(Vat.open({...encrypted,createdAt:encrypted.createdAt+1},phrase),/phiên đã lưu bị hỏng/);
});
test('Rejects bad version, corrupt envelope, weak passphrase and unsafe fields',async()=>{
 await a.rejects(Vat.open({...encrypted,version:3},phrase),/định dạng/);
 await a.rejects(Vat.open({...encrypted,iv:new Uint8Array(0)},phrase),/cấu trúc/);
 await a.rejects(Vat.seal(payload,'short'),/12/);
 await a.rejects(Vat.seal({...payload,source:new File(['1'],'test.xlsm')},phrase),/Tên tệp/);
 await a.rejects(Vat.seal({...payload,source:{name:'big.xlsx',size:Vat.FILE_LIMIT+1,arrayBuffer:()=>{throw Error('must not read');}}},phrase),/15 MB/);
 await a.rejects(Vat.seal({...payload,form:{...form,mst:'x'.repeat(30)}},phrase),/kỳ kê khai/);
 await a.rejects(Vat.seal({...payload,sample:true},phrase),/Chỉ lưu/);
});
test('No IndexedDB: unavailable rather than silently saving plaintext',async()=>{
 if(globalThis.indexedDB)delete globalThis.indexedDB;
 await a.rejects(Vat.list(),/không hỗ trợ lưu phiên/);
});

test('IndexedDB transaction contract: capped, no overwrite, list hides payload and delete clears',async()=>{
 // Lightweight deterministic request/transaction double. Real-browser storage is a separate smoke case.
 const disk=new Map();
 let created=false;
 const mkTx=()=>{
  let active=0,finished=false;const tx={error:null,abort(){if(finished)return;finished=true;queueMicrotask(()=>tx.onabort?.());}};
  const done=()=>{if(active===0&&!finished){finished=true;queueMicrotask(()=>tx.oncomplete?.());}};
  const req=fn=>{const r={result:undefined};active++;queueMicrotask(()=>{
   if(finished)return;
   try{r.result=fn();r.onsuccess?.();}
   catch(e){tx.error=e;tx.abort();}
   finally{active--;done();}
  });return r;};
  const store={get:id=>req(()=>structuredClone(disk.get(id))),count:()=>req(()=>disk.size),
   add:row=>req(()=>{if(disk.has(row.id))throw Error('Duplicate');disk.set(row.id,structuredClone(row));return row.id;}),
   delete:id=>req(()=>disk.delete(id)),
   openCursor:()=>{const ids=[...disk.keys()];let n=0;const r={result:null};
    function move(){active++;queueMicrotask(()=>{
     if(finished)return;
     const id=ids[n++];r.result=id?{primaryKey:id,value:structuredClone(disk.get(id)),continue:move}:null;
     r.onsuccess?.();active--;done();
    });}
    move();return r;
   }
  };
  tx.objectStore=()=>store;return tx;
 };
 globalThis.indexedDB={open:()=>{
  const r={result:{transaction:mkTx,createObjectStore(){created=true;},close(){}}};
  queueMicrotask(()=>{if(!created)r.onupgradeneeded?.();r.onsuccess?.();});return r;
 }};
 await Vat.put(encrypted);
 await a.rejects(Vat.put(encrypted),/thao tác lưu phiên/);
 const row=(await Vat.list())[0];
 a.deepEqual(row,{id:encrypted.id,createdAt:encrypted.createdAt});
 const got=await Vat.get(row.id);a.deepEqual(got.ciphertext,encrypted.ciphertext);
 for(let n=1;n<=7;n++)await Vat.put({...encrypted,id:n.toString(16).padStart(32,'0')});
 a.equal((await Vat.list()).length,8);
 await a.rejects(Vat.put({...encrypted,id:'f'.repeat(32)}),/giới hạn 8/);
 await Vat.delete(row.id);a.equal(await Vat.get(row.id),null);
 delete globalThis.indexedDB;
});

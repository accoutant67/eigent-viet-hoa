'use strict';
const t=require('node:test'),a=require('node:assert/strict'),V=require('../dist/work-drafts-core.js'),fs=require('node:fs'),p=require('node:path');
const r=n=>fs.readFileSync(p.join(__dirname,'../dist',n),'utf8');
t('Vault available on 11 work views, including home catalogue; no credential capture',()=>{
 for(const n of ['bank','bhxh','document','htkk','index','invoice','journal','merge','tncn','tndn','vat'])a.match(r(n+'.html'),/\/work-drafts-core\.js.*\/work-drafts\.js/);
 a.match(r('app.js'),/dataset\.draftScope=id/);
 a.match(r('work-drafts.js'),/\['password','checkbox','file','hidden'\]/);
 a.match(r('work-drafts.js'),/Lưu kèm các tệp đã chọn \(tùy chọn\)/);
});
t('Encrypted record hides names, fields and file contents; reject wrong secret and tampering',async()=>{
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const key=await V.derive('cu-phan-test-gia-lap',salt), wrong=await V.derive('cum-sai-test-gia-lap',salt);
 const file={key:'vat-file-buy',name:'DULIEUGIA.xlsx',type:'application/octet-stream',bytes:Uint8Array.of(44,55,66)};
 const draft={name:'Mẫu kiểm tra',scope:'/vat',id:V.newId(),fields:{'vat-mst':'0000000000'},time:Date.now(),extra:null,files:[file]};
 const rec=await V.seal([draft],{salt,key,rev:0});
 a.equal(rec.rev,1);a.equal(rec.iv.length,12);
 a.doesNotMatch(JSON.stringify(rec),/Mẫu kiểm tra|DULIEUGIA|0000000000/);
 a.deepEqual(await V.unseal(rec,key),[draft]);
 await a.rejects(V.unseal(rec,wrong),/không đúng/);
 const mod=rec.ciphertext.slice(0);new Uint8Array(mod)[0]^=1;
 await a.rejects(V.unseal({...rec,ciphertext:mod},key),/bị hỏng/);
 await a.rejects(V.unseal({...rec,rev:2},key),/bị hỏng/);
});
t('Reject short passwords and oversized multi-draft storage',async()=>{
 const salt=new Uint8Array(16);
 await a.rejects(V.derive('short',salt),/12–256/);
 await a.rejects(V.seal(Array(17).fill({}),{salt,rev:0}),/tối đa 16/);
});

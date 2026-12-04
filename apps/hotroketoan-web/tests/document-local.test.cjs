'use strict';
const t=require('node:test'),a=require('node:assert/strict'),R=require('../dist/document-local.js');
function memory(){
 const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
function view(storage,prefill={}){
 const list=new Set([...R.groups.draft,'local-status','save-profile','clear-profile','save-draft','restore-draft','clear-draft','template','hrAuthority','invConfirmed']);
 const by=new Map([...list].map(id=>[id,{value:prefill[id]??'',checked:false,tagName:id==='format'?'SELECT':'INPUT',events:[],handlers:{},addEventListener(n,f){this.handlers[n]=f;},dispatchEvent(e){this.events.push(e.type);}}]));
 R.mount({getElementById:id=>by.get(id.slice(3))},{localStorage:storage,Event:class{constructor(type){this.type=type;}}});
 return id=>by.get(id);
}
t('Profile opt-in and exact reload; presaves no text until user clicks',()=>{
 const s=memory(), ui=view(s,{company:'Công ty thử',taxId:'0012345678-012',body:'Nội dung riêng'});
 a.equal(s.m.size,0);ui('save-profile').handlers.click();
 const newer=view(s,{company:'Giữ dữ liệu đang nhập'});
 a.equal(newer('company').value,'Giữ dữ liệu đang nhập');
 a.equal(newer('taxId').value,'0012345678-012');a.equal(newer('body').value,'');
 a.equal(s.m.size,1);
});
t('Draft is explicitly restored after reload; confirmation, attachments and export never persisted',()=>{
 const s=memory();const ui=view(s,{company:'Giả lập',dossier:'Giải trình',body:'Lý do thử',template:'C:\\fakepath\\SECRET.docx',format:'docx',invNumber:'00001234'});
 ui('invConfirmed').checked=true;ui('save-draft').handlers.click();
 a.doesNotMatch(s.m.get(R.keys.draft),/SECRET|invConfirmed|authority|template|export/i);
 const later=view(s,{template:'C:\\fakepath\\OTHER.docx'});a.equal(later('body').value,'');
 later('hrAuthority').checked=true;later('restore-draft').handlers.click();
 a.equal(later('company').value,'Giả lập');a.equal(later('body').value,'Lý do thử');a.equal(later('invNumber').value,'00001234');
 a.equal(later('template').value,'');a.equal(later('hrAuthority').checked,false);
 a.ok(later('dossier').events.includes('input'));
});
t('Deleting one saved group does not delete the other or the open form',()=>{
 const s=memory(), ui=view(s,{company:'Một mẫu giả',body:'Nội dung'});
 ui('save-profile').handlers.click();ui('save-draft').handlers.click();
 ui('clear-profile').handlers.click();a.equal(ui('company').value,'Một mẫu giả');a.equal(R.read(s,'profile'),null);
 a.equal(R.read(s,'draft').body,'Nội dung');ui('clear-draft').handlers.click();a.equal(s.m.size,0);
 a.equal(ui('restore-draft').disabled,true);
});
t('Invalid or inaccessible storage is handled; automatic fill does not corrupt current data',()=>{
 const s=memory();s.setItem(R.keys.profile,'{bad');
 const ui=view(s,{company:'Để nguyên'});
 a.equal(ui('company').value,'Để nguyên');a.match(ui('local-status').textContent,/Không truy cập/);
 const locked=view({getItem(){throw Error('denied');},setItem(){throw Error('quota');}});
 locked('company').value='Giả lập';
 locked('save-profile').handlers.click();a.match(locked('local-status').textContent,/chưa thay đổi/);
});
t('Whitelist only and no empty overwrite',()=>{
 const s=memory();
 R.save(s,'draft',{company:'Tên giả',format:'constructor',invConfirmed:true,privateResult:'ignored'});
 a.deepEqual(R.read(s,'draft'),{company:'Tên giả'});
 a.throws(()=>R.save(s,'draft',{format:'docx',company:' '}),/Chưa có/);
 a.equal(R.read(s,'draft').company,'Tên giả');
});


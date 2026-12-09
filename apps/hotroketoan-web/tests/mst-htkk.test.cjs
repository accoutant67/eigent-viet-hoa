'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const X=require('../dist/mst-vendor/xlsx.full.min.js'), H=require('../dist/mst-htkk.js'), E=require('../dist/engine.js');
const headers=['STT','Họ và tên','Số CCCD','Ngày sinh','Giới tính','Địa chỉ mới','Mã số thuế','Quốc tịch'];
const mk=(row,i)=>[i+1,'Người giả '+i,String(100+i).padStart(12,'0'),'19/07/1991','Nữ',row,'','Việt Nam'];
const ad='Số 1, Phường Sơn Tây, Hà Nội';
const lookup=(ids)=>[['MST Tra cứu','Mã số thuế','Tình trạng'],...ids.map(id=>[id,'0123456789','Có kết quả'])];
function pack(rows,type='xlsx'){
 const wb=X.utils.book_new();X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(rows),'Nguon');
 return new Uint8Array(X.write(wb,{type:'buffer',bookType:type}));
}
test('reads synthetic XLSX and XLS; typed CCCD preserves zero and full snapshot excludes known MST',()=>{
 const w=H.tables(X,pack([headers,mk(ad,0),mk(ad,1),mk(ad,1)])),n=H.tables(X,pack(lookup([mk(ad,0)[2]]),'biff8'));
 const x=E.processMst(w,n,true);
 a.equal(x.counts.known,1);a.equal(x.counts.duplicate,1);a.equal(x.candidates[0].id,'000000000101');
 a.equal(x.candidates[0].nationality,'Việt Nam');
 a.equal(E.processMst(w,n,false).candidates.length,0);
 const bad=H.tables(X,pack(lookup(['999999999999'])));
 a.equal(E.processMst(w,bad,true).candidates.length,0);
});
test('paired directory matching rejects old geography, uncertain nationality, bad birth dates',()=>{
 const p={code:'101',name:'Thành phố Hà Nội'},w={code:'123',name:'Phường Sơn Tây'}, c={name:'Việt Nam',code:'01'},s={name:'Nữ',code:'1'};
 const dir={provinces:new Map([['ha noi',p]]),wards:new Map([['ha noi|phuong son tay',w]]),country:c,nationality:{...c,code:'VN'},sexes:new Map([['nu',s]])};
 const base={name:'Giả lập',id:'000000000123',sex:'Nữ',dob:'09/01/2000',address:ad};
 const result=H.rows([{...base,nationality:'Việt Nam'}, {...base,address:'Số 1, xã cũ, Hà Nội'}, {...base,dob:'30/02/2000'},base],dir,false);
 a.equal(result.values.length,1);a.equal(result.held.length,3);
 const v=result.values[0];a.equal(v[12],base.id);a.equal(v[3],undefined);
 for(const [a1,b] of [[17,26],[18,27],[19,28],[22,31],[23,32]])a.equal(v[a1],v[b]);
 a.throws(()=>H.dob('29/02/1999'));
});
test('refuses a CSV renamed Excel',()=>a.throws(()=>H.tables(X,new TextEncoder().encode('header,row,content. This is CSV.')),/không phải Excel/));
const actual=process.env.MST_BLANK_XLS;
test('full pipeline against blank HTKK-layout workbook; 54 eligible + one registered + one old address', {skip:!actual},()=>{
 const people=Array.from({length:55},(_,i)=>mk(ad,i));people.push(mk('Số 8, Xã không còn, Hà Nội',60));
 const w=H.tables(X,pack([headers,...people])),n=H.tables(X,pack(lookup([people[0][2]])));
 const c=E.processMst(w,n,true);a.equal(c.counts.known,1);
 const x=H.fill(X,new Uint8Array(fs.readFileSync(actual)),c.candidates,false);
 a.equal(x.values.length,54);a.equal(x.held.length,1);a.ok(x.bytes);
 if(process.env.MST_TEST_OUT)fs.writeFileSync(process.env.MST_TEST_OUT,x.bytes);
 a.throws(()=>H.fill(X,x.bytes,c.candidates,false),/đang có dữ liệu/);
});
test('Real-world punctuation in date header and legacy ward lookup, never use a split successor',()=>{
 const n=E.processMst(
  [{name:'Giả lập',rows:[headers.map(x=>x==='Ngày sinh'?'Ngày, tháng, năm sinh':x),mk(ad,1),mk(ad,2)]}],
  [{name:'NIBOT thử',rows:lookup([mk(ad,2)[2]])}],true);
 a.equal(n.candidates[0].dob,'19/07/1991');
 const fake=H.oldIndex([['Tỉnh Cũ','Huyện Cũ','Xã Cũ','Tỉnh Mới','Xã Mới','Xã Chia'],[[0,1,2,3,4],[0,1,5,-1,-1]]]);
 const dir={old:fake,provinces:new Map([['moi',{name:'Tỉnh Mới',code:'001'}]]),wards:new Map([['moi|xa moi',{name:'Xã Mới',code:'00101'}]])};
 a.equal(H.address('Ấp Mẫu, Cũ, Cũ, Cũ',dir).ward.code,'00101');
 a.throws(()=>H.address('Ấp Mẫu, Xã Chia, Huyện Cũ, Tỉnh Cũ',dir),/bị chia/);
 a.throws(()=>H.address('Ấp Mẫu, Xã Cũ, Huyện Khác, Tỉnh Cũ',dir),/Chưa xác minh/);
});
test('One named master sheet is authoritative: company tabs do not add people or overwrite it',()=>{
 const other=mk(ad,1);other[1]='Tên khác tại sheet chi tiết';other[5]='Nơi khác';const total=mk(ad,1);
 const x=E.processMst([{name:'Chi tiết',rows:[headers,other,mk(ad,2)]},{name:'TỔNG HỢP DS T10.2026',rows:[headers,total,mk(ad,0)]}],
  [{name:'NIBOT',rows:lookup([mk(ad,0)[2]])}],true);
 a.equal(x.counts.source,2);a.equal(x.counts.known,1);a.equal(x.candidates.length,1);
 a.equal(x.candidates[0].name,total[1]);a.equal(x.candidates[0].address,ad);
 a.equal(x.master,'TỔNG HỢP DS T10.2026');
});
test('Reject two named master sheets instead of choosing a month arbitrarily',()=>{
 const sheets=[{name:'Tổng T10',rows:[headers,mk(ad,0)]},{name:'Tổng T11',rows:[headers,mk(ad,1)]}];
 a.throws(()=>E.processMst(sheets,[{name:'NIBOT',rows:lookup([])}],true),/nhiều sheet tổng/);
});
test('340 clean matches plus unrelated NIBOT sheet: allow 128 valid candidates and isolate 3 disputed rows',()=>{
 const workers=Array.from({length:471},(_,i)=>mk(ad,i));const disputed=workers.slice(468).map(x=>[x[0],x[1]+' mâu thuẫn',...x.slice(2)]);
 const n=[{name:'Kết quả',rows:[...lookup(workers.slice(0,340).map(w=>w[2])),['','','Hoàn tất']]},{name:'Ghi chú',rows:[['Hướng dẫn in và lọc kết quả']]}];
 const out=E.processMst([{name:'TỔNG HỢP',rows:[headers,...workers,...disputed]}],n,true);
 a.equal(out.counts.known,340);a.equal(out.candidates.length,128);a.equal(out.exceptions.length,3);
 a.equal(out.warnings.length,1);
});
test('Unknown lookup IDs freeze only plausible matches; a truly unlinked positive MST is identified explicitly',()=>{
 const workers=[mk(ad,0),mk(ad,1),mk(ad,2)];workers[1][2]='000123456789';
 const n=lookup([workers[0][2]]);
 n.push(['123456789','9876543210','Có MST']);n.push(['TRAILER','','Thông báo cuối bảng']);
 let out=E.processMst([{name:'Tổng',rows:[headers,...workers]}],[{name:'NIBOT',rows:n}],true);
 a.equal(out.counts.known,1);a.equal(out.candidates[0].id,workers[2][2]);a.match(out.exceptions[0].why,/NIBOT tại/);
 n.push(['','9999999990','Có MST']);
 out=E.processMst([{name:'Tổng',rows:[headers,...workers]}],[{name:'NIBOT',rows:n}],true);
 a.equal(out.candidates.length,0);a.match(out.warnings[0],/NIBOT:5/);
});

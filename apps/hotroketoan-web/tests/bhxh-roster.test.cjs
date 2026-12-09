'use strict';
const t=require('node:test'),a=require('node:assert/strict'),R=require('../dist/bhxh-roster.js');
const header=['HỌ VÀ TÊN','SỐ CCCD','SỐ SỔ  BHXH','NGÀY, THÁNG, NĂM SINH','ĐỊA CHỈ THƯỜNG TRÚ','LƯƠNG ĐÓNG BẢO','CÔNG TY','GIỚI TÍNH'];
const base=['Công Nhân Mẫu','000000000001','0000000000','1995-05-02','Địa chỉ giả','7000000','Đơn vị giả','NỮ'];
t('Choose the October master sheet; preserve identifier zeros and ISO dates',()=>{
 const {refs,rows}=R.load([{name:'đội phụ',rows:[header,[...base.slice(0,1),'000000000002',...base.slice(2)]]},{name:'TỔNG HỢP DS T10.2026',rows:[[],header,base]}]);
 a.deepEqual(refs,['TỔNG HỢP DS T10.2026']);a.equal(rows.length,1);a.equal(rows[0].id,'000000000001');a.equal(rows[0].bhxh,'0000000000');a.equal(rows[0].dob,'02/05/1995');
});
t('Do not guess a contact address, effective wage, or which ID benefits should use',()=>{
 const {rows:[r]}=R.load([{name:'Danh sách',rows:[header,base]}]);
 a.deepEqual(R.fields(r,'600'),{HoTen:'Công Nhân Mẫu',MasoBHXH:'0000000000',CMND:'000000000001',NgaySinh:'02/05/1995',NoiLamViec:'Đơn vị giả'});
 a.deepEqual(R.fields(r,'630b'),{HoTen:'Công Nhân Mẫu',SoBHXH:'0000000000',MaNhanVien:''});
});
t('Isolate conflicting and invalid IDs instead of guessing',()=>{
 const {rows,ignored,conflicts}=R.load([{name:'Danh sách',rows:[header,base,['Người khác',...base.slice(1)],[base[0],'1',...base.slice(2)]]}]);
 a.equal(rows.length,0);a.equal(ignored,1);a.equal(conflicts,1);
});
t('Same ID with blank fields may be enriched but not shortened or replaced',()=>{
 const no=[...base];no[2]='';no[3]='31/02/1995';
 const {rows,dup}=R.load([{name:'Danh sách',rows:[header,no,base]}]);a.equal(dup,1);a.equal(rows[0].bhxh,'0000000000');a.equal(rows[0].dob,'02/05/1995');
});

t('Different sites for one worker do not hide verified name and ID',()=>{
 const r=[...base];r[6]='Đơn vị khác';
 const {rows,optionalConflict}=R.load([{name:'Danh sách',rows:[header,base,r,base]}]);
 a.equal(rows.length,1);a.equal(optionalConflict,1);a.equal(rows[0].company,'');a.equal(rows[0].dob,'02/05/1995');
});

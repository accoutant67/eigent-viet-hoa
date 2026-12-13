'use strict';
const t=require('node:test'), a=require('node:assert/strict'), B=require('../dist/bhxh.js');
const row={STT:'1',HoTen:'Công Nhân Mẫu',MasoBHXH:'0000000000'};
t('600 keeps distinct increase, reduction and salary adjustment',()=>{
 for(const [TenLoaiKhaiBao,TenPhuongAn] of [['Tăng lao động','TM - Tăng mới'],['Giảm lao động','GH - Giảm hẳn'],['Tăng mức lương','DC - Điều chỉnh lương']]){
  a.deepEqual(B.validate({...row,TenLoaiKhaiBao,TenPhuongAn,TuThang:'11/2026',TienLuong:'7000000'},'600',true),[]);
 }
 a.match(B.validate({...row,TenLoaiKhaiBao:'Giảm lao động',TenPhuongAn:'TM - Tăng mới',TuThang:'11/2026'},'600',true).join(),/Phương án/);
});
t('607 and 608 are different workflows even with the same Excel layout',()=>{
 a.deepEqual(B.validate({...row,Noidung_Thaydoi:'Mất sổ'},'607',true),[]);
 a.match(B.validate({...row,Noidung_Thaydoi:'Sửa ngày sinh'},'608',true).join(),/hồ sơ/);
 a.deepEqual(B.validate({...row,Noidung_Thaydoi:'Sửa ngày sinh',HosoKemtheo:'Giấy khai sinh'},'608',true),[]);
});
t('630a and 630b reject other groups and impossible or reversed dates',()=>{
 const d={...row,SoBHXH:'0000000000',SoCMND:'000000000001',LoaiDeNghi:'1',LoaiCheDo:'1',MaNhomHuong:'O1',TuNgay:'09/11/2026',DenNgay:'11/11/2026',TongSoNgay:'3'};
 a.deepEqual(B.validate(d,'630a',true),[]);
 a.match(B.validate({...d,TuNgay:'31/11/2026'},'630a',true).join(),/ngày/);
 a.match(B.validate(d,'630b',true).join(),/thai sản/);
 a.deepEqual(B.validate({...d,LoaiCheDo:'2',MaNhomHuong:'T4',NgaySinhCon:'09/11/2026'},'630b',true),[]);
});
t('Reject stripped leading zeroes, missing bank details and unsupported empty correction',()=>{
 const d={STT:'1',HoTen:'Công Nhân Mẫu',SoBHXH:'000000000',LoaiDeNghi:'2',LoaiCheDo:'1',MaNhomHuong:'O1',TuNgay:'09/11/2026',DenNgay:'11/11/2026',TongSoNgay:'3',HinhThucNhan:'ATM'};
 a.match(B.validate(d,'630a',true).join(';'),/10 chữ số.*Điều chỉnh.*tài khoản/);
});

t('600 validates birth dates when provided, including workers with a code',()=>{
 const increase={...row,TenLoaiKhaiBao:'Tăng lao động',TenPhuongAn:'TM - Tăng mới',TuThang:'11/2026'};
 a.deepEqual(B.validate(increase,'600',true),[]);
 for(const NgaySinh of ['29/02/2001','31/11/2000','2000-02-29']){
  a.match(B.validate({...increase,NgaySinh},'600',true).join(),/Ngày sinh không hợp lệ/);
 }
 a.deepEqual(B.validate({...increase,NgaySinh:'29/02/2000'},'600',true),[]);
 const first={...increase,MasoBHXH:'',CMND:'000000000001'};
 a.match(B.validate(first,'600',true).join(),/cần giấy tờ và ngày sinh/);
 a.deepEqual(B.validate({...first,NgaySinh:'29/02/2000'},'600',true),[]);
});

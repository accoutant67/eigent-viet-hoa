'use strict';
const t=require('node:test'), a=require('node:assert/strict');
const V=require('../dist/vat-engine.js'), L=require('../dist/vat-ledger.js');
const form={period:'2026-07',version:'TT89',taxpayer:'0000000001',opening:'120000',deductible:'240000',scope:true};
const sources=(buy=V.sample.slice(2),sell=V.sample.slice(0,2))=>[['Mua',buy],['Bán',sell]].map(([side,rows])=>({side,sheets:[{name:side,rows:[V.header,...rows]}]}));
const asSheets=x=>[
 {name:'ChiTieu',rows:[['Mã chỉ tiêu'],...V.order.map(k=>[k,V.labels[k],x.summary[k]])]},
 {name:'Mua vào',rows:[[...V.header,'Dòng nguồn'],...x.rows.filter(r=>r.dir==='Mua').map(r=>[r.day,r.no,r.series,r.sell,r.buy,'NORMAL',r.net,r.vat,r.gross,r.code,r.taxCode,r.ref])]},
 {name:'Bán ra',rows:[[...V.header,'Dòng nguồn'],...x.rows.filter(r=>r.dir==='Bán').map(r=>[r.day,r.no,r.series,r.sell,r.buy,'NORMAL',r.net,r.vat,r.gross,r.code,r.taxCode,r.ref])]},
 {name:'PhamVi',rows:[['Định dạng','SKILL_01GTGT_LEDGER_V1'],['Mẫu đối chiếu',x.version],['Kỳ',x.period],['MST',x.taxpayer]]}
];
t('Two ledgers roll up purchase and sale tax and keep zero-padded IDs',()=>{
 const {x}=L.review(sources(),form);a.equal(x.complete,true);a.equal(x.rows[0].sell,'0000000004');a.equal(x.summary[23],4000000);a.equal(x.summary[35],900000);a.equal(x.summary[36],660000);
});
t('Accept explicit empty sheet, but not missing structure or an empty period',()=>{
 a.equal(L.review(sources([],V.sample.slice(0,2)),{...form,deductible:'0'}).x.complete,true);
 a.throws(()=>L.review(sources([],[]),form),/10.000/);
});
t('Vietnamese aliases, date, statuses and bracketed explicit codes',()=>{
 const packet=sources([],[[...V.sample[0]]]);
 const sheet=packet[1].sheets[0];sheet.rows[0]=['Ngày lập hóa đơn','Số hóa đơn','Ký hiệu HĐ','MST người bán','MST người mua','Trạng thái hóa đơn','Tiền hàng chưa thuế','Thuế GTGT','Tổng tiền thanh toán','Chỉ tiêu tiền hàng','Mã chỉ tiêu thuế'];
 sheet.rows[1][0]='05/07/2026';sheet.rows[1][5]='Bình thường';sheet.rows[1][9]='[32]';
 a.equal(L.review(packet,{...form,deductible:'0'}).x.complete,true);
 sheet.rows[1][0]='31/02/2026';a.match(L.review(packet,form).x.errors[0].reason,/Ngày sai/);
});
t('Wrong drop zone and duplicates across the inputs are not silently ignored',()=>{
 const {x}=L.review(sources([V.sample[0]],V.sample.slice(0,2)),form);
 a.equal(x.complete,false);a.match(x.errors[0].reason,/sai bảng/);a.match(x.errors[1].reason,/Trùng/);
});
t('Missing mapping, unrecognized tab and duplicated headers fail explicitly',()=>{
 let p=sources();p[0].sheets[0].rows[0]=V.header.slice(0,-1);
 a.throws(()=>L.review(p,form),/thiếu cột ct_thue/);
 p=sources();p[0].sheets.push({name:'khác',rows:[['chưa nhận diện']]});a.throws(()=>L.review(p,form),/không nhận diện/);
 p=sources();p[0].sheets[0].rows[0]=[...V.header,'Ngày lập'];a.throws(()=>L.review(p,form),/cột hóa đơn bị lặp/);
});
t('Decimal tax and wrong period block output without replacing values',()=>{
 const row=[...V.sample[0]];row[7]='7.1';row[0]='2026-06-05';
 const {x}=L.review(sources(V.sample.slice(2),[row]),form);
 a.match(x.errors[0].reason,/ngoài kỳ.*số nguyên/);a.equal(x.complete,false);
});
t('The generated workbook converts to internal XML; changes in aggregates are held',()=>{
 const {x}=L.review(sources(),form), sheets=asSheets(x);
 a.equal(L.convert(sheets).xml,V.xml(x));sheets[0].rows.find(r=>r[0]==='35')[2]++;
 a.throws(()=>L.convert(sheets),/\[35\] không khớp/);
 a.throws(()=>L.convert([sheets[1]]),/do trang này tạo/);
});
t('Unconfirmed [22] and [25] remain blank after Excel → XML',()=>{
 const {x}=L.review(sources(),{...form,opening:'',deductible:''});
 a.match(L.convert(asSheets(x)).xml,/<ChiTieu ma="25" trangThai="CHUA_XAC_NHAN"\/>/);
});
t('Invoice duplicates with and without leading zeroes block VAT export without changing source number',()=>{
 const r=['2026-07-05','0001','TESTB','0000000004','0000000001','NORMAL','1000000','100000','1100000','23','24'];
 const first=L.review(sources([r],[]),{...form,deductible:'0'}).x;
 a.equal(first.complete,true);a.equal(first.rows[0].no,'0001');a.equal(first.summary[23],1000000);
 const duplicate=[...r];duplicate[1]='1';
 const {x}=L.review(sources([r,duplicate],[]),{...form,deductible:'0'});
 a.equal(x.complete,false);a.equal(x.summary[23],0);a.equal(x.errors.length,2);
 for(const error of x.errors)a.match(error.reason,/Trùng bộ MST người bán/);
 a.throws(()=>V.xlsx(x),/còn ngoại lệ/);
});

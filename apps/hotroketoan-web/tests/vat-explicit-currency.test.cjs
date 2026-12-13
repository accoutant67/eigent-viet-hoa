const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const test=require('node:test');
const root=process.env.VAT_LEDGER_CORE?resolve(process.env.VAT_LEDGER_CORE):resolve(__dirname,'../dist/vat-ledger.js');
const V=require(root);
const h=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue'];
const amounts=['2025-03-10','0007','C25TAA','0123456789','0987654321','NORMAL',500000,50000,550000,'23','24'];
const seller=['2025-03-10','0008','C25TAA','0987654321','0123456789','NORMAL',700000,70000,770000,'32','33'];
const rules={version:'TT80',period:'2025-03',taxpayer:'0987654321',opening:'0',deductible:'50000',scope:true};
const x=(header,rows,sales=seller)=>V.review([
 {side:'Mua',sheets:[{name:'Mua',rows:[header,...rows]}]},
 {side:'Bán',sheets:[{name:'Ban',rows:[h,sales]}]}],rules).x;
test('explicit foreign purchase values cannot enter an audit workbook or XML as VND',()=>{
 for(const [head,name] of [['Tiền tệ','USD'],['DVTTe','EUR'],['Tiền tệ','VND$']]) {
  assert.throws(()=>x([...h,head],[[...amounts,name]]),new RegExp('Mua!L2.*chưa xác nhận VND'));
 }
});
test('duplicate explicit unit columns cannot be silently resolved',()=>{
 assert.throws(()=>x([...h,'Tiền tệ','currency'],[[...amounts,'VND','USD']]),/nhiều cột đơn vị tiền/);
});
test('documented VND and unchanged legacy absent or blank cases keep exact indicators',()=>{
 for(const [header,rows] of [[h,[amounts]],...['Đồng Việt Nam','VNĐ','VND','₫',''].map(label=>[[...h,'tien_te'],[[...amounts,label]]])]){
  const a=x(header,rows);assert.equal(a.complete,true);
  assert.deepEqual(['23','24','34','35','36'].map(k=>a.summary[k]),[500000,50000,700000,70000,20000]);
 }
});

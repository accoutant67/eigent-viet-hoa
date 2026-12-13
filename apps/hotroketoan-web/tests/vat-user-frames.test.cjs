'use strict';
const test=require('node:test'), a=require('node:assert/strict'), frame=require('../dist/vat-user-frames.js');
const sheet=(pairs, formulas={})=>new Map(Object.entries({...pairs,...formulas}).map(([k,v])=>[k,
 {value:Object.hasOwn(formulas,k)?'':v, formula:formulas[k]??null,type:'s'}]));
const buy={
 A4:'Loại HĐ', B4:'MST người bán', E4:'MST người mua', H4:'Ngày', J4:'Ký hiệu', K4:'Số',
 L4:'Trạng thái HĐ', M4:'Kết quả kiểm tra', N4:'Tiền Chưa thuế', O4:'Tiền Thuế',
 R4:'Tiền Thanh toán', S4:'Duyệt nội bộ', U4:'Doanh Số Chưa Thuế Bảng Kê', V4:'Tiền Thuế Bảng Kê',
 A5:'V',B5:'0000000001',E5:'0000000002',H5:'2026-07-05',J5:'Mẫu giả',K5:'0007',N5:'100',O5:'5',R5:'105',
 A6:'Total',N6:'100',O6:'5',R6:'105'
};
const sales={
 J1:'Mẫu số: 01- 1/GTGT',B12:'STT',C13:'Ký hiệu mẫu hóa đơn',D13:'Số hiệu hóa đơn',E13:'Số hóa đơn',
 F13:'Ngày, tháng, năm phát hành',G12:'Tên người mua(Buyer Name)',H12:'Mã số thuế người mua(Tax code)',
 I12:'Doanh số bán chưa có thuế(Revenue excluding VAT)',J12:'Thuế GTGT(VAT amount)',
 B15:'1. Hàng hóa không chịu thuế',B16:'Tổng Cộng',B17:'2. Hàng hoá chịu thuế 0%',B18:'Tổng Cộng',
 B19:'3. Hàng hoá chịu thuế 5%',B20:'1', E20:'0007',F20:'2026-07-05',I20:'100',J20:'5',B21:'Tổng Cộng',I21:'100',J21:'5',
 B22:'4. Hàng hoá chịu thuế 8%',B23:'Tổng Cộng',B24:'5. Hàng hoá chịu thuế 10%',B25:'Tổng Cộng',
 B26:'6. Hàng hoá Không kê khai',B27:'Tổng Cộng',B28:'7. Hàng hoá Nhà thầu',B29:'Tổng Cộng',
 B30:'8. Hàng hoá Cho thuê tài chính',B31:'Tổng Cộng'
};
const draft={
 C1:'TỜ KHAI THUẾ GIÁ TRỊ GIA TĂNG (Mẫu số 01/GTGT)',K37:'[22]',I40:'[23]',K40:'[24]',I41:'[23a]',K41:'[24a]',
 K42:'[25]',I44:'[26]',I46:'[29]',I47:'[30]',K47:'[31]',I48:'[32]',K48:'[33]',I49:'[32a]',
 K57:'[40a]',K62:'[43]',P37:'7',L37:'7',J40:'',L40:'',J41:'',L41:'',L42:'',J44:'',J46:'',J47:'',L47:'',J48:'',L48:'',J49:''
};
const f={J45:'J46+J47+J48+J49',L45:'L47+L48',J50:'J44+J45',L50:'L45',L51:'L50-L42',
 L57:'IF(L51-L37+L53-L54-L55>0,L51-L37+L53-L54-L55,0)',L59:'IF(L57-L58>0,L57-L58,0)',
 L60:'IF(L51-L37+L53-L54-L55>0,0,ABS(L51-L37+L53-L54-L55))',L62:'IF(L60-L61>0,L60-L61,0)'};
const seq=Array.from({length:19},(_,i)=>13+i);
test('purchase source and footer are separate; do not count TOTAL',()=>{
 a.deepEqual(frame.inspectBuy(sheet(buy),[4,5,6]),{kind:'buy-smart-invoice-overview',details:1,unresolved:0,footers:[6]});
 a.throws(()=>frame.inspectBuy(sheet({...buy,N4:'Đã thanh toán'}),[4,5,6]),/không khớp/i);
});
test('purchase source marked incomplete if input column missing or holds a formula',()=>{
 a.equal(frame.inspectBuy(sheet({...buy,N5:''}),[4,5,6]).unresolved,1);
 a.equal(frame.inspectBuy(sheet(buy,{N5:'5+5'}),[4,5,6]).unresolved,1);
});
test('sales sheet keeps 8 separate rates; subtotal never becomes an invoice',()=>{
 const r=frame.inspectSales(sheet(sales),seq);a.equal(r.details,1);a.equal(r.sections[2].details,1);
 a.equal(r.sections[3].label,'8%');a.equal(r.sections[4].label,'10%');
 a.throws(()=>frame.inspectSales(sheet({...sales,B22:'4. Hàng hoá chịu thuế 10%'}),seq),/khác nhãn/);
});
test('unrecognized monetary row within sales section held; cannot pad missing sections',()=>{
 a.equal(frame.inspectSales(sheet({...sales,B20:'',E20:'',F20:''}),seq).unresolved,1);
 a.throws(()=>frame.inspectSales(sheet({...sales,B30:''}),seq),/thiếu nhóm/);
});
test('matched nonblank declaration explicitly not filing ready; no formula overwritten',()=>{
 a.deepEqual(frame.inspectDeclaration(sheet(draft,f)),{kind:'01GTGT-TT80-shape',shadow22:'paired-values',inputCount:13,formulaCount:9,hasFilledInputs:true,filingReady:false});
 a.equal(frame.inspectDeclaration(sheet(draft,{...f,L37:'P37'})).shadow22,'formula');
});
test('wrong payable formula, mismatched paired [22], and TT89-like markers blocked',()=>{
 a.throws(()=>frame.inspectDeclaration(sheet(draft,{...f,L59:'L57'})),/L59/);
 a.throws(()=>frame.inspectDeclaration(sheet({...draft,L37:'8'},f)),/P37 và L37/);
 a.throws(()=>frame.inspectDeclaration(sheet({...draft,I48:'[32b]'},f)),/Vị trí/);
});

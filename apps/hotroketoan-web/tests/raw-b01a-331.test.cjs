'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), core=require('../dist/kiem-bo-raw-core.js');
const scope={mst:'0123456701',tu_ngay:'2025-01-01',den_ngay:'2025-12-31'};
const template={scope:'B01A_ONLY',taxId:scope.mst,closingDate:scope.den_ngay,amounts:{
 '132':{opening:20n,closing:30n,openingCell:'W48',closingCell:'R48'},
 '311':{opening:50n,closing:5n,openingCell:'W69',closingCell:'R69'}
}};
const row=(code,debit,credit,closeD,closeC,loc)=>({...scope,che_do:'TT133',tien_te:'VND',tai_khoan:'331',
 ma_ncc:code,no_dau:debit,co_dau:credit,no_cuoi:closeD,co_cuoi:closeC,loc,tham_chieu_so:'S331',nguoi_ra_soat:'RA1'});
const rows=[row('000A','20','0','0','5','SoDoiChieu331!2'),row('000B','0','50','30','0','SoDoiChieu331!3')];
test('Do not net vendors or merge the separate dates when their positions flip',()=>{
 const a=core.supplierB01(template,scope,rows);
 assert.deepEqual(a.checks.map(x=>x.expected),[20n,50n,30n,5n]);
 assert(a.checks.every(x=>x.ok));
 assert.deepEqual(a.details[1],['SoDoiChieu331!3','000B',0n,50n,30n,0n,'S331','RA1']);
});
test('Balanced netted report fails four source comparisons even when all totals were carried',()=>{
 const report={...template,amounts:{'132':{...template.amounts['132'],opening:0n,closing:25n}, '311':{...template.amounts['311'],opening:30n,closing:0n}}};
 const a=core.supplierB01(report,scope,rows).checks;
 assert.deepEqual(a.map(x=>x.delta),[-20n,-20n,-5n,-5n]);
});
test('Missing is not zero, simultaneous sides not guessed, and no partial aggregate substitution',()=>{
 for(const v of ['', '-1','12.0'])assert.throws(()=>core.supplierB01(template,scope,[{...rows[0],no_cuoi:v}]),/VND nguyên/);
 assert.throws(()=>core.supplierB01(template,scope,[{...rows[0],co_dau:'1'}]),/đồng thời/);
 assert.throws(()=>core.supplierB01(template,scope,[rows[0],{...rows[1],ma_ncc:'000a'}]),/trùng/);
 assert.throws(()=>core.supplierB01(template,scope,[{...rows[0],tai_khoan:'131'}]),/TK 331/);
 assert.throws(()=>core.supplierB01(template,scope,[{...rows[0],den_ngay:'2024-12-31'}]),/cùng MST, kỳ/);
 assert.throws(()=>core.supplierB01(template,scope,[]),/1–1.000 dòng/);
});

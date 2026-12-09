'use strict';
// Read-only, TT133 B02-DNN on sheet 01-1 of the inspected HTKK 5.8.6 workbook.
const B02DnnHtkkXlsx=(()=>{
 const marks={
  B1:'BÁO CÁO KẾT QUẢ HOẠT ĐỘNG KINH DOANH',
  B2:'(Ban hành theo Thông tư số 133/2016/TT-BTC ngày 26/8/2016 của Bộ Tài chính)',
  J19:'Đơn vị tiền: Đồng Việt Nam',H20:'Mã số',J20:'Năm nay',K20:'Năm trước'
 };
 const indicators=[
  ['01','1. Doanh thu bán hàng và cung cấp dịch vụ'],
  ['02','2. Các khoản giảm trừ doanh thu'],
  ['10','3. Doanh thu thuần về bán hàng và cung cấp dịch vụ (10= 01-02)'],
  ['11','4. Giá vốn hàng bán'],
  ['20','5. Lợi nhuận gộp về bán hàng và cung cấp dịch vụ (20=10-11)'],
  ['21','6. Doanh thu hoạt động tài chính'],
  ['22','7. Chi phí tài chính'],
  ['23','- Trong đó: Chi phí lãi vay'],
  ['24','8. Chi phí quản lý kinh doanh'],
  ['30','9. Lợi nhuận thuần từ hoạt động kinh doanh (30 = 20 + 21 - 22 - 24)'],
  ['31','10. Thu nhập khác'],
  ['32','11. Chi phí khác'],
  ['40','12. Lợi nhuận khác (40 = 31 - 32)'],
  ['50','13. Tổng lợi nhuận kế toán trước thuế (50 = 30 + 40)'],
  ['51','14. Chi phí thuế TNDN'],
  ['60','15. Lợi nhuận sau thuế thu nhập doanh nghiệp (60=50 - 51)']
 ];
 const calc={24:[22,-23],26:[24,-25],31:[26,27,-28,-30],34:[32,-33],35:[31,34],37:[35,-36]};
 const clear=v=>String(v??'').normalize('NFC').trim().replace(/\s+/g,' ');
 const tax=v=>/^\d{10}(?:\s*-\s*\d{3})?$/.test(clear(v))?clear(v).replace(/\s/g,''):'';
 const digitCols='CDEFGHIJKL', subCols='NOP';
 const taxFormula=Array.from(digitCols+'M'+subCols,c=>{
  const addr='Header!'+c+'2';
  return 'IF(ISBLANK('+addr+')," ",'+(c==='M'?addr:'TRIM('+addr+')')+')';
 }).join('&');
 function compare(sheet,b01,header){
  const ref=a=>sheet.get(a),simple=a=>ref(a)?.kind==='text'&&ref(a).f===undefined&&!ref(a).arrayFormula;
  const fail=(a,detail)=>{throw Error('B02-DNN 01-1!'+a+': '+detail);};
  for(const [a,m] of Object.entries(marks))if(!simple(a)||clear(ref(a).v)!==m)fail(a,'không đúng khung TT133 trong HTKK 5.8.6.');
  const headerPlain=(a,t)=>header?.get(a)?.kind===t&&header.get(a).f===undefined&&!header.get(a).arrayFormula;
  function digits(columns){
   return Array.from(columns,c=>{
    const a=c+'2',x=header?.get(a);
    return !x||(x.v===''&&x.f===undefined&&!x.arrayFormula)?'':
     headerPlain(a,'text')&&/^\d$/.test(clear(x.v))?clear(x.v):'!';
   }).join('');
  }
  const root=digits(digitCols),sub=digits(subCols),headerTax=root+(sub?'-'+sub:'');
  const yr=b01.closingDate.slice(0,4);
  const meta={
   F3:['"                 Năm "&Header!V48',v=>v==='Năm '+yr,()=>headerPlain('V48','number')&&header.get('V48').v===yr],
   E4:['TRIM(Header!C3)',v=>!!v&&v===b01.taxpayer,()=>headerPlain('C3','text')&&clear(header.get('C3').v)===b01.taxpayer],
   E5:[taxFormula,v=>!!tax(v)&&tax(v)===b01.taxId,()=>tax(headerTax)===b01.taxId]
  };
  for(const [a,[formula,match,matchHeader]] of Object.entries(meta)){
   const c=ref(a);
   if(c?.kind!=='text'||c.arrayFormula||!match(clear(c.v))||(c.f!==undefined&&(c.f!==formula||!matchHeader())))
    fail(a,'đầu biểu không khớp B01a hoặc giá trị lưu không khớp Header.');
  }
  const byCode=new Map(indicators.map(([c],i)=>[c,22+i])), amounts={};
  for(const [a,c] of sheet){
   const k=clear(c.v);
   if(/^H\d+$/.test(a)&&byCode.has(k)&&a!=='H'+byCode.get(k))fail(a,'trùng mã ['+k+'].');
  }
  const cells={J:new Map(),K:new Map()},checks=[];
  for(const [i,[code,label]] of indicators.entries()){
   const row=i+22, mark='H'+row, n=ref(mark), kind=i<2?'text':'number';
   if(n?.kind!==kind||n.f!==undefined||n.arrayFormula||clear(n.v)!==code||!simple('C'+row)||clear(ref('C'+row).v)!==label)
    fail(mark,'không đúng mã hoặc nhãn ['+code+'].');
   for(const col of ['J','K']){
    const a=col+row,v=ref(a),terms=calc[row];
    const formula=terms?.map((n,i)=>(n<0?'-':i?'+':'')+col+Math.abs(n)).join('');
    if(v?.kind==='hiddenTaxSign')fail(a,'ô [51] có số âm nhưng định dạng hai vế giống hệt nhau, làm mất dấu âm. Dùng định dạng ngoặc cho số âm theo mẫu rồi lưu bản sao.');
    if(v?.kind==='wrongMonetaryUnit')fail(a,'ô ['+code+'] có định dạng phần trăm hoặc ngoại tệ, không phải số VND đã xác nhận.');
    if(v?.kind!=='number'||v.arrayFormula||!/^-?\d{1,15}$/.test(v.v)||v.f!==formula)
     fail(a,'cần số VND nguyên đã lưu và đúng công thức gốc ở ô tính.');
    cells[col].set(row,BigInt(v.v));
   }
   amounts[code]={code,label,current:cells.J.get(row),prior:cells.K.get(row),currentCell:'J'+row,priorCell:'K'+row};
  }
  for(const [col,period] of [['J','Năm nay'],['K','Năm trước']]){
   const values=cells[col];
   for(const [row,terms] of Object.entries(calc)){
    const r=Number(row), expected=terms.reduce((s,n)=>s+(n<0?-1n:1n)*values.get(Math.abs(n)),0n);
    const observed=values.get(r), code=indicators[r-22][0];
    checks.push({period,name:'Kiểm tổng ['+code+']',observed,expected,delta:observed-expected,
     ok:observed===expected,source:[r,...terms.map(Math.abs)].map(n=>'01-1!'+col+n).join(' | ')});
   }
  }
  return {sheet:'01-1',amounts,checks,differences:checks.filter(x=>!x.ok).length};
 }
 return {compare,amountRows:indicators.map((_,i)=>22+i)};
})();
if(typeof module!=='undefined')module.exports=B02DnnHtkkXlsx;

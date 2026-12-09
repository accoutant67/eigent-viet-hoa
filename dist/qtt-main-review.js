'use strict';
const QttMainReview=(()=>{
 const ids={'23':60,'24':61,'25':62,'31':73,'32':74,'33':75},limit=999999999999999n;
 const formats=typeof XLSX!=='undefined'?XLSX.SSF:typeof require==='function'?require('./mst-vendor/xlsx.full.min.js').SSF:null;
 function verifySavedVnd(cell,location){
  if(cell?.t!=='n'||typeof cell.z!=='string')return;
  const fmt=cell.z.normalize('NFKC');
  const report=reason=>{throw Error(location+': ô có định dạng '+reason+'; xác nhận số nguyên VND đã lưu, không tự quy đổi.');};
  if(formats?.is_date(fmt))report('ngày/giờ');
  if(/%/.test(fmt.replace(/"[^"]*"|\\.|_.|\*./g,'')))report('phần trăm');
  const currency=fmt.replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu,'');
  if(/\[\$/.test(currency)||[...currency.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
    /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(currency))
   report('ngoại tệ hoặc đơn vị chưa xác minh');
 }
 function parseMain(book){
  const s=book?.Sheets?.['05'],h=book?.Sheets?.Header;
  if(s?.B1?.v!=='TỜ KHAI QUYẾT TOÁN THUẾ THU NHẬP CÁ NHÂN - MẪU 05/QTT-TNCN'||
     h?.U48?.v!=='nam'||!book.Sheets['05-1']||!book.Sheets['05-2']||
     !Object.entries(ids).every(([code,row])=>s['R'+row]?.v==='['+code+']'))
   throw Error('Không khớp bố cục tờ chính 05/QTT-TNCN TT80 đã đối chiếu.');
  if(h.V48?.f||![2025,'2025'].includes(h.V48?.v))throw Error('Năm trong Header phải đúng 2025.');
  const isFirst=(c,allowed)=>!c?.f&&!c?.F&&allowed.includes(c?.v);
  if(!isFirst(h.V28,[undefined,'','C'])||!isFirst(h.V29,[undefined,'',0,'0']))
   throw Error('Chỉ so sánh hồ sơ lần đầu, không nhận hồ sơ bổ sung.');
  const annex=book.Sheets['05-1'];
  const end=(annex['!fullref']??annex['!ref']??'').match(/(?:^|:)[A-Z]+(\d+)$/);
  if(end&&Number(end[1])>503)throw Error('Phụ lục vượt phạm vi rà số điều chuyển.');
  for(const [addr,c] of Object.entries(annex)){
   const pos=/^(O|P|AI|AJ)(\d+)$/.exec(addr);
   if(!pos||Number(pos[2])<23)continue;
   if(pos[1]==='O'&&c?.v==='eof'&&!c.f&&!c.F)continue;
   const allowedFormula=addr==='O26'?'SUM(O23:P25)':addr==='AI26'?'SUM(AI23:AJ25)':'';
   const formula=String(c?.f??'').replace(/[$\s=]/g,'').toUpperCase();
   if((formula&&formula!==allowedFormula)||c?.F||![undefined,'',0,'0'].includes(c?.v))
    throw Error('05-1!'+addr+': có giá trị hoặc công thức điều chuyển; cần đối chiếu riêng, không dùng phép cộng đơn giản.');
  }
  const totals={};
  for(const [code,row] of Object.entries(ids)){
   const addr='U'+row,c=s[addr];
   verifySavedVnd(c,'05!'+addr+' ['+code+']');
   if(c?.t!=='n'||!Number.isSafeInteger(c.v)||c.v<0||BigInt(c.v)>limit)
    throw Error('Chỉ tiêu ['+code+'] thiếu giá trị số nguyên đã lưu; không coi ô trống là 0.');
   totals[code]=BigInt(c.v);
  }
  return totals;
 }
 function compare(book,bridge){
  if(!bridge?.combined||bridge.shared!==0)throw Error('Cần hai nguồn 05-1/05-2 riêng; mã trùng phải đối chiếu từng khoản trước.');
  const actual=parseMain(book);
  const items=Object.keys(ids).map(id=>{
   const expected=bridge.summary?.[id];
   if(typeof expected!=='bigint'||expected<0n||expected>limit)throw Error('Thiếu số đối chứng của ['+id+'].');
   return {id,expected,actual:actual[id],difference:actual[id]-expected};
  });
  return {items,matched:items.every(r=>r.difference===0n)};
 }
 function workbook(X,bytes){
  const a=new Uint8Array(bytes);
  const zip=a[0]===80&&a[1]===75&&a[2]===3&&a[3]===4;
  const biff=[208,207,17,224,161,177,26,225].every((v,i)=>v===a[i]);
  if(!zip&&!biff)throw Error('Chỉ đọc định dạng Excel .xls/.xlsx thực, không nhận tệp đổi đuôi.');
  return X.read(bytes,{type:'array',sheetRows:503,cellNF:true,cellStyles:true});
 }
 function source(X,bytes,width){
  const sig=new Uint8Array(bytes).subarray(0,4);
  if(sig.length!==4||![80,75,3,4].every((v,i)=>sig[i]===v))
   throw Error('Nguồn phụ lục phải là Excel .xlsx thật; không nhận tệp đổi đuôi.');
  const book=workbook(X,bytes);
  if(book.SheetNames.length!==1)throw Error('Excel nguồn chỉ có một sheet.');
  const s=book.Sheets[book.SheetNames[0]],r=X.utils.decode_range(s['!fullref']??s['!ref']??'A1');
  if(r.s.r||r.s.c||r.e.r>500||r.e.c!==width-1)throw Error('Kiểm lại tiêu đề hoặc số dòng Excel nguồn.');
  const name=book.SheetNames[0];
  if(book.Workbook?.Sheets?.[0]?.Hidden)throw Error('Sheet nguồn '+name+' đang ẩn; mở sheet và xác minh phạm vi trước khi đối chiếu.');
  for(let col=0;col<width;col++){
   if(s['!cols']?.[col]?.hidden===true)
    throw Error(name+'!'+X.utils.encode_cell({r:0,c:col})+': cột trong nguồn phụ lục đang ẩn. Hiện cột và xác minh phạm vi trước khi đối chiếu.');
  }
  for(let row=0;row<=r.e.r;row++){
   if(s['!rows']?.[row]?.hidden!==true)continue;
   for(let col=0;col<width;col++){
    const addr=X.utils.encode_cell({r:row,c:col}),c=s[addr];
    if(c?.f||c?.F||String(c?.v??'').trim()!=='')
     throw Error(name+'!'+addr+': dòng nguồn phụ lục có dữ liệu đang ẩn. Bỏ lọc hoặc hiện dòng rồi xác minh phạm vi.');
   }
  }
  if(Object.entries(s).some(([k,c])=>!k.startsWith('!')&&(c?.f||c?.F)))throw Error('Chỉ nhận nguồn giá trị đã xác nhận, không dùng công thức.');
  const cols=width===7?[3,4,5,6]:width===6?[4,5]:[];
  for(let row=1;row<=r.e.r;row++)for(const col of cols){
   const addr=X.utils.encode_cell({r:row,c:col}),cell=s[addr];
   const location=book.SheetNames[0]+'!'+addr;
   if(cell?.t==='d')throw Error(location+': ô tiền có định dạng ngày/giờ; cần xác nhận số nguyên VND, không lấy số sê-ri Excel.');
   verifySavedVnd(cell,location);
  }
  return X.utils.sheet_to_json(s,{header:1,range:0,raw:true,defval:'',blankrows:true});
 }
 return {parseMain,compare,workbook,source};
})();
if(typeof module!=='undefined')module.exports=QttMainReview;

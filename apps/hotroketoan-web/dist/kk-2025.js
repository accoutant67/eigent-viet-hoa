'use strict';
// Historical 05/KK TT80, first filing only; a reconciliation, not a tax engine.
const Kk2025=(()=>{
 const row={'16':38,'17':39,'18':40,'19':41,'20':42,'21':43,'22':44,'23':45,'24':46,'25':47,'25.1':48,'26':49,'27':50,'28':51,'29':52,'30':53,'31':54,'32':55};
 const ids=Object.keys(row).sort((a,b)=>Number(a)-Number(b));
 const sum={'18':['19','20'],'21':['22','23'],'26':['27','28'],'29':['30','31']};
 const special=['24','25','25.1','32'];
 const manual=ids.filter(k=>!sum[k]&&!special.includes(k));
 const HEAD=['period','entity_ref','source_ref','allocation',...ids.filter(k=>!sum[k]).map(k=>'ct_'+k.replace('.','_'))];
 const title='TỜ KHAI THUẾ THU NHẬP CÁ NHÂN - MẪU 05/KK-TNCN';
 const clean=x=>String(x??'').normalize('NFC').trim();
 const cap=999999999999999n;
 function int(x){
  if(typeof x==='number'&&Number.isSafeInteger(x)&&x>=0&&BigInt(x)<=cap)return BigInt(x);
  if(typeof x==='string'&&/^\d{1,15}$/.test(x))return BigInt(x);
  return null;
 }
 function period(p){
  const m=/^(2025)-(M(0[1-9]|1[0-2])|Q([1-4]))$/.exec(p);
  if(!m)throw Error('Chọn đúng kỳ tháng hoặc quý năm 2025.');
  return {kind:m[3]?'M':'Q',number:Number(m[3]??m[4]),year:2025};
 }
 function assertEmptyAllocation(s){
  const markers={B42:'[06]',L42:'[10]',M42:'[11]',N42:'[12]',O42:'[13]',P42:'[14]',B46:'Tổng cộng',
   B72:'[20]',L72:'[23]',M72:'[24]',B76:'Tổng cộng'};
  for(const [addr,label] of Object.entries(markers)){
   const c=s[addr];
   if(clean(c?.v)!==label||c.f||c.F)throw Error('Chưa nhận dạng được khung phụ lục tại 01-1!'+addr+'; cần đối chiếu riêng.');
  }
  for(const {cols,start,end,total} of [{cols:'LMNOP',start:43,end:67,total:46},{cols:'LM',start:73,end:77,total:76}]){
   for(let r=start;r<=end;r++)for(const col of cols){
    const addr=col+r,c=s[addr];
    if(!c)continue;
    const f=clean(c.f).replace(/[$\s=]/g,'').toUpperCase();
    const allowed=r===total?'SUM('+col+start+':'+col+(total-1)+')':'';
    const v=clean(c.v);
    if(c.F||(f&&f!==allowed)||(f&&v==='')||!['','0'].includes(v))
     throw Error('Phụ lục phân bổ có dữ liệu hoặc công thức cần rà riêng tại 01-1!'+addr+'.');
   }
  }
 }
 function parseForm(book,p){
  const d=period(p),w=book?.Sheets,s=w?.['01'],h=w?.Header;
  if(clean(s?.B1?.v)!==title||!w?.['01-1']||h?.U48?.v!=='nam'||h?.U29?.v!=='soLan'||h?.U30?.v!=='kieuKy'||
     !ids.every(k=>s['R'+row[k]]?.v==='['+k+']'))throw Error('Không khớp khung chính 05/KK-TNCN TT80 đã đối chiếu; không nhận TT89 hay 05/QTT.');
  const value=k=>{const c=h['V'+k];if(c?.f||c?.F)throw Error('Header có công thức ở trường kỳ/phiên bản.');return c?.v;};
  if(Number(value(48))!==d.year||clean(value(30))!==d.kind||Number(value(d.kind==='M'?46:47))!==d.number||
      !['','0'].includes(clean(value(d.kind==='M'?47:46))))
   throw Error('Kỳ của khung không khớp loại tháng/quý, năm và số kỳ đã chọn.');
  if(!['','0'].includes(clean(value(29)))||!['','C'].includes(clean(value(28))))throw Error('Chỉ nhận tờ khai lần đầu, không nhận bổ sung.');
  if(!['','864'].includes(clean(value(24)))||!['','2.9.3'].includes(clean(value(27))))throw Error('Mã mẫu hoặc phiên bản XML khai trong Header không thuộc khung này.');
  if(!['','chk','0','false'].includes(clean(s.V34?.v).toLowerCase()))throw Error('Khung có đánh dấu phân bổ, cần đối chiếu phụ lục riêng.');
  assertEmptyAllocation(w['01-1']);
  const out={};
  for(const k of ids){
   const c=s['U'+row[k]];
   if(c?.t!=='n'||int(c.v)===null||c.F)throw Error('Chỉ tiêu ['+k+'] thiếu số nguyên đã lưu; ô trống không phải 0.');
   const f=clean(c.f).replace(/[$\s=]/g,'').toUpperCase();
   const allowed=sum[k]?.map(v=>'U'+row[v]).join('+')??(k==='32'?'ROUND(U46*(10/100),0)':'');
   if(f&&f!==allowed)throw Error('Công thức tại ['+k+'] không khớp khung đã kiểm.');
   out[k]=int(c.v);
  }
  if(special.some(k=>out[k]!==0n))throw Error('Chỉ tiêu đặc thù khác 0; cần đối chiếu nghiệp vụ riêng.');
  return out;
 }
 function expected(grid,p){
  period(p);
  if(grid.length!==2||grid[0].length!==HEAD.length||HEAD.some((v,i)=>v!==grid[0][i])||
     grid[1].length!==HEAD.length)throw Error('Excel nguồn cần đúng tiêu đề và một dòng đối chứng đã kiểm.');
  const x=Object.fromEntries(HEAD.map((v,i)=>[v,grid[1][i]]));
  if(x.period!==p||x.allocation!=='NO')throw Error('Kỳ nguồn phải trùng và xác nhận không phân bổ.');
  for(const k of ['entity_ref','source_ref'])if(typeof x[k]!=='string'||!clean(x[k])||clean(x[k]).length>150||/[\u0000-\u001f\u007f]/.test(x[k]))throw Error('Cần mã phạm vi đơn vị và tham chiếu nguồn riêng.');
  const out=Object.fromEntries(ids.filter(k=>!sum[k]).map(k=>[k,int(x['ct_'+k.replace('.','_')])]));
  if(Object.values(out).some(v=>v===null))throw Error('Nguồn thiếu số nguyên xác nhận; ghi 0 rõ ràng nếu không có.');
  if(special.some(k=>out[k]!==0n))throw Error('Nguồn có chỉ tiêu đặc thù khác 0; cần so riêng.');
  for(const [k,[a,b]] of Object.entries(sum))out[k]=out[a]+out[b];
  if(Object.values(out).some(v=>v>cap)||out['17']>out['16']||out['18']>out['16']||out['27']>out['22']||out['28']>out['23']||
     out['30']>out['27']||out['31']>out['28'])throw Error('Kiểm lại quan hệ tổng–chi tiết và giới hạn số nguồn.');
  return {values:out,entity:clean(x.entity_ref),source:clean(x.source_ref)};
 }
 function compare(book,grid,p,confirmed){
  if(confirmed!==true)throw Error('Cần xác nhận nguồn độc lập cùng đơn vị/kỳ, không phân bổ hay có chỉ tiêu đặc thù.');
  const e=expected(grid,p),a=parseForm(book,p);
  const rows=ids.map(k=>({id:k,cell:'U'+row[k],expected:e.values[k],actual:a[k],difference:a[k]-e.values[k]}));
  return {period:p,entity:e.entity,source:e.source,rows,matched:rows.every(x=>x.difference===0n)};
 }
 function blank(p){
  period(p);
  const values=HEAD.map(k=>k==='period'?p:k==='allocation'?'NO':'');
  return [HEAD,values];
 }
 function load(X,bytes){
  const a=new Uint8Array(bytes),zip=[80,75,3,4].every((v,i)=>a[i]===v),biff=[208,207,17,224,161,177,26,225].every((v,i)=>a[i]===v);
  if(!(zip||biff)||a.length>4*1024*1024)throw Error('Chỉ đọc Excel .xls/.xlsx thật tối đa 4 MiB.');
  return X.read(bytes,{type:'array',sheetRows:135,cellFormula:true});
 }
 function report(r){
  return {'Pham vi':[['Loại','Soát xét nội bộ, không phải tờ khai'],['Mẫu','05/KK-TNCN TT80, lần đầu'],['Kỳ',r.period],['Mã đơn vị đã so',r.entity],['Nguồn đã đối chiếu',r.source],['Kết quả',r.matched?'Khớp':'Có khác biệt']],
   'Chi tieu':[['Chỉ tiêu','Ô khung','Đối chứng','Khung đã lưu','Chênh lệch'],...r.rows.map(x=>[x.id,x.cell,x.expected,x.actual,x.difference])]};
 }
 return Object.freeze({row,ids,manual,HEAD,period,parseForm,expected,compare,blank,load,report});
})();
if(typeof module!=='undefined')module.exports=Kk2025;

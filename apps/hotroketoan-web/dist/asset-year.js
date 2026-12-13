'use strict';
// A review of already classified tangible-asset records, not journal automation.
const AssetYear=(()=>{
 const scope=['don_vi','nam','nguon','ma_ts'];
 const movements=['nguyen_gia_dau','hao_mon_dau','nguyen_gia_tang','nguyen_gia_giam','khau_hao_nam','hao_mon_giam'];
 const closing=['nguyen_gia_cuoi','hao_mon_cuoi'];const cols={register:[...scope,...movements],ledger:[...scope,...closing]};
 const key=x=>typeof x==='string'&&/^[A-Z0-9][A-Z0-9-]{0,39}$/.test(x);
 const dec=x=>typeof x==='string'&&/^(0|[1-9][0-9]{0,14})$/.test(x);
 const yearOK=x=>typeof x==='string'&&/^20[0-9]{2}$/.test(x);
 function scan(rows,kind,where){
  if(!Array.isArray(rows)||!rows.length||rows.length>10000)throw Error('Cần 1–10.000 dòng nguồn.');
  const map=new Map();let source=null;
  for(const a of rows){
   const fail=msg=>{throw Error((kind==='register'?'Sổ tài sản':'Sổ cuối năm')+' · dòng '+a.line+': '+msg);};
   if(a.don_vi!==where.company||a.nam!==where.year)fail('Không cùng đơn vị hoặc năm đã chọn.');
   if(!key(a.nguon)||!key(a.ma_ts))fail('Mã nguồn và mã tài sản cần dạng văn bản A–Z, 0–9, dấu gạch.');
   if(source!==null&&source!==a.nguon)fail('Bảng có nhiều mã nguồn.');
   source=a.nguon;
   if(map.has(a.ma_ts))fail('Trùng mã tài sản '+a.ma_ts+'.');
   const fields=kind==='register'?movements:closing;
   if(fields.some(k=>!dec(a[k])))fail('Phải có đủ số VND nguyên không âm; số 0 phải ghi rõ.');
   const values=fields.map(k=>BigInt(a[k]));
   let cost,accum;
   if(kind==='register'){
    const [a0,b0,inc,dis,dep,released]=values;
    cost=a0+inc-dis;accum=b0+dep-released;
    if(b0>a0||released>dis||cost<0n||accum<0n||accum>cost)fail('Biến động nguyên giá hoặc hao mòn không hợp lệ.');
   }else{
    [cost,accum]=values;
    if(accum>cost)fail('Hao mòn vượt nguyên giá.');
   }
   map.set(a.ma_ts,{cost,accum,line:a.line,net:cost-accum});
  }
  return {map,source};
 }
 function compare(register,ledger,{company,year,confirmed}={}){
  if(confirmed!==true||!key(company)||!yearOK(year))throw Error('Chọn đúng đơn vị, năm và xác nhận hai nguồn độc lập.');
  const a=scan(register,'register',{company,year}),b=scan(ledger,'ledger',{company,year});
  if(a.source===b.source)throw Error('Hai tệp dùng cùng mã nguồn; không thể đối chứng độc lập.');
  const rows=[],keys=[...new Set([...a.map.keys(),...b.map.keys()])].sort();
  for(const code of keys){
   const x=a.map.get(code),y=b.map.get(code);
   const status=!x?'Thiếu sổ tài sản':!y?'Thiếu sổ cuối năm':x.cost!==y.cost||x.accum!==y.accum?'Lệch':'Khớp';
   rows.push({code,x,y,status});
  }
  const bad=rows.filter(r=>r.status!=='Khớp').length;
  const sum=m=>[...m.values()].reduce((t,x)=>({cost:t.cost+x.cost,accum:t.accum+x.accum,net:t.net+x.net}),{cost:0n,accum:0n,net:0n});
  return {rows,bad,company,year,a:sum(a.map),b:sum(b.map),sources:[a.source,b.source]};
 }
 const sample={
  register:[['DV-MAU','2025','TS-DOC-LAP','TS-001','100','30','40','20','15','8'],['DV-MAU','2025','TS-DOC-LAP','TS-002','200','100','0','50','25','30']],
  ledger:[['DV-MAU','2025','SO-DOC-LAP','TS-001','120','37'],['DV-MAU','2025','SO-DOC-LAP','TS-002','150','95']]
 };
 return {compare,cols,sample};
})();
if(typeof module!=='undefined')module.exports=AssetYear;

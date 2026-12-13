'use strict';
const VatAudit=(()=>{
 const map=Object.freeze({'23':'24','23a':'24a','26':'','29':'','30':'31','32':'33','32a':''});
 const purch=new Set(['23','23a']);
 const supported=['22','23','24','23a','24a','25','26','27','28','29','30','31','32','32a','33','34','35','36'];
 function verify(x){
  if(!x?.complete||!Array.isArray(x.rows)||!x.rows.length||x.errors?.length||x.lineCount!==x.rows.length)throw Error('Kiểm độc lập: chưa có tập dữ liệu đã rà đầy đủ.');
  const draft=Object.fromEntries(supported.map(k=>[k,0n])), ids=new Set();
  for(const r of x.rows){
   if(!Object.hasOwn(map,r.code)||map[r.code]!==r.taxCode||!r.key||ids.has(r.key)||(!purch.has(r.code)&&r.dir!=='Bán')||(purch.has(r.code)&&r.dir!=='Mua'))throw Error('Kiểm độc lập: chiều, mã hoặc định danh hóa đơn không khớp.');
   ids.add(r.key);
   if(![r.net,r.vat,r.gross].every(v=>Number.isSafeInteger(v)&&v>=0))throw Error('Kiểm độc lập: trường tiền không hợp lệ.');
   const [n,v,g]=[r.net,r.vat,r.gross].map(BigInt);
   if(n+v!==g||!r.taxCode&&v!==0n)throw Error('Kiểm độc lập: tổng tiền hóa đơn không khớp.');
   draft[r.code]+=n;if(r.taxCode)draft[r.taxCode]+=v;
  }
  draft['23']+=draft['23a'];draft['24']+=draft['24a'];
  for(const k of ['22','25']){
   const v=x.summary[k];
   if(v!==null&&(!Number.isSafeInteger(v)||v<0))throw Error('Kiểm độc lập: đầu vào ['+k+'] không hợp lệ.');
   draft[k]=v===null?null:BigInt(v);
  }
  if(draft['25']!==null&&draft['25']>draft['24'])throw Error('Kiểm độc lập: [25] vượt [24].');
  draft['27']=['29','30','32','32a'].reduce((s,k)=>s+draft[k],0n);
  draft['28']=draft['31']+draft['33'];draft['34']=draft['26']+draft['27'];draft['35']=draft['28'];draft['36']=draft['25']===null?null:draft['35']-draft['25'];
  if(Object.keys(x.summary).length!==supported.length)throw Error('Kiểm độc lập: bộ chỉ tiêu thay đổi.');
  for(const k of supported)if(draft[k]===null?x.summary[k]!==null:(!Number.isSafeInteger(x.summary[k])||BigInt(x.summary[k])!==draft[k]))throw Error('Kiểm độc lập: lệch chỉ tiêu ['+k+'].');
  return {indicators:supported.length,checkedRows:x.rows.length};
 }
 return {verify};
})();
if(typeof module!=='undefined')module.exports=VatAudit;

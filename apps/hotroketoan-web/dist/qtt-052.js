'use strict';
const Qtt052=(()=>{
 const headers=['Họ và tên','Cư trú','Loại giấy tờ','Số giấy tờ','Thu nhập chịu thuế','Thuế TNCN đã khấu trừ'];
 const limit=999999999999999n;
 const str=v=>String(v??'').trim().normalize('NFC');
 const safeName=/^[\p{L}\p{M}]+(?:[ .'’-][\p{L}\p{M}]+)*$/u;
 function number(v,caption){
  if(!/^\d{1,15}$/.test(str(v)))throw Error(caption+' cần số nguyên VND đã xác nhận, không để trống.');
  return BigInt(str(v));
 }
 function review(values){
  if(!Array.isArray(values)||values.length<2||values.length>501||values[0].length!==headers.length||
     !headers.every((h,i)=>h===str(values[0][i])))throw Error('Dùng đúng Excel nguồn 05-2 với sáu tiêu đề (tối đa 500 dòng).');
  const people=[],seen=new Set(),sums={resident:{income:0n,withheld:0n},nonresident:{income:0n,withheld:0n}};
  for(const [i,row] of values.slice(1).entries()){
   if(!row.some(x=>str(x)))continue;
   try{
    const [n,r,t,d,p,w]=row;
    const name=str(n),doc=str(t),id=str(d),residence=['Cư trú','Không cư trú'].indexOf(str(r));
    if(name.length>100||!safeName.test(name))throw Error('Thiếu hoặc sai họ tên.');
    if(residence<0)throw Error('Ghi rõ Cư trú hoặc Không cư trú. Không tự suy từ loại giấy tờ.');
    const check={MST:/^(?:\d{10}|\d{12})$/,CCCD:/^\d{12}$/,'Hộ chiếu':/^[A-Z0-9]{4,24}$/i};
    if(!Object.hasOwn(check,doc)||typeof d!=='string'||!check[doc].test(id))throw Error('Giấy tờ không khớp loại hoặc chưa lưu dạng văn bản.');
    const key=id.toUpperCase();
    if(seen.has(key))throw Error('Trùng số giấy tờ trong 05-2; kiểm tra lại thay vì cộng trùng.');
    const income=number(p,'Thu nhập chịu thuế'),withheld=number(w,'Thuế đã khấu trừ');
    if(withheld>income)throw Error('Thuế đã khấu trừ vượt thu nhập chịu thuế.');
    const target=residence?sums.nonresident:sums.resident;
    target.income+=income;target.withheld+=withheld;
    if(target.income>limit||target.withheld>limit)throw Error('Tổng vượt độ chính xác của Excel.');
    people.push({name,doc,id,residence,income,withheld});seen.add(key);
   }catch(e){throw Error('Dòng '+(i+2)+': '+e.message);}
  }
  if(!people.length)throw Error('Không có cá nhân đã đối chiếu.');
  return {people,sums};
 }
 function bridge(report,ref=null){
  const {resident:r,nonresident:n}=report.sums;
  const summary={24:r.income,25:n.income,32:r.withheld,33:n.withheld};
  let shared=0;
  if(ref){
   summary[24]+=ref.sum.tnct;summary[32]+=ref.sum.withheld;
   const ids=new Set(ref.people.map(p=>p.mst||p.cccd));
   shared=report.people.filter(p=>ids.has(p.id)).length;
   summary[23]=summary[24]+summary[25];summary[31]=summary[32]+summary[33];
   if(Object.values(summary).some(v=>v>limit))throw Error('Tổng hai phụ lục vượt độ chính xác Excel.');
  }
  return {summary,shared,combined:Boolean(ref)};
 }
 const demo=()=>[headers,
  ['Người Thử An','Cư trú','CCCD','000000000021',7000000,700000],
  ['Người Thử Bình','Cư trú','MST','000000000022',5000000,500000],
  ['Người Thử Chung','Không cư trú','Hộ chiếu','P0000023',3000000,600000],
  ['Người Thử Dung','Không cư trú','Hộ chiếu','P0000024',4000000,800000],
  ['Người Thử Giang','Cư trú','CCCD','000000000025',1000000,0],
  ['Người Thử Lan','Không cư trú','Hộ chiếu','P0000026',1000000,200000]
 ];
 return {headers,review,bridge,demo};
})();
if(typeof module!=='undefined')module.exports=Qtt052;

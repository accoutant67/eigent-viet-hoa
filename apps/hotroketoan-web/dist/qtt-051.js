'use strict';
const Qtt051=(()=>{
 const headers=['Họ và tên','MST','CCCD','Thu nhập chịu thuế','Giảm trừ gia cảnh','Bảo hiểm được trừ','Thuế TNCN đã khấu trừ'];
 const limit=999999999999999n;
 const normalize=v=>String(v??'').trim().normalize('NFC');
 const safeName=/^[\p{L}\p{M}]+(?:[ .'’-][\p{L}\p{M}]+)*$/u;
 function review(values){
  if(!Array.isArray(values)||values.length<2||values.length>501||values[0].length!==headers.length||
     !headers.every((h,i)=>h===normalize(values[0][i])))throw Error('Dùng đúng Excel nguồn 05-1, một sheet với bảy tiêu đề và tối đa 500 dòng.');
  const numbers=(v,name)=>{
   if(!/^\d{1,15}$/.test(normalize(v)))throw Error(name+' chưa xác nhận số nguyên VND. Phân biệt 0 và ô trống.');
   return BigInt(normalize(v));
  };
  const seen=new Set(),people=[],sum={tnct:0n,withheld:0n,insurance:0n,family:0n};
  for(const [i,row] of values.slice(1).entries()){
   if(!row.some(x=>normalize(x)))continue;
   try{
    const [n,m,c]=row;
    const name=normalize(n),mst=normalize(m),cccd=normalize(c);
    if(!name||name.length>100||!safeName.test(name))throw Error('Họ và tên không đúng phạm vi hỗ trợ.');
    if(!((typeof m==='string'&&/^\d{10}$/.test(mst)&&!cccd)||(!mst&&typeof c==='string'&&/^\d{12}$/.test(cccd))))throw Error('Cần một MST 10 số hoặc CCCD 12 số ở dạng văn bản, giữ số 0 đầu.');
    const id=mst||cccd;
    if(seen.has(id))throw Error('Trùng mã định danh; cần đối chiếu, không tự gộp.');
    const entry={name,mst,cccd,tnct:numbers(row[3],'TNCT'),family:numbers(row[4],'Giảm trừ gia cảnh'),insurance:numbers(row[5],'Bảo hiểm'),withheld:numbers(row[6],'Thuế đã khấu trừ')};
    if(entry.withheld>entry.tnct)throw Error('Thuế đã khấu trừ vượt TNCT.');
    for(const k of Object.keys(sum)){sum[k]+=entry[k];if(sum[k]>limit)throw Error('Tổng vượt độ chính xác của Excel.');}
    seen.add(id);people.push(entry);
   }catch(e){throw Error('Dòng '+(i+2)+': '+e.message);}
  }
  if(!people.length)throw Error('Không có cá nhân đã đối chiếu.');
  return {people,sum};
 }
 const demo=()=>[headers,...Array.from({length:13},(_,i)=>['Người Giả '+String.fromCharCode(65+i),'',String(i+1).padStart(12,'0'),1000000+(i+1)*100000,100000,20000,10000*(i+1)])];
 return {headers,review,demo};
})();
if(typeof module!=='undefined')module.exports=Qtt051;

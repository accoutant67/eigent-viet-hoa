'use strict';
const MstHtkk=(()=>{
 const tidy=x=>String(x??'').trim();
 const norm=x=>tidy(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[.\s]+/g,' ');
 const region=x=>norm(x).replace(/^(?:tinh|thanh pho|tp) /,'').replace(/^hcm$|^tphcm$|^tp hcm$/,'ho chi minh');
 const commune=x=>norm(x).replace(/^(?:xa|phuong|thi tran|dac khu|x|p|tt) /,'');
 const district=x=>region(x).replace(/^(?:huyen|quan|thi xa|h|q|tx) /,'');
 const oldKey=(p,d,w)=>[region(p),district(d),commune(w)].join('|');
 function oldIndex(data){
  const index=new Map();
  if(!data?.[0]||!data?.[1])return index;
  const [dict,rows]=data;
  for(const [p,d,w,tp,tw] of rows){
   const key=oldKey(dict[p],dict[d],dict[w]),v=tp>=0&&tw>=0?{province:dict[tp],ward:dict[tw]}:null;
   if(index.has(key)){
    const prev=index.get(key);
    if(!prev||!v||prev.province!==v.province||prev.ward!==v.ward)index.set(key,null);
   }else index.set(key,v);
  }
  return index;
 }
 const defaultOld=typeof MstAdminMap==='undefined'?null:oldIndex(MstAdminMap);
 const START=42, TARGET='BK05_DK';
 const addresses=[17,18,19,22,23,24,25,26,27,28,31,32];
 const mapped=[1,2,4,5,6,7,8,12,...addresses,33];
 const at=(X,s,c,r)=>tidy(s?.[X.utils.encode_cell({c,r})]?.v);
 function catalog(X,s){
  if(!s||!/^ma xa/.test(norm(at(X,s,34,2)))||!/^gioi tinh/.test(norm(at(X,s,13,2))))throw Error('Thiếu danh mục địa bàn/giới tính đúng cấu trúc trong mẫu.');
  const provinces=new Map(), wards=new Map(), bareWards=new Map(), sexes=new Map();
  for(let r=3;r<15000;r++){
   const name=at(X,s,1,r),code=at(X,s,2,r), pair=at(X,s,33,r),wardCode=at(X,s,34,r);
   if(name&&code)provinces.set(region(name),{name,code});
   const [p,w,extra]=pair.split('###');
   if(p&&w&&!extra&&wardCode){const k=region(p)+'|'+norm(w);if(wards.has(k)&&wards.get(k).code!==wardCode)wards.set(k,null);else if(!wards.has(k))wards.set(k,{name:w,code:wardCode});
    const bare=region(p)+'|'+commune(w);
    if(bareWards.has(bare)&&bareWards.get(bare)?.code!==wardCode)bareWards.set(bare,null);
    else if(!bareWards.has(bare))bareWards.set(bare,{name:w,code:wardCode});}
   const sex=at(X,s,13,r),sexCode=at(X,s,14,r);
   if(sex&&sexCode)sexes.set(norm(sex),{name:sex,code:sexCode});
  }
  let nationality=null,country=null;
  for(let r=3;r<310;r++){
   const na=at(X,s,15,r), co=at(X,s,9,r);
   if(/^viet nam|^vietnam/.test(norm(na))&&at(X,s,16,r))nationality={name:na,code:at(X,s,16,r)};
   if(norm(co)==='viet nam'&&at(X,s,10,r))country={name:co,code:at(X,s,10,r)};
  }
  if(wards.size<100||provinces.size<20||!nationality||!country||!sexes.size)throw Error('Mẫu thiếu danh mục mã địa bàn, quốc tịch hoặc quốc gia.');
  return {provinces,wards,bareWards,sexes,nationality,country,old:defaultOld};
 }
 function address(value,dir){
  const parts=tidy(value).split(/[,;\n]+|\s+[-–]\s+/).map(tidy).filter(Boolean);
  if(norm(parts.at(-1))==='viet nam')parts.pop();
  if(parts.length<3)throw Error('Địa chỉ thiếu chi tiết, xã/phường hoặc tỉnh/thành.');
  let prov=dir.provinces.get(region(parts.at(-1)));
  const exact=(p,w)=>p&&dir.wards.get(region(p.name)+'|'+norm(w));
  let ward=null, stop=2;
  // Four or more segments may be a historic three-tier address. Resolve the exact old triple first.
  if(parts.length>=4&&dir.old){
   const key=oldKey(parts.at(-1),parts.at(-2),parts.at(-3));
   if(dir.old.has(key)){
    const next=dir.old.get(key);
    if(!next)throw Error('Xã cũ bị chia hoặc có nhiều đích. Cần xác nhận xã/phường mới.');
    prov=dir.provinces.get(region(next.province));
    ward=exact(prov,next.ward);
    if(!prov||!ward)throw Error('Xã/phường sau sắp xếp không khớp danh mục trong mẫu HTKK.');
    stop=3;
   }else if(/^(?:huyen|quan|thi xa|h|q|tx) /.test(norm(parts.at(-2))))throw Error('Chưa xác minh được xã/huyện/tỉnh cũ. Điền địa chỉ mới vào file công nhân.');
  }
  if(!ward)ward=exact(prov,parts.at(-2))||(prov&&dir.bareWards?.get(region(prov.name)+'|'+commune(parts.at(-2))));
  if(!prov||!ward)throw Error('Không khớp xã/phường và tỉnh/thành với danh mục HTKK.');
  const detail=parts.slice(0,-stop).join(', ');
  if(detail.length>60||parts.slice(0,-stop).some(x=>/^(?:huyen|quan|thi xa|thanh pho|tinh|xa|phuong|thi tran)\b/.test(norm(x))))
   throw Error('Chi tiết địa chỉ quá 60 ký tự hoặc còn địa bàn cũ; cần soát lại.');
  return {prov,ward,detail};
 }
 function dob(value){
  let s=tidy(value),y,m,d;
  if(/^\d{4}-\d\d-\d\d$/.test(s))[y,m,d]=s.split('-').map(Number);
  else if(/^\d{1,2}[/.\-]\d{1,2}[/.\-]\d{4}$/.test(s))[d,m,y]=s.split(/[/.\-]/).map(Number);
  else if(/^\d{4,5}$/.test(s)&&+s>=61&&+s<=73050){const dt=new Date(Date.UTC(1899,11,30)+Number(s)*86400000);y=dt.getUTCFullYear();m=dt.getUTCMonth()+1;d=dt.getUTCDate();}
  else throw Error('Không đọc được ngày sinh.');
  const dt=new Date(Date.UTC(y,m-1,d));
  if(y<1900||dt>new Date()||dt.getUTCFullYear()!==y||dt.getUTCMonth()+1!==m||dt.getUTCDate()!==d)throw Error('Ngày sinh không hợp lệ.');
  return [d,m,y].map(x=>String(x).padStart(2,'0')).join('/');
 }
 function rows(candidates,dir,assumeVN){
  const values=[],held=[];
  for(const p of candidates){
   try{
    if(!/^\d{12}$/.test(p.id)||!tidy(p.name)||p.name.length>100)throw Error('Họ tên/CCCD không đúng độ dài theo mẫu.');
    const sex=dir.sexes.get(norm(p.sex));if(!sex)throw Error('Giới tính không trùng danh mục HTKK.');
    if(p.nationality?!['vn','viet nam','vietnam'].includes(norm(p.nationality)):!assumeVN)throw Error('Chưa có căn cứ quốc tịch Việt Nam cho luồng CCCD.');
    const a=address(p.address,dir), v={1:values.length+1,2:p.name,4:dob(p.dob),5:sex.code,6:sex.name,7:dir.nationality.code,8:dir.nationality.name,12:p.id,
      17:a.detail,18:a.ward.code,19:a.ward.name,22:a.prov.code,23:a.prov.name,24:dir.country.code,25:dir.country.name,
      26:a.detail,27:a.ward.code,28:a.ward.name,31:a.prov.code,32:a.prov.name};
    if(/^\+?\d{8,15}$/.test(tidy(p.phone)))v[33]=tidy(p.phone);
    values.push(v);
   }catch(e){held.push({...p,why:e.message});}
  }
  return {values,held};
 }
 function records(b,start,end){
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength),out=[];
  for(let p=start;p+4<=end;){
   let t=d.getUint16(p,true),n=d.getUint16(p+2,true),next=p+4+n;
   if(next>end)throw Error('Cấu trúc bản ghi XLS không hợp lệ.');
   out.push({t,p,n,raw:b.subarray(p,next),data:new DataView(b.buffer,b.byteOffset+p+4,n)});
   p=next;if(t===10)return {out,end:next};
  }
  throw Error('Mẫu XLS thiếu điểm kết thúc sheet.');
 }
 function pack(t,b){
  const a=new Uint8Array(b.length+4),d=new DataView(a.buffer);
  d.setUint16(0,t,true);d.setUint16(2,b.length,true);a.set(b,4);return a;
 }
 function cell(r,c,xf,val){
  const label=typeof val==='string',b=new Uint8Array(label?9+val.length*2:val==null?6:14),d=new DataView(b.buffer);
  d.setUint16(0,r,true);d.setUint16(2,c,true);d.setUint16(4,xf,true);
  if(label){d.setUint16(6,val.length,true);b[8]=1;for(let i=0;i<val.length;i++)d.setUint16(9+i*2,val.charCodeAt(i),true);}
  else if(val!=null)d.setFloat64(6,val,true);
  return pack(label?0x204:val==null?0x201:0x203,b);
 }
 function concat(parts){
  const b=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){b.set(p,i);i+=p.length;}return b;
 }
 function rewrite(b,values){
  if(values.length>5000)throw Error('Mỗi lần chỉ hỗ trợ tối đa 5.000 người.');
  const g=records(b,0,b.length), ds=g.out.filter(r=>r.t===0x85);
  if(g.out[0]?.t!==0x809||g.out[0].data.getUint16(0,true)!==0x600||g.out.some(r=>r.t===0x2f)||ds.length!==3)throw Error('Chỉ hỗ trợ mẫu HTKK BIFF8 không mã hóa có đúng ba sheet.');
  const offsets=ds.map(r=>r.data.getUint32(0,true));
  if(offsets[0]!==g.end||offsets.some((v,i)=>v>=b.length||(i&&v<=offsets[i-1])))throw Error('Bố cục sheet XLS khác mẫu đã kiểm.');
  const sheet=records(b,offsets[0],offsets[1]), t=sheet.out, last=START+values.length;
  const index=t.findIndex(r=>r.t===0x1c2||r.t===0xec||r.t===0x23e), first=t.findIndex(r=>r.t===0x208);
  if(index<0||first<0||sheet.end!==offsets[1])throw Error('Không nhận diện được vùng dữ liệu của mẫu.');
  const one=new Set([0x201,0x203,0x204,0x205,0x27e,0xfd,0x6,0xd6]);
  const styles=new Map(), saved=[], rowHeaders=[];
  for(let i=first;i<index;i++){
   const o=t[i],d=o.data;
   if(o.t===0xd7)continue;
   if(o.t===0x208){rowHeaders.push(o);continue;}
   if(o.t===0x207)throw Error('Mẫu có giá trị công thức không hỗ trợ.');
   if(one.has(o.t)){
    const r=d.getUint16(0,true),c=d.getUint16(2,true),xf=d.getUint16(4,true);
    if(r>=START)styles.set(r*256+c,xf);
    if(r<START||!mapped.includes(c)||r>=last)saved.push(o.raw);
   }else if(o.t===0xbe||o.t===0xbd){
    const r=d.getUint16(0,true),c0=d.getUint16(2,true),cn=d.getUint16(o.n-2,true);
    if(r<START||r>=last){saved.push(o.raw);continue;}
    if(o.t!==0xbe)throw Error('Vùng kê khai có nhóm ô số không thuộc mẫu trống.');
    for(let c=c0;c<=cn;c++){const xf=d.getUint16(4+(c-c0)*2,true);styles.set(r*256+c,xf);if(!mapped.includes(c))saved.push(cell(r,c,xf,null));}
   }else throw Error('Có bản ghi không nhận diện trong vùng bảng kê.');
  }
  const style=(r,c)=>styles.get(r*256+c)??styles.get(START*256+c)??171;
  const dim=Uint8Array.from(t.find(r=>r.t===0x200).raw),dv=new DataView(dim.buffer);
  const originalEnd=dv.getUint32(8,true);dv.setUint32(8,Math.max(originalEnd,last),true);
  for(let r=originalEnd;r<last;r++){
   const row=Uint8Array.from(rowHeaders.at(-1).raw),view=new DataView(row.buffer);view.setUint16(4,r,true);rowHeaders.push({raw:row});
  }
  const inserted=values.flatMap((v,i)=>Object.entries(v).map(([c,val])=>cell(START+i,+c,style(START+i,+c),val)));
  const ordered=[...saved,...inserted].sort((a,b)=>{const va=new DataView(a.buffer,a.byteOffset,a.byteLength),vb=new DataView(b.buffer,b.byteOffset,b.byteLength);return va.getUint16(4,true)-vb.getUint16(4,true)||va.getUint16(6,true)-vb.getUint16(6,true);});
  const chunk=concat([...t.slice(0,first).filter(r=>r.t!==0x20b).map(r=>r.t===0x200?dim:r.raw),...rowHeaders.map(q=>q.raw),...ordered,...t.slice(index).map(r=>r.raw)]);
  const change=chunk.length-(offsets[1]-offsets[0]), head=b.slice(0,offsets[0]),h=new DataView(head.buffer),tail=b.slice(offsets[1]),tv=new DataView(tail.buffer);
  for(let i=1;i<offsets.length;i++){
   h.setUint32(ds[i].p+4,offsets[i]+change,true);
   for(const item of records(b,offsets[i],offsets[i+1]??b.length).out.filter(r=>r.t===0x20b)){
    for(let j=16;j+4<=item.n;j+=4){const v=item.data.getUint32(j,true);if(v)tv.setUint32(item.p-offsets[1]+4+j,v+change,true);}
   }
  }
  return concat([head,chunk,tail]);
 }
 function preflight(bytes){
  if(bytes.length<22||bytes.length>20*1024*1024)throw Error('Tệp Excel vượt giới hạn hoặc chưa đủ dữ liệu.');
  if(bytes[0]===0xd0&&bytes[1]===0xcf&&bytes[2]===0x11&&bytes[3]===0xe0)return;
  if(bytes[0]!==0x50||bytes[1]!==0x4b)throw Error('Nội dung tệp không phải Excel .xls hoặc .xlsx.');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let e=bytes.length-22;
  for(;e>=Math.max(0,bytes.length-65557);e--)if(d.getUint32(e,true)===0x06054b50&&e+22+d.getUint16(e+20,true)===bytes.length)break;
  if(e<Math.max(0,bytes.length-65557))throw Error('Gói Excel hỏng.');
  let at=d.getUint32(e+16,true),n=d.getUint16(e+10,true),total=0;
  if(n>2500||d.getUint32(e+12,true)!==e-at||d.getUint16(e+4,true)!==0)throw Error('Gói Excel vượt giới hạn hoặc không hợp lệ.');
  for(let i=0;i<n;i++){
   if(at+46>e||d.getUint32(at,true)!==0x02014b50||(d.getUint16(at+8,true)&1))throw Error('Gói Excel lỗi hoặc có mật khẩu.');
   const expanded=d.getUint32(at+24,true);total+=expanded;
   if(expanded>18*1024*1024||total>45*1024*1024)throw Error('Dung lượng Excel sau giải nén vượt giới hạn.');
   const end=at+46+d.getUint16(at+28,true)+d.getUint16(at+30,true)+d.getUint16(at+32,true);
   const local=d.getUint32(at+42,true);if(end>e||local+30>e||d.getUint32(local,true)!==0x04034b50||(d.getUint16(local+6,true)&1)||
    local+30+d.getUint16(local+26,true)+d.getUint16(local+28,true)+d.getUint32(at+20,true)>e)
    throw Error('Có thành phần Excel không hợp lệ.');
   at=end;
  }
  if(at!==e)throw Error('Gói Excel không khớp danh mục.');
 }
 function tables(X,bytes){
  preflight(bytes);
  const wb=X.read(bytes,{type:'array',cellHTML:false,cellDates:true,cellNF:true,sheetRows:50001});
  if(!wb.SheetNames.length||wb.SheetNames.length>100)throw Error('Workbook không có sheet hoặc quá nhiều sheet.');
  let count=0;
  return wb.SheetNames.map(name=>{
   const sheet=wb.Sheets[name],rows=[];
   if(sheet['!fullref'])throw Error('Workbook vượt giới hạn 50.000 dòng.');
   for(const key of Object.keys(sheet)){
    if(key[0]==='!')continue;
    const a=X.utils.decode_cell(key),q=sheet[key];if(a.r>=50000||a.c>=1024||++count>400000)throw Error('Workbook vượt giới hạn kích thước.');
    const row=rows[a.r]??(rows[a.r]=[]);
    row[a.c]=q.t==='d'&&q.v instanceof Date?q.v.toISOString().slice(0,10):
     q.t==='n'&&/^0{8,15}$/.test(q.z||'')&&/^\d+$/.test(q.w||'')?q.w:q.t==='e'?'[Lỗi Excel]':q.v??'';
   }
   return {name,rows:Array.from(rows,r=>Array.from(r??[],x=>x??''))};
  });
 }
 function fill(X,bytes,candidates,assumeVN){
  preflight(bytes);
  if(bytes[0]!==0xd0||bytes[1]!==0xcf||bytes[2]!==0x11||bytes[3]!==0xe0)throw Error('Cần mẫu 05ĐK-TH .xls gốc xuất từ HTKK, không dùng CSV hoặc .xlsx đổi đuôi.');
  const wb=X.read(bytes,{type:'array',cellHTML:false,cellText:false});
  if(wb.SheetNames.join('|')!=='BK05_DK|Data|HDSD')throw Error('Mẫu chưa khớp tên ba sheet của 05ĐK-TH đã kiểm.');
  const s=wb.Sheets[TARGET];
  if(norm(at(X,s,2,39))!=='ho va ten nguoi nop thue'||norm(at(X,s,12,40))!=='so dinh danh ca nhan'||
     norm(at(X,s,18,40))!=='ma xa/phuong/dac khu'||norm(at(X,s,27,40))!=='ma xa/phuong/dac khu')
   throw Error('Tiêu đề hoặc vị trí cột mẫu khác bản đã đối chiếu; không tự điền lệch cột.');
  for(const key of Object.keys(s)){
   if(key[0]==='!')continue;
   const rc=X.utils.decode_cell(key), c=s[key];if(rc.r>=START&&rc.c>1&&tidy(c.v))throw Error('Mẫu đang có dữ liệu ở vùng kê khai. Hãy chọn mẫu trống.');
  }
  const result=rows(candidates,catalog(X,wb.Sheets.Data),assumeVN);
  if(!result.values.length)return {...result,bytes:null};
  const container=X.CFB.read(bytes,{type:'array'}),entry=X.CFB.find(container,'/Workbook');
  if(!entry?.content)throw Error('Không tìm thấy luồng Workbook gốc.');
  const patched=rewrite(Uint8Array.from(entry.content),result.values);entry.content=patched;entry.size=patched.length;
  const output=new Uint8Array(X.CFB.write(container,{type:'array'}));
  const reopened=X.read(output,{type:'array',cellHTML:false,cellText:false}),check=reopened.Sheets[TARGET];
  for(const [i,v] of result.values.entries())for(const [col,val] of Object.entries(v)){
   if(at(X,check,+col,START+i)!==String(val))throw Error('Kiểm mở lại không khớp một ô đã ghi. Chưa xuất tệp.');
  }
  if(reopened.SheetNames.join('|')!==wb.SheetNames.join('|'))throw Error('Kiểm lại danh sách sheet thất bại.');
  return {...result,bytes:output};
 }
 return {address,dob,rows,catalog,fill,rewrite,tables,oldIndex};
})();
if(typeof module!=='undefined')module.exports=MstHtkk;

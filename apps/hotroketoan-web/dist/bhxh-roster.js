'use strict';
const BhxhRoster=(()=>{
 const text=v=>String(v??'').trim();
 const key=v=>text(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
 const map={
  name:['ho va ten','ho ten','ho ten nguoi lao dong','ho va ten nguoi lao dong'],
  id:['so cccd','cccd','so dinh danh ca nhan','so cmnd cccd','cmnd cccd','so cmnd','cmnd'],
  bhxh:['so so bhxh','so bhxh','ma so bhxh','ma bhxh','so so bao hiem xa hoi','ma so bao hiem xa hoi'],
  dob:['ngay sinh','ngay thang nam sinh','ngay thang sinh'],
  sex:['gioi tinh'], company:['cong ty','don vi cong tac','noi lam viec'],
  position:['chuc vu','chuc danh'], phone:['so dien thoai','dien thoai lien he'],
  address:['dia chi lien he','dia chi nhan ho so'], permanent:['dia chi thuong tru'],
  code:['ma so','ma nhan vien','ma lao dong'],
  salary:['luong dong bao','luong dong bhxh','muc luong dong bhxh','tien luong dong bhxh'],
 };
 function date(v){
  const t=text(v), a=t.match(/^(\d{4})-(\d{2})-(\d{2})$/),b=t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if(!a&&!b)return '';
  const [y,m,d]=a?a.slice(1):[b[3],b[2].padStart(2,'0'),b[1].padStart(2,'0')],iso=y+'-'+m+'-'+d;
  const dt=new Date(iso+'T00:00:00Z');return !isNaN(+dt)&&dt.toISOString().slice(0,10)===iso?d+'/'+m+'/'+y:'';
 }
 function load(sheets){
  if(!Array.isArray(sheets)||!sheets.length)throw Error('Không thấy bảng danh sách công nhân.');
  const master=sheets.filter(sh=>/^(tong hop|danh sach tong)( |$)/.test(key(sh.name)));
  if(master.length>1)throw Error('Có nhiều sheet tổng hợp. Giữ đúng một sheet tổng cho danh sách.');
  const considered=master.length?master:sheets;
  const entries=new Map(), conflicts=new Set(), optionalConflict=new Map(), refs=[];
  let ignored=0,dup=0;
  for(const sh of considered){
   let indices={};const h=sh.rows.slice(0,40).findIndex(row=>{
    const cols=row.map(key);
    const tmp=Object.fromEntries(Object.entries(map).map(([k,a])=>[k,cols.flatMap((v,i)=>a.includes(v)?[i]:[])]));
    if(!tmp.name.length||!tmp.id.length)return false;
    if(Object.values(tmp).some(x=>x.length>1))throw Error('Có tiêu đề chứa cột định danh/thông tin trùng tên.');
    indices=Object.fromEntries(Object.entries(tmp).map(([k,x])=>[k,x[0]??-1]));return true;
   });
   if(h<0)continue;
   refs.push(sh.name);
   for(const [i,row] of sh.rows.slice(h+1).entries()){
    const v=k=>text(row[indices[k]]);
    const name=v('name'),id=v('id');
    if(!name&&!id)continue;
    if(/^(tong|cong|tong cong|ghi chu)$/.test(key(name))&&!/^\d{9}(?:\d{3})?$/.test(id))continue;
    if(!name||/\d/.test(name)||!/^\d{9}(?:\d{3})?$/.test(id)){ignored++;continue;}
    const bhxh=v('bhxh'),sex=key(v('sex')),fee=v('salary');
    const details={
     name,id,bhxh:/^\d{10}$/.test(bhxh)?bhxh:'',dob:date(v('dob')),
     sex:sex==='nam'?'Nam':sex==='nu'?'Nữ':'',
     company:v('company'),position:v('position'),phone:/^\d{9,12}$/.test(v('phone'))?v('phone'):'',
     address:v('address'),permanent:v('permanent'),code:v('code'),
     salary:/^[1-9]\d{0,11}$/.test(fee)?fee:''
    };
    const vals=entries.get(id);
    if(vals){
     dup++;
     const differs=k=>details[k]&&vals[k]&&key(details[k])!==key(vals[k]);
     // A conflict in identity blocks the row. Different job/site/address values do not erase a verified identity.
     if(['name','dob','bhxh','sex'].some(differs)){conflicts.add(id);continue;}
     const blocked=optionalConflict.get(id)??new Set();
     for(const k of Object.keys(details)){
      if(differs(k)){blocked.add(k);vals[k]='';}
      else if(!vals[k]&&!blocked.has(k))vals[k]=details[k];
     }
     if(blocked.size)optionalConflict.set(id,blocked);
    }else entries.set(id,{...details,ref:sh.name+' dòng '+(h+2+i)});
   }
  }
  if(!refs.length)throw Error('Không thấy tiêu đề Họ và tên và Số CCCD trong danh sách.');
  return {rows:[...entries.entries()].filter(([k])=>!conflicts.has(k)).map(([,r])=>r),ignored,dup,conflicts:conflicts.size,optionalConflict:[...optionalConflict.keys()].filter(x=>!conflicts.has(x)).length,refs};
 }
 function fields(r,procedure){
  if(!r)return {};
  if(procedure.startsWith('630')){
   // In some maternity claims the ID column belongs to the spouse or surrogate.
   // Require the user to confirm purpose; don't place the worker's ID in the wrong column.
   return {HoTen:r.name,SoBHXH:r.bhxh,MaNhanVien:r.code};
  }
  // Salary (including change-effective salary), gender code, district codes and home address are not inferred.
  return {HoTen:r.name,MasoBHXH:r.bhxh,CMND:r.id,NgaySinh:r.dob,
   ...(r.company&&procedure==='600'?{NoiLamViec:r.company}:{}),
   ...(r.position&&procedure==='600'?{ChucVu:r.position}:{}),
   ...(r.address?{Diachi_NN:r.address}:{}),...(r.phone?{Dienthoai_LH:r.phone}:{})};
 }
 return {load,fields};
})();
if(typeof module!=='undefined')module.exports=BhxhRoster;

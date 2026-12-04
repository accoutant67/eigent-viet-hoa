'use strict';
/* Keep direct entry in memory. Nothing about workers is written to browser storage. */
const BhxhForm=(()=>{
 const n=(t,label,cls)=>{const e=document.createElement(t);if(label)e.textContent=label;if(cls)e.className=cls;return e;};
 const quick={
 '600':['HoTen','MasoBHXH','CMND','NgaySinh','TenLoaiKhaiBao','TenPhuongAn','TuThang','DenThang','TienLuong','Ghichu'],
 '607':['HoTen','MasoBHXH','CMND','NgaySinh','Noidung_Thaydoi'],
 '608':['HoTen','MasoBHXH','CMND','NgaySinh','Noidung_Thaydoi','HosoKemtheo'],
 '630a':['HoTen','SoBHXH','SoCMND','LoaiDeNghi','MaNhomHuong','TuNgay','DenNgay','TongSoNgay','SoSeriCT','Ghichu'],
 '630b':['HoTen','SoBHXH','SoCMND','LoaiDeNghi','MaNhomHuong','TuNgay','DenNgay','TongSoNgay','NgaySinhCon','SoCon','Ghichu']
 };
 const basicReq={
 '600':['HoTen','TenLoaiKhaiBao','TenPhuongAn','TuThang'],
 '607':['HoTen','MasoBHXH','Noidung_Thaydoi'],
 '608':['HoTen','MasoBHXH','Noidung_Thaydoi','HosoKemtheo'],
 '630a':['HoTen','SoBHXH','LoaiDeNghi','MaNhomHuong'],
 '630b':['HoTen','SoBHXH','LoaiDeNghi','MaNhomHuong']
 };
 const caption={
  HoTen:'Họ và tên',MasoBHXH:'Mã số BHXH',SoBHXH:'Mã số BHXH',CMND:'CCCD / CMND',SoCMND:'Số giấy tờ theo hướng dẫn của mẫu',NgaySinh:'Ngày sinh',TenLoaiKhaiBao:'Loại khai báo',TenPhuongAn:'Phương án VNPT',TuThang:'Từ tháng',DenThang:'Đến tháng',TienLuong:'Tiền lương đóng (VND)',Ghichu:'Ghi chú',
  Noidung_Thaydoi:'Nội dung đề nghị',HosoKemtheo:'Hồ sơ làm căn cứ',LoaiDeNghi:'Loại đề nghị',MaNhomHuong:'Nhóm hưởng',TuNgay:'Từ ngày',DenNgay:'Đến ngày',TongSoNgay:'Số ngày đề nghị',NgaySinhCon:'Ngày sinh con',SoCon:'Số con sinh',SoSeriCT:'Số serial chứng từ'
 };
 const common=[
  ['Tăng lao động','TM - Tăng mới'],['Tăng lao động','ON - Đi làm lại'],['Giảm lao động','GH - Giảm hẳn'],['Giảm lao động','TS - Thai sản'],['Tăng mức lương','DC - Điều chỉnh lương'],['Giảm mức lương','DC - Điều chỉnh lương']
 ];
 const selects={
  TenLoaiKhaiBao:[...new Set(common.map(x=>x[0])).values()].concat('Khác').map(x=>[x,x]),
  LoaiDeNghi:[['1','1 · Phát sinh mới'],['2','2 · Điều chỉnh']],
  '630a':[['O1','O1 · Bản thân ốm'],['O2','O2 · Con ốm'],['O3','O3 · Ốm dài ngày']],
  '630b':[['T1','T1 · Khám thai'],['T2','T2 · Sẩy thai, nạo thai, thai chết lưu'],['T3','T3 · Biện pháp kế hoạch hóa'],['T4','T4 · Sinh con'],['T6','T6 · Con chết sau sinh'],['T7','T7 · Mẹ chết sau sinh'],['T8','T8 · Nhận nuôi con'],['T10','T10 · Mang thai hộ'],['T11','T11 · Nhờ mang thai hộ'],['T12','T12 · Nam nghỉ việc khi vợ sinh'],['T13','T13 · Nam hưởng trợ cấp một lần'],['T19','T19 · Thai sản lần 2 (nữ)'],['T20','T20 · Thai sản lần 2 (nam)']]
 };
 function control(f,code,id){
  const label=n('label',caption[f.key]||f.label||f.key);
  const L=f.key==='MaNhomHuong'?selects[code]:selects[f.key];
  const el=n(L?'select':(['Noidung_Thaydoi','Ghichu','HosoKemtheo'].includes(f.key)?'textarea':'input'));
  el.id=id;label.htmlFor=id;
  if(L){
   const zero=n('option','Chọn…');zero.value='';el.appendChild(zero);
   for(const [v,text] of L){const option=n('option',text);option.value=v;el.appendChild(option);}
  }else{
   el.maxLength=2000;el.autocomplete='off';
   if(['MasoBHXH','SoBHXH','CMND','SoCMND','TienLuong','SoCon'].includes(f.key))el.inputMode='numeric';
   if(['NgaySinh','TuNgay','DenNgay','NgaySinhCon'].includes(f.key))el.placeholder='DD/MM/YYYY';
   if(['TuThang','DenThang'].includes(f.key))el.placeholder='MM/YYYY';
   if(f.key==='TenPhuongAn')el.placeholder='Ví dụ: TM - Tăng mới';
  }
  if((basicReq[code]||[]).includes(f.key))el.setAttribute('aria-required','true');
  label.appendChild(el);return {label,el};
 }
 function mount(host,model,saved){
  host.replaceChildren();
  const primary=model.targets[0], workers=n('div'), add=n('button','+ Thêm người lao động','action alt');
  add.type='button';
  const groupRows=new Map();let serial=0,addPrimary=null;
  for(const [j,sh] of model.targets.entries()){
   const entries=[];
   let slot,addButton;
   if(j===0){slot=workers;addButton=add;}
   else{
    const d=n('details',null,'bhxh-optional'), title=n('summary','Bổ sung '+sh.name+' nếu hồ sơ yêu cầu');
    slot=n('div');addButton=n('button','+ Thêm dòng '+sh.name,'action alt');addButton.type='button';
    d.append(title,slot,addButton);groupRows.set(sh.name,entries);host.append(d);
   }
   groupRows.set(sh.name,entries);
   function entry(previous){
    if(entries.length>=100)return;
    const has=Number.isInteger(previous?.id)&&previous.id>=1&&previous.id<=200000;
    const ix=has?previous.id:serial+1;serial=Math.max(serial,ix);
    const card=n('fieldset',null,'bhxh-person'),legend=n('legend'),basic=n('div',null,'vat-fields'),extra=n('details',null,'bhxh-optional'),advanced=n('div',null,'vat-fields');
    const controls=new Map(), ks=j===0?quick[model.code]:sh.fields.map(x=>x.key).slice(0,4);
    extra.append(n('summary','Thông tin khác theo mẫu VNPT'),advanced);
    const shared=j===0?[]:[{key:'STT',label:'ID của người lao động (xem ở phần trên)'}];
    const known=new Map(sh.fields.map(x=>[x.key,x]));
    const list=[...new Set([...ks,...sh.fields.map(x=>x.key)])];
    for(const f of [...shared,...list.filter(k=>k!=='STT'&&!(j===0&&k==='LoaiCheDo')).map(k=>known.get(k)).filter(Boolean)]){
     const q=control(f,model.code,'bhxh-data-'+ix+'-'+f.key.replace(/[^A-Za-z0-9_]/g,'_'));controls.set(f.key,q.el);
     if(typeof previous?.values?.[f.key]==='string')q.el.value=previous.values[f.key];
     (ks.includes(f.key)||f.key==='STT'?basic:advanced).appendChild(q.label);
    }
    const rm=n('button','Xóa dòng','action alt');rm.type='button';
    card.append(legend,basic,extra,rm);slot.appendChild(card);
    const data={id:ix,legend,card,rm,controls};entries.push(data);
    rm.addEventListener('click',()=>{if(j===0&&entries.length===1)return;entries.splice(entries.indexOf(data),1);card.remove();refresh();});
    if(j===0&&model.code==='600'){
     const typ=controls.get('TenLoaiKhaiBao'),pa=controls.get('TenPhuongAn');
     const list=n('datalist');list.id='bhxh-pa-'+ix;pa.setAttribute('list',list.id);card.appendChild(list);
     typ.addEventListener('change',()=>{list.replaceChildren(...common.filter(x=>x[0]===typ.value).map(x=>{const e=n('option');e.value=x[1];return e;}));});
    }
    refresh();
   }
   function refresh(){
    entries.forEach((r,k)=>{r.legend.textContent=j===0?'Người lao động '+(k+1)+' · ID '+r.id:sh.name+' · dòng '+(k+1);r.rm.disabled=j===0&&entries.length===1;});
    addButton.disabled=entries.length>=100;
   }
   if(j===0)addPrimary=values=>{
    const empty=entries.find(r=>[...r.controls.values()].every(x=>!x.value));
    if(empty){
     for(const [k,v] of Object.entries(values))if(v&&empty.controls.has(k))empty.controls.get(k).value=v;
     return empty.id;
    }
    if(entries.length>=100)throw Error('Mỗi hồ sơ nhập tối đa 100 người.');
    entry({values});return entries.at(-1).id;
   };
   addButton.addEventListener('click',()=>entry());
   if(j===0)host.prepend(workers,add);
   const prior=Array.isArray(saved?.[sh.name])?saved[sh.name].slice(0,100):[];
   for(const p of prior)entry(p);
   if(j===0&&!prior.length)entry();
  }
  return {addValues(values){return addPrimary(values);},snapshot(){
   const result=Object.fromEntries([...groupRows].map(([key,list])=>[key,list.map(r=>({
    id:r.id,values:Object.fromEntries([...r.controls].map(([k,e])=>[k,e.value]).filter(([,v])=>v!==''))
   })).filter(r=>Object.keys(r.values).length)]));
   return Object.values(result).some(list=>list.length)?result:null;
  },data(){
   const out=Object.create(null);
   for(const [name,list] of groupRows){
    out[name]=list.map(r=>{
     const vals=Object.fromEntries([...r.controls].map(([key,el])=>[key,el.value.trim()]));
     if(name===primary.name){
      vals.STT=String(r.id);
      if(model.code.startsWith('630'))vals.LoaiCheDo=model.code==='630a'?'1':'2';
     }
     return vals;
    });
   }
   return Bhxh.formRows(model,out);
  }};
 }
 return {mount};
})();

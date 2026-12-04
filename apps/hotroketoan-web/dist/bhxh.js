'use strict';
/* Fill a current blank VNPT workbook locally; preserve layout, lookup lists, and formula expressions. */
const Bhxh=(()=>{
 const s=v=>String(v??'').trim(), N='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const hash600='0078b86890340875253dde4c21c2a04850a135f18bed87655512463e863f4c62';
 const hashTK1='7484def059a007c7ff3e446eb233354e11574d80454a4cc41845be22905b4b74';
 const hash630='dffd8314536ed90d53016fa2cf84a8aef5da3a33e6b068f1b8544ad9f454892d';
 const profiles={'600':hash600,'607':hashTK1,'608':hashTK1,'630a':hash630,'630b':hash630};
 const nums=new Set(['STT','TienLuong','PhuCapLuong','PhuCapBosung','TyleDong','TinhLai','DaCoSo','NguoiThamGia','TongSoNgay','NuaNgayNghi','SoCon']);
 const allowed600={
  'Tăng lao động':new Set(['ON','TC','TD','TM','TH','TV','DV','TL']),
  'Tăng mức lương':new Set(['AD','AT','DC','DN','TN','TT','TL','DL','TV','DV']),
  'Giảm lao động':new Set(['GC','GD','GH','KL','OF','TS','DV','GV']),
  'Giảm mức lương':new Set(['AT','DC','DN','GN','SB','TU','GL','DL','DV','GV']),
  'Khác':new Set(['CD','AD','SB','TH','DL','GN','TV','DV','GV','TT'])
 };
 const elem=(p,n)=>[...p.children].find(c=>c.localName===n);
 const letters=i=>i<26?String.fromCharCode(65+i):letters(Math.floor(i/26)-1)+letters(i%26);
 const col=a=>a.replace(/[0-9]+$/,'');
 const pos=x=>[...x].reduce((r,c)=>r*26+c.charCodeAt(0)-64,0)-1;
 const alphabet=/^[A-Z]{1,3}[1-9][0-9]{0,5}$/;
 const parseDate=v=>{const m=v.match(/^(\d{2})\/(\d{2})\/(20\d{2}|19\d{2})$/);if(!m)return '';const q=m[3]+'-'+m[2]+'-'+m[1];const time=new Date(q+'T00:00:00Z');return !isNaN(+time)&&time.toISOString().slice(0,10)===q?q:'';};
 function validate(st,code,isPrimary){
  const get=k=>s(st[k]);const msg=[];
  if(!/^[1-9]\d{0,5}$/.test(get('STT')))msg.push('STT/ID phải là số nguyên dương');
  if(!get('HoTen')||get('HoTen').length>120||/\d/.test(get('HoTen')))msg.push('Thiếu hoặc sai họ tên');
  for(const k of ['MasoBHXH','SoBHXH'])if(get(k)&&!/^\d{10}$/.test(get(k)))msg.push(k+' phải đủ 10 chữ số (định dạng văn bản)');
  for(const k of ['CMND','SoCMND','SoCCCD_CH'])if(get(k)&&!/^\d{9}(?:\d{3})?$/.test(get(k)))msg.push(k+' phải đủ 9 hoặc 12 chữ số');
  if(!isPrimary)return msg;
  if(code==='600'){
   if(!Object.hasOwn(allowed600,get('TenLoaiKhaiBao')))msg.push('Chọn đúng tên loại khai báo của VNPT');
   if(!/^[A-Z]{2} - .+/.test(get('TenPhuongAn'))||!Object.hasOwn(allowed600,get('TenLoaiKhaiBao'))||!allowed600[get('TenLoaiKhaiBao')].has(get('TenPhuongAn').slice(0,2)))msg.push('Phương án không khớp loại khai báo trong danh mục VNPT');
   if(!/^(0[1-9]|1[0-2])\/20\d{2}$/.test(get('TuThang')))msg.push('Từ tháng phải là MM/YYYY');
   if(get('DenThang')&&!/^(0[1-9]|1[0-2])\/20\d{2}$/.test(get('DenThang')))msg.push('Đến tháng phải là MM/YYYY');
   if(get('DenThang')&&get('TuThang').slice(3)+get('TuThang').slice(0,2)>get('DenThang').slice(3)+get('DenThang').slice(0,2))msg.push('Đến tháng trước từ tháng');
   if(!get('MasoBHXH')&&get('TenLoaiKhaiBao')!=='Tăng lao động')msg.push('Thiếu mã số BHXH');
   if(!get('MasoBHXH')&&(!get('CMND')||!parseDate(get('NgaySinh'))))msg.push('Tăng mới chưa có mã: cần giấy tờ và ngày sinh đầy đủ');
   else if(get('NgaySinh')&&!parseDate(get('NgaySinh')))msg.push('Ngày sinh không hợp lệ (DD/MM/YYYY)');
   if(/^(Tăng|Giảm) mức lương$/.test(get('TenLoaiKhaiBao'))&&!/^[1-9]\d{0,11}$/.test(get('TienLuong')))msg.push('Thiếu tiền lương đóng đã xác minh');
  }else if(code==='607'||code==='608'){
   if(!get('MasoBHXH'))msg.push('Thiếu mã số BHXH');
   if(!get('Noidung_Thaydoi'))msg.push('Nêu yêu cầu cấp lại hoặc thông tin thay đổi');
   if(code==='608'&&!get('HosoKemtheo'))msg.push('Điền hồ sơ làm căn cứ thay đổi');
  }else{
   if(!get('SoBHXH'))msg.push('Thiếu mã số BHXH');
   if(!get('SoCMND'))msg.push('Thiếu số giấy tờ theo mẫu VNPT của trường hợp này');
   if(!['1','2'].includes(get('LoaiDeNghi')))msg.push('Loại đề nghị phải là 1 hoặc 2');
   if(get('LoaiDeNghi')==='2'&&(!get('DotDaGiaiQuyet')||!parseDate(get('TuNgayDuyetTruoc'))||!get('LyDoDieuChinh')))msg.push('Điều chỉnh cần đợt, ngày đã giải quyết và lý do');
   if(code==='630a'&&(get('LoaiCheDo')!=='1'||!['O1','O2','O3'].includes(get('MaNhomHuong'))))msg.push('630a cần chọn mã chế độ 1 và nhóm ốm đau');
   if(code==='630b'&&(get('LoaiCheDo')!=='2'||!['T1','T2','T3','T4','T6','T7','T8','T10','T11','T12','T13','T19','T20'].includes(get('MaNhomHuong'))))msg.push('630b cần chọn mã chế độ 2 và nhóm thai sản');
   if(['O1','O2','O3','T1','T4','T12'].includes(get('MaNhomHuong'))){
    const a=parseDate(get('TuNgay')),b=parseDate(get('DenNgay'));
    if(!a||!b||a>b)msg.push('Kiểm tra từ ngày, đến ngày (DD/MM/YYYY)');
    if(!/^\d+(?:\.5)?$/.test(get('TongSoNgay'))||Number(get('TongSoNgay'))<=0)msg.push('Điền số ngày theo đúng ô của mẫu đang dùng; không tự quy đổi thai sản từ tháng');
    if(code==='630a'&&a&&b&&Number(get('TongSoNgay'))>(Date.parse(b)-Date.parse(a))/86400000+1)msg.push('Số ngày nghỉ vượt khoảng thời gian nhập');
   }
   if(get('MaNhomHuong')==='T4'&&!parseDate(get('NgaySinhCon')))msg.push('Sinh con: thiếu ngày sinh con hợp lệ');
   if(get('HinhThucNhan')==='ATM'&&(!get('SoTaiKhoan')||!get('TenChuTaiKhoan')))msg.push('Chi qua ATM cần thông tin tài khoản');
  }
  return msg;
 }
 async function open(file,code){
  if(!Object.hasOwn(profiles,code)||!file||!(/\.xlsx$/i.test(file.name))||file.size<1||file.size>12*1024*1024)throw Error('Chọn thủ tục và tệp mẫu VNPT .xlsx tối đa 12 MB.');
  const read=await VatInput.zipReader(file);
  if(read.entries.some(p=>/externalLinks|vbaProject|activeX|embeddings|customUI|connections\.xml|_xmlsignatures/i.test(p)))throw Error('Không nhận mẫu có kết nối ngoài, macro, nội dung nhúng hoặc chữ ký.');
  const [wb,rels,strings]=await Promise.all([read('xl/workbook.xml'),read('xl/_rels/workbook.xml.rels'),read('xl/sharedStrings.xml',true)]);
  const X=VatInput.xmlDoc, els=VatInput.els;
  const ss=strings?els(X(strings),'si').map(e=>els(e,'t').map(n=>n.textContent).join('')):[];
  function value(e){
   if(!e)return '';
   const v=elem(e,'v')?.textContent??'';
   if(e.getAttribute('t')==='s'&&v)return s(ss[Number(v)]);
   if(e.getAttribute('t')==='inlineStr')return s(els(e,'t').map(t=>t.textContent).join(''));
   return s(v);
  }
  const known=new Map(els(X(rels),'Relationship').map(r=>[r.getAttribute('Id'),r]));
  const ws=els(X(wb),'sheet');
  const rawNames=ws.map(sh=>sh.getAttribute('name'));
  const benefit=code.startsWith('630');
  const primary=benefit?'Dữ liệu':'Dữ Liệu', accepted=[primary,...(benefit?[]:['Phụ lục','Bảng kê'])];
  if(accepted.some(x=>rawNames.filter(n=>n===x).length!==1))throw Error('Không khớp tên sheet của thủ tục đã chọn.');
  const patched={};
  async function openSheet(name){
   const sh=ws.find(e=>e.getAttribute('name')===name);
   const r=known.get(sh?.getAttribute('r:id'));
   const raw=r?.getAttribute('Target');
   const path=raw?.startsWith('/')?raw.slice(1):'xl/'+raw;
   if(r?.getAttribute('TargetMode')==='External'||!/^xl\/worksheets\/sheet\d+\.xml$/.test(path))throw Error('Đường dẫn sheet mẫu không hợp lệ.');
   const xml=X(await read(path));patched[path]=xml;
   const data=els(xml,'sheetData')[0], rows=new Map(), byrow=new Map();
   if(!data)throw Error('Không có vùng dữ liệu mẫu.');
   for(const row of data.children){
    const n=Number(row.getAttribute('r')), cells=new Map();
    if(!Number.isInteger(n)||n<1||n>50000||rows.has(n))throw Error('Các dòng của mẫu không hợp lệ.');
    rows.set(n,row);byrow.set(n,cells);
    for(const c of row.children){
     const a=c.getAttribute('r');if(!alphabet.test(a)||Number(a.replace(/^[A-Z]+/,''))!==n||cells.has(col(a)))throw Error('Địa chỉ cột trong mẫu không hợp lệ.');
     cells.set(col(a),c);
    }
   }
   return {name,path,xml,data,rows,byrow};
  }
  let v='';
  if(rawNames.includes('Phiên bản')){
   const t=await openSheet('Phiên bản');v=value(t.byrow.get(1)?.get('A'));delete patched[t.path];
  }
  const targets=await Promise.all(accepted.map(openSheet));
  for(const sh of targets){
   const columns=[];
   for(const [a,c] of sh.byrow.get(3)??[])columns[pos(a)]=value(c);
   while(columns.length&&!columns.at(-1))columns.pop();
   sh.signature=Array.from(columns,k=>k??'');
   const freq=new Map();
   for(const k of columns)if(k)freq.set(k,(freq.get(k)||0)+1);
   const protectedCols=new Set();
   for(const [i,row] of sh.byrow)if(i>=4)for(const [a,c] of row)if(elem(c,'f'))protectedCols.add(a);
   sh.fields=sh.signature.flatMap((k,i)=>{
    const a=letters(i);if(!k||protectedCols.has(a))return [];
    return [{key:freq.get(k)>1?k+'@'+a:k,original:k,col:a,label:value(sh.byrow.get(2)?.get(a))||value(sh.byrow.get(1)?.get(a))}];
   });
  }
  if(!crypto?.subtle)throw Error('Cần HTTPS để kiểm tra đúng phiên bản mẫu.');
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([v,targets.map(x=>x.signature)])))),b=>b.toString(16).padStart(2,'0')).join('');
  if(fingerprint!==profiles[code])throw Error('Mẫu có phiên bản hoặc cột mới chưa đối chiếu; không điền nhầm vị trí.');
  for(const sh of targets)for(const [n,row] of sh.byrow)if(n>=4)for(const [a,c] of row){
   if(!elem(c,'f')&&value(c)!=='' )throw Error('Mẫu '+sh.name+' còn dữ liệu tại '+a+n+'. Hãy tải mẫu trống trực tiếp từ VNPT.');
  }
  const look600=new Map(), kinds=new Map();
  if(code==='600'){
   const t=await openSheet('Tổng hợp ');delete patched[t.path];
   for(let i=25;i<=29;i++){
    const cells=t.byrow.get(i);const label=value(cells?.get('B')),id=value(cells?.get('C'));
    if(Object.hasOwn(allowed600,label)&&/^[1-5]$/.test(id))kinds.set(label,id);
   }
   for(let i=43;i<=88;i++){
    const cells=t.byrow.get(i);const label=value(cells?.get('B')),id=value(cells?.get('C')),kind=value(cells?.get('D'));
    if(/^([A-Z]{2}) - /.test(label)&&/^[A-Z]{2}$/.test(id)&&label.startsWith(id+' - ')&&/^[1-5]$/.test(kind))look600.set(kind+'|'+label,id);
   }
   if(kinds.size!==5||look600.size<30)throw Error('Danh mục loại và phương án 600 trong mẫu không khớp bản đã kiểm.');
  }
  return {code,version:v,targets,patched,read,look600,kinds};
 }
 function source(book){
  const notes=[['Sheet','Khóa cột','Nội dung trong mẫu'],['Lưu ý','STT','Giữ chung ID giữa Dữ liệu, Phụ lục và Bảng kê.']];
  const tab={};
  for(const sh of book.targets){
   tab[sh.name]=[sh.fields.map(f=>f.key)];
   notes.push(...sh.fields.map(f=>[sh.name,f.key,f.label]));
  }
  tab.HuongDan=notes;
  return VatDraft.workbook(tab);
 }
 async function fill(book,input){return fillData(book,await VatInput.getSheets(input));}
 function formRows(book,groups){
  return book.targets.map(sh=>{
   const keys=sh.fields.map(x=>x.key);
   const rows=(groups[sh.name]??[]).map(r=>keys.map(k=>r[k]??''));
   return {name:sh.name,rows:[keys,...rows]};
  });
 }
 async function fillData(book,tables){
  const targetNames=new Set(book.targets.map(sh=>sh.name));
  if(tables.some(sh=>!targetNames.has(sh.name)&&sh.name!=='HuongDan'&&sh.rows.some(r=>r.some(s))))throw Error('Tệp dữ liệu có sheet không thuộc mẫu này.');
  const counts=[],idsMain=new Set(), events=new Set();
  for(const [i,sh] of book.targets.entries()){
   const incoming=tables.find(t=>t.name===sh.name);
   if(!incoming){if(i===0)throw Error('Tệp dữ liệu thiếu sheet '+sh.name+'.');continue;}
   const heads=(incoming.rows[0]??[]).map(s), fields=new Map(sh.fields.map(f=>[f.key,f]));
   if(heads.some(k=>k&&!fields.has(k))||new Set(heads.filter(Boolean)).size!==heads.filter(Boolean).length||!heads.includes('STT')||!heads.includes('HoTen'))throw Error('Sheet '+sh.name+': cột không khớp tệp nhập mẫu.');
   const data=incoming.rows.slice(1).flatMap((r,j)=>r.some(s)?[{at:j+2,raw:r}]:[]);
   if(data.length>1500||i===0&&!data.length)throw Error('Cần từ 1 đến 1.500 dòng dữ liệu chính.');
   const maxRow=Math.max(...sh.rows.keys());
   const formulaRows=Array.from(sh.byrow.entries()).some(([n,c])=>n>=4&&[...c.values()].some(v=>elem(v,'f')));
   if(formulaRows&&data.length+3>maxRow)throw Error(sh.name+': số dòng vượt vùng công thức của mẫu. Hãy chia tệp.');
   for(const [j,{at,raw}] of data.entries()){
    const rowAt=j+4;
    if(raw.some((v,k)=>s(v)&&!heads[k]))throw Error(sh.name+' dòng '+at+': có giá trị dưới cột không có tên.');
    const values=Object.fromEntries(heads.map((k,n)=>[k,s(raw[n])]).filter(x=>x[0]));
    const issues=validate(values,book.code,i===0);
    const type=i===0&&book.code==='600'?book.kinds.get(values.TenLoaiKhaiBao):null;
    const plan=type?book.look600.get(type+'|'+values.TenPhuongAn):null;
    if(type&&!plan)issues.push('Tên phương án không đúng mục trong danh mục của tệp mẫu');

    const id=values.STT;
    if(i===0&&idsMain.has(id))issues.push('trùng ID lao động');
    if(i!==0&&!idsMain.has(id))issues.push('ID không có trong sheet dữ liệu chính');
    const subject=values.MasoBHXH||values.SoBHXH||values.CMND||values.SoCMND;
    if(i===0&&subject){
     const event=JSON.stringify([subject,values.TenLoaiKhaiBao,values.TenPhuongAn,values.TuThang,values.DenThang,values.MaNhomHuong,values.TuNgay,values.DenNgay]);
     if(events.has(event))issues.push('trùng định danh và đợt/nội dung kê khai');
     events.add(event);
    }
    if(issues.length)throw Error(sh.name+' dòng '+at+': '+issues.join('; ')+'.');
    if(i===0)idsMain.add(id);
    const doc=sh.xml, row=sh.rows.get(rowAt)??doc.createElementNS(N,'row');
    if(!sh.rows.has(rowAt)){
     row.setAttribute('r',String(rowAt));
     const next=[...sh.data.children].find(c=>Number(c.getAttribute('r'))>rowAt);
     sh.data.insertBefore(row,next??null);
    }
    const cells=sh.byrow.get(rowAt)??new Map();
    for(const [k,v] of Object.entries(values)){
     if(!v)continue;
     if(v.length>2000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))throw Error(sh.name+' dòng '+at+': trường '+k+' chứa ký tự hoặc độ dài không hợp lệ.');
     const {col:a,original}=fields.get(k);
     const existing=cells.get(a), c=existing??doc.createElementNS(N,'c');
     if(elem(c,'f'))throw Error('Không ghi đè công thức trong mẫu.');
     if(!existing){
      c.setAttribute('r',a+rowAt);
      const style=sh.byrow.get(4)?.get(a)?.getAttribute('s');
      if(style)c.setAttribute('s',style);
      const next=[...row.children].find(x=>pos(col(x.getAttribute('r')))>pos(a));
      row.insertBefore(c,next??null);
     }
     c.replaceChildren();
     if(nums.has(original)){
      if(!/^\d{1,13}(?:\.\d{1,4})?$/.test(v))throw Error(sh.name+' dòng '+at+': '+k+' cần số không âm.');
      c.setAttribute('t','n');const ve=doc.createElementNS(N,'v');ve.textContent=v;c.appendChild(ve);
     }else if(['Nhan_BanDientu','Nhan_Bangiay'].includes(original)){
      if(!['0','1','TRUE','FALSE'].includes(v.toUpperCase()))throw Error(sh.name+' dòng '+at+': '+k+' dùng 0 hoặc 1.');
      c.setAttribute('t','b');const ve=doc.createElementNS(N,'v');ve.textContent=['1','TRUE'].includes(v.toUpperCase())?'1':'0';c.appendChild(ve);
     }else{
      c.setAttribute('t','inlineStr');const inside=doc.createElementNS(N,'is'),text=doc.createElementNS(N,'t');
      text.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');text.textContent=v;inside.appendChild(text);c.appendChild(inside);
     }
    }
    // Discard old caches for dependencies in this row; recalculate in Excel before import.
    for(const c of row.children)if(elem(c,'f'))elem(c,'v')?.remove();
    // VNPT can read formula caches before Excel opens. Write the two verified local
    // catalogue hits in 600 without changing or executing the template expressions.
    if(type&&plan){
     for(const [a,v,t,inputCol] of [['E',type,'n','D'],['G',plan,'str','F']]){
      const cell=cells.get(a);
      if(!cell||!elem(cell,'f')?.textContent.includes('VLOOKUP('+inputCol+rowAt+','))throw Error('Mẫu 600 thiếu công thức tra mã ở '+a+rowAt+'.');
      cell.setAttribute('t',t);const cv=doc.createElementNS(N,'v');cv.textContent=v;cell.appendChild(cv);
     }
    }
   }
   const dimension=VatInput.els(sh.xml,'dimension')[0];
   if(data.length+3>maxRow&&dimension){
    const r=dimension.getAttribute('ref'), m=r?.match(/^([A-Z]+[0-9]+):([A-Z]+)[0-9]+$/);
    if(m)dimension.setAttribute('ref',m[1]+':'+m[2]+(data.length+3));
   }
   counts.push([sh.name,data.length]);
  }
  const parts=Object.create(null), enc=new TextEncoder(), serial=new XMLSerializer();
  for(const p of book.read.entries)if(!p.endsWith('/'))parts[p]=Object.hasOwn(book.patched,p)?enc.encode(serial.serializeToString(book.patched[p])):await book.read.take(p);
  return {bytes:VatDraft.zip(parts),counts};
 }
 return {open,source,fill,fillData,formRows,validate};
})();
if(typeof module!=='undefined')module.exports=Bhxh;

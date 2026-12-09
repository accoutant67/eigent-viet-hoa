'use strict';
const SkillEngine = (() => {
const clean = v => String(v ?? '').trim();
const norm = v => clean(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[\s_,.;-]+/g,' ');
const cc = v => /^\d{12}$/.test(clean(v));
const tax = v => /^(?:\d{10}|\d{12}|\d{10}-\d{3}|\d{13})$/.test(clean(v));
function csv(text) {
  text=text.replace(/^\ufeff/,''); const first=text.split(/\r?\n/).find(l=>l.trim())||'';
  const delimiters=[',',';','\t']; const rank=delimiters.map((d,i)=>{
    let q=false,n=0; for(let k=0;k<first.length;k++){if(first[k]==='"')q=!q; else if(!q&&first[k]===d)n++;} return [d,n,i];
  }).sort((a,b)=>b[1]-a[1]||a[2]-b[2]); const d=rank[0][0];
  const out=[]; let row=[],v='',q=false;
  for(let i=0;i<text.length;i++){const c=text[i]; if(q){if(c==='"'&&text[i+1]==='"'){v+='"';i++;}else if(c==='"')q=false;else v+=c;}
    else if(c==='"'&&!v)q=true;else if(c===d){row.push(v);v='';}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;out.push([...row,v]);row=[];v='';}else v+=c;
  } if(q)throw Error('CSV có dấu ngoặc kép chưa đóng.'); if(row.length||v)out.push([...row,v]); return out;
}
const cols = {
  id:['so cccd','cccd','cccd nguoi lao dong','can cuoc cong dan','so dinh danh ca nhan','ma dinh danh ca nhan'],
  search:['mst tra cuu','ma so thue tra cuu','cccd tra cuu','ma tra cuu','so cccd','cccd'],
  name:['ho va ten','ho ten','ten nguoi lao dong'],
  mst:['ma so thue','mst'],
  date:['ngay thang nam sinh','ngay sinh'],
  sex:['gioi tinh'],
  add:['dia chi moi','dia chi thuong tru moi','dia chi thuong tru','dia chi hien tai','dia chi'],
  current:['dia chi hien tai moi','dia chi hien tai','dia chi lien he'],
  nationality:['quoc tich'],
  phone:['so dien thoai','dien thoai','dien thoai lien he'],
  status:['tinh trang','trang thai','ket qua'],
  stt:['stt','so thu tu'],
};
function readRows(sheets, isWorker) {
  let parsed=[], unread=[], headers=0;
  for (const s of sheets) {
    const rows=s.rows;
    const header=rows.findIndex(row=>{
      const h=row.map(norm);
      return isWorker?cols.id.some(x=>h.includes(x))&&cols.name.some(x=>h.includes(x)):cols.search.some(x=>h.includes(x))&&cols.mst.some(x=>h.includes(x));
    });
    if(header<0){if(rows.some(r=>r.some(v=>clean(v))))unread.push({name:s.name,rows});continue;}
    headers++;
    const h=rows[header].map(norm);
    const indexes=Object.fromEntries(Object.entries(cols).map(([k,names])=>[k,names.map(n=>h.indexOf(n)).find(i=>i>=0)??-1]));
    const at=(row,k)=>clean(row[indexes[k]]);
    rows.slice(header+1).forEach((row,i)=>{
      const id=at(row,isWorker?'id':'search'),name=isWorker?at(row,'name'):'', mst=at(row,'mst'),status=at(row,'status'), stt=at(row,'stt');
      if(isWorker&&(!id&&!name&&!stt||/^(tong|cong|ghi chu)( |$)/.test(norm(name))))return;
      if(!isWorker&&!id&&!mst)return; // Status-only/footer rows cannot identify a worker.
      if(isWorker&&indexes.stt>=0&&stt&&!/^\d+(?:\.0)?$/.test(stt)&&!id)return;
      parsed.push({id,name,mst,status,dob:at(row,'date'),sex:at(row,'sex'),address:at(row,'add'),current:at(row,'current'),nationality:at(row,'nationality'),phone:at(row,'phone'),source:s.name+':'+(i+header+2)});
    });
  }
  if(!headers)throw Error(isWorker?'Không tìm thấy cột HỌ VÀ TÊN và CCCD người lao động.':'Không tìm thấy cột MST TRA CỨU và MÃ SỐ THUẾ trong NIBOT.');
  return {parsed,unread,skipped:unread.length};
}
function workerSource(sheets){
  const primary=sheets.filter(s=>/^(?:tong hop|(?:ds|danh sach) tong|tong(?: ds| danh sach)?|master|all)(?: |$)/.test(norm(s.name)));
  if(primary.length>1)throw Error('Có nhiều sheet tổng. Chỉ giữ sheet tổng của kỳ cần đăng ký rồi thử lại.');
  return primary.length===1?primary:sheets;
}
function processMst(workerSheets, nibotSheets, full) {
  const roster=workerSource(workerSheets), w=readRows(roster,true), n=readRows(nibotSheets,false);
  const unique=new Map(), matches=new Map(), candidates=[], exceptions=[];
  let duplicate=0,invalid=0,known=0,indeterminate=0,badNibot=0;
  const warn=(r,why)=>exceptions.push({...r,why});
  for(const r of w.parsed){if(!cc(r.id)){invalid++;warn(r,'CCCD không đủ 12 chữ số hoặc không đọc được');continue;}if(!unique.has(r.id))unique.set(r.id,[]);else duplicate++;unique.get(r.id).push(r);}
  const uncertain=new Map(), orphan=[], warnings=[];
  const formatId=x=>clean(x).replace(/[\s\-]+/g,'');
  const add=(key,row)=>{if(!matches.has(key))matches.set(key,[]);matches.get(key).push(row);};
  for(const r of n.parsed){
   const id=formatId(r.id);
   if(cc(id)){add(id,r);continue;}
   badNibot++;
   const short=/^\d{8,11}$/.test(id)?id:null, resultId=formatId(r.mst);
   const possible=short?[...unique.keys()].filter(k=>k.endsWith(short)):[];
   if(cc(resultId)&&unique.has(resultId)&&!possible.includes(resultId))possible.push(resultId);
   if(tax(r.mst))for(const [key,group] of unique)if(group.some(p=>p.mst===r.mst)&&!possible.includes(key))possible.push(key);
   for(const key of possible)uncertain.set(key,r.source);
   if(!possible.length&&tax(r.mst))orphan.push(r);
  }
  // Read the recognized results table. Unrelated sheets don't veto the whole batch.
  // A possible ID in an unrecognized table is held individually, not enrolled.
  for(const sheet of n.unread)sheet.rows.forEach((row,i)=>{
   for(const value of row){
    const key=formatId(value);
    if(cc(key)&&unique.has(key))uncertain.set(key,sheet.name+':'+(i+1));
   }
  });
  if(n.skipped)warnings.push(n.skipped+' sheet ngoài bảng NIBOT không có tiêu đề chuẩn. Web không dùng chúng để xác nhận MST.');
  if(w.skipped)warnings.push(w.skipped+' sheet ngoài danh sách công nhân nhận diện được.');
  if(orphan.length)warnings.push('NIBOT có '+orphan.length+' dòng ghi MST nhưng không đối chiếu được CCCD: '+orphan.slice(0,8).map(r=>r.source).join(', ')+'.');
  const overlap=[...matches.keys()].some(k=>unique.has(k));
  const uid=v=>clean(v).replace(/\s+/g,' ').toLocaleUpperCase('vi');
  for(const [id, group] of unique){
    const r={...group[0],source:group.map(g=>g.source).join(' | ')};
    const inconsistent=['name','dob','sex','address','current','mst','nationality','phone'].some(k=>new Set(group.map(g=>uid(g[k])).filter(Boolean)).size>1);
    for(const k of ['name','dob','sex','address','current','mst','nationality','phone'])if(!r[k])r[k]=group.find(g=>g[k])?.[k]||'';
    const nb=matches.get(id)||[], good=new Set(nb.filter(g=>tax(g.mst)).map(g=>g.mst));
    const lookupError=nb.some(g=>/loi|that bai|timeout|chua tra|khong the/.test(norm(g.status))||(g.mst&&!tax(g.mst)));
    const disputed=good.size>1||(r.mst&&good.size===1&&!good.has(r.mst));
    if(inconsistent||disputed){indeterminate++;warn(r,'Nguồn mâu thuẫn cùng CCCD hoặc khác MST');continue;}
    if(good.size===1&&!lookupError){known++;continue;}
    if(r.mst||lookupError){indeterminate++;warn(r,r.mst?'Danh sách đã có giá trị MST, cần xác minh':'Kết quả NIBOT lỗi hoặc không rõ');continue;}
    if(uncertain.has(id)){indeterminate++;warn(r,'Cần đối chiếu CCCD với NIBOT tại '+uncertain.get(id));continue;}
    if(!full||(matches.size>0&&!overlap)){indeterminate++;warn(r,!full?'Chưa xác nhận phạm vi tra cứu':'NIBOT không khớp CCCD nào trong danh sách tổng; kiểm tra đúng kỳ');continue;}
    const negative=nb.some(g=>/khong (?:tim thay|co ket qua|ton tai)|chua (?:co mst|dang ky)/.test(norm(g.status))&&!tax(g.mst));
    if(orphan.length&&!negative){indeterminate++;warn(r,'NIBOT có kết quả MST chưa xác định được người; xem dòng NIBOT cần sửa ở trên');continue;}
    if(!r.name||!r.dob||!r.sex||!r.address||(r.current&&uid(r.current)!==uid(r.address))){indeterminate++;warn(r,'Thiếu họ tên/ngày sinh/giới tính/địa chỉ hoặc hai địa chỉ khác nhau');continue;}
    candidates.push(r);
  }
  return {candidates,exceptions,warnings,master:roster.length===1&&workerSheets.length>1?roster[0].name:null,counts:{source:w.parsed.length,unique:unique.size,known,duplicate,invalid,indeterminate,claims:candidates.length,badNibot,skipped:w.skipped+n.skipped}};
}
function safeCsv(rows){return '\ufeff'+rows.map(r=>r.map(v=>{
  let s=String(v??''); if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s; return '"'+s.replace(/"/g,'""')+'"';
}).join(',')).join('\r\n');}
return {csv,norm,processMst,safeCsv};
})();
if(typeof module!=='undefined')module.exports=SkillEngine;
'use strict';
const Qtt2025=(()=>{
 const text=v=>String(v??'').trim().normalize('NFC').replace(/\s+/g,' ');
 const norm=v=>text(v).toLocaleLowerCase('vi');
 const monthName=/^công\s*&\s*lương\s+t(0[1-9]|1[0-2])$/i;
 const calendar=Array.from({length:12},(_,i)=>'2025-'+String(i+1).padStart(2,'0'));
 const cols=['STT','Họ tên','SỐ CCCD','Thực lãnh'];
 const gap='Chưa có nguồn xác minh thu nhập chịu thuế và thuế TNCN đã khấu trừ.';
 function read(monthSheets,cellIssue=()=>null){
  const by=new Map(),log=[],seenMonths=new Map();
  for(const [sheet,rows] of Object.entries(monthSheets)){
   const m=monthName.exec(text(sheet));if(!m)continue;
   if(seenMonths.has(m[1]))throw Error('Có hai sheet cùng tháng '+m[1]+'.');
   seenMonths.set(m[1],sheet);
   const top=rows.slice(0,20).findIndex(r=>r.some(x=>norm(x)==='thực lãnh')&&r.some(x=>norm(x)==='số cccd'));
   if(top<1)throw Error('Không tìm thấy tiêu đề CCCD và Thực lãnh ở tháng '+m[1]+'.');
   const one=(r,label)=>{
    const hits=r.flatMap((x,i)=>norm(x)===norm(label)?[i]:[]);
    if(hits.length!==1)throw Error('Tiêu đề '+label+' phải có đúng một cột ở tháng '+m[1]+'.');
    return hits[0];
   };
   const [iName,iID,iNet]=[one(rows[top-1],cols[1]),one(rows[top],cols[2]),one(rows[top],cols[3])];
   for(let i=top+1;i<rows.length;i++){
    const r=rows[i]||[],name=text(r[iName]),id=text(r[iID]),value=r[iNet];
    if(!id&&(!name||(!/^\d+$/.test(text(r[0]))&&/^(?:tổng|cộng|ký tên|người lập biểu|chú thích)(?:$|[ :])/i.test(name))))continue;
    if(!id&&!/^\d+$/.test(text(r[0]))&&!(typeof value==='number'&&value!==0))continue;
    const d={sheet,line:i+1,month:'2025-'+m[1],name,id,value,issues:[]};
    if(!name||!/^\d{12}$/.test(id))d.issues.push('Thiếu họ tên hoặc CCCD 12 số; không ghép theo tên.');
    const idIssue=id?cellIssue(sheet,i,iID,'id'):null;
    const netIssue=cellIssue(sheet,i,iNet,'net');
    if(idIssue)d.issues.push(idIssue);
    if(netIssue)d.issues.push(netIssue);
    if(typeof value!=='number'||!Number.isFinite(value)||Math.abs(value)>=1e9)d.issues.push('Thiếu hoặc sai số thực lãnh đã lưu trong Excel.');
    log.push(d);
    if(!idIssue&&/^\d{12}$/.test(id)){
     if(!by.has(id))by.set(id,[]);
     by.get(id).push(d);
    }
   }
  }
  if(!seenMonths.size||!log.length)throw Error('Không có dòng lương trong cấu trúc sheet T01 đến T12 đã đối chiếu.');
  const people=[];
  for(const [id,lines] of by){
   if(new Set(lines.map(x=>norm(x.name))).size!==1)for(const d of lines)d.issues.push('Họ tên mâu thuẫn với cùng CCCD.');
   const counts=new Map();
   for(const d of lines)counts.set(d.month,1+(counts.get(d.month)||0));
   for(const d of lines)if(counts.get(d.month)>1)d.issues.push('Cùng CCCD xuất hiện nhiều dòng trong tháng; cần xác minh đợt trả.');
   const valid=lines.every(d=>!d.issues.length);
   const net=valid?lines.reduce((a,d)=>a+BigInt(Math.round(d.value*1e6)),0n):null;
   people.push({id,name:lines[0].name,months:counts.size,net,
     seen:calendar.filter(m=>counts.has(m)),
     absentInPresentSheets:calendar.filter(m=>seenMonths.has(m.slice(5))&&!counts.has(m)),
     heldMonths:calendar.filter(m=>lines.some(d=>d.month===m&&d.issues.length))});
  }
  const coverage=calendar.map(month=>{
   const sheet=seenMonths.get(month.slice(5))||null;
   const rows=log.filter(d=>d.month===month);
   return {month,sheet,rows:rows.length,held:rows.filter(d=>d.issues.length).length};
  });
  return {months:seenMonths.size,people,log,coverage,issues:log.filter(x=>x.issues.length).length};
 }
 function form(readCell, sheets){
  if(!['Tờ khai điều chỉnh','Header','05-1__BK-TNCN','05-2__BK-TNCN','05-3__BK-TNCN'].every(s=>sheets.includes(s)))throw Error('Không nhận diện được khung 05/QTT-TNCN bổ sung đã đối chiếu.');
  if(text(readCell('Header','V48'))!=='2025'||text(readCell('Header','V29'))!=='1')throw Error('Khung đối chiếu này chỉ cho kỳ 2025, bổ sung lần 1.');
  if(![['M22','[12]'],['AA22','[19]'],['AG22','[22]']].every(([c,v])=>text(readCell('05-1__BK-TNCN',c))===v))throw Error('Mã chỉ tiêu trong phụ lục 05-1 khác khung đã đối chiếu.');
  return {form:'05/QTT-TNCN',year:2025,amendment:1,canWrite:false};
 }
 function workbook(r){
  return {
   'Tong hop soat xet':[['Kỳ','CCCD','Họ tên','Số tháng có dòng','Thực lãnh theo nguồn, không phải TNCT','Thu nhập chịu thuế','Thuế TNCN đã khấu trừ','Ghi chú','Tháng thấy dòng','Tháng có sheet nhưng không thấy CCCD này','Tháng có dòng cần rà'],...r.people.map(p=>[2025,p.id,p.name,p.months,p.net===null?'':Number(p.net)/1e6,'','',p.net===null?'Giữ cả cá nhân để rà; không cộng thiếu.':gap,p.seen.join(', '),p.absentInPresentSheets.join(', '),p.heldMonths.join(', ')])],
   'Dong nguon':[['Sheet','Dòng','Kỳ áp dụng','CCCD','Họ tên','Thực lãnh lưu trong Excel','Cần rà'],...r.log.map(d=>[d.sheet,d.line,d.month,d.id,d.name,typeof d.value==='number'?d.value:'',d.issues.join(' ')] )],
   'Pham vi thang':[['Tháng','Sheet nguồn','Tình trạng','Dòng thấy','Dòng cần rà'],...r.coverage.map(x=>[
      x.month,x.sheet||'',!x.sheet?'Chưa có sheet':!x.rows?'Có sheet, không thấy dòng':x.held?'Có dòng cần rà':'Có dòng nguồn',x.rows,x.held
   ])],
   'Ranh gioi':[['SOÁT XÉT NGUỒN - KHÔNG NỘP'],['2025: chỉ chọn khi đã xác nhận kỳ. Không lấy năm ghi ở sheet tổng làm năm hồ sơ.'],['Không cộng sheet tổng để tránh đếm hai lần. Thực lãnh đọc từ ô kết quả lưu trong Excel.'],['Thực lãnh là tổng các dòng có nguồn, không mặc định đủ cả năm. Không có sheet hoặc không có tên chưa chứng minh lương bằng 0.'],['Cộng ở độ chính xác đến 6 chữ số thập phân theo từng dòng, không làm tròn về VND để khai.'],[gap],['05-1: [12] TNCT, [19] bảo hiểm được trừ, [22] thuế đã khấu trừ. Không tự lấy thực lãnh hoặc cột KHẤU TRỪ chung thay các chỉ tiêu.'],['Chưa ghi vào tờ khai, chưa xuất XML HTKK.']]
  };
 }
 function demo(){
  const sheet=(n,a)=>[['STT','Họ tên'],['','','SỐ CCCD',...Array(n-3).fill(''),'Thực lãnh'],...a.map(([id,name,v],i)=>[i+1,name,id,...Array(n-3).fill(''),v])];
  const names=Array.from({length:13},(_,i)=>[String(i+1).padStart(12,'0'),'Người giả '+(i+1),1000000+i*10000]);
  return {'CÔNG& LƯƠNG T01':sheet(6,names),'CÔNG & LƯƠNG T02':sheet(8,names.map(([i,n,v])=>[i,n,v+250000])), 'TỔNG LƯƠNG 2024':sheet(6,names)};
 }
 return {read,form,workbook,demo,monthName};
})();
if(typeof module!=='undefined')module.exports=Qtt2025;

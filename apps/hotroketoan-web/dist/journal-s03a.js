'use strict';
// TT133 Appendix 4, S03a-DNN, columns A B C D E G H 1 2. One posted account per row.
const JournalS03a=(()=>{
 const text=x=>String(x??'').trim(), fold=x=>text(x).normalize('NFC').replace(/\s+/gu,' ').toLocaleLowerCase('vi');
 const cols=['a','b','c','d','e','g','h','1','2'], iso=/^20\d\d-\d\d-\d\d$/;
 const matches=(r,expected)=>expected.every((v,i)=>fold(r?.[i])===v)&&!r?.slice(expected.length).some(text);
 const title='sổ nhật ký chung', code=/^mẫu số:? s03a-dnn(?:\b|\s|\()/u;
 const units=/^đơn vị tính\s*:\s*(vnd|vnđ|đồng|đồng việt nam)$/u;
 const first=['ngày, tháng ghi sổ','chứng từ','','diễn giải','đã ghi sổ cái','stt dòng','số hiệu tk đối ứng','số phát sinh',''];
 const second=['','số hiệu','ngày, tháng','','','','','nợ','có'];
 function locate(rows){
  const anchor=rows.findIndex((r,i)=>matches(r,cols)&&matches(rows[i-1],second)&&matches(rows[i-2],first));
  const lead=anchor<0?[]:rows.slice(0,anchor-2).flat().map(fold).filter(Boolean);
  if(anchor<0||!lead.includes(title)||!lead.some(v=>code.test(v)))return -1;
  return anchor;
 }
 const realDate=s=>iso.test(s)&&!isNaN(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 function date(cell,raw,X,date1904){
  let s=text(raw);
  if(cell?.t==='n'&&Number.isSafeInteger(cell.v)&&X.SSF.is_date(cell.z||'')){
   const d=X.SSF.parse_date_code(cell.v,{date1904});
   s=d?[d.y,String(d.m).padStart(2,'0'),String(d.d).padStart(2,'0')].join('-'):'';
  }else if(cell?.t==='s'||cell?.t==='d'){
   const d=/^(\d{1,2})\/(\d{1,2})\/(20\d\d)$/.exec(s);
   if(d)s=[d[3],d[2].padStart(2,'0'),d[1].padStart(2,'0')].join('-');
  }else return '';
  return realDate(s)?s:'';
 }
 function read(rows,{book,sheet,sheetName,filename,X,anchor}){
  const fail=(row,message)=>{throw Error('S03a-DNN · dòng Excel '+row+': '+message);};
  const pre=rows.slice(0,anchor-2), declaredUnits=pre.flat().map(fold).filter(v=>/^đơn vị tính\s*:/u.test(v));
  if(declaredUnits.length!==1||!units.test(declaredUnits[0]))
   fail(anchor+1,'Cần ghi rõ một đơn vị tính Đồng Việt Nam (VND); không tự đổi đơn vị.');
  const metadata=v=>v===title||code.test(v)||units.test(v)||/^(?:đơn vị|địa chỉ)\s*:/u.test(v)
   ||/^năm(?:\s*[:.]\s*|\s+)20\d\d$/u.test(v)||/^\(?ban hành theo thông tư số 133\/2016\/tt-btc(?:[\s,)]|$)/u.test(v)
   ||/^ngày 26\/8\/2016 của bộ tài chính\)?$/u.test(v);
  for(let i=0;i<pre.length;i++){
   if(pre[i].some(v=>text(v)&&!metadata(fold(v))))fail(i+1,'Có dữ liệu chưa nhận dạng trước tiêu đề S03a-DNN; không bỏ qua.');
  }
  const date1904=!!book.Workbook?.WBProps?.date1904, out=[], trace=[], used=new Set();
  let active=null, priorStt=0, d=0n, c=0n, footer=false, carry=false;
  for(let i=anchor+1;i<rows.length;i++){
   const row=rows[i],line=i+1, [postRaw,refRaw,docRaw,note,flag,stt,account,dr,cr]=Array.from({length:9},(_,j)=>text(row[j]));
   if(!row.some(text)){active=null;continue;}
   if(row.slice(9).some(text))fail(line,'Có dữ liệu ngoài 9 cột của khung đã kiểm.');
   const at=j=>sheet[X.utils.encode_cell({r:i,c:j})];
   const amount=(j,value,optional=false)=>{
    if(!value&&optional)return 0n;
    const cell=at(j);
    if(!/^\d{1,13}$/.test(value)||cell?.t==='d'
      ||cell?.t==='n'&&(!/^(?:General|[#0, ]+(?:\.0+)?)$/i.test(cell.z||'General')||X.SSF.is_date(cell.z||'')))
     fail(line,'Giá trị ở '+(j===7?'cột Nợ':'cột Có')+' phải là VND nguyên, không phải ngày, tỉ lệ, ngoại tệ hoặc công thức.');
    return BigInt(value);
   };
   if(footer){
    if(dr||cr||stt||account||postRaw||refRaw||docRaw)fail(line,'Có dữ liệu giao dịch sau dòng cộng. Chưa hỗ trợ nhiều trang/cụm dữ liệu.');
    if(![note,flag].filter(Boolean).every(x=>['người lập biểu','kế toán trưởng','người đại diện theo pháp luật','(ký, họ tên)','(ký, họ tên, đóng dấu)'].includes(fold(x))))fail(line,'Có nội dung cuối trang chưa nhận dạng.');
    continue;
   }
   const foot=fold(note);
   if(['số trang trước chuyển sang','cộng chuyển sang trang sau'].includes(foot)&&!postRaw&&!refRaw&&!docRaw){
    if([flag,stt,account].some(k=>k&&!/^x$/i.test(k)))fail(line,'Dòng chuyển trang có dữ liệu ngoài các cột tổng.');
    const dn=amount(7,dr,true), cn=amount(8,cr,true);
    if(foot==='số trang trước chuyển sang'){
     if(carry||out.length||dn||cn)fail(line,'Chỉ đọc được trang đầu không có số lũy kế chuyển vào.');
     carry=true;continue;
    }
    if(!out.length||!dr||!cr||dn!==d||cn!==c)fail(line,'Tổng chuyển trang không khớp hai cột phát sinh đã đọc.');
    footer=true;active=null;continue;
   }
   if(!/^[1-9]\d{0,7}$/.test(stt)||Number(stt)<=priorStt)
    fail(line,'STT dòng phải là số nguyên, tăng dần trong một trang.');
   if(!/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(account))fail(line,'Thiếu hoặc sai tài khoản ở cột H.');
   const ac=at(6);
   if(!(ac?.t==='s'&&text(ac.v)===account||ac?.t==='n'&&/^\d{3,15}$/.test(account)&&text(ac.w)===account))
    fail(line,'Không xác minh được mã tài khoản nguyên dạng ở cột H.');
   if(flag&&!/^x$/i.test(flag))fail(line,'Cột Đã ghi Sổ Cái chỉ để trống hoặc đánh dấu X.');
   if(postRaw||refRaw||docRaw){
    const refCell=at(1), posted=date(at(0),postRaw,X,date1904),document=date(at(2),docRaw,X,date1904);
    if(!posted||!document||refCell?.t!=='s'||text(refCell.v)!==refRaw||!/^[a-z0-9][a-z0-9._/-]{0,79}$/i.test(refRaw))
     fail(line,'Cần đủ ngày ghi sổ, ngày chứng từ (có năm) và số hiệu dạng văn bản. Không đoán hay làm mất số 0 đầu.');
    const k=refRaw.toUpperCase();
    if(active?.ref.toUpperCase()===k){
     if(posted!==active.posted||document!==active.document||refRaw!==active.ref)
      fail(line,'Cùng số chứng từ nhưng khác định danh hoặc ngày.');
    }else{
     if(used.has(k))fail(line,'Số hiệu chứng từ xuất hiện lại ở khối khác. Không tự ghép.');
     used.add(k);active={ref:refRaw,posted,document,line,credit:false};
    }
   }else if(!active)fail(line,'Dòng nối thiếu khối chứng từ đứng liền trước.');
   const dn=amount(7,dr,true), cn=amount(8,cr,true);
   if((dn>0n)===(cn>0n))fail(line,'Mỗi dòng chỉ có một khoản dương ở cột Nợ hoặc Có.');
   if(dn&&active.credit)fail(line,'Khung S03a-DNN yêu cầu các dòng Nợ trước các dòng Có trong chứng từ.');
   if(cn)active.credit=true;
   const value=dn||cn, side=dn?'Nợ':'Có';
   out.push({line,ngay:active.posted,chung_tu:active.ref,dong:stt,tai_khoan:account,ben:side,so_tien:value.toString()});
   trace.push([filename,sheetName,line,active.line,active.ref,active.posted,active.document,stt,account,side,value,note,flag]);
   d+=dn;c+=cn;priorStt=Number(stt);
  }
  if(!out.length)fail(anchor+1,'Không có dòng phát sinh.');
  return {rows:out,legs:true,trace,footer};
 }
 function traceRows(trace){return [['Tệp nguồn','Sheet nguồn','Dòng Excel','Dòng định danh','Số hiệu chứng từ','Ngày ghi sổ','Ngày chứng từ','STT','Tài khoản ghi sổ','Bên','VND','Diễn giải','Đã ghi Sổ Cái'],...trace];}
 return {locate,read,traceRows};
})();
if(typeof module!=='undefined')module.exports=JournalS03a;

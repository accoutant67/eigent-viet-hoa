'use strict';
(()=>{
 const g=id=>document.getElementById('qtt-'+id);let report=null;
 const reset=()=>{report=null;g('save').disabled=true;g('status').textContent='Chưa đọc nguồn.';};
 for(const n of ['payroll','frame','year'])g(n).onchange=reset;
 const parse=async f=>{
  if(!f||!/\.xlsx$/i.test(f.name)||!f.size||f.size>8*1024*1024)throw Error('Chọn tệp .xlsx không quá 8 MiB.');
  const raw=await f.arrayBuffer();
  const sig=new Uint8Array(raw,0,Math.min(raw.byteLength,4));
  if(raw.byteLength!==f.size||sig.length!==4||sig[0]!==80||sig[1]!==75||sig[2]!==3||sig[3]!==4)throw Error('Không phải Excel .xlsx thật.');
  const zip=await VatInput.zipReader({arrayBuffer:async()=>raw});
  if(zip.entries.some(p=>/vbaProject|macrosheet|externalLinks|connections\.xml|^_xmlsignatures|^xl\/embeddings\//i.test(p)))throw Error('Không đọc tệp có macro, ký số, tệp nhúng hoặc liên kết nguồn ngoài.');
  for(const entry of zip.entries)await zip.take(entry);
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellHTML:false,cellText:false,cellFormula:false});
  if(!book.SheetNames.length||book.SheetNames.length>50)throw Error('Cần từ 1 đến 50 sheet Excel.');
  return book;
 };
 function show(r,form){
  report=r;g('save').disabled=false;
  const absent=r.coverage.filter(x=>!x.sheet).map(x=>'T'+x.month.slice(5));
  const empty=r.coverage.filter(x=>x.sheet&&!x.rows).map(x=>'T'+x.month.slice(5));
  g('status').textContent=r.months+'/12 sheet tháng · '+r.people.length+' CCCD · '+r.issues+' dòng cần rà. '+
   (absent.length?'Chưa thấy sheet: '+absent.join(', ')+'. ':'')+
   (empty.length?'Có sheet nhưng không thấy dòng: '+empty.join(', ')+'. ':'')+(form?'Đã nhận diện mẫu 2025, bổ sung lần 1. ':'')+'Chỉ xuất Excel soát xét; chưa ghi tờ khai hay xuất XML.';
 }
 g('sample').onclick=()=>{reset();show(Qtt2025.read(Qtt2025.demo()),false);};
 g('run').onclick=async()=>{
  reset();g('run').disabled=true;
  try{
   if(!g('year').checked)throw Error('Cần xác nhận dữ liệu lương thuộc kỳ 2025.');
   const f=g('payroll').files[0],frame=g('frame').files[0],w=await parse(f);
   const template=frame?await parse(frame):null;
   const verified=template?Qtt2025.form((s,c)=>template.Sheets[s]?.[c]?.v,template.SheetNames):null;
   const monthSheets=Object.fromEntries(w.SheetNames.filter(n=>Qtt2025.monthName.test(n.trim().normalize('NFC').replace(/\s+/g,' '))).map(n=>{
    const s=w.Sheets[n],ref=XLSX.utils.decode_range(s['!ref']||'A1:A1');
    if(ref.e.r>5000||ref.e.c>255)throw Error('Vùng bảng lương vượt giới hạn đọc.');
    return [n,XLSX.utils.sheet_to_json(s,{header:1,range:0,raw:true,defval:'',blankrows:true})];
   }));
   if(f!==g('payroll').files[0]||frame!==g('frame').files[0]||!g('year').checked)return;
   const cellIssue=(sheet,row,col,field)=>{
    const ref=XLSX.utils.encode_cell({r:row,c:col}), native=w.Sheets[sheet]?.[ref];
    if(field==='id'&&(native?.t!=='s'||typeof native.v!=='string'))return 'Ô '+ref+' CCCD phải là Văn bản; không tự tìm số 0 đầu hay ghép người.';
    if(field==='net'&&(native?.t==='d'||(typeof native?.z==='string'&&XLSX.SSF.is_date(native.z))))return 'Ô '+ref+' thực lãnh có định dạng ngày/giờ; kiểm số tiền gốc.';
    return null;
   };
   show(Qtt2025.read(monthSheets,cellIssue),verified);
  }catch(e){g('status').textContent=e.message;}
  finally{g('run').disabled=false;}
 };
 g('save').onclick=()=>{if(!report)return;
  const b=XLSX.utils.book_new();
  for(const [name,rows] of Object.entries(Qtt2025.workbook(report)))XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet(rows),name);
  XLSX.writeFile(b,'QTT-TNCN-2025-SOAT-XET-KHONG-NOP.xlsx');};
})();

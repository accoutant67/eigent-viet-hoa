'use strict';
// User-facing structured tables only: native OOXML workbooks, never delimited text.
const XlsxWorkflow=(()=>{
 const cap=8*1024*1024,text=x=>String(x??'').trim();
 async function readRows(file,{sheet,maxRows=10000,reader}={}){
  if(!file||! /\.xlsx$/i.test(file.name)||!file.size||file.size>cap)throw Error('Chọn tệp Excel .xlsx tối đa 8 MiB.');
  const raw=await file.arrayBuffer();
  if(raw.byteLength!==file.size||raw.byteLength>cap)throw Error('Kích thước tệp Excel không hợp lệ.');
  const sig=new Uint8Array(raw,0,Math.min(raw.byteLength,4));
  if(sig.length!==4||sig[0]!==80||sig[1]!==75||sig[2]!==3||sig[3]!==4)throw Error('Tệp không phải Excel .xlsx thật, hoặc đang được bảo vệ bằng mật khẩu.');
  const source=reader??VatInput;
  const xfile={name:file.name,size:raw.byteLength,arrayBuffer:async()=>raw};
  const archive=await source.zipReader(xfile);
  if(archive.entries.some(p=>/vbaProject|macrosheet|externalLinks|connections\.xml|^_xmlsignatures|^xl\/embeddings\//i.test(p)))throw Error('Không đọc bảng có macro, tệp nhúng, chữ ký hoặc liên kết dữ liệu ngoài.');
  const sheets=await source.getSheets(xfile);
  const chosen=sheet?sheets.filter(s=>s.name===sheet):sheets;
  if(chosen.length!==1)throw Error(sheet?'Không tìm thấy đúng một sheet đã chọn.':'Bảng nguồn cần đúng một sheet hoặc chọn rõ tên sheet.');
  const rows=chosen[0].rows;
  if(!Number.isInteger(maxRows)||maxRows<1||rows.length>maxRows+1)throw Error('Số dòng trong tệp Excel vượt giới hạn của công cụ.');
  const first=rows.find(r=>r.some(x=>text(x)));
  if(!first)throw Error('Tệp Excel không có bảng dữ liệu.');
  const right=first.reduce((n,c,i)=>text(c)?i+1:n,0);
  return rows.map(r=>{
   const meaningful=r.reduce((n,c,i)=>text(c)?i+1:n,0);
   return Array.from({length:Math.max(right,meaningful)},(_,i)=>String(r[i]??''));
  });
 }
 async function read(file,{columns,sheet,maxRows,reader}={}){
  if(!Array.isArray(columns)||!columns.length||new Set(columns).size!==columns.length||columns.some(c=>!/^[a-z][a-z0-9_]*$/.test(c)||c==='line'))throw Error('Tiêu đề bảng yêu cầu không hợp lệ.');
  const rows=await readRows(file,{sheet,maxRows,reader});
  const top=rows.findIndex(r=>r.some(x=>text(x))),head=rows[top].map(x=>text(x).toLowerCase());
  if(head.length!==columns.length||new Set(head).size!==head.length||columns.some(c=>!head.includes(c)))throw Error('Tiêu đề Excel cần: '+columns.join(', ')+'.');
  return rows.slice(top+1).map((r,i)=>({r,line:top+i+2})).filter(({r})=>r.some(x=>text(x))).map(({r,line})=>{
   if(r.length>columns.length)throw Error('Dữ liệu ngoài cột khai báo ở dòng Excel '+line+'.');
   return {line,...Object.fromEntries(columns.map(c=>[c,text(r[head.indexOf(c)])]))};
  });
 }
 function cell(v){
  if(v==null)return null;
  if(typeof v==='string'){if(v.length>32767)throw Error('Có ô văn bản vượt giới hạn Excel.');return v;}
  if(typeof v==='bigint')return (v>999999999999999n||v< -999999999999999n)?v.toString():Number(v);
  if(typeof v==='number'&&Number.isSafeInteger(v))return Math.abs(v)>999999999999999?String(v):v;
  if(typeof v==='boolean')return v;
  throw Error('Dữ liệu xuất Excel chứa kiểu chưa được xác nhận. Giữ số lẻ hoặc ngày dưới dạng văn bản khi cần độ chính xác.');
 }
 function workbook(sheetsObject,lib){
  const X=lib??XLSX, parts=Object.entries(sheetsObject??{});
  if(!parts.length||parts.length>50)throw Error('Cần từ 1 đến 50 sheet.');
  const b=X.utils.book_new();
  for(const [name,table] of parts){
   if(!Array.isArray(table)||table.length>50001||!name||name.length>31)throw Error('Dữ liệu hoặc tên sheet Excel không hợp lệ.');
   const sh=X.utils.aoa_to_sheet(table.map(r=>r.map(cell)));
   X.utils.book_append_sheet(b,sh,name);
  }
  return b;
 }
 function save(filename,sheetsObject,lib){
  if(typeof filename!=='string'||! /\.xlsx$/i.test(filename))throw Error('Tệp xuất phải có đuôi .xlsx.');
  const X=lib??XLSX;X.writeFile(workbook(sheetsObject,X),filename);
 }
 return {readRows,read,workbook,save};
})();
if(typeof module!=='undefined')module.exports=XlsxWorkflow;

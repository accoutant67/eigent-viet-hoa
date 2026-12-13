'use strict';
const ExcelXml=(()=>{
 const maxBytes=8*1024*1024, maxCells=100000, maxOutput=24*1024*1024;
 const name=file=>{const clean=String(file??'').split(/[\\/]/).at(-1)||'bang-tinh';return (clean.replace(/\.(?:xlsx|xls)$/i,'').replace(/[\u0000-\u001f<>:"|?*]/g,'_').trim().slice(0,100)||'bang-tinh')+'-du-lieu.xml';};
 function xml(s){s=String(s);if(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(s))throw Error('Có ký tự Excel không được phép trong XML 1.0.');
  return s.replace(/[&<>"'\r\n\t]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;','\r':'&#13;','\n':'&#10;','\t':'&#9;'})[ch]);}
 function signature(filename,raw){
  const a=new Uint8Array(raw);if(!a.length||a.length>maxBytes)throw Error('Chọn một tệp Excel tối đa 8 MiB.');
  if(/\.xlsx$/i.test(filename)&&a[0]===0x50&&a[1]===0x4b&&a[2]===3&&a[3]===4)return 'xlsx';
  if(/\.xls$/i.test(filename)&&[0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1].every((b,i)=>a[i]===b))return 'xls';
  throw Error('Chỉ nhận .xlsx hoặc .xls đúng định dạng; không nhận file đặt mật khẩu hoặc chỉ đổi đuôi.');
 }
 function convert(book,XLSX){
  let count=0,uncached=0,totalChars=0,lines=[];
  const put=s=>{totalChars+=s.length+1;if(totalChars>maxOutput)throw Error('Nội dung XML vượt giới hạn; tách Excel thành tệp nhỏ hơn.');lines.push(s);};
  const names=book.SheetNames;if(!Array.isArray(names)||!names.length||names.length>50)throw Error('Workbook cần 1–50 trang tính.');
  put('<?xml version="1.0" encoding="UTF-8"?>');
  put('<workbook xmlns="urn:skillketoan:excel-data:1" dateSystem="'+(book.Workbook?.WBProps?.date1904?'1904':'1900')+'">');
  for(const [index,id] of names.entries()){
   const hiddenSheet=Boolean(book.Workbook?.Sheets?.[index]?.Hidden);
   const sheet=book.Sheets[id];if(!sheet||sheet['!type']&&sheet['!type']!=='sheet')throw Error('Có trang không phải bảng tính được hỗ trợ.');
   put('  <sheet name="'+xml(id)+'">');
   const cells=[];
   for(const [address,c] of Object.entries(sheet)){
    if(address[0]==='!'||!c||c.t==='z'&&c.f===undefined)continue;
    if(count+cells.length>=maxCells)throw Error('Tối đa 100.000 ô có dữ liệu; hãy chia file.');
    if(!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(address))throw Error('Địa chỉ ô không hợp lệ.');
    const pos=XLSX.utils.decode_cell(address);
    if(pos.c>=16384||pos.r>=1048576)throw Error('Địa chỉ ô ngoài bảng tính.');
    if(hiddenSheet||sheet['!rows']?.[pos.r]?.hidden||sheet['!cols']?.[pos.c]?.hidden)
     throw Error('Trang “'+id+'”, ô '+address+' có dữ liệu trong vùng ẩn. Hãy hiện hoặc bỏ phần ẩn trong bản sao Excel rồi thử lại.');
    cells.push({address,cell:c,...pos});
   }
   cells.sort((a,b)=>a.r-b.r||a.c-b.c);
   let row=-1;
   for(const {address,cell:c,r} of cells){
    if(row!==r){if(row!==-1)put('    </row>');row=r;put('    <row index="'+(r+1)+'">');}
    const type=({s:'text',str:'text',n:'number',b:'boolean',e:'error',d:'date',z:'empty'})[c.t];if(!type)throw Error('Kiểu dữ liệu chưa hỗ trợ ở ô '+address+'.');
    // SheetJS can put a synthetic v=0 on a blank formula stub (t=z).
    // That stub is not the numeric zero of a persisted t=n cache.
    const has=c.t!=='z'&&c.v!==undefined&&c.v!==null;
    const val=!has?'':type==='boolean'?(c.v?'true':'false'):type==='date'&&c.v instanceof Date?c.v.toISOString():String(c.v);
    const formula=c.f!==undefined;
    if(formula&&!has)uncached++;
    let record='      <cell ref="'+address+'" type="'+type+'"'+(formula?' cached="'+(has?'true':'false')+'"':'')+'>';
    if(formula)record+='<formula>'+xml(c.f)+'</formula>';
    if(has)record+='<value>'+xml(val)+'</value>';
    if(has&&c.w!==undefined&&String(c.w)!==val)record+='<display>'+xml(c.w)+'</display>';
    if(c.z&&c.z!=='General')record+='<format>'+xml(c.z)+'</format>';
    put(record+'</cell>');count++;
   }
   if(row!==-1)put('    </row>');
   put('  </sheet>');
  }
  if(!count)throw Error('Workbook không có ô dữ liệu.');
  put('</workbook>');
  const content=lines.join('\n')+'\n';
  if(new TextEncoder().encode(content).byteLength>maxOutput)throw Error('Nội dung XML vượt giới hạn; tách Excel thành tệp nhỏ hơn.');
  return {content,sheets:names.length,cells:count,uncached};
 }
 async function process(file,XLSX,boundedZip){
  if(!file||file.size>maxBytes)throw Error('Chọn một tệp Excel tối đa 8 MiB.');
  const raw=await file.arrayBuffer(), kind=signature(file.name,raw);
  if(kind==='xlsx'){
   const read=await boundedZip({arrayBuffer:async()=>raw});
   if(!read.entries.includes('[Content_Types].xml')||!read.entries.includes('xl/workbook.xml')||read.entries.some(n=>/vbaProject\.bin$|^xl\/macrosheets\//i.test(n)))throw Error('Không nhận tệp chứa macro hoặc không đúng cấu trúc XLSX.');
   for(const k of read.entries){
    if(k.endsWith('/'))continue;
    const chunk=await read.take(k);
    if(/\.(?:xml|rels)$/i.test(k)&&/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(new TextDecoder().decode(chunk)))throw Error('Không nhận Excel chứa khai báo XML ngoài chuẩn.');
   }
  }
  const wb=XLSX.read(raw,{type:'array',cellFormula:true,cellNF:true,cellText:true,cellDates:false,cellStyles:true,sheetStubs:true,bookVBA:true});
  if(wb.vbaraw)throw Error('Không nhận tệp chứa macro.');
  return {...convert(wb,XLSX),filename:name(file.name)};
 }
 return {name,signature,convert,process,maxBytes};
})();
if(typeof module!=='undefined')module.exports=ExcelXml;

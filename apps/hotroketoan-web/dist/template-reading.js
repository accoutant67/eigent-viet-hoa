'use strict';
// Local text extraction only. No attachments or extracted text leave this browser.
const TemplateReading=(()=>{
 const MB=1024*1024;
 const MAX_BYTES=15*MB,MAX_IMAGE_PIXELS=12000000,MAX_PAGES=12,MAX_SCAN_PAGES=4,MAX_TEXT=80000;
 const VENDOR='/template-reading-vendor/';
 const ERR_QUALITY='Ảnh hoặc trang quét chưa đủ rõ để đọc đáng tin cậy. Hãy chụp thẳng, rõ chữ hoặc dùng bản Word/PDF có chữ.';
 const ERR_DECODER='Không mở được tệp trên trình duyệt này. Hãy kiểm tra tệp, mở bằng trình duyệt mới hơn hoặc dùng bản Word.';
 const PRIVACY='Tệp và văn bản nhận dạng chỉ được xử lý trên thiết bị này.';
 let ocrLibrary=null,reading=false;
 const strErrors={size:'Tệp phải có dữ liệu và không vượt quá 15 MB.',type:'Chỉ hỗ trợ PDF, ảnh PNG hoặc JPEG thực. Hãy đổi ảnh HEIC/WebP sang PNG hoặc JPEG.'};

 function ascii(b,off,text){return [...text].every((s,i)=>b[off+i]===s.charCodeAt(0));}
 function imageSize(b,type){
  const dv=new DataView(b.buffer,b.byteOffset,b.byteLength);
  let width,height;
  if(type==='png'){
   if(b.length<33||dv.getUint32(8)!==13||!ascii(b,12,'IHDR'))throw new Error(ERR_DECODER);
   width=dv.getUint32(16);height=dv.getUint32(20);
  }else{
   let i=2;
   // Skip JPEG metadata segments, stop at the first complete frame header.
   while(i+4<b.length && i<MB){
    if(b[i++]!==0xff)break;
    while(b[i]===0xff)i++;
    const marker=b[i++];
    if(marker===0xd9||marker===0xda)break;
    if(marker===0xd8||marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
    if(i+2>b.length)break;
    const length=dv.getUint16(i);
    if(length<2||i+length>b.length)break;
    if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
     if(length<8)break;
     height=dv.getUint16(i+3);width=dv.getUint16(i+5);break;
    }
    i+=length;
   }
  }
  if(!width||!height||width*height>MAX_IMAGE_PIXELS||width>10000||height>10000)throw new Error('Không xác minh được kích thước ảnh hoặc ảnh vượt 12 triệu điểm ảnh; hãy giảm kích thước trước.');
  return {width,height};
 }
 function classify(bytes,filename=''){
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>MAX_BYTES)throw new Error(strErrors.size);
  let ext='',type='';
  if(ascii(bytes,0,'%PDF-')){ext='pdf';type='pdf';}
  else if(bytes[0]===137&&ascii(bytes,1,'PNG')&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10){ext='png';type='image';}
  else if(bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff){ext='jpeg';type='image';}
  if(!type)throw new Error(strErrors.type);
  const suffix=filename.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  if(suffix&&suffix!==ext&&!(ext==='jpeg'&&suffix==='jpg'))throw new Error('Phần mở rộng không khớp định dạng thật của tệp. Hãy chọn đúng tệp PDF/PNG/JPEG.');
  return {type,ext,...(type==='image'?imageSize(bytes,ext):{})};
 }
 function clean(text){
  return String(text??'').normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim();
 }
 const valid=s=>(s.match(/[\p{L}\p{N}]/gu)||[]).length>=8;
 function pdfText(items){
  const lines=[];let line='',previous=null,layout=false;
  const flush=()=>{if(line.trim())lines.push(line.trimEnd());line='';previous=null;};
  for(const item of items){
   if(typeof item?.str!=='string')continue;
   const text=item.str,transform=item.transform;
   const pos=Array.isArray(transform)&&transform.length>=6?{x:transform[4],y:transform[5],size:Math.max(1,item.height||Math.abs(transform[3])||1),width:item.width||0}:null;
   if(previous&&pos){
    if(Math.abs(previous.y-pos.y)>Math.max(2,0.34*pos.size)||pos.x<previous.x-2){flush();}
    else if(text&&line&&!/\s$/.test(line)&&!/^\s/.test(text)){
     const gap=pos.x-(previous.x+previous.width);
     if(gap>Math.max(9,1.7*pos.size)){layout=true;line+='  ';}
     else if(gap>Math.max(1,0.11*pos.size))line+=' ';
    }else if(text&&line&&pos.x-(previous.x+previous.width)>Math.max(9,1.7*pos.size)){layout=true;}
   }else if(line&&text&&!/\s$/.test(line)&&!/^\s/.test(text))line+=' ';
   line+=text;
   if(pos&&text)previous=pos;
   if(item.hasEOL)flush();
  }
  flush();
  return {text:clean(lines.join('\n')),layout};
 }
 function checkedProgress(fn){return message=>{try{if(typeof fn==='function')fn(message);}catch{/* UI feedback does not control processing. */}};}
 function deadline(job,ms,label){let wait;return Promise.race([job,new Promise((_,reject)=>{wait=setTimeout(()=>reject(new Error(label)),ms);})]).finally(()=>clearTimeout(wait));}
 function vendorURL(name){return new URL(VENDOR+name,globalThis.location.href).href;}
 async function loadOcr(){
  if(globalThis.Tesseract?.createWorker)return globalThis.Tesseract;
  if(!ocrLibrary){
   ocrLibrary=new Promise((resolve,reject)=>{
    const e=globalThis.document.createElement('script');
    e.src=vendorURL('tesseract.min.js');e.async=true;
    e.onload=()=>globalThis.Tesseract?.createWorker?resolve(globalThis.Tesseract):reject(new Error(ERR_DECODER));
    e.onerror=()=>{e.remove();reject(new Error(ERR_DECODER));};
    globalThis.document.head.append(e);
   }).catch(e=>{ocrLibrary=null;throw e;});
  }
  return deadline(ocrLibrary,30000,'Không tải được bộ đọc ảnh cục bộ. Không gửi ảnh ra ngoài.');
 }
 async function makeOcr(progress){
  const api=await loadOcr();
  let expired=false;
  const pending=api.createWorker(['vie','eng'],1,{
   workerPath:vendorURL('worker.min.js'),corePath:vendorURL('tesseract-core-lstm.js'),
   langPath:vendorURL('').replace(/\/$/,''),
   workerBlobURL:false,cacheMethod:'none',gzip:true,
   logger:m=>{if(m.status==='recognizing text'&&Number.isFinite(m.progress))progress('Đang nhận dạng chữ trên thiết bị… '+Math.min(100,Math.max(0,Math.round(m.progress*100)))+'%');},
   errorHandler:()=>{}
  }).then(async worker=>{if(expired){await worker.terminate();throw new Error(ERR_DECODER);}return worker;});
  try{return await deadline(pending,90000,'Tải bộ nhận dạng cục bộ quá lâu. Hãy thử lại khi kết nối ổn định.');}
  catch(e){expired=true;throw e;}
 }
 async function ocrPage(worker,image){
  const reply=await deadline(worker.recognize(image),60000,'Nhận dạng ảnh quá lâu. Hãy dùng ảnh gọn và rõ hơn.');
  const text=clean(reply?.data?.text),confidence=Number(reply?.data?.confidence);
  if(!valid(text)||!Number.isFinite(confidence)||confidence<55)throw new Error(ERR_QUALITY);
  return {text,confidence:Math.round(confidence),method:'ocr'};
 }
 function result(type,pages,warnings){
  const text=pages.map(p=>p.text).join('\n\n').trim();
  if(text.length>MAX_TEXT)throw new Error('Tệp có quá nhiều chữ; hãy tách bộ mẫu thành các phần nhỏ rồi đọc lại.');
  if(!valid(text))throw new Error(ERR_QUALITY);
  return {type,pages,text,warnings:[...new Set(warnings)],requiresReview:true};
 }
 async function readImage(bytes,progress){
  progress('Đang chuẩn bị bộ nhận dạng ảnh cục bộ…');
  let worker;
  try{
   worker=await makeOcr(progress);
   const p=await ocrPage(worker,bytes);
   return result('image',[{number:1,...p}],[
    'Ảnh được nhận dạng thành văn bản, không chép lại bố cục hay ô mẫu. Cần soát và sửa theo ảnh gốc trước khi xuất Word.',
    'Kiểm từng số, mã, dấu tiếng Việt; không suy diễn nét mờ.',
    ...(p.confidence<85?['Điểm nhận dạng thấp; hãy soát từng dòng hoặc chụp lại.']:[]),PRIVACY
   ]);
  }catch(e){if(e instanceof Error&&/[À-ỹ]/u.test(e.message))throw e;throw new Error(ERR_DECODER);}
  finally{if(worker)await Promise.resolve().then(()=>worker.terminate()).catch(()=>{});}
 }
 async function readPdf(bytes,progress){
  let loading,doc,worker;
  const warnings=['PDF được trích chữ thành văn bản, không tái tạo bảng, dấu mộc, chữ ký hoặc bố cục chính xác. Cần đối chiếu từng trang bản gốc trước khi xuất Word.',PRIVACY];
  try{
   progress('Đang tải bộ đọc PDF cục bộ…');
   const module=await deadline(import(vendorURL('pdf.min.mjs')),30000,'Không tải được bộ đọc PDF cục bộ.');
   module.GlobalWorkerOptions.workerSrc=vendorURL('pdf.worker.min.mjs');
   loading=module.getDocument({data:bytes,isEvalSupported:false,useWasm:false,disableFontFace:true,useSystemFonts:false,stopAtErrors:true,cMapUrl:vendorURL('cmaps/'),cMapPacked:true,standardFontDataUrl:vendorURL('standard_fonts/')});
   doc=await deadline(loading.promise,35000,'PDF mất quá lâu để mở; hãy tách tệp mẫu thành các phần nhỏ.');
   if(doc.numPages>MAX_PAGES||doc.numPages<1)throw new Error('PDF tối đa 12 trang; hãy tách tệp trước khi đọc.');
   const pages=[];let scanCount=0,total=0;
   for(let i=1;i<=doc.numPages;i++){
    progress('Đang đối chiếu chữ PDF trang '+i+'/'+doc.numPages+'…');
    const page=await deadline(doc.getPage(i),20000,'Không mở được một trang PDF.');
    const native=pdfText((await deadline(page.getTextContent(),20000,'Trang PDF mất quá lâu để đọc.')).items);
    let data;
    if(valid(native.text)){
     data={text:native.text,method:'text'};
     if(native.layout)warnings.push('Có dấu hiệu nhiều cột/ô đã thành dòng chữ. Không dùng thứ tự văn bản để suy ra dữ liệu của bảng.');
     if(/[\ufffd\u0000]/.test(native.text))warnings.push('Có ký tự không giải mã được. Không điền đoán.');
    }else{
     if(++scanCount>MAX_SCAN_PAGES)throw new Error('PDF có hơn 4 trang quét; hãy tách thành các phần nhỏ hoặc tìm bản có chữ.');
     progress('Đang nhận dạng trang quét '+i+'/'+doc.numPages+' trên thiết bị…');
     if(!worker)worker=await makeOcr(progress);
     const raw=page.getViewport({scale:1});
     if(!Number.isFinite(raw.width*raw.height)||raw.width<=0||raw.height<=0)throw new Error(ERR_DECODER);
     const scale=Math.min(2.4,2400/Math.max(raw.width,raw.height),Math.sqrt(4200000/(raw.width*raw.height)));
     const viewport=page.getViewport({scale});
     const canvas=globalThis.document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
     const context=canvas.getContext('2d');
     if(!context)throw new Error(ERR_DECODER);
     const rendering=page.render({canvasContext:context,viewport,annotationMode:0});
     try{await deadline(rendering.promise,25000,'Không dựng được ảnh tài liệu PDF.');data=await ocrPage(worker,canvas);}
     catch(e){rendering.cancel();throw e;}
     finally{canvas.width=canvas.height=0;}
     warnings.push('Có trang quét đã nhận dạng chữ bằng OCR. Cần kiểm từ ảnh gốc, đặc biệt mã, ngày tháng và số tiền.');
     if(data.confidence<85)warnings.push('Có trang quét nhận dạng điểm thấp; nên đối chiếu từng dòng hoặc đổi bản rõ hơn.');
    }
    total+=data.text.length;
    if(total>MAX_TEXT)throw new Error('Tệp có quá nhiều chữ; hãy tách bộ mẫu thành các phần nhỏ rồi đọc lại.');
    pages.push({number:i,...data});page.cleanup();
   }
   return result('pdf',pages,warnings);
  }catch(e){
   if(e?.name==='PasswordException')throw new Error('PDF đang đặt mật khẩu. Hãy dùng một bản PDF đọc được không đặt mật khẩu.');
   if(e instanceof Error&&/[À-ỹ]/u.test(e.message))throw e;
   throw new Error(ERR_DECODER);
  }finally{
   if(worker)await Promise.resolve().then(()=>worker.terminate()).catch(()=>{});
   if(doc||loading)await Promise.resolve().then(()=>(doc||loading).destroy()).catch(()=>{});
  }
 }
 async function read(file,{onProgress}={}){
  if(!file||typeof file.arrayBuffer!=='function'||!Number.isFinite(file.size)||file.size<1||file.size>MAX_BYTES)throw new Error(strErrors.size);
  if(!globalThis.document||!globalThis.location||!globalThis.Worker)throw new Error('Trình duyệt này chưa hỗ trợ đọc mẫu trên thiết bị.');
  if(reading)throw new Error('Đang đọc một mẫu trên thiết bị. Đợi bước này kết thúc trước khi đổi tệp.');
  reading=true;
  try{
   const progress=checkedProgress(onProgress);
   progress('Đang kiểm định dạng và kích thước tệp…');
   const bytes=new Uint8Array(await file.arrayBuffer());
   const kind=classify(bytes,file.name??'');
   return await (kind.type==='pdf'?readPdf(bytes,progress):readImage(bytes,progress));
  }finally{reading=false;}
 }
 return Object.freeze({read,classify,pdfText,limits:Object.freeze({maxBytes:MAX_BYTES,maxImagePixels:MAX_IMAGE_PIXELS,maxPdfPages:MAX_PAGES,maxScannedPages:MAX_SCAN_PAGES})});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=TemplateReading;

'use strict';
// Allow only the previously sanitized, named synthetic frames. Refuse original company workbooks.
const BctcFrameImport=(()=>{
 const frames=[
  ['CDKT',106,176,'3471dbf18887945fff59f374c86a5e17855062d1a495e0f382d2b3b2268fa155','eeb6380ca4b4c3271fe45c4969139edd5bc608666295cc82e11ae3a486a75b03'],
  ['KQKD',30,18,'6151e7106337fec90def7acdbdd72a8bc3957244a0bb4d267b4c7ca06f014478','b67c7fbb89a255a5f2afdb28bab9ba606f0739c2dfdfd3466ce4f366f5e303eb'],
  ['LCTT',41,27,'0f663f28a8a18ba1126cce19a1de56c2d5de892009075a1737287d6ff3a47f1b','8343fa36084a5f1a1c5f01bc5a9bce76aaaaf52a0afc18f89939652e86a8efe0']
 ];
 const {zipReader,xmlDoc,els}=VatInput;
 const rowOf=c=>+c.slice(1);
 async function read(file,index){
  const [id,end,count,...allow]=frames[index];
  if(!file||! /\.xlsx$/i.test(file.name)||!file.size||file.size>1048576)throw Error(id+': chọn đúng bản Excel giả lập đã duyệt.');
  const buffer=await file.arrayBuffer();
  if(buffer.byteLength!==file.size)throw Error(id+': không đọc trọn tệp.');
  const hex=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('');
  if(!allow.includes(hex))throw Error(id+': không đúng bản giả lập đã duyệt. Không nạp mẫu doanh nghiệp thật hoặc mẫu bị đổi.');
  const zip=await zipReader({arrayBuffer:async()=>buffer});
  const key='xl/worksheets/sheet1.xml',parts={};
  const decode=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
  for(const k of zip.entries)parts[k]=await zip.take(k);
  parts[key]=decode.decode(parts[key]);
  const workbook=xmlDoc(decode.decode(parts['xl/workbook.xml']));
  if(els(workbook,'sheet')[0]?.getAttribute('name')!=='IN')throw Error(id+': thiếu sheet IN đã duyệt.');
  const strings=els(xmlDoc(decode.decode(parts['xl/sharedStrings.xml'])),'si').map(n=>els(n,'t').map(t=>t.textContent).join(''));
  const cells=new Map(els(xmlDoc(parts[key]),'c').map(t=>[t.getAttribute('r'),t]));
  const cellValue=c=>els(c,'v')[0]?.textContent??'';
  const codeOf=c=>c?(c.getAttribute('t')==='s'?strings[+cellValue(c)]:cellValue(c)):'';
  const slots=new Map();
  for(const [a,c] of cells){
   if(!(id==='CDKT'?/^[DE]\d+$/:/^D\d+$/).test(a??''))continue;
   const row=rowOf(a);
   if(row<11||row>end|| (c.getAttribute('t')&&!['n'].includes(c.getAttribute('t'))))continue;
   const code=codeOf(cells.get('B'+row)),v=cellValue(c),fx=els(c,'f')[0]?.textContent??null;
   if((id==='CDKT'?/^\d{3}$/:/^\d{2}$/).test(code)&&/^[-+]?\d+$/.test(v))slots.set(a,{cell:a,code,fx});
  }
  if(slots.size!==count)throw Error(id+': lệch số vị trí đã kiểm.');
  let updates=0;
  parts[key]=parts[key].replace(/(<(?:x:)?c\s+r="([DE][1-9]\d{0,3})"[^>]*?(?<!\/)>)([\s\S]*?)(<\/(?:x:)?c>)/g,(all,first,a,middle,last)=>{
   if(!slots.has(a))return all;
   if(/<(?:x:)?c(?:\s|>)/.test(middle))throw Error(id+': ô vượt biên.');
   const v=middle.replace(/(<(?:x:)?v>)[-+]?\d+(<\/(?:x:)?v>)/g,(_,x,y)=>{updates++;return x+'SLOT_'+a+y;});
   return first+v+last;
  });
  if(updates!==count)throw Error(id+': lệch số ô có thể điền.');
  return {id,name:id+'-theo-khung-gia-lap-KHONG-NOP.xlsx',slots:[...slots.values()],parts};
 }
 return {read};
})();

'use strict';
const BctcTemplate=(()=>{
 const groups=['TAI_SAN','NO_PHAI_TRA','VON_CHU_SO_HUU'];
 const S='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const max=8*1024*1024, address=/^[A-Z]{1,3}[1-9]\d{0,6}$/;
 const clean=s=>String(s??'').trim().normalize('NFC');
 const elements=(doc,key)=>Array.from(doc.getElementsByTagNameNS('*',key));
 const rowNo=x=>x.replace(/^[A-Z]+/,'');
 function plan(mapping,review){
  if(!review?.out||review.issues?.length||review.difference?.opening!==0n||review.difference?.closing!==0n||
    !review.sourceControl||Object.values(review.sourceControl).some(x=>x!==0n))throw Error('Chỉ điền mẫu khi bảng cân đối đã hết ngoại lệ và cân hai vế.');
  if(!Array.isArray(mapping)||mapping.length!==3||new Set(mapping.map(x=>x.group)).size!==3)throw Error('Cần đúng ba dòng ánh xạ đã duyệt cho tài sản, nợ phải trả và vốn chủ sở hữu.');
  const sheet=clean(mapping[0]?.sheet), used=new Set();
  if(!sheet||sheet.length>31)throw Error('Cần tên sheet đích chính xác.');
  const write=mapping.map(x=>{
   if(!groups.includes(x.group)||clean(x.sheet)!==sheet||!clean(x.label)||clean(x.label).length>250)throw Error('Nhóm và nhãn chỉ tiêu phải rõ, cùng một sheet.');
   const [labelCell,opening,closing]=['labelCell','opening','closing'].map(k=>clean(x[k]).toUpperCase());
   if([labelCell,opening,closing].some(c=>!address.test(c)||used.has(c))||new Set([labelCell,opening,closing]).size!==3||
      rowNo(labelCell)!==rowNo(opening)||rowNo(labelCell)!==rowNo(closing))throw Error('Địa chỉ phải khác nhau và cùng hàng với nhãn đã duyệt.');
   [labelCell,opening,closing].forEach(c=>used.add(c));
   const totals=review.groups?.[x.group];
   for(const v of [totals?.opening,totals?.closing])if(typeof v!=='bigint'||v>999999999999999n||v< -999999999999999n)throw Error('Số ngoài khả năng lưu chính xác của Excel (15 chữ số).');
   return {labelCell,label:clean(x.label),opening,closing,totals};
  });
  return {sheet,write};
 }
 function textAt(c,strings){
  if(!c)return '';
  const kind=c.getAttribute('t'), values=elements(c,'v');
  if(kind==='s'){const i=values[0]?.textContent;if(!/^\d+$/.test(i??''))return '';return strings[Number(i)]??'';}
  if(kind==='inlineStr')return elements(c,'t').map(t=>t.textContent).join('');
  return values[0]?.textContent??'';
 }
 function inMerge(target,range){
  const parts=range.split(':');
  const pos=s=>{if(!address.test(s))throw Error('Vùng gộp ô trong mẫu không hợp lệ.');const col=s.replace(/\d/g,'');return [...col].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);};
  if(parts.length!==2)return target===range;
  const [a,b]=parts,r=+rowNo(target);
  return r>=+rowNo(a)&&r<=+rowNo(b)&&pos(target)>=pos(a)&&pos(target)<=pos(b);
 }
 function patch(sheetXml,p,strings,xmlDoc,serializer){
  const doc=xmlDoc(sheetXml);if(doc.documentElement.namespaceURI!==S||doc.documentElement.localName!=='worksheet'||elements(doc,'sheetProtection').length)throw Error('Sheet đích không phải mẫu mở để điền.');
  const cells=new Map();
  for(const c of elements(doc,'c')){const ref=c.getAttribute('r');if(cells.has(ref))throw Error('Mẫu có địa chỉ ô bị lặp.');cells.set(ref,c);}
  const merges=elements(doc,'mergeCell').map(e=>e.getAttribute('ref')??'');
  for(const item of p.write){
   const label=cells.get(item.labelCell);
   if(!label||elements(label,'f').length||clean(textAt(label,strings))!==item.label)throw Error('Nhãn không khớp mẫu ở ô '+item.labelCell+'. Không điền tệp.');
   for(const k of ['opening','closing']){
    const name=item[k],c=cells.get(name);
    if(!c||c.children.length||c.textContent.trim()||c.getAttribute('t')&&!['n'].includes(c.getAttribute('t'))||merges.some(r=>inMerge(name,r)))throw Error('Ô '+name+' không phải ô số trống đã tạo sẵn (không thay số, công thức hay vùng gộp).');
    const v=doc.createElementNS(S,'v');v.textContent=String(item.totals[k]);c.append(v);
   }
  }
  return serializer.serializeToString(doc);
 }
 async function fill(file,mapping,reconciliation,deps={}){
  const p=plan(mapping,reconciliation),input=deps.input??VatInput,zip=deps.zip??VatDraft.zip;
  const serial=deps.serializer??new XMLSerializer();
  if(!file||!/\.xlsx$/i.test(file.name)||!file.size||file.size>max)throw Error('Chọn mẫu Excel .xlsx trống, tối đa 8 MiB.');
  const read=await input.zipReader(file);
  if(read.entries.length>200||read.entries.some(n=>/vbaProject|macrosheet|externalLinks|connections\.xml|^_xmlsignatures|^customxml\/|^xl\/embeddings\//i.test(n)))throw Error('Không điền mẫu chứa macro, tệp nhúng, liên kết ngoài, chữ ký hoặc kết nối dữ liệu.');
  const workbook=input.xmlDoc(await read('xl/workbook.xml')), rels=input.xmlDoc(await read('xl/_rels/workbook.xml.rels'));
  const found=elements(workbook,'sheet').filter(s=>s.getAttribute('name')===p.sheet);
  if(found.length!==1||found[0].getAttribute('state')&&!['visible'].includes(found[0].getAttribute('state')))throw Error('Không thấy duy nhất một sheet đích đang hiển thị.');
  const id=Array.from(found[0].attributes).find(a=>a.localName==='id'&&a.namespaceURI)?.value;
  const rel=elements(rels,'Relationship').filter(r=>r.getAttribute('Id')===id&&r.getAttribute('Type')?.endsWith('/worksheet')&&!r.getAttribute('TargetMode'));
  if(rel.length!==1)throw Error('Không tìm thấy quan hệ sheet trong mẫu.');
  const link=rel[0].getAttribute('Target')?.replace(/^\/xl\//,'')??'';
  if(!/^worksheets\/sheet[1-9]\d*\.xml$/.test(link))throw Error('Đường dẫn sheet trong mẫu chưa hỗ trợ.');
  const target='xl/'+link,body=Object.create(null);
  for(const f of read.entries){if(!f.endsWith('/'))body[f]=await read.take(f);}
  if(!body[target])throw Error('Thiếu sheet cần điền.');
  const dec=new TextDecoder('utf-8',{fatal:true});
  const strings=body['xl/sharedStrings.xml']?elements(input.xmlDoc(dec.decode(body['xl/sharedStrings.xml'])),'si').map(t=>elements(t,'t').map(e=>e.textContent).join('')):[];
  body[target]=new TextEncoder().encode(patch(dec.decode(body[target]),p,strings,input.xmlDoc,serial));
  const bytes=zip(body),blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  return {blob,name:'BCTC-soat-xet-ban-sao.xlsx',cellsWritten:6};
 }
 function demo(){
  const sheet='Mau thu', labels=['Tài sản (soát xét)','Nợ phải trả (soát xét)','Vốn chủ sở hữu (soát xét)'];
  const mapping=labels.map((label,i)=>({sheet,group:groups[i],label,labelCell:'A'+(i+2),opening:'B'+(i+2),closing:'C'+(i+2)}));
  const prefix='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const rel='http://schemas.openxmlformats.org/package/2006/relationships';
  const bytes=VatDraft.zip({
   '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
   '_rels/.rels':'<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+prefix+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
   'xl/workbook.xml':'<workbook xmlns="'+S+'" xmlns:r="'+prefix+'"><sheets><sheet name="'+sheet+'" sheetId="1" r:id="rId1"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>',
   'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+prefix+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
   'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+S+'"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>MẪU GIẢ LẬP — KHÔNG NỘP</t></is></c></row>'+mapping.map((m,i)=>'<row r="'+(i+2)+'"><c r="'+m.labelCell+'" t="inlineStr"><is><t>'+m.label+'</t></is></c><c r="'+m.opening+'"/><c r="'+m.closing+'"/></row>').join('')+'<row r="5"><c r="A5" t="inlineStr"><is><t>Tổng hai nguồn (công thức)</t></is></c><c r="B5"><f>B3+B4</f></c><c r="C5"><f>C3+C4</f></c></row></sheetData></worksheet>'
  });
  return {file:new File([bytes],'Mau-thu-BCTC-khong-nop.xlsx'),mapping};
 }
 return {fill,plan,patch,demo};
})();
if(typeof module!=='undefined')module.exports=BctcTemplate;

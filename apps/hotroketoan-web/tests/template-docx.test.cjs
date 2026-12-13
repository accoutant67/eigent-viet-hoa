'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {deflateRawSync}=require('node:zlib');
const {TemplateDocx}= {TemplateDocx:require('../dist/template-docx')};
const {zip}=require('../dist/vat-engine');

const NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const relTypes='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const ct='<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
const relationships=(s)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+s+'</Relationships>';
const mainrel=relationships('<Relationship Id="rId1" Type="'+relTypes+'officeDocument" Target="word/document.xml"/>');
const document=(s)=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="'+NS+'"><w:body>'+s+'</w:body></w:document>';
const para=(s)=>'<w:p><w:r><w:t>'+s+'</w:t></w:r></w:p>';
const base=(s)=>({'[Content_Types].xml':ct,'_rels/.rels':mainrel,'word/document.xml':document(s)});
const buf=(lo)=>Buffer.from(lo);
const rmain='word/document.xml';
const valid=()=>base(para('Kính gửi: {{KINH_GUI}}')+para('CÔNG TY: {{TEN_CONG_TY}}'));
const values={KINH_GUI:'Cơ quan &amp; <A>',TEN_CONG_TY:'Công ty Giả Lập'};
const unzipStored=(u)=>{
 const out={};let i=0;const b=buf(u);
 while(b.readUInt32LE(i)===0x04034b50){const nl=b.readUInt16LE(i+26),xl=b.readUInt16LE(i+28),nb=b.readUInt32LE(i+18),from=i+30+nl+xl;out[b.subarray(i+30,i+30+nl).toString()]=b.subarray(from,from+nb);i=from+nb;}
 return out;
};
test('Explicit Word markers discovered, escaped and filled without changing the original or other OOXML parts',async()=>{
 const v={...valid(),'docProps/core.xml':'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"/>'},original=zip(v);
 const intro=await TemplateDocx.inspect(original);
 assert.deepEqual(intro.keys,['KINH_GUI','TEN_CONG_TY']);assert.deepEqual(intro.unknown,[]);assert.equal(intro.counts.KINH_GUI,1);
 const filled=await TemplateDocx.fill(original,values,zip),out=unzipStored(filled.bytes);
 assert.match(out[rmain].toString(),/Cơ quan &amp;amp; &lt;A&gt;/);
 assert.match(out[rmain].toString(),/Công ty Giả Lập/);
 assert.equal(out['docProps/core.xml'].toString(),v['docProps/core.xml']);
 for(const k of ['[Content_Types].xml','_rels/.rels'])assert.equal(out[k].toString(),v[k]);
 assert.match(unzipStored(original)[rmain].toString(),/\{\{KINH_GUI\}\}/);
});
test('Split tokens across adjacent Word runs, repeat tokens, keep styles and allow an empty trailing text run',async()=>{
 const s='<w:p w:rsidR="01"><w:r><w:rPr><w:b/></w:rPr><w:t>Trước {{TEN_</w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>CONG_TY}} sau {{TEN_CONG_TY}}</w:t></w:r></w:p>';
 const v=await TemplateDocx.fill(zip(base(s)),values,zip);
 const out=unzipStored(v.bytes)[rmain].toString();
 assert.equal(v.counts.TEN_CONG_TY,2);
 assert.ok(out.includes('<w:rPr><w:b/></w:rPr><w:t xml:space="preserve">Trước Công ty Giả Lập</w:t>'));
 assert.ok(out.includes('<w:rPr><w:i/></w:rPr><w:t xml:space="preserve"> sau Công ty Giả Lập</w:t>'));
 assert.ok(out.includes('w:rsidR="01"'));
});
test('Unchanged parts stay byte-identical; paragraph markings and independent header replacement preserved',async()=>{
 const v=valid();
 v['word/header1.xml']='<w:hdr xmlns:w="'+NS+'">'+para('{{NGAY_LAP}}')+'</w:hdr>';
 v['word/settings.xml']='<w:settings xmlns:w="'+NS+'"><w:defaultTabStop w:val="720"/></w:settings>';
 v['word/_rels/document.xml.rels']=relationships('<Relationship Id="rId5" Type="'+relTypes+'header" Target="header1.xml"/>');
 const z=await TemplateDocx.fill(zip(v),{...values,NGAY_LAP:'04/12/2026'},zip),out=unzipStored(z.bytes);
 assert.match(out['word/header1.xml'].toString(),/>04\/12\/2026</);
 assert.equal(out['word/settings.xml'].toString(),v['word/settings.xml']);
 assert.equal(out['word/_rels/document.xml.rels'].toString(),v['word/_rels/document.xml.rels']);
});
test('Ordinary textual zero, multiple lines and tabs are preserved using inert Word markup',async()=>{
 const v=await TemplateDocx.fill(zip(base(para('{{NOI_DUNG}}')+para('{{LUONG_MOI}}'))),{NOI_DUNG:'I.\r\nII.\tChi tiết',LUONG_MOI:0},zip);
 assert.match(unzipStored(v.bytes)[rmain].toString(),/I\.<\/w:t><w:br\/><w:t xml:space="preserve">II\.<\/w:t><w:tab\/><w:t xml:space="preserve">Chi tiết<\/w:t>/);
 assert.match(unzipStored(v.bytes)[rmain].toString(),/>0<\/w:t>/);
});
test('Markers missing from data, unknown labels and unmarked templates are different failures',async()=>{
 const wrong=zip(base(para('{{MA_KHAC}}')));
 assert.deepEqual((await TemplateDocx.inspect(wrong)).unknown,['MA_KHAC']);
 await assert.rejects(()=>TemplateDocx.fill(wrong,{},zip),/MA_KHAC/);
 await assert.rejects(()=>TemplateDocx.fill(zip(valid()),{KINH_GUI:'   '},zip),/KINH_GUI, TEN_CONG_TY/);
 const plain=zip(base(para('Công văn thông thường')));
 assert.deepEqual((await TemplateDocx.inspect(plain)).keys,[]);
 await assert.rejects(()=>TemplateDocx.fill(plain,values,zip),/không có dấu/);
});
test('Markers cannot extend across paragraphs or hard inline breaks, malformed brace marker fails closed',async()=>{
 for(const s of [para('{{TEN_')+para('CONG_TY}}'),'<w:p><w:r><w:t>{{TEN_</w:t><w:tab/><w:t>CONG_TY}}</w:t></w:r></w:p>',para('{{ TEN CONG TY }}')])
  await assert.rejects(()=>TemplateDocx.inspect(zip(base(s))),/sai cú pháp/);
});
test('Blocked template types: non-Word, protection, dynamic fields, tracked amendments and opaque package parts',async()=>{
 const dynamic=base(para('Dữ liệu')+'<w:p><w:r><w:instrText>PAGE</w:instrText></w:r></w:p>');
 const tracked=base('<w:p><w:ins w:id="1"><w:r><w:t>Thêm</w:t></w:r></w:ins></w:p>');
 const protection={...valid(),'word/settings.xml':'<w:settings xmlns:w="'+NS+'"><w:documentProtection w:enforcement="true"/></w:settings>'};
 const opaque={...valid(),'customXml/item1.xml':'<root/>'};
 const docm={...valid(),'[Content_Types].xml':ct.replace('document.main+xml','macroEnabled.main+xml')};
 for(const f of [dynamic,tracked,protection,opaque,docm])await assert.rejects(()=>TemplateDocx.inspect(zip(f)),/không hỗ trợ/);
 await assert.rejects(()=>TemplateDocx.inspect({name:'anh.png',size:250,arrayBuffer:async()=>new ArrayBuffer(250)}),/Không đọc/);
});
test('Relationship referring outside the current package is not retained and an internal absent part is blocked',async()=>{
 const external={...valid(),'word/_rels/document.xml.rels':relationships('<Relationship Id="id" Type="'+relTypes+'hyperlink" TargetMode="External" Target="https://example.invalid/normal-reference"/>')};
 await assert.rejects(()=>TemplateDocx.inspect(zip(external)),/không hỗ trợ/);
 const orphan={...valid(),'word/_rels/document.xml.rels':relationships('<Relationship Id="id" Type="'+relTypes+'header" Target="header1.xml"/>')};
 await assert.rejects(()=>TemplateDocx.inspect(zip(orphan)),/Không đọc/);
});
test('Wrong package bytes, CRC failure, incorrect part XML, invalid Unicode input and oversized file are refused',async()=>{
 const b=zip(valid());const changed=b.slice();
 const idx=buf(changed).indexOf(buf('Kính gửi'));assert.ok(idx>=0);changed[idx]=0x51;
 await assert.rejects(()=>TemplateDocx.inspect(changed),/Không đọc/);
 await assert.rejects(()=>TemplateDocx.inspect(Uint8Array.from([0,9,5,1])),/Không đọc/);
 const xml={...valid(),[rmain]:document('<w:p><w:r><w:t>chưa đóng</w:t></w:p>')};
 await assert.rejects(()=>TemplateDocx.inspect(zip(xml)),/Không đọc/);
 await assert.rejects(()=>TemplateDocx.fill(b,{...values,TEN_CONG_TY:'Ngắt\u0000dòng'},zip),/không thể điền/);
 let read=false;
 await assert.rejects(()=>TemplateDocx.inspect({name:'huge.docx',size:11*1024*1024,arrayBuffer:async()=>{read=true;return b.buffer;}}),/Không đọc/);
 assert.equal(read,false);
});
test('Deflated .docx ZIP entries are read with bounded browser-compatible expansion',async()=>{
 const stored=buf(zip(valid())),parts=unzipStored(stored);
 let at=0,offset=0;const chunks=[],centers=[];
 for(const [n,plain] of Object.entries(parts)){
  const name=Buffer.from(n),raw=deflateRawSync(plain),h=Buffer.from(stored.subarray(at,at+30+name.length));
  h.writeUInt16LE(8,8);h.writeUInt32LE(raw.length,18);
  const center=Buffer.alloc(46+name.length);center.writeUInt32LE(0x02014b50);center.writeUInt16LE(20,4);center.writeUInt16LE(20,6);center.writeUInt16LE(0x800,8);center.writeUInt16LE(8,10);center.writeUInt32LE(h.readUInt32LE(14),16);center.writeUInt32LE(raw.length,20);center.writeUInt32LE(plain.length,24);center.writeUInt16LE(name.length,28);center.writeUInt32LE(offset,42);name.copy(center,46);
  chunks.push(h,raw);centers.push(center);at+=h.length+plain.length;offset+=h.length+raw.length;
 }
 const eos=Buffer.alloc(22);eos.writeUInt32LE(0x06054b50);eos.writeUInt16LE(centers.length,8);eos.writeUInt16LE(centers.length,10);eos.writeUInt32LE(centers.reduce((p,q)=>p+q.length,0),12);eos.writeUInt32LE(offset,16);
 const doc=Buffer.concat([...chunks,...centers,eos]);
 assert.deepEqual((await TemplateDocx.inspect(doc)).keys,['KINH_GUI','TEN_CONG_TY']);
});


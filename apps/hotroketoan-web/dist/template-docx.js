'use strict';
/* Local-only, deliberately narrow Word template intake. Nothing from the package is
 * evaluated or rendered on the web. Marker replacements are XML-escaped data. */
const TemplateDocx=(()=>{
 const keys=Object.freeze(['TEN_CONG_TY','MA_SO_THUE','DIA_CHI','KINH_GUI','NGUOI_DAI_DIEN','DIA_DANH','NGAY_LAP','NOI_DUNG','CHUC_DANH','HO_SO_DINH_KEM','TEN_HO_SO','NGAY_HIEU_LUC','TEN_NHAN_VIEN','LUONG_CU','LUONG_MOI','CHUC_VU','SO_VAN_BAN']);
 const allowed=new Set(keys),MiB=1024*1024, decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}),enc=new TextEncoder();
 const PACKAGE='Không đọc được gói .docx an toàn. Dùng tệp Word .docx chuẩn, không mật khẩu.';
 const FEATURE='Mẫu chứa thành phần Word không hỗ trợ (macro, liên kết ngoài, đối tượng nhúng hoặc trường động).';
 const WORD='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
 const stock=Object.freeze({'customXml/item1.xml':'a86086ffc5d8e83ebd6c71a55d1d2efaa31b137977f5f3a752366e1023612144','customXml/_rels/item1.xml.rels':'1ca6c9a64edcebe24ee703a54403611b322d96da33371779e742d2d3f7ed7a6c','customXml/itemProps1.xml':'c542307b13ec29a8b546217bb37936ab4822e044b265d2952985ec3d6afed24e'});
 const partRe=/^(?:docProps\/thumbnail\.jpeg|\[Content_Types\]\.xml|_rels\/\.rels|docProps\/(?:core|app|custom)\.xml|word\/(?:document|styles|stylesWithEffects|settings|webSettings|fontTable|numbering|footnotes|endnotes|header[1-9]\d*|footer[1-9]\d*)\.xml|word\/_rels\/(?:document|styles|settings|fontTable|footnotes|endnotes|header[1-9]\d*|footer[1-9]\d*)\.xml\.rels|word\/theme\/theme[1-9]\d*\.xml|word\/media\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|gif|bmp|tiff?))$/;
 const textPart=/^word\/(?:document|footnotes|endnotes|header[1-9]\d*|footer[1-9]\d*)\.xml$/;
 const badElements=new Set(['altChunk','object','oleObject','OLEObject','subDoc','attachedTemplate','mailMerge','instrText','fldSimple','fldChar','ffData','control','ins','del','moveFrom','moveTo','trackRevisions','customXml','pict','sdt','dataBinding','documentProtection','writeProtection','revisionView','AlternateContent','contentPart']);
 const breakElements=new Set(['p','br','cr','tab','drawing','sym','footnoteReference','endnoteReference','hyperlink','noBreakHyphen','softHyphen','separator','continuationSeparator','lastRenderedPageBreak']);
 const supportedRelations=new Set(['officeDocument','core-properties','extended-properties','custom-properties','styles','stylesWithEffects','settings','webSettings','fontTable','numbering','footnotes','endnotes','header','footer','theme','image','thumbnail','customXml','customXmlProps']);
 const goodMime=/^(?:application\/(?:xml|vnd\.openxmlformats-package\.(?:relationships|core-properties)\+xml|vnd\.openxmlformats-officedocument\.(?:extended-properties|custom-properties|theme|customXmlProperties|wordprocessingml\.(?:document\.main|styles|settings|webSettings|fontTable|numbering|header|footer|footnotes|endnotes))\+xml|vnd\.ms-word\.stylesWithEffects\+xml)|image\/(?:png|jpeg|gif|bmp|tiff))$/;
 const fail=()=>{throw Error(PACKAGE);};
 const feature=()=>{throw Error(FEATURE);};
 const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
 function crc(buf){let v=0xffffffff;for(const n of buf)v=crcTable[(v^n)&255]^(v>>>8);return (v^0xffffffff)>>>0;}
 function checkedDecode(bytes){try{return decoder.decode(bytes);}catch{fail();}}
 function checkExtra(d,start,len){
  const end=start+len;
  while(start<end){if(start+4>end)fail();const k=d.getUint16(start,true),n=d.getUint16(start+2,true);start+=4;if(start+n>end||[0x0001,0x0017,0x7075,0x9901].includes(k))fail();start+=n;}
 }
 async function expand(raw,size,method){
  if(method===0){if(raw.length!==size)fail();return raw;}
  let decoderStream;try{decoderStream=new DecompressionStream('deflate-raw');}catch{throw Error('Trình duyệt chưa hỗ trợ giải nén .docx. Hãy thử Safari hoặc Chrome đã cập nhật.');}
  const reader=new Blob([raw]).stream().pipeThrough(decoderStream).getReader(),out=new Uint8Array(size);let at=0;
  try{for(let x=await reader.read();!x.done;x=await reader.read()){if(x.value.length+at>size)fail();out.set(x.value,at);at+=x.value.length;}}
  catch{fail();}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  if(at!==size)fail();return out;
 }
 async function filesOf(file){
  const fromFile=file&&typeof file.arrayBuffer==='function'&&!ArrayBuffer.isView(file);
  if(fromFile&&((typeof file.name==='string'&&!/\.docx$/i.test(file.name))||!(file.size>0&&file.size<=10*MiB)))fail();
  let b=fromFile?await file.arrayBuffer():file;
  if(b instanceof ArrayBuffer)b=new Uint8Array(b);
  if(!(b instanceof Uint8Array)||b.length<22||b.length>10*MiB||(fromFile&&b.length!==file.size))fail();
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength),u=(p)=>d.getUint16(p,true),v=(p)=>d.getUint32(p,true);
  let e=b.length-22;
  while(e>=Math.max(0,b.length-65557)&&!(v(e)===0x06054b50&&e+22+u(e+20)===b.length))e--;
  if(e<Math.max(0,b.length-65557)||u(e+4)||u(e+6)||u(e+8)!==u(e+10)||u(e+10)>160||u(e+10)<3)fail();
  const end=v(e+16);if(end>=e||end+v(e+12)!==e)fail();
  const seen=new Set(),parts=[],spans=[];let c=end,total=0;
  for(let k=0;k<u(e+10);k++){
   if(c+46>e||v(c)!==0x02014b50||u(c+34)!==0)fail();
   const fl=u(c+8),method=u(c+10),hash=v(c+16),packed=v(c+20),size=v(c+24),nl=u(c+28),xl=u(c+30),cl=u(c+32),l=v(c+42);
   if(c+46+nl+xl+cl>e||l+30>end||v(l)!==0x04034b50||u(l+6)!==fl||u(l+8)!==method||(fl&~0x80e)||(method!==0&&method!==8)||size>8*MiB||(total+=size)>20*MiB)fail();
   const nm=checkedDecode(b.subarray(c+46,c+46+nl)), lx=u(l+28), start=l+30+nl+lx,last=start+packed;
   if((!partRe.test(nm)&&!Object.hasOwn(stock,nm))||seen.has(nm.toLowerCase()))feature();
   if(u(l+26)!==nl||last>end||checkedDecode(b.subarray(l+30,l+30+nl))!==nm)fail();
   checkExtra(d,c+46+nl,xl);checkExtra(d,l+30+nl,lx);
   let bound=last;
   if(fl&8){
    const hasSig=last+4<=end&&v(last)===0x08074b50;const pos=last+(hasSig?4:0);bound=pos+12;
    if(bound>end||v(pos)!==hash||v(pos+4)!==packed||v(pos+8)!==size)fail();
    for(const [i,n] of [[14,hash],[18,packed],[22,size]])if(v(l+i)!==0&&v(l+i)!==n)fail();
   }else if(v(l+14)!==hash||v(l+18)!==packed||v(l+22)!==size)fail();
   seen.add(nm.toLowerCase());spans.push([l,bound]);parts.push({nm,method,start,last,size,hash});c+=46+nl+xl+cl;
  }
  if(c!==e)fail();
  spans.sort((a,z)=>a[0]-z[0]);let prev=0;
  for(const [i,j] of spans){if(i!==prev||j<i)fail();prev=j;}
  if(prev!==end)fail();
  const output=Object.create(null);
  for(const p of parts){const plain=await expand(b.subarray(p.start,p.last),p.size,p.method);if(crc(plain)!==p.hash)fail();output[p.nm]=plain;}
  const stockNames=Object.keys(stock),present=stockNames.filter(n=>Object.hasOwn(output,n));
  if(present.length){
   if(present.length!==stockNames.length||!globalThis.crypto?.subtle)feature();
   for(const n of present){const hash=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',output[n])),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==stock[n])feature();}
  }
  for(const nm of ['[Content_Types].xml','_rels/.rels','word/document.xml'])if(!output[nm])fail();
  return output;
 }
 const xmlChars=/[\x00-\x08\x0b\x0c\x0e-\x1f\uFFFE\uFFFF\uD800-\uDFFF]/u;
 const entity=/&(?:amp|lt|gt|quot|apos|#\d{1,8}|#x[0-9a-fA-F]{1,6});/g;
 function decodeXml(value){
  if(/&/.test(value.replace(entity,''))||xmlChars.test(value))fail();
  return value.replace(entity,(m)=>{
   if(m[1]!=='#')return ({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"})[m];
   const cp=m[2]==='x'?parseInt(m.slice(3,-1),16):Number(m.slice(2,-1));
   if(!Number.isInteger(cp)||cp>0x10ffff||xmlChars.test(String.fromCodePoint(cp)))fail();
   return String.fromCodePoint(cp);
  });
 }
 const local=n=>n.split(':').at(-1);
 function xmlWalk(xml,visit){
  if(xmlChars.test(xml)||/<!DOCTYPE|<!ENTITY/i.test(xml))feature();
  if(typeof DOMParser!=='undefined'){
   const d=new DOMParser().parseFromString(xml,'application/xml');
   if(d.getElementsByTagNameNS('*','parsererror').length||d.doctype)fail();
  }
  let p=xml.charCodeAt(0)===0xfeff?1:0,root=false,finished=false;
  if(xml.startsWith('<?xml ',p)){const j=xml.indexOf('?>',p);if(j<0||j-p>255||/encoding\s*=\s*["'](?!UTF-8["'])/i.test(xml.slice(p,j)))fail();p=j+2;}
  const stack=[];
  const re=/<\/?([A-Za-z_][A-Za-z0-9_.:-]*)(?:\s+[A-Za-z_][A-Za-z0-9_.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*\/?>/y;
  while(p<xml.length){
   if(xml[p]!=='<'){
    let j=xml.indexOf('<',p);if(j<0)j=xml.length;
    const s=xml.slice(p,j);if((!stack.length&&s.trim())||s.includes(']]>'))fail();decodeXml(s);
    p=j;continue;
   }
   if(xml.startsWith('<!--',p)){const j=xml.indexOf('-->',p+4);if(j<0||xml.slice(p+4,j).includes('--')||stack.at(-1)?.name==='w:t')fail();p=j+3;continue;}
   re.lastIndex=p;const tok=re.exec(xml);if(!tok)fail();
   const name=tok[1],s=tok[0],end=re.lastIndex;
   if(s[1]==='/'){
    const n=stack.pop();if(!n||n.name!==name||!/^<\/[A-Za-z_][A-Za-z0-9_.:-]*\s*>$/.test(s))fail();
    visit?.('end',n,stack,p,end);
    if(!stack.length)finished=true;
   }else{
    if(!stack.length){if(root||finished)fail();root=true;}
    if(stack.at(-1)?.name==='w:t'||stack.length>180)fail();
    const at=Object.create(null);
    for(const a of s.slice(name.length+1).matchAll(/([A-Za-z_][A-Za-z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)){
     if(Object.hasOwn(at,a[1]))fail();at[a[1]]=decodeXml(a[2]??a[3]);
    }
    if(at['xmlns:w']&&at['xmlns:w']!==WORD)feature();
    const node={name,at,start:p,inner:end,empty:s.endsWith('/>')};
    visit?.('start',node,stack,p,end);
    if(!node.empty)stack.push(node);
    else {visit?.('end',node,stack,end,end);if(!stack.length)finished=true;}
   }
   p=end;
  }
  if(!root||stack.length)fail();
 }
 function relationTarget(owner,target){
  if(!target||!/^[/A-Za-z0-9_.-]+$/.test(target)||target.includes('//'))feature();
  const base=owner==='_rels/.rels'?[]:owner.split('/').slice(0,-2);
  if(target.startsWith('/'))base.length=0;
  for(const q of target.replace(/^\//,'').split('/')){
   if(q==='..'){if(!base.length)feature();base.pop();}
   else if(q==='.'||!q)feature();else base.push(q);
  }
  return base.join('/');
 }
 function scanPart(parts,nm,scan){
  const xml=checkedDecode(parts[nm]),rel=nm.endsWith('.rels');
  let root=false,partType=false,mainRel=false,wordRoot=false;
  xmlWalk(xml,(event,node,parents,position)=>{
   const tag=local(node.name),at=node.at;
   if(event==='start'){
    if(!parents.length){
     root=true;
     if(rel&&tag!=='Relationships')fail();
     if(nm==='[Content_Types].xml'&&tag!=='Types')fail();
     if(textPart.test(nm)){
      const expected=nm==='word/document.xml'?'document':nm.includes('/header')?'hdr':nm.includes('/footer')?'ftr':nm.split('/').at(-1).split('.')[0];
      if(node.name!=='w:'+expected||at['xmlns:w']!==WORD)feature();
      wordRoot=true;
     }
    }
    if(badElements.has(tag))feature();
    if(rel&&parents.length){
     if(tag!=='Relationship'||parents.length!==1||!at.Type||!supportedRelations.has(at.Type.split('/').at(-1))||!/^http:\/\/schemas\.(?:openxmlformats\.org\/|microsoft\.com\/office\/)/.test(at.Type)||at.TargetMode&&at.TargetMode!=='Internal')feature();
     const resolved=relationTarget(nm,at.Target);
     if(!Object.hasOwn(parts,resolved))fail();
     const type=at.Type.split('/').at(-1);
     if(type==='thumbnail'&&(nm!=='_rels/.rels'||resolved!=='docProps/thumbnail.jpeg'))feature();
     if(type==='customXml'&&(nm!=='word/_rels/document.xml.rels'||resolved!=='customXml/item1.xml'))feature();
     if(type==='customXmlProps'&&(nm!=='customXml/_rels/item1.xml.rels'||resolved!=='customXml/itemProps1.xml'))feature();
     if(at.Type.endsWith('/officeDocument')){
      if(nm!=='_rels/.rels'||resolved!=='word/document.xml'||mainRel)fail();
      mainRel=true;
     }
    }
    if(nm==='[Content_Types].xml'&&parents.length){
     if(!['Default','Override'].includes(tag)||parents.length!==1||!at.ContentType)fail();
     if(!goodMime.test(at.ContentType))feature();
     if(at.PartName&&!Object.hasOwn(parts,at.PartName.slice(1)))fail();
     if(at.PartName==='/word/document.xml'){if(at.ContentType!==MIME||partType)feature();partType=true;}
    }
   }
   scan?.(event,node,parents,position);
  });
  if(!root||(rel&&nm==='_rels/.rels'&&!mainRel)||(nm==='[Content_Types].xml'&&!partType)||(textPart.test(nm)&&!wordRoot))fail();
  return xml;
 }
 function examine(parts){
  const plans=[],counts=Object.create(null);let total=0;
  for(const nm of Object.keys(parts)){
   if(!nm.endsWith('.xml')&&!nm.endsWith('.rels'))continue;
   if(!textPart.test(nm)){scanPart(parts,nm);continue;}
   const nodes=[];let segment=[],groups=[];
   const flush=()=>{if(segment.length)groups.push(segment);segment=[];};
   // Validate before interpreting placeholders. Scan text nodes and maintain safe
   // boundaries; adjacent text runs within a paragraph are joined for matching.
   const xml=checkedDecode(parts[nm]);
   scanPart(parts,nm,(ev,n,stack,pos)=>{
    if(n.name.startsWith('w:')&&breakElements.has(local(n.name)))flush();
    if(ev!=='end'||n.empty||n.name!=='w:t')return;
    if(stack.at(-1)?.name!=='w:r'||!stack.some(x=>x.name==='w:p'))feature();
    const row={begin:n.start,inner:n.inner,end:pos,txt:decodeXml(xml.slice(n.inner,pos)),edits:[]};
    if(row.txt){nodes.push(row);segment.push(row);}
   });
   flush();
   for(const group of groups){
    let full='',offset=0;const starts=[];
    for(const n of group){starts.push(offset);full+=n.txt;offset+=n.txt.length;}
    const re=/\{\{\s*([A-Za-z_][A-Za-z0-9_.-]{0,79})\s*\}\}/g;
    if(/\{\{|\}\}/.test(full.replace(re,'')))throw Error('Mẫu có dấu {{…}} sai cú pháp hoặc cắt ngang dòng/đoạn.');
    for(const hit of full.matchAll(re)){
     const k=hit[1];if(++total>300)throw Error('Mẫu có quá nhiều vị trí điền.');
     counts[k]=(counts[k]||0)+1;let first=true;const end=hit.index+hit[0].length;
     for(let i=0;i<group.length&&starts[i]<end;i++){
      const n=group[i],from=Math.max(0,hit.index-starts[i]),to=Math.min(n.txt.length,end-starts[i]);
      if(to>from){n.edits.push({from,to,key:first?k:null});first=false;}
     }
    }
   }
   plans.push({nm,xml,nodes});
  }
  const all=Object.keys(counts),known=all.filter(x=>allowed.has(x)),unknown=all.filter(x=>!allowed.has(x));
  return {plans,known,unknown,counts};
 }
 const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 async function inspect(file){
  const a=examine(await filesOf(file));
  return {keys:a.known,unknown:a.unknown,counts:a.counts};
 }
 async function fill(file,data,zip){
  if(typeof zip!=='function')throw Error('Chưa có bộ xuất Word.');
  const parts=await filesOf(file),a=examine(parts);
  if(a.unknown.length)throw Error('Mẫu có mã chưa hỗ trợ: '+a.unknown.join(', ')+'.');
  if(!a.known.length)throw Error('Mẫu Word không có dấu {{MÃ_TRƯỜNG}} hỗ trợ. Web không tự đoán chỗ để thay.');
  const safe=Object.create(null),missing=[];let total=0;
  for(const k of a.known){
   const v=Object.hasOwn(data??{},k)?data[k]:null;
   const s=typeof v==='string'?v:typeof v==='number'&&Number.isSafeInteger(v)?String(v):'';
   if(!s.trim()){missing.push(k);continue;}
   if(s.length>12000||xmlChars.test(s)||/\{\{|\}\}/.test(s)||s.split(/\r\n|\r|\n/).length>100||(total+=s.length*a.counts[k])>240000)throw Error('Dữ liệu của '+k+' không thể điền an toàn.');
   safe[k]=s;
  }
  if(missing.length)throw Error('Thiếu dữ liệu cho: '+missing.join(', ')+'.');
  for(const plan of a.plans){
   let out='',start=0;
   for(const n of plan.nodes){
    if(!n.edits.length)continue;
    let txt=n.txt;
    for(const e of n.edits.sort((x,y)=>y.from-x.from))txt=txt.slice(0,e.from)+(e.key?safe[e.key]:'')+txt.slice(e.to);
    const tag=plan.xml.slice(n.begin,n.inner).replace(/\s+xml:space\s*=\s*(?:"[^"]*"|'[^']*')/g,'').replace(/>$/,' xml:space="preserve">');
    const body=escape(txt).replace(/\r\n|\r|\n/g,'</w:t><w:br/><w:t xml:space="preserve">').replace(/\t/g,'</w:t><w:tab/><w:t xml:space="preserve">');
    out+=plan.xml.slice(start,n.begin)+tag+body;start=n.end;
   }
   if(start)parts[plan.nm]=enc.encode(out+plan.xml.slice(start));
  }
  return {bytes:zip(parts),keys:a.known,counts:a.counts};
 }
 return {inspect,fill,keys};
})();
if(typeof module!=='undefined')module.exports=TemplateDocx;


'use strict';
/* Only audited, anonymized review templates are supported. No business data or government XML is bundled. */
const VatTemplate=(()=>{
  const plans={
    TT80:{
      hash:'8ee417250cab8a8bd97d0e4bc9e24213fecbf0ef618270a586d02ec99094913f',
      input:{22:['P37','84'],23:['J40','94'],24:['L40','95'],'23a':['J41','94'],'24a':['L41','95'],25:['L42','95'],26:['J44','99'],29:['J46','94'],30:['J47','94'],31:['L47','95'],32:['J48','94'],33:['L48','95'],'32a':['J49','94']},
      formulas:{L37:'P37',J45:'J46+J47+J48+J49',L45:'L47+L48',J50:'J44+J45',L50:'L45',L51:'L50-L42'}
    },
    TT89:{
      hash:'7bbfcf8e7310d707b6c0a7b5774c2470466c064a89fc4172eca376b65d3e1373',
      input:{22:['P47','80'],23:['J50','92'],24:['L50','93'],'23a':['J51','92'],'24a':['L51','93'],25:['L52','93'],26:['J57','103'],29:['J59','92'],30:['J60','92'],31:['L60','93'],32:['J61','92'],33:['L61','93'],'32a':['J62','92']},
      formulas:{L47:'P47',J58:'J59+J60+J61+J62-J63',L58:'L60+L61',J65:'J57+J58+J64',L65:'L58',L69:'L65-L52'}
    }
  };
  const ZIPMAX=1024*1024, ENTRYMAX=6*1024*1024;
  const sheetPath='xl/worksheets/sheet1.xml';
  const decoder=new TextDecoder('utf-8',{fatal:true});
  const encoder=new TextEncoder();
  const valError='Không khớp cấu trúc mẫu Excel đã kiểm; không điền tệp.';
  function endOfZip(d){
    for(let i=d.byteLength-22;i>=Math.max(0,d.byteLength-65557);i--)
      if(d.getUint32(i,true)===0x06054b50&&i+22+d.getUint16(i+20,true)===d.byteLength)return i;
    throw Error(valError);
  }
  async function expand(method, bytes, expected){
    if(method===0&&bytes.length===expected)return bytes;
    if(method!==8||typeof DecompressionStream==='undefined')
      throw Error('Trình duyệt chưa hỗ trợ giải nén mẫu Excel đã kiểm.');
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const result=new Uint8Array(expected);let i=0;
    try{
      for(let q=await reader.read();!q.done;q=await reader.read()){
        if(i+q.value.length>expected)throw Error(valError);
        result.set(q.value,i);i+=q.value.length;
      }
    }finally{await reader.cancel().catch(()=>{});}
    if(i!==expected)throw Error(valError);
    return result;
  }
  async function parts(buf){
    // Only called after SHA-256 matches an audited workbook byte-for-byte.
    const d=new DataView(buf), end=endOfZip(d), count=d.getUint16(end+10,true);
    if(count<4||count>120||d.getUint16(end+4,true)||d.getUint16(end+6,true))throw Error(valError);
    let c=d.getUint32(end+16,true), total=0;
    const body=Object.create(null);
    for(let i=0;i<count;i++){
      if(c+46>end||d.getUint32(c,true)!==0x02014b50)throw Error(valError);
      const mode=d.getUint16(c+10,true), size=d.getUint32(c+20,true), expected=d.getUint32(c+24,true);
      const len=d.getUint16(c+28,true), extra=d.getUint16(c+30,true), comment=d.getUint16(c+32,true), local=d.getUint32(c+42,true);
      if(c+46+len+extra+comment>end||local+30>c||d.getUint32(local,true)!==0x04034b50||d.getUint16(local+6,true)&1)throw Error(valError);
      const name=decoder.decode(new Uint8Array(buf,c+46,len));
      if(!name||Object.hasOwn(body,name)||!name.split('/').every(n=>n!=='.'&&n!=='..'))throw Error(valError);
      const start=local+30+d.getUint16(local+26,true)+d.getUint16(local+28,true);
      total+=expected;
      if(start+size>c||total>ENTRYMAX)throw Error(valError);
      body[name]=await expand(mode,new Uint8Array(buf,start,size),expected);
      c+=46+len+extra+comment;
    }
    if(c!==end)throw Error(valError);
    return body;
  }
  async function signature(buf){
    if(!globalThis.crypto?.subtle)throw Error('Không có kiểm tra SHA-256. Hãy mở bản web HTTPS bằng trình duyệt hiện đại.');
    return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',buf)),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function apply(source,plan,summary){
    const rules=Object.fromEntries(Object.entries(plan.input).map(([code,[cell,style]])=>[cell,{code,style}]));
    const found=new Set(), seenFormula=new Set();
    const patched=source.replace(/<c\b([^>]*?)(?:\s*\/>|>([\s\S]*?)<\/c>)/g,(whole,attrs,content)=>{
      const cell=attrs.match(/\br="([A-Z]+\d+)"/)?.[1];
      const rule=rules[cell];
      if(rule){
        if(found.has(cell)||content?.trim()||attrs.match(/\bs="(\d+)"/)?.[1]!==rule.style||/\bt=/.test(attrs))throw Error(valError);
        found.add(cell);
        return '<c'+attrs.trimEnd()+'><v>'+summary[rule.code]+'</v></c>';
      }
      const formula=plan.formulas[cell];
      if(formula){
        if(seenFormula.has(cell)||content!=='<f>'+formula+'</f>')throw Error(valError);
        seenFormula.add(cell);
      }
      return whole;
    });
    if(found.size!==Object.keys(rules).length||seenFormula.size!==Object.keys(plan.formulas).length)throw Error(valError);
    return patched;
  }
  async function fill(file,review){
    const result=await workbook(file,review);
    return {...result.info,bytes:VatDraft.zip(result.book)};
  }
  async function workbook(file,review){
    const ver=review?.version, plan=Object.hasOwn(plans,ver)?plans[ver]:null, summary=review?.summary;
    if(!plan||!review.complete||review.errors?.length||!summary)
      throw Error('Hãy hoàn thành bước soát dữ liệu và xử lý ngoại lệ trước.');
    if(Object.values(summary).some(v=>v!==null&&(!Number.isSafeInteger(v)||Math.abs(v)>999999999999999)))
      throw Error('Chỉ tiêu vượt 15 chữ số Excel lưu chính xác. Không điền mẫu khi số có thể bị đổi.');
    if(summary['22']==null||summary['25']==null)
      throw Error('Excel theo mẫu cần [22] và [25] đã xác nhận, kể cả khi là 0; không tự suy từ ô trống.');
    for(const code of Object.keys(plan.input))
      if(!Number.isSafeInteger(summary[code])||summary[code]<0)throw Error('Chỉ tiêu ['+code+'] không phải số nguyên VND không âm đã xác nhận.');
    if(!file||!/\.xlsx$/i.test(file.name)||file.size<=0||file.size>ZIPMAX)
      throw Error('Chọn một trong hai tệp .xlsx 01/GTGT từ bộ 07 mẫu đã làm trắng.');
    const buf=await file.arrayBuffer();
    if(buf.byteLength!==file.size||await signature(buf)!==plan.hash)
      throw Error('Mẫu không trùng bản 01/GTGT '+review.version+' đã làm trắng. Hãy chọn đúng mẫu đã gửi, không dùng bản đã sửa hoặc có dữ liệu gốc.');
    const book=await parts(buf);
    const meta=decoder.decode(book['xl/workbook.xml']);
    if(!meta.includes('name="Tờ khai"')||!meta.includes('name="Header"')||
       !meta.includes('fullCalcOnLoad="1"')||!meta.includes('forceFullCalc="1"'))throw Error(valError);
    book[sheetPath]=encoder.encode(apply(decoder.decode(book[sheetPath]),plan,summary));
    return {
      book,info:{version:review.version,sheet:'Tờ khai',
      cellsWritten:Object.keys(plan.input).length,headerWritten:false,
      caveat:'Chỉ điền chỉ tiêu trong phạm vi rà; để trống thông tin người nộp thuế và kỳ. Chưa kiểm nhập HTKK.'}
    };
  }
  // Synthetic 842 path only; calculate from the same validated entry as XML.
  const trialFormula={L37:['22','P37'],J45:['27','J46+J47+J48+J49'],L45:['28','L47+L48'],
    J50:['34','J44+J45'],L50:['35','L45'],L51:['36','L50-L42'],
    L57:['40a','IF(L51-L37+L53-L54-L55&gt;0,L51-L37+L53-L54-L55,0)'],
    L59:['40','IF(L57-L58&gt;0,L57-L58,0)'],
    L60:['41','IF(L51-L37+L53-L54-L55&gt;0,0,ABS(L51-L37+L53-L54-L55))'],
    L62:['43','IF(L60-L61&gt;0,L60-L61,0)']};
  function patchOnly(source,slots){
    const seen=new Set();
    const out=source.replace(/<c\b([^>]*?)(?:\s*\/>|>([\s\S]*?)<\/c>)/g,(all,attrs,inside)=>{
      const id=attrs.match(/\br="([A-Z]+\d+)"/)?.[1];
      if(!Object.hasOwn(slots,id))return all;
      if(seen.has(id))throw Error(valError);
      seen.add(id);
      return slots[id](attrs.trimEnd(),inside);
    });
    if(seen.size!==Object.keys(slots).length)throw Error(valError);
    return out;
  }
  function put(value,style,kind='number'){
    return (attrs,inside)=>{
      if(inside?.trim()||attrs.match(/\bs="(\d+)"/)?.[1]!==style||/\bt=/.test(attrs))throw Error(valError);
      return kind==='text'?'<c'+attrs+' t="inlineStr"><is><t>'+value+'</t></is></c>':'<c'+attrs+'><v>'+value+'</v></c>';
    };
  }
  function cache(value,formula,isText=false){
    return (attrs,inside)=>{
      if(inside!=='<f>'+formula+'</f>'||isText!==/\bt="s"/.test(attrs))throw Error(valError);
      return '<c'+(isText?attrs.replace(/\bt="s"/,'t="str"'):attrs)+'>'+inside+'<v>'+value+'</v></c>';
    };
  }
  async function fillTrial(file,key,raw){
    const D=typeof module!=='undefined'?require('./vat-tt80-842-demo.js'):VatTT80Demo;
    const {ct,period}=D.input(key,raw);
    if(period.type!=='Q')throw Error('Mẫu trắng đã kiểm là mẫu quý. Không dùng khung này cho tháng.');
    const {book}=await workbook(file,{version:'TT80',complete:true,summary:ctWithoutFlags(ct)});
    const [part,year]=period.display.split('/');
    const fake='GIA LAP - KHONG NOP',title='Quý '+Number(part)+' năm '+year;
    const head='xl/worksheets/sheet11.xml';
    const slots=Object.fromEntries(Object.entries(trialFormula).map(([cell,[code,f]])=>[cell,cache(ct[code],f)]));
    Object.assign(slots,{
      G8:cache(title,'IF(TRIM(Header!V47)="","Tháng "&amp;TRIM(Header!V46)&amp;" năm "&amp;Header!V48,"Quý "&amp;TRIM(Header!V47)&amp;" năm "&amp;Header!V48)',true),
      D10:cache(fake,'TRIM(Header!C3)',true)
    });
    const header={C3:put(fake,'723','text'),V47:put(String(Number(part)),'753','text'),V48:put(year,'753','text')};
    book[sheetPath]=encoder.encode(patchOnly(decoder.decode(book[sheetPath]),slots));
    book[head]=encoder.encode(patchOnly(decoder.decode(book[head]),header));
    return VatDraft.zip(book);
  }
  function ctWithoutFlags(ct){
    return Object.fromEntries(Object.entries(ct).filter(([,v])=>typeof v==='number'));
  }
  async function fillVerifiedQuarter(file,review){
    if(review?.version!=='TT80'||review.period!=='2025-Q1'||review.previewOnly||review.noActivity)
      throw Error('Chưa xác minh mẫu tự điền cho kỳ hoặc loại hồ sơ này.');
    const main=await workbook(file,review), head='xl/worksheets/sheet11.xml';
    const summary=review.summary;
    const slots=Object.fromEntries(Object.entries(trialFormula).map(([cell,[code,f]])=>{
      const v=summary[code];
      if(!Number.isSafeInteger(v)||Math.abs(v)>999999999999999)throw Error('Thiếu kết quả đã kiểm cho ['+code+'].');
      return [cell,cache(v,f)];
    }));
    slots.G8=cache('Quý 1 năm 2025','IF(TRIM(Header!V47)="","Tháng "&amp;TRIM(Header!V46)&amp;" năm "&amp;Header!V48,"Quý "&amp;TRIM(Header!V47)&amp;" năm "&amp;Header!V48)',true);
    const data=main.book;
    data[head]=encoder.encode(patchOnly(decoder.decode(data[head]),{V47:put('1','753','text'),V48:put('2025','753','text')}));
    data[sheetPath]=encoder.encode(patchOnly(decoder.decode(data[sheetPath]),slots));
    return {...main.info,bytes:VatDraft.zip(data)};
  }
  return {fill,fillTrial,fillVerifiedQuarter};
})();
if(typeof module!=='undefined')module.exports=VatTemplate;

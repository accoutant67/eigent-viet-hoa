'use strict';
// Read-only scope: HTKK 5.8.6 B01a worksheet 01, saved as XLSX.
// Amounts are native numeric integers; known formulas are compared with source cells, never executed.
const B01aHtkkXlsx=(()=>{
 const maxima=5*1024*1024;
 const formRows={40:['110','I. Tiền và các khoản tương đương tiền'],
  66:['200','TỔNG CỘNG TÀI SẢN (200=110+120+130+140+150+160+170+180)'],
  68:['300','I. Nợ phải trả'],79:['400','II. Vốn chủ sở hữu'],
  87:['500','TỔNG CỘNG NGUỒN VỐN (500=300+400)']};
 const fundLines={77:['319','9. Quỹ khen thưởng, phúc lợi']};
 const customerLines={47:['131','1. Phải thu của khách hàng'],70:['312','2. Người mua trả tiền trước']};
 const supplierLines={48:['132','2. Trả trước cho người bán'],69:['311','1. Phải trả người bán']};
 const codes={
  40:'110',41:'120',42:'121',43:'122',44:'123',45:'124',46:'130',47:'131',48:'132',49:'133',50:'134',
  51:'135',52:'136',53:'140',54:'141',55:'142',56:'150',57:'151',58:'152',59:'160',60:'161',61:'162',
  62:'170',63:'180',64:'181',65:'182',66:'200',68:'300',69:'311',70:'312',71:'313',72:'314',
  73:'315',74:'316',75:'317',76:'318',77:'319',78:'320',79:'400',
  80:'411',81:'412',82:'413',83:'414',84:'415',85:'416',86:'417',87:'500'};
 const groups={
  41:[42,43,44,45],46:[47,48,49,50,51,52],53:[54,55],56:[57,58],59:[60,61],63:[64,65],
  66:[40,41,46,53,56,59,62,63],68:[69,70,71,72,73,74,75,76,77,78],
  79:[80,81,82,83,84,85,86],87:[68,79]};
 const markers={
  B1:'BÁO CÁO TÌNH HÌNH TÀI CHÍNH (Mẫu số B01a - DNN)',
  B2:'(Ban hành theo Thông tư số 133/2016/TT-BTC ngày 26/8/2016 của Bộ Tài chính)',
  E5:'(Áp dụng cho doanh nghiệp đáp ứng giả định hoạt động liên tục)',
  B7:'Người nộp thuế:',B8:'Mã số thuế:',
  T36:'Đơn vị tiền: Đồng Việt Nam',N37:'Mã số',R37:'Số cuối năm',W37:'Số đầu năm'
 };
 const clean=x=>String(x??'').normalize('NFC').trim().replace(/\s+/g,' ');
 const normMst=x=>{
  const s=String(x??'').trim();if(!/^\d{10}(?:\s*-\s*\d{3})?$/.test(s))return null;
  return s.replace(/\s/g,'');
 };
 function iso(x){
  if(typeof x!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(x))return null;
  const t=Date.parse(x+'T00:00:00Z');
  return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===x?x:null;
 }
 function parsePeriod(v){
  const s=clean(v);
  const m=s.match(/^Tại ngày (\d{1,2})(?: tháng |\/)(\d{1,2})(?: năm |\/)(20\d{2})$/i);
  return m?iso(m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')):null;
 }
 function formatCheck(records,spec){
  const selected={...formRows,...(spec.readSupplier?supplierLines:{}),...(spec.readCustomer?customerLines:{}),...(spec.readFund?fundLines:{})};
  const raw=ref=>records.get(ref);
  const value=ref=>raw(ref)?.v;
  const hasFormula=cell=>cell?.f!==undefined;
  const trace=addresses=>addresses.map(a=>spec.path+'!'+a);
  for(const [addr,expected] of Object.entries(markers)){
   const c=raw(addr);
   if(c?.kind!=='text'||hasFormula(c)||clean(c.v)!==clean(expected))throw Error('Không đúng bố cục B01a-DNN HTKK tại ô '+addr+'.');
  }
  for(const [r,[code,label]] of Object.entries(selected)){
   if(hasFormula(raw('C'+r))||hasFormula(raw('N'+r))||raw('C'+r)?.kind!=='text'||String(value('N'+r)).trim()!==code||
      clean(value('C'+r))!==clean(label))throw Error('Chỉ tiêu ['+code+'] không khớp nhãn/mã HTKK tại dòng '+r+'.');
  }
  for(const [r,k] of Object.entries(codes))if(hasFormula(raw('N'+r))||String(value('N'+r)).trim()!==k)
   throw Error('Mã thành phần ['+k+'] không đúng tại ô N'+r+'.');
  // More than one instance cannot be safely resolved to the official marker row.
  for(const [ref,cell] of records)
   if(/^N\d+$/.test(ref)&&Object.values(codes).includes(String(cell.v).trim())&&
     codes[Number(ref.slice(1))]!==String(cell.v).trim())
     throw Error('Trùng mã chỉ tiêu tại ô '+ref+'.');
  const sourceId=normMst(value('G8')), targetId=normMst(spec.expectedTaxId);
  if(!sourceId||sourceId==='1234567890-123'||raw('G8')?.kind!=='text'||
     raw('G7')?.kind!=='text'||!clean(value('G7'))||clean(value('G7')).toLowerCase()==='cmc')
   throw Error('Thiếu người nộp thuế hoặc MST dạng văn bản; không đọc thông tin chỗ giữ chỗ của mẫu trắng.');
  if(!targetId||targetId!==sourceId)
   throw Error('MST xác nhận không khớp ô G8 của tệp.');
  const dt=parsePeriod(value('J3'));
  if(raw('J3')?.kind!=='text'||!dt||dt!==iso(spec.expectedClosingDate))
   throw Error('Ngày chốt xác nhận không khớp ô J3 của tệp, hoặc ngày chưa được lưu.');
  const headData=spec.header;
  const digits='CDEFGHIJKL',extension='NOP';
  const expectedId=[...digits,...'M',...extension].map(c=>{
   const ref='Header!'+c+'2',expr=c==='M'?ref:'TRIM('+ref+')';
   return 'IF(ISBLANK('+ref+')," ",'+expr+')';
  }).join('&');
  const knownHeader={
   G7:['TRIM(Header!C3)', x=>headData?.get('C3')?.kind==='text'&&!hasFormula(headData.get('C3'))&&clean(headData.get('C3').v)===clean(x)],
   G8:[expectedId,x=>{
    if(!headData)return false;
    const readDigit=c=>{
      const d=headData.get(c+'2');
      if(!d||d.v==='')return '';
      if(d.kind!=='text'||hasFormula(d)||!/^\d$/.test(clean(d.v)))return '!';
      return clean(d.v);
    };
    const d=Array.from(digits,readDigit).join(''), e=Array.from(extension,readDigit).join('');
    return normMst(d+(e?'-'+e:''))===normMst(x);
   }],
   J3:['"Tại ngày "&MID(Header!V33,1,2)&" tháng "&MID(Header!V33,4,2)&" năm "&MID(Header!V33,7,4)',
    x=>headData?.get('V33')?.kind==='text'&&!hasFormula(headData.get('V33'))&&parsePeriod('Tại ngày '+headData.get('V33').v)===parsePeriod(x)]
  };
  for(const [addr,[f,match]] of Object.entries(knownHeader)){
   const c=raw(addr);
   if(c?.arrayFormula||(hasFormula(c)&&(c.f!==f||!match(c.v))))
    throw Error('Thông tin đã lưu tại ô '+addr+' chưa khớp nguồn Header; mở, kiểm và lưu lại tệp bằng Excel.');
  }
  const amounts={}, checks=[];
  const exacts=new Map();
  function amt(col,r){
   const ref=col+r;
   if(exacts.has(ref))return exacts.get(ref);
   const c=raw(ref), approved=groups[r]?.map(n=>col+n).join('+');
   if(c?.kind==='wrongMonetaryUnit')throw Error('B01a-DNN 01!'+ref+': ô ['+codes[r]+'] có định dạng phần trăm hoặc ngoại tệ, không phải số VND đã xác nhận.');
   if(!c||c.kind!=='number'||!/^-?\d{1,15}$/.test(c.v))throw Error('Ô '+ref+' thiếu giá trị VND nguyên được lưu.');
   if(hasFormula(c)&&c.f!==approved)throw Error('Ô '+ref+' có công thức khác khung HTKK; không chạy công thức tệp.');
   if(c.arrayFormula)throw Error('Ô '+ref+' dùng công thức nhiều ô không hỗ trợ.');
   const x=BigInt(c.v);exacts.set(ref,x);return x;
  }
  for(const [r,[code,label]] of Object.entries(selected)){
   const endCell='R'+r,openCell='W'+r;
   amounts[code]={label,opening:amt('W',r),closing:amt('R',r),row:Number(r),codeCell:'N'+r,
    openingCell:openCell,closingCell:endCell,openCached:hasFormula(raw(openCell)),closeCached:hasFormula(raw(endCell))};
  }
  // TT133 App. 2: these lines are deductions, even when a positive amount
  // is concealed by a matching reduction in the related gross asset.
  const signIssues=[];
  for(const [row,caption,account] of [
   [52,'6. Dự phòng phải thu khó đòi (*)','2293'],
   // HTKK 5.8.6 installer C55 spells 'giảm giả'; TT133 printed [142] is 'giảm giá'.
   [55,['2. Dự phòng giảm giả hàng tồn kho (*)','2. Dự phòng giảm giá hàng tồn kho (*)'],'2294'],
   [58,'- Giá trị hao mòn lũy kế (*)','2141, 2142, 2143']
  ]){
   const code=codes[row], label=raw('C'+row);
   if(label?.kind!=='text'||hasFormula(label)||![caption].flat().includes(clean(label.v)))
    throw Error('Chỉ tiêu ['+code+'] không khớp nhãn HTKK tại ô C'+row+'.');
   const affected=['W','R'].filter(col=>amt(col,row)>0n).map(col=>'01!'+col+row);
   if(affected.length)
    signIssues.push('Chỉ tiêu ['+code+'] phải ghi âm hoặc bằng 0 tại '+affected.join(', ')+
     '; đối chiếu số dư Có TK '+account+'.');
  }
  if(signIssues.length)throw Error(signIssues.join(' ')+' Hệ thống không tự đổi dấu.');
  // TT133 B01a [160] is carrying value: TK 217 net of TK 2147, not an offsetting credit asset.
  for(const col of ['W','R']){
   if(amt(col,60)+amt(col,61)<0n){
    throw Error('Chỉ tiêu [160] âm tại 01!'+col+'59 (kiểm 01!'+col+'60 và 01!'+col+
     '61): rà TK 217 và TK 2147 theo sổ chi tiết bất động sản đầu tư; hệ thống không tự chỉnh số.');
   }
  }
  const calc=(name,period,observed,value,source)=>{
   checks.push({name,period,observed,expected:value,delta:observed-value,ok:observed===value,source:trace(source)});
  };
  for(const [col,period] of [['W','Đầu năm'],['R','Cuối năm']]){
   for(const [r,children] of Object.entries(groups)){
    calc('Kiểm tổng ['+codes[r]+']',period,amt(col,r),children.reduce((acc,j)=>acc+amt(col,j),0n),[col+r,...children.map(j=>col+j)]);
   }
   calc('[200] Tổng tài sản = [500] Tổng nguồn vốn',period,amt(col,66),amt(col,87),[col+66,col+87]);
  }
  return {scope:'B01A_ONLY',taxpayer:clean(value('G7')),taxId:sourceId,closingDate:dt,
   source:spec.name,sheet:'01',path:spec.path,amounts,checks,
   differences:checks.filter(c=>!c.ok).length,bank:'NOT_CHECKED',
   statementCash:'[110] là tổng tiền và tương đương tiền, không phải số dư một ngân hàng.'};
 }
 async function decode(file,{expectedTaxId,expectedClosingDate,readB03Direct=false,readB02=false,readSupplier=false,readCustomer=false,readFund=false},helpers){
  if(!file||!/^.+\.xlsx$/i.test(file.name)||!file.size||file.size>maxima)
   throw Error('Chỉ đọc bản Excel .xlsx, tối đa 5 MiB. Tệp .xls chưa được hỗ trợ ở đây.');
  const bytes=await file.arrayBuffer();
  const sig=new Uint8Array(bytes,0,Math.min(bytes.byteLength,4));
  if(bytes.byteLength!==file.size||sig.length!==4||sig[0]!==80||sig[1]!==75||sig[2]!==3||sig[3]!==4)
   throw Error('Không đúng tệp XLSX dạng OOXML.');
  const x={name:file.name,size:bytes.byteLength,arrayBuffer:async()=>bytes};
  const {zipReader,xmlDoc,els}=helpers;
  const a=await zipReader(x);
  if(a.entries.some(p=>/vbaProject|macrosheet|externalLinks|connections\.xml|^_xmlsignatures|^xl\/embeddings\//i.test(p)))
    throw Error('Không mở workbook có macro, liên kết ngoài, chữ ký gói hoặc tệp nhúng.');
  const info=xmlDoc(await a('xl/workbook.xml'));
  const rels=xmlDoc(await a('xl/_rels/workbook.xml.rels'));
  function part(name, visible){
   const sheets=els(info,'sheet').filter(s=>s.getAttribute('name')===name);
   if(sheets.length!==1||visible&&sheets[0].getAttribute('state')&&sheets[0].getAttribute('state')!=='visible')
    throw Error('Không tìm được đúng một sheet HTKK '+name+'.');
   const relID=sheets[0].getAttribute('r:id')||sheets[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
   const links=els(rels,'Relationship').filter(r=>r.getAttribute('Id')===relID);
   const target=links[0]?.getAttribute('Target')||'';
   const path=target.startsWith('/')?target.slice(1):'xl/'+target;
   if(links.length!==1||links[0].getAttribute('TargetMode')==='External'||
      !links[0].getAttribute('Type')?.endsWith('/worksheet')||!/^xl\/worksheets\/[^/]+\.xml$/.test(path))
    throw Error('Sheet '+name+' không thuộc workbook chính.');
   return path;
  }
  const path=part('01',true);
  const stringXML=await a('xl/sharedStrings.xml',true);
  const strings=stringXML?els(xmlDoc(stringXML),'si').map(r=>els(r,'t').map(t=>t.textContent).join('')):[];
  const styleXML=await a('xl/styles.xml',true);
  let xfs=[], custom=new Map();
  if(styleXML){
   const st=xmlDoc(styleXML);
   for(const e of els(st,'numFmt'))custom.set(Number(e.getAttribute('numFmtId')),e.getAttribute('formatCode'));
   xfs=[...(els(st,'cellXfs')[0]?.children??[])].filter(e=>e.localName==='xf').map(e=>Number(e.getAttribute('numFmtId')||'0'));
  }
  async function readPart(path, monetaryCells=null, visibleName=null){
  const r=xmlDoc(await a(path));
  const allRows=els(r,'row');
  const hidden=e=>['1','true'].includes(e.getAttribute('hidden'));
  const columnNumber=str=>[...str].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);
  const hiddenColumns=visibleName?els(r,'col').filter(hidden).map(e=>[
   Number(e.getAttribute('min')),Number(e.getAttribute('max'))]):[];
  if(hiddenColumns.some(([a,b])=>!Number.isInteger(a)||!Number.isInteger(b)||a<1||a>b||b>16384))
   throw Error(visibleName+': phạm vi cột ẩn không hợp lệ. Mở bản sao để kiểm lại cột.');

  if(allRows.length>500)throw Error('Sheet HTKK 01 vượt 500 dòng; không đúng phạm vi hỗ trợ.');
  const records=new Map(), usedRows=new Set();
  for(const row of allRows){
   const index=row.getAttribute('r');
   if(!/^\d{1,4}$/.test(index)||usedRows.has(index))throw Error('Số dòng Excel không hợp lệ hoặc bị lặp.');
   usedRows.add(index);
   for(const c of els(row,'c')){
    const addr=c.getAttribute('r')||'';
    if(!/^[A-Z]{1,3}[1-9]\d{0,3}$/.test(addr)||addr.match(/\d+$/)[0]!==index||records.has(addr))throw Error('Địa chỉ ô bị lặp hoặc lệch dòng: '+addr+'.');
    if(visibleName&&monetaryCells?.has(addr)){
     const col=columnNumber(addr.match(/^[A-Z]+/)[0]),
      hiddenColumn=hiddenColumns.some(([first,last])=>col>=first&&col<=last);
     if(hidden(row)||hiddenColumn)
      throw Error(visibleName+'!'+addr+': ô chỉ tiêu tiền nằm trong '+(hidden(row)?'dòng':'cột')+
       ' đang ẩn; hiện lại phạm vi báo cáo rồi lưu bản sao để kiểm.');
    }
    const t=c.getAttribute('t')||'n', idx=c.getAttribute('s')||'0', val=els(c,'v');
    const fs=els(c,'f');
    if(val.length>1||fs.length>1)throw Error('Ô Excel có nhiều giá trị hoặc công thức.');
    const f=fs[0]?.textContent, v=val[0]?.textContent;
    const filter=['s','inlineStr','str'].includes(t);
    let value=v;
    if(t==='s'){
     if(!/^\d+$/.test(v??'')||!Object.hasOwn(strings,Number(v)))throw Error('Không đọc được giá trị văn bản ô '+addr+'.');
     value=strings[Number(v)];
    }else if(t==='inlineStr')value=els(c,'t').map(n=>n.textContent).join('');
    let kind=filter?'text':t==='n'?'number':t;
    if(t==='n'){
      const n=/^\d+$/.test(idx)?xfs[Number(idx)]:null;
      if(n==null&&idx!=='0')kind='unverifiedStyle';
      else if(n!=null&&n!==0){
       const fmt=custom.get(n)??helpers.numberFormats?.[n];
       if(typeof fmt!=='string')kind='unverifiedStyle';
       else if(helpers.isDateFormat(fmt))kind='date';
       else if(monetaryCells?.has(addr)){
        const unit=fmt.replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu,'');
        if(/%|‰|‱/.test(unit)||[...unit.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
          /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(unit))
         kind='wrongMonetaryUnit';
        else if(visibleName==='01-1'&&/^[JK]36$/.test(addr)&&/^-[1-9]\d*$/.test(v??'')){
         const sections=fmt.split(';').map(x=>x.trim());
         if(sections.length>=2&&/^[#0,]+$/.test(sections[0])&&sections[1]===sections[0])
          kind='hiddenTaxSign';
        }
       }
      }
    }
    records.set(addr,{kind,v:value??'',f,arrayFormula:!!fs[0]?.getAttribute('t')&&fs[0]?.getAttribute('t')!=='normal'});
   }
  }  
   return records;
  }
  const money=(rows,columns)=>new Set(rows.flatMap(row=>columns.map(col=>col+row)));
  const records=await readPart(path,money(Object.keys(codes),['R','W']),'01');
  const header=['G7','G8','J3'].some(c=>records.get(c)?.f!==undefined)?await readPart(part('Header',false)):null;
  const result=formatCheck(records,{expectedTaxId,expectedClosingDate,name:file.name,path,header,readSupplier,readCustomer,readFund});
  if(readB02){
   const b02=await readPart(part('01-1',true),money(B02DnnHtkkXlsx.amountRows,['J','K']),'01-1');
   const b02Header=['E4','E5','F3'].some(c=>b02.get(c)?.f!==undefined)?header??await readPart(part('Header',false)):null;
   result.b02=B02DnnHtkkXlsx.compare(b02,result,b02Header);
  }
  if(readB03Direct){
   const p=part('01-2',true);
   const b03=await readPart(p,money(Object.keys(B03DirectHtkkXlsx.rows),['R','W']),'01-2');
   const b03Header=['G5','G6','I4'].some(c=>b03.get(c)?.f!==undefined)?header??await readPart(part('Header',false)):null;
   result.b03=B03DirectHtkkXlsx.compare(b03,result,p,b03Header);
  }
  return result;
 }
 return {decode,formatCheck,markers,formRows,groups,parsePeriod};
})();
if(typeof module!=='undefined')module.exports=B01aHtkkXlsx;

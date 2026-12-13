'use strict';
const VatInput=(()=>{
function xmlDoc(str){if(/<!DOCTYPE|<!ENTITY/i.test(str))throw Error('XML có khai báo DOCTYPE/ENTITY; không mở loại tệp này.');const d=new DOMParser().parseFromString(str,'text/xml');if(d.getElementsByTagName('parsererror').length)throw Error('XML không hợp lệ về cú pháp.');return d;}
const els=(d,tag)=>Array.from(d.getElementsByTagNameNS('*',tag));
const decode=new TextDecoder();
async function zipReader(file){
  const buf=await file.arrayBuffer(), v=new DataView(buf);let end=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===buf.byteLength){end=i;break;}
  if(end<0)throw Error('Không đọc được gói Excel.');
  let off=v.getUint32(end+16,true);const count=v.getUint16(end+10,true), entries=new Map();
  if(count>2500)throw Error('Workbook có quá nhiều thành phần.');
  for(let i=0;i<count;i++){
    if(off<0||off+46>end||v.getUint32(off,true)!==0x02014b50)throw Error('Gói Excel bị lỗi.');
    const method=v.getUint16(off+10,true), n=v.getUint32(off+20,true), size=v.getUint32(off+24,true), len=v.getUint16(off+28,true), start=v.getUint32(off+42,true);
    const path=decode.decode(new Uint8Array(buf,off+46,len));
    const next=off+46+len+v.getUint16(off+30,true)+v.getUint16(off+32,true);
    if(next>end||entries.has(path)||!path||path.startsWith('/')||path.includes('\\')||path.split('/').some(p=>p==='..'||p==='.'))throw Error('Tên hoặc cấu trúc thành phần Excel không hợp lệ.');
    entries.set(path,{method,n,size,start});off=next;
  }
  if(off!==end)throw Error('Danh mục thành phần Excel bị lỗi.');
  let total=0;
  const take=async function(path,optional=false){
    const en=entries.get(path);if(!en){if(optional)return null;throw Error('Thiếu nội dung workbook: '+path);}
    if(en.size>18*1024*1024||total+en.size>45*1024*1024)throw Error('Nội dung Excel quá lớn để xử lý trong trình duyệt.');
    total+=en.size;
    const p=en.start;if(p+30>end||v.getUint32(p,true)!==0x04034b50||v.getUint16(p+6,true)&1)throw Error('Gói Excel bị lỗi hoặc có mật khẩu.');
    const start=p+30+v.getUint16(p+26,true)+v.getUint16(p+28,true);
    if(start+en.n>end)throw Error('Thành phần Excel bị cắt hoặc không hợp lệ.');
    const bytes=new Uint8Array(buf,start,en.n);
    if(en.method===0&&bytes.length===en.size)return bytes;
    if(en.method!==8||typeof DecompressionStream==='undefined')throw Error('Định dạng nén không được hỗ trợ. Hãy lưu lại tệp bằng Excel (.xlsx).');
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const out=new Uint8Array(en.size);let pos=0;
    try{while(true){const q=await reader.read();if(q.done)break;if(pos+q.value.length>en.size)throw Error('Dữ liệu nén có kích thước bất thường.');out.set(q.value,pos);pos+=q.value.length;}}finally{await reader.cancel().catch(()=>{});}
    if(pos!==en.size)throw Error('Dữ liệu Excel bị thiếu.');return out;
  };
  const read=async(path,optional=false)=>{const b=await take(path,optional);return b===null?null:decode.decode(b);};
  read.take=take;read.entries=[...entries.keys()];return read;
}
const colNo=s=>{let i=0;for(const c of (s.match(/^[A-Z]{1,3}/)||[''])[0])i=i*26+c.charCodeAt(0)-64;return i-1;};
async function getSheets(file,{withPercentCells=false,withMoneyUnits=false,withVisibility=false,withDateCells=false,withScaledCells=false,withNumericIdDisplay=false}={}){
  if(!file||!/\.xlsx$/i.test(file.name))throw Error('Chỉ nhận bảng Excel .xlsx.');
  const read=await zipReader(file);
  const wb=xmlDoc(await read('xl/workbook.xml')), rel=xmlDoc(await read('xl/_rels/workbook.xml.rels'));
  const ss=await read('xl/sharedStrings.xml',true);const strings=ss?els(xmlDoc(ss),'si').map(s=>els(s,'t').map(t=>t.textContent).join('')):[];
  const date1904=['true','1'].includes(els(wb,'workbookPr')[0]?.getAttribute('date1904'));
  // Read the number format selected by the cell's own style. No guessing
  // from unformatted decimals, escaped percent literals, or rendered rounding.
  const rawStyles=await read('xl/styles.xml',true), styles=rawStyles?xmlDoc(rawStyles):null;
  const custom=new Map(styles?els(styles,'numFmt').map(e=>[e.getAttribute('numFmtId'),e.getAttribute('formatCode')||'']):[]);
  const cellFormats=styles&&els(styles,'cellXfs')[0];
  const exactPercentStyle=cellFormats?Array.from(cellFormats.children,r=>{
    const id=r.getAttribute('numFmtId')||'0';
    return r.localName==='xf'&&r.getAttribute('applyNumberFormat')!=='0'&&
      (id==='9'||id==='10'||(Number(id)>=164&&/^0(?:\.0+)?%$/.test(custom.get(id)||'')));
  }):[];

  const percentStyles=withPercentCells&&cellFormats?Array.from(cellFormats.children,r=>{
    const id=r.getAttribute('numFmtId')||'0';
    const code=(custom.get(id)||'').replace(/"[^"]*"|\\.|_.|\*./g,'');
    return r.localName==='xf'&&r.getAttribute('applyNumberFormat')!=='0'&&
      (id==='9'||id==='10'||(Number(id)>=164&&/%/.test(code)));
  }):[];
  const foreignStyles=withMoneyUnits&&cellFormats?Array.from(cellFormats.children,r=>{
    if(r.localName!=='xf'||r.getAttribute('applyNumberFormat')==='0')return false;
    const id=Number(r.getAttribute('numFmtId')||'0');
    if([5,6,7,8,42,44].includes(id))return true;
    const fmt=(custom.get(String(id))||'').normalize('NFKC');
    // These dollar-prefixed Excel tags identify a locale or explicit VND, not a foreign unit.
    const unit=fmt.replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu,'');
    return [...unit.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
      /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(unit);
  }):[];
  // Trailing Excel commas scale the shown value; grouping commas and literals do not.
  const scaledStyles=withScaledCells&&cellFormats?Array.from(cellFormats.children,r=>{
    if(r.localName!=='xf'||r.getAttribute('applyNumberFormat')==='0')return false;
    const code=(custom.get(r.getAttribute('numFmtId')||'0')||'').replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g,' ');
    return /[0#?],+(?![0#?,])/.test(code);
  }):[];
  const dateStyles=withDateCells&&cellFormats?Array.from(cellFormats.children,r=>{
    if(r.localName!=='xf'||r.getAttribute('applyNumberFormat')==='0')return false;
    const id=Number(r.getAttribute('numFmtId')||'0');
    if((id>=14&&id<=22)||(id>=27&&id<=36)||(id>=45&&id<=47)||(id>=50&&id<=58))return true;
    const code=(custom.get(String(id))||'').replace(/"[^"]*"|\\.|_.|\*./g,'');
    if(/\[(?:h{1,2}|m{1,2}|s{1,2})\]/i.test(code))return true;
    const bare=code.replace(/\[[^\]]*\]/g,'');
    return /(?:^|[^a-z])(?:[ymdhs]+|am\/pm|a\/p)(?=[^a-z]|$)/i.test(bare);
  }):[];
  // A numeric identifier is only safe to use raw when the format does not alter it.
  const numericIdFormats=withNumericIdDisplay&&cellFormats?Array.from(cellFormats.children,r=>{
    if(r.localName!=='xf'||r.getAttribute('applyNumberFormat')==='0')return 0;
    const id=Number(r.getAttribute('numFmtId')||'0'),code=custom.get(String(id))||'';
    if([0,1,49].includes(id)||/^(?:General|@)$/i.test(code))return 0;
    return /^0+$/.test(code)?code.length:Infinity;
  }):[];
  const refs=new Map(els(rel,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const out=[];let n=0;
  for(const sh of els(wb,'sheet')){
    const id=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
    const raw=refs.get(id)||'';const path=raw.startsWith('/')?raw.slice(1):'xl/'+raw;
    if(!/^xl\/worksheets\/[^/]+\.xml$/.test(path))throw Error('Có sheet không phải bảng tính tiêu chuẩn.');
    const rows=[], exactFive=[],exactZero=[],exactTen=[];const percentCells=withPercentCells?new Set():null;
    const foreignMoneyCells=withMoneyUnits?new Set():null;
    const dateCells=withDateCells?new Set():null;
    const sheetDoc=xmlDoc(await read(path));
    const hiddenRows=[],hiddenCols=[],scaledCells=[],alteredIds=[];
    const hidden=e=>['1','true'].includes(e.getAttribute('hidden'));
    if(withVisibility)for(const c of els(sheetDoc,'col')){
      if(hidden(c))hiddenCols.push([Number(c.getAttribute('min')),Number(c.getAttribute('max'))]);
    }
    for(const r of els(sheetDoc,'row')){
      const at=Number(r.getAttribute('r'))-1;if(!Number.isInteger(at)||at<0||at>50000||++n>50000)throw Error('Workbook vượt giới hạn 50.000 dòng.');
      if(withVisibility&&hidden(r))hiddenRows.push(at);
      if(Object.hasOwn(rows,at))throw Error('Sheet Excel có số dòng bị lặp.');
      const row=[];
      for(const c of els(r,'c')){
        const i=colNo(c.getAttribute('r')||''), t=c.getAttribute('t');
        if(i<0||i>=1024)throw Error('Sheet Excel có địa chỉ ô không hợp lệ hoặc vượt giới hạn cột.');
        if(Object.hasOwn(row,i))throw Error('Sheet Excel có ô bị lặp.');
        if(t==='e')throw Error('Sheet Excel có ô đang báo lỗi.');
        if(els(c,'f').length)throw Error('Bảng có ô công thức. Hãy xác minh dữ liệu và dán giá trị vào bản sao trước khi rà.');
        const val=els(c,'v')[0]?.textContent||'';
        const style=c.getAttribute('s')||'0';
        if(foreignMoneyCells&&(!t||t==='n')&&val&&/^\d+$/.test(style)&&foreignStyles[Number(style)])
          foreignMoneyCells.add(c.getAttribute('r'));
        if(withNumericIdDisplay&&(!t||t==='n')&&/^\d+$/.test(val)&&/^\d+$/.test(style)&&numericIdFormats[Number(style)]>val.length)
          alteredIds.push({row:at,col:i,address:c.getAttribute('r')});
        if(withScaledCells&&(!t||t==='n')&&val&&/^\d+$/.test(style)&&scaledStyles[Number(style)])
          scaledCells.push({row:at,col:i,address:c.getAttribute('r')});
        if(dateCells&&val&&(t==='d'||((!t||t==='n')&&/^\d+$/.test(style)&&dateStyles[Number(style)])))
          dateCells.add(c.getAttribute('r'));
        if(percentCells&&(!t||t==='n')&&val&&/^\d+$/.test(style)&&percentStyles[Number(style)])
          percentCells.add(c.getAttribute('r'));
        if((!t||t==='n')&&/^\d+$/.test(style)&&exactPercentStyle[Number(style)]){
          if(/^0?\.050*$/.test(val))(exactFive[at]??=[]).push(i);
          if(/^0?\.10*$/.test(val))(exactTen[at]??=[]).push(i);
          if(/^0+(?:\.0+)?$/.test(val))(exactZero[at]??=[]).push(i);
        }

        if((!t||t==='n')&&/^[-+]?\d{16,}$/.test(val))throw Error('Số trong ô '+(c.getAttribute('r')||'')+' vượt giới hạn 15 chữ số của Excel; xác minh lại nguồn và lưu dạng Văn bản.');
        if(t==='s'&&(!/^\d+$/.test(val)||!Object.hasOwn(strings,Number(val))))throw Error('Không đọc được ô văn bản của Excel.');
        row[i]=t==='s'?strings[Number(val)]:t==='inlineStr'?els(c,'t').map(k=>k.textContent).join(''):t==='b'?({'0':'FALSE','1':'TRUE'})[val]??'BOOLEAN':val;
      }rows[at]=Array.from(row,x=>x??'');
    }
    out.push({name:sh.getAttribute('name')||'Sheet',excel:true,date1904,exactFive,exactZero,exactTen,...(percentCells?{percentCells}:{}),...(dateCells?{dateCells}:{}),...(withScaledCells?{scaledCells}:{}),...(withNumericIdDisplay?{alteredIds}:{}),...(foreignMoneyCells?{foreignMoneyCells}:{}),...(withVisibility?{hiddenRows,hiddenCols,sheetHidden:['hidden','veryHidden'].includes(sh.getAttribute('state'))}:{}),rows:Array.from(rows,r=>r||[])});
  }
  return out;
}
return {getSheets,zipReader,xmlDoc,els};
})();

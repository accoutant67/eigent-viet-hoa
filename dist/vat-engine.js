'use strict';
const VatDraft=(()=>{
 const header=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue'];
 const map={23:'24','23a':'24a',26:'',29:'',30:'31',32:'33','32a':''};
 const labels={22:'Thuế GTGT còn được khấu trừ kỳ trước (người dùng cung cấp)',23:'Giá trị mua vào',24:'Thuế GTGT mua vào','23a':'Giá trị hàng nhập khẩu (trong [23])','24a':'Thuế GTGT hàng nhập khẩu (trong [24])',25:'Thuế GTGT đủ điều kiện khấu trừ (người dùng cung cấp)',26:'Doanh thu không chịu thuế',27:'Doanh thu chịu thuế trong phạm vi soát xét',28:'Thuế bán ra trong phạm vi soát xét',29:'Doanh thu bán ra chỉ tiêu 29',30:'Doanh thu bán ra chỉ tiêu 30',31:'Thuế bán ra chỉ tiêu 31',32:'Doanh thu bán ra chỉ tiêu 32','32a':'Doanh thu bán ra chỉ tiêu 32a',33:'Thuế bán ra chỉ tiêu 33',34:'Tổng doanh thu bán ra trong phạm vi soát xét',35:'Thuế GTGT bán ra trong phạm vi soát xét',36:'Chênh lệch phát sinh trong kỳ (trong phạm vi soát xét)'};
 const order=['22','23','24','23a','24a','25','26','27','28','29','30','31','32','32a','33','34','35','36'];
 const allowed=Object.keys(map);
 const excelLimit=999999999999999;
 const fitsExcel=v=>Number.isSafeInteger(v)&&Math.abs(v)<=excelLimit;
 const precisionMessage='Số nguyên VND vượt ngưỡng an toàn 15 chữ số cho Excel. Không xuất tệp để tránh đổi số.';
 const assertExportPrecision=x=>{
  if(Object.values(x.summary).some(v=>v!==null&&!fitsExcel(v))||x.rows.some(r=>![r.net,r.vat,r.gross].every(fitsExcel)))throw Error(precisionMessage);
 };
 const norm=v=>String(v??'').trim();
 function specialColumns(head){
  return head.flatMap((v,i)=>{
   const k=norm(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const m=/^(?:(?:ct|chi tieu)[ _-]*)?(?:\[\s*(32b|34a)\s*\]|(32b|34a))(?=$|[\s:_(.-])/.exec(k);
   return m?[[i,m[1]??m[2]]]:[];
  });
 }
 function rejectSpecial(row,columns,source,line){
  for(const [i,code] of columns){
   const val=norm(row[i]);
   if(val&&!/^0+$/.test(val))
    throw Error(source+' dòng '+line+' · ['+code+']: bảng kê này chưa xử lý chỉ tiêu đặc thù có số liệu. Không tự bỏ cột hoặc thay bằng 0.');
  }
 }
 const idok=s=>/^\d{10}(?:-?\d{3})?$/.test(s);
 const idkey=s=>s.replace(/-/g,'');
 function validDate(s){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
  const d=new Date(s+'T00:00Z');
  return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s;
 }
 function period(s){
  const m=s.match(/^(20\d\d)-(0[1-9]|1[0-2]|Q[1-4])$/i);
  if(!m)throw Error('Kỳ phải là YYYY-MM hoặc YYYY-Q1 đến YYYY-Q4.');
  const y=+m[1],q=m[2].toUpperCase(),x=q[0]==='Q'?(+q[1]-1)*3:+q-1,n=q[0]==='Q'?3:1;
  return {text:y+'-'+q,start:new Date(Date.UTC(y,x,1)).toISOString().slice(0,10),end:new Date(Date.UTC(y,x+n,1)).toISOString().slice(0,10)};
 }
 function cash(x,name,optional=false){
  x=norm(x);
  if(!x&&optional)return null;
  if(!/^\d{1,13}$/.test(x))throw Error(name+' phải là số nguyên VND không âm, không dấu tách.');
  return Number(x);
 }
 function fromSheets(sheets){
  const matched=[];
  for(const s of sheets){
   const top=s.rows.findIndex(row=>header.every(h=>row.map(x=>norm(x).toLowerCase()).includes(h)));
   if(top>=0){
    const heads=s.rows[top].map(x=>norm(x).toLowerCase());
    if(header.some(h=>heads.filter(x=>x===h).length!==1))throw Error('Có tiêu đề cột dữ liệu bị lặp.');
    const indexes=Object.fromEntries(header.map(h=>[h,heads.indexOf(h)]));
    const lines=[], special=specialColumns(s.rows[top]);
    for(let n=top+1;n<s.rows.length;n++){
     const r=s.rows[n];
     rejectSpecial(r,special,s.name,n+1);
     if(!Object.values(indexes).some(i=>norm(r[i])))continue;
     lines.push({ref:s.name+':'+(n+1),...Object.fromEntries(header.map(h=>[h,norm(r[indexes[h]])]))});
    }
    matched.push(lines);
   }else if(s.rows.some(r=>r.some(x=>norm(x))))throw Error('Có sheet chứa dữ liệu nhưng không khớp cấu trúc. Hãy chỉ giữ một sheet hóa đơn trong bản sao đầu vào.');
  }
  if(matched.length!==1)throw Error('Cần đúng một bảng theo tiêu đề tệp mẫu.');
  if(!matched[0].length||matched[0].length>10000)throw Error('Cần 1 đến 10.000 dòng hóa đơn.');
  return matched[0];
 }
 function review(lines,options){
  const ver=norm(options.version), p=period(norm(options.period)), mst=norm(options.taxpayer);
  if(!['TT80','TT89'].includes(ver))throw Error('Chọn phiên bản mẫu để soát xét.');
  if(!idok(mst))throw Error('MST đối chiếu phải là 10 hoặc 13 chữ số, có thể có dấu gạch cho mã phụ.');
  if(!options.scope)throw Error('Xác nhận phạm vi không có chỉ tiêu đặc thù hoặc hồ sơ bổ sung.');
  const opening=cash(options.opening,'[22]',true), deductible=cash(options.deductible,'[25]',true);
  const counts=new Map(), checked=[];
  const summary=Object.fromEntries(order.map(k=>[k,0]));
  summary['22']=opening;summary['25']=deductible;
  for(const r of lines){
   const e=[];
   const declaredRate=norm(r.declaredRate);
   const day=norm(r.ngay), series=norm(r.ky_hieu), no=norm(r.so), sell=norm(r.mst_ban), buy=norm(r.mst_mua), code=norm(r.ct_hang), taxCode=norm(r.ct_thue);
   const owner=idkey(mst), sellOwn=idkey(sell)===owner,buyOwn=idkey(buy)===owner;
   const dir=sellOwn!==buyOwn?(sellOwn?'Bán':'Mua'):'';
   // XML/Excel can carry different leading-zero padding for the same invoice number.
   const sequence=/^\d+$/.test(no)?no.replace(/^0+(?=\d)/,''):no;
   const key=dir&&idok(sell)&&series&&no?JSON.stringify([idkey(sell),series.toUpperCase(),sequence]):'';
   if(key)counts.set(key,(counts.get(key)||0)+1);
   if(!validDate(day))e.push('Ngày sai định dạng hoặc không tồn tại');
   else if(day<p.start||day>=p.end)e.push('Ngày hóa đơn ngoài kỳ');
   if(!no||!series||no.length>45||series.length>45)e.push('Thiếu hoặc sai số/ký hiệu hóa đơn');
   if(!idok(sell)||!idok(buy)||!dir)e.push('MST hoặc chiều mua/bán chưa xác định duy nhất');
   if(r.expectedDir&&dir&&r.expectedDir!==dir)e.push('Hóa đơn nằm sai bảng mua vào/bán ra');
   if(norm(r.trang_thai).toUpperCase()!=='NORMAL')e.push('Chỉ nhận trạng thái NORMAL; các trạng thái khác phải rà tay');
   let net,vat,gross;
   try{
    net=cash(r.tien_hang,'Tiền hàng');vat=cash(r.tien_thue,'Tiền thuế');gross=cash(r.tong,'Tổng tiền');
    if(net+vat!==gross)e.push('Tiền hàng + thuế không khớp tổng');
   }catch(x){e.push(x.message);}
   if(!allowed.includes(code)||map[code]!==taxCode)e.push('Cặp mã chỉ tiêu không hỗ trợ; xem tệp mẫu');
   if(dir==='Mua'&&!['23','23a'].includes(code)||dir==='Bán'&&['23','23a'].includes(code))e.push('Chỉ tiêu không khớp chiều mua/bán');
   if(ver==='TT80'&&dir==='Bán'&&/^5(?:[.,]0+)?\s*%$/u.test(declaredRate)&&(code!=='30'||taxCode!=='31'))
    e.push('Thuế suất nguồn ghi 5%; cặp mã 01/GTGT TT80 phải là [30]/[31]. Kiểm tra cột nguồn và mã đã chọn; không tự đổi chỉ tiêu.');
   if(ver==='TT80'&&dir==='Bán'&&/^0(?:[.,]0+)?\s*%$/u.test(declaredRate)&&(code!=='29'||taxCode!==''))
    e.push('Thuế suất nguồn ghi 0%; 01/GTGT TT80 dùng [29], không điền mã thuế. Kiểm tra cột nguồn và mã đã chọn; không tự đổi chỉ tiêu.');
   if(ver==='TT80'&&dir==='Bán'&&/^10(?:[.,]0+)?\s*%$/u.test(declaredRate)&&(code!=='32'||taxCode!=='33'))
    e.push('Thuế suất nguồn ghi 10%; 01/GTGT TT80 dùng [32]/[33]. Kiểm tra cột nguồn và mã đã chọn; không tự đổi chỉ tiêu.');
   if(declaredRate.length>64)e.push('Thuế suất nguồn vượt 64 ký tự; kiểm chứng từ trước khi so tiếp.');
   if(!taxCode&&vat>0)e.push('Có thuế nhưng không có chỉ tiêu thuế');
   checked.push({ref:r.ref,day,series,no,sell,buy,dir,key,code,taxCode,net,vat,gross,declaredRate,e});
  }
  const accepted=[],errors=[];
  for(const r of checked){
   if(r.key&&counts.get(r.key)>1)r.e.push('Trùng bộ MST người bán, ký hiệu, số hóa đơn; giữ lại cả nhóm để rà');
   if(r.e.length){errors.push({ref:r.ref,reason:r.e.join('; ')});continue;}
   accepted.push(r);
   summary[r.code]+=r.net;
   if(r.taxCode)summary[r.taxCode]+=r.vat;
   if(r.code==='23a'){summary['23']+=r.net;summary['24']+=r.vat;}
  }
  summary['27']=summary['29']+summary['30']+summary['32']+summary['32a'];
  summary['28']=summary['31']+summary['33'];
  summary['34']=summary['26']+summary['27'];
  summary['35']=summary['28'];
  summary['36']=deductible===null?null:summary['35']-deductible;
  for(const k of order)if(summary[k]!==null&&!fitsExcel(summary[k]))errors.push({ref:'['+k+']',reason:precisionMessage});
  if(deductible!==null&&deductible>summary['24'])errors.push({ref:'[25]',reason:'[25] vượt [24] của bộ hóa đơn. Rà điều kiện và dữ liệu theo kỳ; không tự ghi số.'});
  return {version:ver,period:p.text,taxpayer:mst,rows:accepted,errors,summary,lineCount:lines.length,complete:errors.length===0&&accepted.length>0};
 }
 const enc=new TextEncoder();
 const e=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/[<>&"']/g,x=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[x]));
 const xmlDecl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const note='Dự thảo soát xét nội bộ. Không phải biểu mẫu pháp định; không nhập HTKK, ký hoặc nộp.';
 const scope='Không hỗ trợ [21], [32b], [34a], chi nhánh, phụ lục, điều chỉnh, hoàn thuế và chỉ tiêu chuyển kỳ. [22]/[25] lấy theo đầu vào đã xác minh; không tự suy ra.';
 const columns=['Dòng nguồn','Ngày','Chiều','Ký hiệu','Số','MST bán','MST mua','Chỉ tiêu tiền hàng','Chỉ tiêu thuế','Tiền hàng','Tiền thuế','Tổng tiền'];
 const details=x=>['Mua','Bán'].flatMap(dir=>x.rows.filter(r=>r.dir===dir)).map(r=>[r.ref,r.day,r.dir,r.series,r.no,r.sell,r.buy,r.code,r.taxCode,r.net,r.vat,r.gross]);
 function xml(x){
  if(!x.complete)throw Error('Chưa thể xuất khi còn ngoại lệ.');
  assertExportPrecision(x);
  const totals=order.map(k=>'<ChiTieu ma="'+k+'"'+(x.summary[k]===null?' trangThai="CHUA_XAC_NHAN"/>':'> '+x.summary[k]+' </ChiTieu>')).join('');
  const invoices=details(x).map(r=>'<HoaDon>'+r.map((v,i)=>'<Truong cot="'+(i+1)+'">'+e(v)+'</Truong>').join('')+'</HoaDon>').join('');
  return xmlDecl+'\n<SoatXetGTGT xmlns="urn:skill-ke-toan:vat-review:v1" trangThai="DU_THAO_KHONG_NOP"><PhienBan>'+e(x.version)+'</PhienBan><Ky>'+e(x.period)+'</Ky><MST>'+e(x.taxpayer)+'</MST><GhiChu>'+e(note+' '+scope)+'</GhiChu><ChiTieuTongHop>'+totals+'</ChiTieuTongHop><HoaDonChiTiet>'+invoices+'</HoaDonChiTiet></SoatXetGTGT>';
 }
 const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;});
 function crc(b){let v=0xffffffff;for(const n of b)v=crcTable[(v^n)&255]^(v>>>8);return (v^0xffffffff)>>>0;}
 function zip(files){
  const parts=[],centers=[];let off=0,len=0;
  for(const [name,content] of Object.entries(files)){
   const n=enc.encode(name),b=typeof content==='string'?enc.encode(content):content,c=crc(b);
   const head=new Uint8Array(30+n.length),z=new DataView(head.buffer);
   z.setUint32(0,0x04034b50,true);z.setUint16(4,20,true);z.setUint16(6,0x800,true);z.setUint16(12,33,true);z.setUint32(14,c,true);z.setUint32(18,b.length,true);z.setUint32(22,b.length,true);z.setUint16(26,n.length,true);head.set(n,30);
   const center=new Uint8Array(46+n.length),d=new DataView(center.buffer);
   d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint16(14,33,true);d.setUint32(16,c,true);d.setUint32(20,b.length,true);d.setUint32(24,b.length,true);d.setUint16(28,n.length,true);d.setUint32(42,off,true);center.set(n,46);
   parts.push(head,b);centers.push(center);off+=head.length+b.length;len+=center.length;
  }
  const end=new Uint8Array(22),t=new DataView(end.buffer);
  t.setUint32(0,0x06054b50,true);t.setUint16(8,centers.length,true);t.setUint16(10,centers.length,true);t.setUint32(12,len,true);t.setUint32(16,off,true);
  const out=new Uint8Array(off+len+22);let i=0;for(const b of [...parts,...centers,end]){out.set(b,i);i+=b.length;}return out;
 }
 const sheetNs='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rNs='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pNs='http://schemas.openxmlformats.org/package/2006/relationships';
 function letter(i){let s='';for(++i;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
 // Frame only downloads from Soát xét; leave the underlying ledger and XML contract unchanged.
 const border=['left','right','top','bottom'].map(side=>'<'+side+' style="thin"><color rgb="FFBDD2E0"/></'+side+'>').join('');
 const normalXf=(fmt,font,fill)=>'<xf numFmtId="'+fmt+'" fontId="'+font+'" fillId="'+fill+'" borderId="1" xfId="0" applyBorder="1" applyAlignment="1" applyNumberFormat="1"><alignment vertical="center" wrapText="1"/></xf>';
 const styles=xmlDecl+'<styleSheet xmlns="'+sheetNs+'">'+
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>'+
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17466D"/><bgColor indexed="64"/></patternFill></fill></fills>'+
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>'+border+'<diagonal/></border></borders>'+
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
  '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+normalXf(0,1,2)+normalXf(0,0,0)+normalXf(49,0,0)+'</cellXfs>'+
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 function sheet(rows,style){
  const width=rows[0]?.length??0, length=style?.blankRows?Math.max(rows.length,1+style.blankRows):rows.length;
  const table=style&&width>0;
  const cellStyle=(i,j)=>!table?'':i===0&&style.head!==false?' s="1"':style.text?.includes(j)?' s="3"':' s="2"';
  const view=table?'<dimension ref="A1:'+letter(width-1)+length+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0">'+
   (style.head===false?'':'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/>')+
   '</sheetView></sheetViews><cols>'+Array.from({length:width},(_,k)=>'<col min="'+(k+1)+'" max="'+(k+1)+'" width="'+(style.widths[k]??22)+'" customWidth="1"/>').join('')+'</cols>':'';
  const rowsXml=Array.from({length},(_,i)=>{
   const r=rows[i]??[], n=table?width:r.length;
   return '<row r="'+(i+1)+'"'+(table?' ht="'+(i===0&&style.head!==false?26:style.head===false?38:21)+'" customHeight="1"':'')+'>'+Array.from({length:n},(_,j)=>{
    const v=r[j],at=' r="'+letter(j)+(i+1)+'"'+cellStyle(i,j);
    return v==null?(table?'<c'+at+'/>':''):typeof v==='number'?'<c'+at+'><v>'+v+'</v></c>':'<c'+at+' t="inlineStr"><is><t xml:space="preserve">'+e(v)+'</t></is></c>';
   }).join('')+'</row>';
  }).join('');
  return xmlDecl+'<worksheet xmlns="'+sheetNs+'">'+view+'<sheetData>'+rowsXml+'</sheetData>'+
   (table&&style.filter&&rows.length>1?'<autoFilter ref="A1:'+letter(width-1)+rows.length+'"/>':'')+'</worksheet>';
 }
 const ledgerStyle={widths:[16,18,18,22,22,18,22,22,22,17,17,38,19],text:[0,1,2,3,4,5,9,10,11,12],filter:true};
 function workbook(sheets,frames){
  const names=Object.keys(sheets);
  const content={
  '[Content_Types].xml':xmlDecl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+names.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+(frames?'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>':'')+'</Types>',
  '_rels/.rels':xmlDecl+'<Relationships xmlns="'+pNs+'"><Relationship Id="rId1" Type="'+rNs+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':xmlDecl+'<workbook xmlns="'+sheetNs+'" xmlns:r="'+rNs+'"><sheets>'+names.map((n,i)=>'<sheet name="'+e(n)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
  'xl/_rels/workbook.xml.rels':xmlDecl+'<Relationships xmlns="'+pNs+'">'+names.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rNs+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+(frames?'<Relationship Id="rId'+(names.length+1)+'" Type="'+rNs+'/styles" Target="styles.xml"/>':'')+'</Relationships>',
  ...(frames?{'xl/styles.xml':styles}:{}),
  ...Object.fromEntries(names.map((n,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheet(sheets[n],frames?.[n])]))
  };return zip(content);
 }
 function blank(sheetName){
   return workbook({[sheetName]:[header]},{[sheetName]:{...ledgerStyle,blankRows:24}});
 }
 function xlsx(x){
  if(!x.complete)throw Error('Chưa thể xuất khi còn ngoại lệ.');
  assertExportPrecision(x);
  const ledger=(dir)=>{
   const set=x.rows.filter(r=>r.dir===dir), hasRate=set.some(r=>r.declaredRate);
   return [[...header,'Dòng nguồn',...(hasRate?['Thuế suất GTGT']:[])],...set.map(r=>
    [r.day,r.no,r.series,r.sell,r.buy,'NORMAL',r.net,r.vat,r.gross,r.code,r.taxCode,r.ref,...(hasRate?[r.declaredRate]:[])])];
  };
  return workbook({
   'ChiTieu':[['Mã chỉ tiêu','Diễn giải','VND (dự thảo)','Trạng thái'],...order.map(k=>[k,labels[k],x.summary[k],x.summary[k]===null?'Chưa xác nhận':'Soát xét'])],
   'Mua vào':ledger('Mua'),'Bán ra':ledger('Bán'),
   'PhamVi':[['Định dạng','SKILL_01GTGT_LEDGER_V1'],['Ghi chú',note],['Phạm vi',scope],['Mẫu đối chiếu',x.version],['Kỳ',x.period],['MST',x.taxpayer]]
  },{ChiTieu:{widths:[17,49,25,25],text:[0],filter:true},'Mua vào':{...ledgerStyle,blankRows:x.rows.some(r=>r.dir==='Mua')?0:1},'Bán ra':{...ledgerStyle,blankRows:x.rows.some(r=>r.dir==='Bán')?0:1},PhamVi:{widths:[23,103],text:[0,1],head:false}});
 }
 function pair(x){const name='SOAT_XET_01GTGT_'+x.version+'_'+x.period;return {name:name+'.zip',files:{[name+'.xlsx']:xlsx(x),[name+'.xml']:xml(x)}};}
 const sample=[
 ['2026-07-05','001','TESTA','0000000001','0000000002','NORMAL','10000000','800000','10800000','32','33'],
 ['2026-07-12','002','TESTA','0000000001','0000000003','NORMAL','2000000','100000','2100000','30','31'],
 ['2026-07-16','001','TESTB','0000000004','0000000001','NORMAL','3000000','240000','3240000','23','24'],
 ['2026-07-21','001','TESTC','0000000005','0000000001','NORMAL','1000000','100000','1100000','23a','24a']
 ];
 return {header,order,labels,scope,note,specialColumns,rejectSpecial,fromSheets,review,xml,xlsx,workbook,blank,zip,pair,sample};
})();
if(typeof module!=='undefined')module.exports=VatDraft;

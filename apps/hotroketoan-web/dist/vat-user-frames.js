'use strict';
/* Recognizes the three agreed layouts on-device; never equates recognition with filing. */
const VatUserFrames=(()=>{
 const max=15*1024*1024;
 const ns='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const clean=x=>String(x??'').trim().replace(/\s+/g,' ').normalize('NFC');
 const fail=msg=>{throw Error(msg);};
 const all=(n,k)=>Array.from(n.getElementsByTagNameNS('*',k));
 const child=(n,k)=>Array.from(n?.children||[]).find(c=>c.localName===k);
 const columns=r=>r.map(x=>x.split(':'));
 const buyCols=columns(['A:Loại HĐ','B:MST người bán','E:MST người mua','H:Ngày','J:Ký hiệu','K:Số','L:Trạng thái HĐ','M:Kết quả kiểm tra','N:Tiền Chưa thuế','O:Tiền Thuế','R:Tiền Thanh toán','S:Duyệt nội bộ','U:Doanh Số Chưa Thuế Bảng Kê','V:Tiền Thuế Bảng Kê']);
 const sellCols=columns(['B12:STT','C13:Ký hiệu mẫu hóa đơn','D13:Số hiệu hóa đơn','E13:Số hóa đơn','F13:Ngày, tháng, năm phát hành',
 'G12:Tên người mua(Buyer Name)','H12:Mã số thuế người mua(Tax code)','I12:Doanh số bán chưa có thuế(Revenue excluding VAT)','J12:Thuế GTGT(VAT amount)']);
 const scope=['Không chịu thuế','0%','5%','8%','10%','Không kê khai','Nhà thầu','Cho thuê tài chính'];
 const declCells={P37:'22',J40:'23',L40:'24',J41:'23a',L41:'24a',L42:'25',J44:'26',J46:'29',J47:'30',L47:'31',J48:'32',L48:'33',J49:'32a'};
 const markers=columns(['K37:[22]','I40:[23]','K40:[24]','I41:[23a]','K41:[24a]','K42:[25]','I44:[26]','I46:[29]','I47:[30]','K47:[31]','I48:[32]','K48:[33]','I49:[32a]','K57:[40a]','K62:[43]']);
 const formula={J45:'J46+J47+J48+J49',L45:'L47+L48',J50:'J44+J45',L50:'L45',L51:'L50-L42',
   L57:'IF(L51-L37+L53-L54-L55>0,L51-L37+L53-L54-L55,0)',
   L59:'IF(L57-L58>0,L57-L58,0)', L60:'IF(L51-L37+L53-L54-L55>0,0,ABS(L51-L37+L53-L54-L55))',
   L62:'IF(L60-L61>0,L60-L61,0)'};
 async function select(file, name, io){
  if(!file||!/\.xlsx$/i.test(file.name)||file.size<=0||file.size>max)fail('Chọn Excel .xlsx, mỗi tệp tối đa 15 MiB.');
  const read=await io.zipReader(file);
  if((read.entries||[]).some(p=>/vbaProject|\/embeddings\//i.test(p)))fail('Không hỗ trợ tệp có macro hoặc đối tượng nhúng.');
  const book=io.xmlDoc(await read('xl/workbook.xml')), rel=io.xmlDoc(await read('xl/_rels/workbook.xml.rels'));
  const match=all(book,'sheet').filter(s=>s.getAttribute('name')===name);
  if(match.length!==1||['hidden','veryHidden'].includes(match[0].getAttribute('state')))fail('Không có sheet hiển thị '+name+' đúng mẫu.');
  const id=match[0].getAttributeNS(ns,'id')||match[0].getAttribute('r:id');
  const link=all(rel,'Relationship').filter(r=>r.getAttribute('Id')===id);
  const raw=link[0]?.getAttribute('Target')??'';
  const path=raw.startsWith('/')?raw.slice(1):'xl/'+raw;
  if(link.length!==1||link[0].getAttribute('TargetMode')==='External'||!/^xl\/worksheets\/sheet[0-9]+\.xml$/.test(path))fail('Không đọc được đúng sheet mẫu.');
  const ss=await read('xl/sharedStrings.xml',true);
  const strings=ss?all(io.xmlDoc(ss),'si').map(s=>all(s,'t').map(t=>t.textContent).join('')):[];
  const sheet=io.xmlDoc(await read(path)), data=all(sheet,'sheetData');
  if(data.length!==1)fail('Không đọc được bảng dữ liệu.');
  const rows=all(data[0],'row'), cells=new Map(), seenRows=new Set();
  if(rows.length>20000)fail('Khung có quá 20.000 dòng.');
  for(const row of rows){
   const rn=row.getAttribute('r');
   if(!/^[1-9][0-9]{0,4}$/.test(rn)||+rn>20000||seenRows.has(rn))fail('Số dòng không hợp lệ hoặc bị lặp.');
   seenRows.add(rn);
   for(const c of Array.from(row.children).filter(x=>x.localName==='c')){
    const address=c.getAttribute('r'), m=address?.match(/^([A-Z]{1,3})([1-9][0-9]*)$/);
    if(!m||m[2]!==rn||cells.has(address))fail('Địa chỉ ô không hợp lệ hoặc bị lặp.');
    const t=c.getAttribute('t'), v=child(c,'v')?.textContent??'';
    if(t==='s'&&(!/^\d+$/.test(v)||!Object.hasOwn(strings,+v)))fail('Tệp Excel có chỉ mục văn bản sai.');
    cells.set(address,{value:clean(t==='s'?strings[+v]:t==='inlineStr'?all(c,'t').map(x=>x.textContent).join(''):v),formula:child(c,'f')?.textContent??null,type:t});
   }
  }
  return {cells,rows:[...seenRows].map(Number).sort((a,b)=>a-b)};
 }
 const v=(m,a)=>m.get(a)?.value??'';
 const signature=(m,expected)=>expected.every(([a,label])=>v(m,a)===label);
 function inspectSales(m,rows){
  if(!signature(m,sellCols)||!/^Mẫu số:\s*01-\s*1\/GTGT$/.test(v(m,'J1')))fail('Khung bán ra không khớp bảng 01-1/GTGT.');
  const sections=[];let group=null, unresolved=0, details=0;
  for(const r of rows.filter(x=>x>14)){
   const b=v(m,'B'+r), m0=b.match(/^([1-8])\. Hàng/), has=['E','F','I','J'].some(c=>v(m,c+r)!=='');
   if(m0){
    const n=+m0[1];
    if(n!==sections.length+1||!(n===1?/không chịu thuế/i:n<=5?new RegExp('(?:^|\\s)'+scope[n-1]+'(?:\\s|:|$)'):new RegExp(scope[n-1],'i')).test(b))
     fail('Nhóm thuế bán ra sai thứ tự hoặc khác nhãn ở dòng '+r+'.');
    group={no:n,label:scope[n-1],first:r,details:0};sections.push(group);
   }else if(/^Tổng Cộng$/i.test(b)){group=null;}
   else if(/^\d+$/.test(b)){
    details++;
    if(!group||!['E','F','I','J'].every(c=>v(m,c+r)!==''&&m.get(c+r)?.formula===null&&m.get(c+r)?.type!=='e'))unresolved++;
    if(group)group.details++;
   }else if(has&&!/^Tổng\b/i.test(b)&&!b.includes('Ghi Chú')) {
    // No silently discarded value rows inside an active bracket.
    if(group)unresolved++;
   }
  }
  if(sections.length!==8)fail('Khung bán ra thiếu nhóm; không chấp nhận cộng tắt.');
  return {kind:'sales-01-1',details,unresolved,sections};
 }
 function inspectBuy(m,rows){
  if(!signature(m,buyCols.map(([a,b])=>[a+'4',b])))fail('Khung mua vào không khớp sheet HoaDon_TongQuat.');
  let details=0,unresolved=0;
  const footers=[];
  for(const r of rows.filter(x=>x>4)){
   const type=v(m,'A'+r), seller=v(m,'B'+r), no=v(m,'K'+r);
   const has=['N','O','R','U','V'].some(c=>v(m,c+r)!=='');
   if(!seller&&!no&&/^(?:Tổng(?: cộng)?|Total)\s*[:.]?$/i.test(type)){footers.push(r);continue;}
   if(!seller&&!no&&!has)continue;
   details++;
   if(!seller||!no||!['E','H','J','N','O','R'].every(c=>v(m,c+r)!==''&&m.get(c+r)?.formula===null&&m.get(c+r)?.type!=='e'))unresolved++;
  }
  return {kind:'buy-smart-invoice-overview',details,unresolved,footers};
 }
 function inspectDeclaration(m){
  if(!v(m,'C1').includes('(Mẫu số 01/GTGT)')||!signature(m,markers))fail('Vị trí chỉ tiêu 01/GTGT không khớp.');
  for(const [addr,value] of Object.entries(formula))if(m.get(addr)?.formula!==value)fail('Công thức tờ khai không khớp tại ô '+addr+'.');
  for(const addr of Object.keys(declCells))if(!m.has(addr)||m.get(addr).formula!==null)fail('Vị trí nhập chỉ tiêu không khớp tại ô '+addr+'.');
  const mirror=m.get('L37');
  if(!mirror||!(mirror.formula==='P37'||(mirror.formula===null&&v(m,'L37')===v(m,'P37'))))
   fail('Chỉ tiêu [22] không khớp giữa P37 và L37.');
  return {kind:'01GTGT-TT80-shape',shadow22:mirror.formula?'formula':'paired-values',inputCount:Object.keys(declCells).length,formulaCount:Object.keys(formula).length,
          hasFilledInputs:Object.keys(declCells).some(addr=>v(m,addr)!==''),filingReady:false};
 }
 function scopeCheck(buy,rows,sell){
  const sellerOfSales=v(sell,'D6');
  const buyers=new Set(rows.filter(r=>r>4&&(v(buy,'B'+r)||v(buy,'K'+r))).map(r=>v(buy,'E'+r)));
  return /^\d{10}(?:-\d{3})?$/.test(sellerOfSales)&&buyers.size===1&&buyers.has(sellerOfSales);
 }
 async function inspect(files,io=VatInput){
  const [buy,sell,decl]=await Promise.all([select(files.buy,'HoaDon_TongQuat',io),select(files.sell,'ExportData',io),select(files.decl,'Tờ khai',io)]);
  return {buy:inspectBuy(buy.cells,buy.rows),sell:inspectSales(sell.cells,sell.rows),decl:inspectDeclaration(decl.cells),
          sameTaxpayer:scopeCheck(buy.cells,buy.rows,sell.cells),worksheetReuse:'keep-original-separate',filingReady:false};
 }
 return {inspect,inspectBuy,inspectSales,inspectDeclaration};
})();
if(typeof module!=='undefined')module.exports=VatUserFrames;

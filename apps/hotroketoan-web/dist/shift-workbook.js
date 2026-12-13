'use strict';
// Only styles workbooks created here. Never rewrites an uploaded workbook or an HTKK form.
const ShiftWorkbook=(()=>{
 const sheets=[
  ['DoiChieu','TỔNG HỢP GIỜ LÀM','Đơn vị: phút. Dòng “Giữ để rà” chưa có số phút chốt.',[18,19,27,28]],
  ['ChiTiet','CHI TIẾT CA THEO NGÀY','Ca qua đêm được tách theo ngày; dòng Excel trỏ về bảng nguồn.',[16,17,17,12,24,14]],
  ['CanRa','CÁC DÒNG CẦN RÀ','Đối chiếu lại các dòng Excel nguồn trước khi chốt công.',[20,18,65]]
 ];
 const sides=['left','right','top','bottom'].map(n=>`<${n} style="thin"><color rgb="FFB9CDDD"/></${n}>`).join('');
 function part(cfb,path,edit){
  const entry=XLSX.CFB.find(cfb,'Root Entry/'+path);
  if(!entry)throw Error('Thiếu phần định dạng Excel.');
  const xml=new TextDecoder().decode(entry.content),next=edit(xml);
  if(next===xml)throw Error('Không thể kết xuất đúng khung Excel.');
  entry.content=new TextEncoder().encode(next);entry.size=entry.content.length;
 }
 function save(filename,specs){
  const book=XLSX.utils.book_new();
  for(const {name,rows,widths,head} of specs){
   const sh=XLSX.utils.aoa_to_sheet(rows);
   sh['!cols']=widths.map(wch=>({wch}));
   if(head>1){
    sh['!merges']=[0,1].map(r=>({s:{r,c:0},e:{r,c:widths.length-1}}));
    sh['!autofilter']={ref:XLSX.utils.encode_range({s:{r:head-1,c:0},e:{r:rows.length-1,c:widths.length-1}})};
   }
   XLSX.utils.book_append_sheet(book,sh,name);
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(book,{type:'array',bookType:'xlsx'})),{type:'array'});
  part(zip,'xl/styles.xml',xml=>xml
   .replace('<fonts count="1">','<fonts count="3">')
   .replace('</fonts>','<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FF163852"/><name val="Calibri"/></font></fonts>')
   .replace('<fills count="2">','<fills count="3">')
   .replace('</fills>','<fill><patternFill patternType="solid"><fgColor rgb="FF1F5274"/><bgColor indexed="64"/></patternFill></fill></fills>')
   .replace('<borders count="1">','<borders count="2">')
   .replace('</borders>',`<border>${sides}<diagonal/></border></borders>`)
   .replace('<cellXfs count="1">','<cellXfs count="5">')
   .replace('</cellXfs>','<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyNumberFormat="1"/></cellXfs>'));
  specs.forEach(({head},i)=>part(zip,`xl/worksheets/sheet${i+1}.xml`,xml=>xml
   .replace('<sheetView workbookViewId="0"/>',`<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${head}" topLeftCell="A${head+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${head+1}" sqref="A${head+1}"/></sheetView>`)
   .replace(/<c r="([A-Z]+)(\d+)"/g,(cell,col,r)=>{
    r=+r;
    const style=r===head?1:r>head?(head===1?4:2):r===1?3:0;
    return style?`${cell} s="${style}"`:cell;
   })));
  const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
  const href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=href;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
 }
 function sample(headers){
  save('Mau-doi-chieu-ca-lam.xlsx',[{name:'CaLam',rows:[headers,...Array.from({length:24},()=>headers.map(()=>''))],widths:[18,20,19,19],head:1}]);
 }
 function report(filename,tables,ok){
  save(filename,sheets.map(([name,title,note,widths],i)=>{
   const [header,...values]=tables[i];
   const empty=i===2?(ok?'Không phát hiện ngoại lệ trong dữ liệu đã đọc.':'Chưa có dòng chi tiết để trình bày.'):'Không có dòng dữ liệu để trình bày.';
   const data=values.length?values:[widths.map((_,c)=>c===widths.length-1?empty:'')];
   return {name,widths,head:4,rows:[[title],[note],[],header,...data]};
  }));
 }
 return {sample,report};
})();

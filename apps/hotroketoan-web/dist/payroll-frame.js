'use strict';
// Only formats new payroll workbooks. Uploaded workbooks and result values are never modified.
const PayrollFrame=(()=>{
 const widths={BangLuong:[17,17,23,18,18,23,23,27],DoiChieu:[17,17,17,30,21,16,18,21,21,26,22,22,24,29,72],GhiChu:[17,32,100]};
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 function save(filename,tables){
  const book=XlsxWorkflow.workbook(tables);
  for(const name of book.SheetNames){
   const sh=book.Sheets[name],cols=widths[name];
   if(!cols)throw Error('Không nhận diện được bảng soát xét.');
   sh['!cols']=cols.map(wch=>({wch}));
   const rowCount=tables[name].length;
   sh['!rows']=Array.from({length:rowCount},(_,i)=>({hpt:i===0?28:name==='GhiChu'?38:name==='DoiChieu'?33:20}));
   if(name==='DoiChieu'){
    const r=XLSX.utils.decode_range(sh['!ref']);
    // Keep reconciliation totals outside the filter, so a filtered view never hides the full-scope total.
    if(String(tables[name].at(-1)?.[3]??'').startsWith('Tổng'))r.e.r--;
    sh['!autofilter']={ref:XLSX.utils.encode_range(r)};
   }
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(book,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu định dạng bảng soát xét.');
   const xml=new TextDecoder().decode(e.content),next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung bảng soát xét.');
   e.content=new TextEncoder().encode(next);e.size=e.content.length;
  };
  patch('styles.xml',x=>x
   .replace('<fonts count="1">','<fonts count="2">')
   .replace('</fonts>','<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>')
   .replace('<fills count="2">','<fills count="3">')
   .replace('</fills>','<fill><patternFill patternType="solid"><fgColor rgb="FF17466D"/><bgColor indexed="64"/></patternFill></fill></fills>')
   .replace('<borders count="1">','<borders count="2">')
   .replace('</borders>',`<border>${edge}<diagonal/></border></borders>`)
   .replace('<cellXfs count="1">','<cellXfs count="4">')
   .replace('</cellXfs>','<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyNumberFormat="1"/></cellXfs>'));
  book.SheetNames.forEach((name,i)=>patch(`worksheets/sheet${i+1}.xml`,x=>x
   .replace('<sheetView workbookViewId="0"/>','<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>')
   .replace(/<c r="([A-Z]+)(\d+)"/g,(m,c,r)=>`${m} s="${r==='1'?1:((name==='BangLuong'&&['A','B'].includes(c))||(name==='DoiChieu'&&['B','C'].includes(c)))?3:2}"`)));
  const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function blank(filename,sheet,heads){
  // Preserve the parser's single sheet and row-1 field names, without seeding any payroll.
  save(filename,{[sheet]:[heads,...Array.from({length:24},()=>heads.map(()=>''))]});
 }
 return {blank,save};
})();

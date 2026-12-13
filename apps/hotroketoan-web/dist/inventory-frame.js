'use strict';
// Only formats a fresh stock review workbook; keeps native quantity numbers and input files unchanged.
const InventoryFrame=(()=>{
 const widths={NhapXuatTon:[18,16,16,14,14,16,18,16,24],DongDaTinh:[15,17,19,14,18,16,14,17,17],
  CanRa:[17,12,18,68],PhamVi:[41,79]};
 const textCols={NhapXuatTon:['A'],DongDaTinh:['B','C','E'],CanRa:['C']};
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 function save(filename,tables){
  const book=XLSX.utils.book_new();
  for(const [name,table] of tables){
   const cols=widths[name];if(!cols)throw Error('Không nhận diện được bảng soát xét kho.');
   // Keep the inventory core's audited numeric quantity cells, including decimals.
   const sh=XLSX.utils.aoa_to_sheet(table);
   sh['!cols']=cols.map(wch=>({wch}));
   sh['!rows']=table.map((_,i)=>({hpt:i===0?28:name==='PhamVi'||name==='CanRa'?33:22}));
   if(name!=='PhamVi'&&table.length>1)sh['!autofilter']={ref:sh['!ref']};
   XLSX.utils.book_append_sheet(book,sh,name);
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(book,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu định dạng bảng soát xét kho.');
   const xml=new TextDecoder().decode(e.content),next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung bảng soát xét kho.');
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
  book.SheetNames.forEach((name,i)=>patch(`worksheets/sheet${i+1}.xml`,x=>{
   const style=(c,r)=>r===1||(name==='PhamVi'&&c==='A')?1:textCols[name]?.includes(c)?3:2;
   x=x.replace('<sheetView workbookViewId="0"/>','<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>')
    .replace(/<c r="([A-Z]+)(\d+)"/g,(m,c,r)=>`${m} s="${style(c,Number(r))}"`);
   return x;
  }));
  const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return {save};
})();

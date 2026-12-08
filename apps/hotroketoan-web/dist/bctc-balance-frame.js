'use strict';
// Only formats generated trial balance templates and internal review reports. Uploaded workbooks and result values are never modified.
const BctcBalanceFrame=(()=>{
 const widths={'Can doi':[22,18,18,18,18,18,18],'Phan loai':[22,37,27],'Soat xet':[35,36,24],'Truy vet':[18,22,22,31,23,20,20],'KQKD da ket chuyen':[18,23,24,24,24]};
 const headings=name=>name==='Soat xet'?4:1;
 const codeColumn=(name,c)=>c==='A'&&name!=='Soat xet';
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 function save(filename,tables){
  const book=XlsxWorkflow.workbook(tables);
  for(const name of book.SheetNames){
   const sh=book.Sheets[name],cols=widths[name];
   if(!cols)throw Error('Không nhận diện được bảng soát xét.');
   sh['!cols']=cols.map(wch=>({wch}));
   const rowCount=tables[name].length;
   sh['!rows']=Array.from({length:rowCount},(_,i)=>({hpt:i===headings(name)-1?29:name==='Soat xet'&&i===2?34:21}));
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
  book.SheetNames.forEach((name,i)=>patch(`worksheets/sheet${i+1}.xml`,x=>{
   const h=headings(name),pos='A'+(h+1);
   return x.replace('<sheetView workbookViewId="0"/>',`<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${h}" topLeftCell="${pos}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="${pos}" sqref="${pos}"/></sheetView>`)
    .replace(/<c r="([A-Z]+)(\d+)"/g,(m,c,r)=>`${m} s="${Number(r)===h?1:codeColumn(name,c)?3:2}"`);
  }));
  const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function blank(filename,sheet,heads){
  // Preserve the parser's single sheet and row-1 field names, without seeding any sample values.
  save(filename,{[sheet]:[heads,...Array.from({length:24},()=>heads.map(()=>''))]});
 }
 return {blank,save};
})();

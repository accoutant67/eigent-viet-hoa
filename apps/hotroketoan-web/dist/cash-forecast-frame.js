'use strict';
// Only formats new cash forecast workbooks. Uploaded files and forecast values are not modified.
const CashForecastFrame=(()=>{
 const widths={DuKien:[20,19,17,23,22],DuBao13Tuan:[10,16,16,18,18,18,18,18,18,18,18,18],Nguon:[12,18,17,19,13,19,17,18],'Pham vi':[51,74,15]};
 const textCols={DuKien:['A','B','C','E'],Nguon:['B','C','D'],DuBao13Tuan:['B','C']};
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 function save(filename,tables,{blank=false}={}){
  const book=XlsxWorkflow.workbook(tables);
  for(const name of book.SheetNames){
   const sh=book.Sheets[name],cols=widths[name];
   if(!cols)throw Error('Không nhận diện được bảng dự báo.');
   sh['!cols']=cols.map(wch=>({wch}));
   const rowCount=blank?25:tables[name].length;
   if(blank)sh['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:24,c:cols.length-1}});
   sh['!rows']=Array.from({length:rowCount},(_,i)=>({hpt:i===0?26:name==='Pham vi'?34:21}));
   if((name==='Nguon'||name==='DuBao13Tuan')&&rowCount>1)sh['!autofilter']={ref:sh['!ref']};
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(book,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu định dạng bảng dự báo.');
   const xml=new TextDecoder().decode(e.content),next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung bảng dự báo.');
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
   const style=(c,r)=>r===1?1:textCols[name]?.includes(c)?3:2;
   x=x.replace('<sheetView workbookViewId="0"/>','<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>')
    .replace(/<c r="([A-Z]+)(\d+)"/g,(m,c,r)=>`${m} s="${style(c,Number(r))}"`);
   if(blank)x=x.replace(/<row r="(\d+)"([^>]*?)(?:\/>|><\/row>)/g,(m,n,attrs)=>{
    const r=Number(n);if(r<2||r>25)return m;
    return `<row r="${r}"${attrs}>`+widths[name].map((_,j)=>{
     const c=XLSX.utils.encode_col(j);return `<c r="${c}${r}" s="${style(c,r)}"/>`;
    }).join('')+'</row>';
   });
   return x;
  }));
  const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function blank(filename,sheet,heads){
  // Preserve the parser's single sheet and row-1 field names, without seeding any cash movements.
  save(filename,{[sheet]:[heads]},{blank:true});
 }
 return {blank,save};
})();

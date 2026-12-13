'use strict';
// Only formats new personal income source reconciliation workbooks. Uploaded workbooks and result values are never modified.
const TncnFrame=(()=>{
 const width={
  source:[15,18,28,25,39,22,20],
  summary:[12,18,28,39,22,30,19,16,30,43],
  trace:[36,12,15,18,28,25,39,22,20,17,28,76]
 };
 const textColumns={source:['A','B','C','D'],summary:['A','B','C'],trace:['A','C','D','E','F']};
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 function save(filename,data,kind){
  const cols=width[kind];
  if(!cols||!Array.isArray(data)||!data.length)throw Error('Không nhận diện được bảng soát xét TNCN.');
  const rows=(kind==='source'?[...data,...Array.from({length:24},()=>Array(cols.length).fill(''))]:data)
   .map(row=>Array.from({length:cols.length},(_,i)=>row[i]??''));
  const book=XlsxWorkflow.workbook({KetQua:rows});
  const sh=book.Sheets.KetQua;
  sh['!cols']=cols.map(wch=>({wch}));
  sh['!rows']=rows.map((_,i)=>({hpt:i===0?30:kind==='trace'?40:21}));
  if(kind!=='source'&&rows.length>1)sh['!autofilter']={ref:sh['!ref']};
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
  patch('worksheets/sheet1.xml',x=>x
   .replace('<sheetView workbookViewId="0"/>','<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>')
   .replace(/<c r="([A-Z]+)(\d+)"/g,(m,c,r)=>`${m} s="${r==='1'?1:textColumns[kind].includes(c)?3:2}"`));
  const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return {save};
})();

'use strict';
// Frame only for new invoice workbooks; no source files are rewritten.
const InvoiceFrame=(()=>{
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 const widths={HoaDon:[17,19,17,23,22,22,22,23,16],
  SoatXet:[34,11,17,17,15,23,21,21,21,34,21,60,23,14],
  'Tong hop':[48,62],'Ket qua':[38,65,32,32,23,17,22,17,22],
  'Dong nguon':[18,38,36,12,16,23,23,16,22,24,24,24]};
 function save(filename,tables,{blank=false}={}){
  const b=XlsxWorkflow.workbook(tables);
  for(const name of b.SheetNames){
   const sh=b.Sheets[name], rows=tables[name], cols=widths[name];
   if(!cols)throw Error('Không nhận diện được khung hóa đơn.');
   sh['!cols']=cols.map(wch=>({wch}));
   sh['!rows']=Array.from({length:blank?25:rows.length},(_,i)=>({hpt:i===0?28:name==='SoatXet'?30:22}));
   if(blank)sh['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:24,c:rows[0].length-1}});
   if(!blank&&['SoatXet','Ket qua','Dong nguon'].includes(name)&&rows.length>1)sh['!autofilter']={ref:sh['!ref']};
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(b,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu thành phần định dạng hóa đơn.');
   const xml=new TextDecoder().decode(e.content), next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung hóa đơn.');
   e.content=new TextEncoder().encode(next);e.size=e.content.length;
  };
  const xf=(font,fill,num)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`;
  patch('styles.xml',x=>x
   .replace('<fonts count="1">','<fonts count="2">')
   .replace('</fonts>','<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>')
   .replace('<fills count="2">','<fills count="3">')
   .replace('</fills>','<fill><patternFill patternType="solid"><fgColor rgb="FF17466D"/><bgColor indexed="64"/></patternFill></fill></fills>')
   .replace('<borders count="1">','<borders count="2">')
   .replace('</borders>',`<border>${edge}<diagonal/></border></borders>`)
   .replace('<cellXfs count="1">','<cellXfs count="4">')
   .replace('</cellXfs>',[xf(1,2,0),xf(0,0,0),xf(0,0,49)].join('')+'</cellXfs>'));
  b.SheetNames.forEach((name,i)=>patch(`worksheets/sheet${i+1}.xml`,x=>{
   const rows=tables[name];
   const style=(c,r)=>r===1?1:
    blank?(['A','B','C','D','H','I'].includes(c)?3:2):
    (name==='SoatXet'?['C','D','E','F','M','N']:
     name==='Ket qua'?['E','F','G','H','I']:
     name==='Dong nguon'?['E','F','G','H','I','J','K','L']:[]).includes(c)?3:2;
   x=x.replace('<sheetView workbookViewId="0"/>','<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>')
    .replace(/<c r="([A-Z]+)(\d+)"/g,(m,c,r)=>`${m} s="${style(c,Number(r))}"`);
   if(blank){
    // Native empty styled cells; not values, strings, formulas or sample rows.
    x=x.replace(/<row r="(\d+)"([^>]*?)(?:\/>|><\/row>)/g,(m,n,attrs)=>{
     const r=Number(n);if(r<2||r>25)return m;
     return `<row r="${r}"${attrs}>`+rows[0].map((_,j)=>{
      const c=XLSX.utils.encode_col(j);return `<c r="${c}${r}" s="${style(c,r)}"/>`;
     }).join('')+'</row>';
    });
   }
   return x;
  }));
  const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function blank(filename,sheet,heads){save(filename,{[sheet]:[heads]},{blank:true});}
 return {blank,save};
})();

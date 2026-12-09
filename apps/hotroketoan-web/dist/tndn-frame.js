'use strict';
// Frame only for new TNDN review workbooks; no source files are rewritten.
const TndnFrame=(()=>{
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 const widths={blank:[18,24,38,23,35],summary:[48,24,17,74],trace:[31,12,18,23,40,24,31,18,16,74]};
 function save(filename,rows,kind){
  if(!widths[kind])throw Error('Không nhận diện được khung soát xét TNDN.');
  render(filename,{KetQua:rows},{KetQua:{kind,cols:widths[kind]}});
 }
 const prepayWidths={QuyetToan:[20,23,15,27,27],ChungTu:[20,23,14,23,20,24,18,22,22,24],
  'Doi chieu':[54,26],'Pham vi':[31,73]};
 function prepay(filename,tables,{blank=false}={}){
  const config=Object.fromEntries(Object.keys(tables).map(name=>{
   const cols=Object.hasOwn(prepayWidths,name)?prepayWidths[name]:null;
   if(!cols)throw Error('Không nhận diện được khung tạm nộp TNDN.');
   return [name,{kind:blank?'prepay-input':'prepay-review',cols}];
  }));
  render(filename,tables,config);
 }
 function render(filename,tables,config){
  const b=XlsxWorkflow.workbook(tables);
  for(const [name,rows] of Object.entries(tables)){
   const sh=b.Sheets[name],{kind,cols}=config[name],blank=kind==='blank'||kind==='prepay-input';
   sh['!cols']=cols.map(wch=>({wch}));
   sh['!rows']=Array.from({length:blank?25:rows.length},(_,i)=>({hpt:i===0?28:kind==='trace'||kind==='summary'?32:22}));
   if(blank)sh['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:24,c:cols.length-1}});
   if(kind==='trace'&&rows.length>1)sh['!autofilter']={ref:sh['!ref']};
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(b,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu thành phần định dạng soát xét TNDN.');
   const xml=new TextDecoder().decode(e.content), next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung soát xét TNDN.');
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
   .replace('<cellXfs count="1">','<cellXfs count="5">')
   .replace('</cellXfs>',[xf(1,2,0),xf(0,0,0),xf(0,0,49),xf(0,0,3)].join('')+'</cellXfs>'));
  b.SheetNames.forEach((name,i)=>patch(`worksheets/sheet${i+1}.xml`,x=>{
   const rows=tables[name],{kind}=config[name],blank=kind==='blank'||kind==='prepay-input';
   const style=(c,r)=>r===1?1:
    kind==='prepay-input'?(name==='QuyetToan'?['C','E'].includes(c):['C','I'].includes(c))?2:3:
    kind==='prepay-review'?(name==='Doi chieu'&&c==='B'&&typeof rows[r-1]?.[1]==='bigint'?4:2):
    blank?(c==='D'?2:3):kind==='trace'?(['C','D','G'].includes(c)?3:2):c==='B'&&typeof rows[r-1]?.[1]==='bigint'?4:2;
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
 function blank(filename,heads){save(filename,[heads],'blank');}
 return {blank,save,prepay};
})();

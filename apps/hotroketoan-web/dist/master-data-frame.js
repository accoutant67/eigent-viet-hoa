'use strict';
// Frame only for new master-data workbooks; no source files are rewritten.
const MasterDataFrame=(()=>{
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 const emptyText={SoatXet:'Không có dòng danh mục để soát xét.'};
 const widths={'DauVao':[18,42,18,22,23],'DanhMuc':[18,42,18,22,23],
  'SoatXet':[25,11,16,42,15,23,25,23,42]};
 function save(filename,tables,{blank=false}={}){
  const empty=new Set();
  if(!blank)tables=Object.fromEntries(Object.entries(tables).map(([name,rows])=>{
   if(rows.length!==1||!Object.hasOwn(emptyText,name))return [name,rows];
   empty.add(name);return [name,[...rows,[emptyText[name]]]];
  }));
  const b=XlsxWorkflow.workbook(tables);
  for(const name of b.SheetNames){
   const sh=b.Sheets[name], rows=tables[name], cols=widths[name];
   if(!cols)throw Error('Không nhận diện được khung danh mục.');
   sh['!cols']=cols.map(wch=>({wch}));
   sh['!rows']=Array.from({length:blank?25:rows.length},(_,i)=>({hpt:i===0?28:name==='SoatXet'?30:22}));
   if(blank)sh['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:24,c:rows[0].length-1}});
   if(empty.has(name))sh['!merges']=[XLSX.utils.decode_range('A2:'+XLSX.utils.encode_col(cols.length-1)+'2')];
   else if(name==='SoatXet'&&rows.length>1)sh['!autofilter']={ref:sh['!ref']};
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(b,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu thành phần định dạng danh mục.');
   const xml=new TextDecoder().decode(e.content), next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung danh mục.');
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
    blank?(['D','E'].includes(c)?3:2):(['F','G'].includes(c)?3:2);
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

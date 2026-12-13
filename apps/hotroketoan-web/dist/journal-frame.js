'use strict';
// Frame only for new journal workbooks; no source files are rewritten.
const JournalFrame=(()=>{
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 const widths={'Nhat ky':[17,24,14,21,21,21],'Danh muc':[23,20,20],
  'Can doi':[22,19,19,19,19,19,19],'Pham vi':[23,76],
  'Dong nguon S03a':[30,17,16,16,26,17,17,12,19,12,20,42,20]};
 const inputs={'Nhat ky':new Set(['ngay','chung_tu','tai_khoan_no','tai_khoan_co','tai_khoan','ben']),
  'Danh muc':new Set(['tai_khoan'])};
 function save(filename,tables,{blank=false}={}){
  const b=XlsxWorkflow.workbook(tables);
  for(const name of b.SheetNames){
   const sh=b.Sheets[name], rows=tables[name], cols=widths[name];
   if(!cols)throw Error('Không nhận diện được khung nhật ký.');
   sh['!cols']=cols.map(wch=>({wch}));
   sh['!rows']=Array.from({length:blank?25:rows.length},(_,i)=>({hpt:i===0?28:name==='Pham vi'?32:22}));
   if(blank)sh['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:24,c:rows[0].length-1}});
   if(name==='Can doi'&&rows.length>2&&rows.at(-1)?.[0]==='TONG')
    sh['!autofilter']={ref:'A1:G'+(rows.length-1)};
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(b,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu thành phần định dạng nhật ký.');
   const xml=new TextDecoder().decode(e.content), next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung nhật ký.');
   e.content=new TextEncoder().encode(next);e.size=e.content.length;
  };
  const xf=(font,fill,num)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`;
  patch('styles.xml',x=>x
   .replace('<fonts count="1">','<fonts count="3">')
   .replace('</fonts>','<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF17466D"/><name val="Calibri"/></font></fonts>')
   .replace('<fills count="2">','<fills count="4">')
   .replace('</fills>','<fill><patternFill patternType="solid"><fgColor rgb="FF17466D"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE4EFF6"/><bgColor indexed="64"/></patternFill></fill></fills>')
   .replace('<borders count="1">','<borders count="2">')
   .replace('</borders>',`<border>${edge}<diagonal/></border></borders>`)
   .replace('<cellXfs count="1">','<cellXfs count="8">')
   .replace('</cellXfs>',[xf(1,2,0),xf(0,0,0),xf(0,0,49),xf(0,0,3),xf(2,3,3),xf(2,3,49),xf(2,3,0)].join('')+'</cellXfs>'));
  b.SheetNames.forEach((name,i)=>patch(`worksheets/sheet${i+1}.xml`,x=>{
   const rows=tables[name], total=name==='Can doi'&&rows.at(-1)?.[0]==='TONG'?rows.length:0;
   const style=(c,r)=>{
    if(name==='Pham vi')return c==='A'?7:2;
    if(r===1)return 1;
    if(blank)return inputs[name]?.has(rows[0][c.charCodeAt(0)-65])?3:2;
    if(name==='Can doi')return c==='A'?(r===total?6:3):(r===total?5:4);
    if(name==='Dong nguon S03a')return ['E','F','G','I'].includes(c)?3:c==='K'?4:2;
    return 2;
   };
   x=x.replace('<sheetView workbookViewId="0"/>',name==='Pham vi'?'<sheetView workbookViewId="0" showGridLines="0"/>':
    '<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>')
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

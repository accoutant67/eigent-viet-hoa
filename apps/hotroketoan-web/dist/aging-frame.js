'use strict';
// Frame only for new aging workbooks; no source files are rewritten.
const AgingFrame=(()=>{
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 const widths={'Cong no':[23,21,22,22,23],'Khoan thu':[24,24,22,24],
  'Tuoi no':[18,16,24,21,23,23,22,26,22,19,26],'Pham vi':[34,60,27],
  'Vet khoan thu':[18,21,24,24,18,21,36,25],'No ngoai ngay chot':[18,24,21,23,23,23]};
 const inputs={'Cong no':new Set(['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan']),
  'Khoan thu':new Set(['id_khoan_thu','id_cong_no','ngay_thu'])};
 const text={'Tuoi no':['A','C','D','E','F'],'Vet khoan thu':['B','C','D','E'],'No ngoai ngay chot':['B','C','D','E']};
 const money={'Tuoi no':['G','H','I'],'Vet khoan thu':['F','H'],'No ngoai ngay chot':['F']};
 const emptyText={'Tuoi no':'Không có khoản phải thu đến ngày chốt.',
  'Vet khoan thu':'Không có dòng khoản thu để đối chiếu.','No ngoai ngay chot':'Không có khoản phải thu ngoài ngày chốt.'};
 function save(filename,tables,{blank=false}={}){
  const empty=new Set();
  if(!blank)tables=Object.fromEntries(Object.entries(tables).map(([name,rows])=>{
   if(rows.length!==1||!Object.hasOwn(emptyText,name))return [name,rows];
   empty.add(name);return [name,[...rows,[emptyText[name]]]];
  }));
  const b=XlsxWorkflow.workbook(tables);
  for(const name of b.SheetNames){
   const sh=b.Sheets[name], rows=tables[name], cols=widths[name];
   if(!cols)throw Error('Không nhận diện được khung tuổi nợ.');
   sh['!cols']=cols.map(wch=>({wch}));
   sh['!rows']=Array.from({length:blank?25:rows.length},(_,i)=>({hpt:i===0?28:name==='Pham vi'?32:22}));
   if(blank)sh['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:24,c:rows[0].length-1}});
   if(empty.has(name))sh['!merges']=[XLSX.utils.decode_range('A2:'+XLSX.utils.encode_col(cols.length-1)+'2')];
   else if(Object.hasOwn(text,name)&&rows.length>1)sh['!autofilter']={ref:sh['!ref']};
  }
  const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(b,{type:'array',bookType:'xlsx'})),{type:'array'});
  const patch=(file,fn)=>{
   const e=XLSX.CFB.find(zip,'Root Entry/xl/'+file);
   if(!e)throw Error('Thiếu thành phần định dạng tuổi nợ.');
   const xml=new TextDecoder().decode(e.content), next=fn(xml);
   if(next===xml)throw Error('Không tạo được khung tuổi nợ.');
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
   const rows=tables[name];
   const style=(c,r)=>{
    if(r===1||name==='Pham vi'&&rows[r-1]?.[0]==='Nhóm tuổi nợ')return 1;
    if(empty.has(name)&&r===2)return 7;
    if(blank)return inputs[name]?.has(rows[0][c.charCodeAt(0)-65])?3:2;
    if(name==='Pham vi'){
     const key=rows[r-1]?.[0];
     if(['Phải thu','Đã thu','Còn phải thu'].includes(key))return c==='B'?5:7;
     if(c==='C'&&r>9&&key!=='Giới hạn')return 4;
     return c==='A'?7:2;
    }
    return text[name]?.includes(c)?3:money[name]?.includes(c)?4:2;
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

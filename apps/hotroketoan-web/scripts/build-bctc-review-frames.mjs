import fs from 'node:fs/promises';
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool';
// The browser contract uses row 1 as machine headers and rejects extra tabs.
const [dest,preview]=process.argv.slice(2);
const scope=['PhamVi',['don_vi','tu_ngay','den_ngay','tien_te','ma_tai_khoan_ngan_hang','tk_nhat_ky'],[130,132,132,95,200,135],1,[0,1,2,3,4,5]];
const books={
 report:[['TamDoiChieu',['ma','dau_ky','cuoi_ky'],[250,160,160],5,[0],
   ['TAI_SAN','NO_PHAI_TRA','VON_CHU','TIEN_VA_TUONG_DUONG','TIEN_GUI_TK_KIEM']],scope],
 journal:[['NhatKy',['ngay','chung_tu','dong','tk_no','tk_co','so_tien','ma_sao_ke'],[135,133,90,100,100,145,135],24,[0,1,3,4,6]],scope],
 bank:[['SoDu',['dau_ky','cuoi_ky'],[160,160],1,[]],
   ['SaoKe',['ngay','ma_sao_ke','chieu','so_tien'],[135,156,107,155],24,[0,1,2]],scope],
};
await fs.mkdir(dest,{recursive:true});await fs.mkdir(preview,{recursive:true});
for(const [kind,specs] of Object.entries(books)){
 const wb=Workbook.create();
 for(const [name,labels,widths,n,text,keys] of specs){
  const s=wb.worksheets.add(name), width=labels.length;
  const r=(row,count=1)=>s.getRangeByIndexes(row,0,count,width);
  s.showGridLines=false;
  r(0,n+1).format.font={name:'Arial',size:10,color:'#173D5B'};
  r(0).values=[labels];
  r(0).format={fill:'#17466D',font:{name:'Arial',size:10,bold:true,color:'#FFFFFF'},
   rowHeight:24,verticalAlignment:'center',horizontalAlignment:'center'};
  r(1,n).format.rowHeight=19;
  r(1,n).format.borders={preset:'all',style:'thin',color:'#CADDE8'};
  for(let i=1;i<=n;i++)if(i%2===1)r(i).format.fill='#F3F9FC';
  for(let c=0;c<width;c++){
   s.getCell(0,c).format.columnWidthPx=widths[c];
   const cells=s.getRangeByIndexes(1,c,n,1);
   cells.setNumberFormat(text.includes(c)?'@':'0');
  }
  if(keys){
   const codes=s.getRange('A2:A6');codes.values=keys.map(k=>[k]);codes.format.fill='#E2EEF7';
  }
  if(n>5)s.freezePanes.freezeRows(1);
  if(name==='SaoKe')s.dataValidations.add({range:'C2:C25',rule:{type:'list',values:['VAO','RA']}});
 }
 const x=await SpreadsheetFile.exportXlsx(wb);
 const file=`${dest}/mau-trang-${kind}-kiem-bctc.xlsx`;
 await x.save(file);
 await fs.rm(file+'.inspect.ndjson',{force:true});
 for(const [name,labels,,n] of specs){
  const range='A1:'+String.fromCharCode(64+labels.length)+Math.min(n+1,9);
  const image=await wb.render({sheetName:name,range,scale:1.05,format:'png'});
  await fs.writeFile(`${preview}/${kind}-${name}.png`,new Uint8Array(await image.arrayBuffer()));
 }
}

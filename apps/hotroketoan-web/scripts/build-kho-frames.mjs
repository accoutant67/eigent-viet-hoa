import fs from 'node:fs/promises';
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool';
const out=process.argv[2],font='Arial',navy='#17466D',pale='#EAF4FB';
const list=[
 ['mau-kho-ton-dau','TonDau','TỒN ĐẦU VÀ KIỂM KÊ',
 ['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],
 ['Mã hàng','Đơn vị tính','Số lượng tồn đầu','Tồn kiểm kê (nếu có)'],
 ['Mã mới: ghi tồn đầu bằng 0.','Chưa kiểm kê: để trống cột tồn kiểm kê.'],
 [150,145,160,190],['A','B'],['C','D']],
 ['mau-kho-nhap-xuat','NhapXuat','PHÁT SINH NHẬP XUẤT',
 ['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong'],
 ['Ngày chứng từ','Số chứng từ','Dòng số','Mã hàng','Đơn vị tính','Nhập / Xuất','Số lượng'],
 ['Ngày ghi dạng YYYY-MM-DD. Mã hàng và số chứng từ giữ nguyên số 0 đầu.',
  'Chọn NHAP hoặc XUAT. Số dòng là số nguyên dương; không dùng ngày hoặc %.'],
 [128,130,98,126,115,120,120],['A','B','D','E','F'],['G']]
];
for(const [file,name,title,keys,labels,hints,widths,textCols,qtyCols] of list){
 const w=Workbook.create(),sh=w.worksheets.add(name),last=String.fromCharCode(64+keys.length),end=29;
 const r=(i,j=i)=>sh.getRange('A'+i+':'+last+j);
 sh.showGridLines=false;
 r(1,end).format.font={name:font,size:10,color:navy};
 r(1).format={fill:navy,font:{name:font,size:14,bold:true,color:'#FFFFFF'},rowHeight:26};
 sh.getRange('A1').values=[[title]];
 sh.getRange('A2').values=[[hints[0]]];sh.getRange('A3').values=[[hints[1]]];
 r(2,3).format={fill:pale,font:{name:font,size:10,color:navy},rowHeight:18};
 r(4).values=[labels];r(4).format={fill:'#2A698F',font:{name:font,size:10,bold:true,color:'#FFFFFF'},rowHeight:21};
 r(5).values=[keys];r(5).format={fill:'#D6E8F4',font:{name:font,size:9,color:navy},rowHeight:16};
 r(6,end).format.rowHeight=20;
 r(6,end).format.borders={preset:'all',style:'thin',color:'#C8DDEA'};
 for(let i=6;i<=end;i++)if(i%2===0)r(i).format.fill='#F3F9FD';
 for(let i=0;i<widths.length;i++)sh.getCell(0,i).format.columnWidthPx=widths[i];
 for(const c of textCols)sh.getRange(c+'6:'+c+'1005').setNumberFormat('@');
 for(const c of qtyCols)sh.getRange(c+'6:'+c+'1005').setNumberFormat('0.###');
 if(name==='NhapXuat'){
  sh.dataValidations.add({range:'F6:F1005',rule:{type:'list',values:['NHAP','XUAT']}});
  sh.dataValidations.add({range:'C6:C1005',rule:{type:'whole',operator:'between',formula1:1,formula2:99999999}});
 }
 sh.freezePanes.freezeRows(5);
 const x=await SpreadsheetFile.exportXlsx(w);await x.save(out+'/'+file+'.xlsx');
 const png=await w.render({sheetName:name,range:'A1:'+last+'14',scale:1.05,format:'png'});
 await fs.writeFile(out+'/'+file+'.png',new Uint8Array(await png.arrayBuffer()));
}

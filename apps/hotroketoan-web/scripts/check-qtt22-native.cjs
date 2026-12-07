'use strict';
// Local review only: actual Excel files, no formula execution, no filling or filing.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const X=require('../dist/mst-vendor/xlsx.full.min.js'), Q=require('../dist/qtt-053');
const pin='eb948994ab364965b6545cda88294e011605a643a88bb9c5cf5412bdd6008e11';
const sha=b=>createHash('sha256').update(b).digest('hex');
const biff=Buffer.from('d0cf11e0a1b11ae1','hex'), xlsx=Buffer.from('504b0304','hex');
const ids=/^(?:\d{10}|\d{12})$/;
const empty=c=>c===undefined||(!c.f&&!c.F&&(c.t==='z'||c.v===undefined||c.v===''));
const textValue=c=>c?.t==='s'&&!c.f&&!c.F?c.v:undefined;
const count=(c,formula)=>{
 if(c?.t!=='n'||!Number.isInteger(c.v)||c.v<0||c.v>5||c.f!==formula||c.F||
    ![undefined,'General','0','#,##0'].includes(c.z))throw Error('Cần số người phụ thuộc nguyên từ 0 đến 5, số 0 phải có rõ.');
 return c.v;
};
const label=(s,k,v)=>{
 if(textValue(s?.[k])!==v)throw Error('Không đúng khung đã kiểm tại '+k+'.');
};

function shape(b){
 const h=b.Sheets.Header, p=b.Sheets['05'], a=b.Sheets['05-1'];
 label(h,'U48','nam'); label(p,'R59','[22]');
 label(p,'B1','TỜ KHAI QUYẾT TOÁN THUẾ THU NHẬP CÁ NHÂN - MẪU 05/QTT-TNCN');
 label(a,'D22','[07]'); label(a,'E22','[08]'); label(a,'U22','[16]'); label(a,'B26','Tổng');
 if(p.U59?.f!=="'05-1'!U26"||a.U26?.f!=='SUM(U23:V25)')throw Error('Sai liên kết công thức [22] theo khung đã kiểm.');
 return {h,p,a};
}
function auditReference(bytes){
 if(!bytes.subarray(0,8).equals(biff)||sha(bytes)!==pin)throw Error('Sai dấu vân tay mẫu BIFF trong bộ cài đã kiểm.');
 shape(X.read(bytes,{type:'buffer',cellFormula:true}));
}
function mainBook(book){
 const {h,p,a}=shape(book);
 const year=h.V48;
 if(year?.f||year?.F||![2025,'2025'].includes(year?.v)||
    !(empty(h.V29)||h.V29?.t==='n'&&!h.V29.f&&!h.V29.F&&h.V29.v===0))
  throw Error('Chỉ soát 05/QTT-TNCN TT80 năm 2025 lần đầu.');
 if(a['!ref']!=='A1:BO37')throw Error('Chỉ soát khung tĩnh 05-1 có ba vị trí dòng gốc.');
 const embedded=book.Sheets['05-3'];
 if(embedded?.['!ref']!=='A1:AU37'||Object.entries(embedded).some(([k,c])=>
    /^(?:C|E|G|I|K|O|Q|S|U)(?:2[3-9]|3\d)$/.test(k)&&!empty(c)))
  throw Error('Tờ chính có hoặc không xác minh được 05-3 nhúng; không so với phụ lục rời song song.');
 if(Object.entries(a).some(([k,c])=>/^(?:D|E|H|V|U)(?:2[6-9]|3\d)$/.test(k)&&k!=='U26'&&!empty(c)))
  throw Error('Có dữ liệu ngoài các dòng 05-1 được hỗ trợ.');
 const claim=new Map();
 for(let row=23;row<=25;row++){
  const d=a['D'+row],e=a['E'+row],u=a['U'+row];
  if(['F','G','H','V'].some(col=>!empty(a[col+row])))throw Error('Chỉ so MST văn bản, một cột số lượng tại dòng '+row+'.');
  if(empty(d)&&empty(e)){
   // The stock layout has a value-0 in U24 even when the row is not populated.
   if(!empty(u)&&count(u)!==0)throw Error('Dòng có số phụ thuộc nhưng thiếu người lao động.');
   continue;
  }
  const id=textValue(e),name=textValue(d)?.trim().normalize('NFC');
  if(!id||!ids.test(id)||!name||claim.has(id))throw Error('Thiếu, trùng hoặc sai MST/họ tên tại dòng 05-1 '+row+'.');
  claim.set(id,{row,name,declared:count(u),expected:0});
 }
 if(!claim.size)throw Error('Không có người lao động 05-1 để đối chiếu.');
 const subtotal=[...claim.values()].reduce((sum,r)=>sum+r.declared,0);
 if(count(a.U26,'SUM(U23:V25)')!==subtotal||count(p.U59,"'05-1'!U26")!==subtotal)
  throw Error('Tổng đã lưu ở 05-1 hoặc [22] tờ chính lệch với các dòng 05-1.');
 return {claim,subtotal};
}
function annexBook(book,mode){
 if(!['--complete','--none'].includes(mode))throw Error('Cần xác nhận phụ lục đã soát đủ (--complete) hoặc hồ sơ không có NPT (--none).');
 const s=book.Sheets['05-3BK-TNCN'];
 if(s?.['!ref']!=='B1:O10')throw Error('Sai khung 05-3 rời hoặc vượt 5 dòng.');
 for(const [i,c] of [...'BCDEFGHIJKL'].entries())label(s,c+'5','['+String(i+6).padStart(2,'0')+']');
 const values=[Q.headers];
 for(let row=6;row<=10;row++){
  const data=[...'CDEFGHIJKLO'].map(col=>s[col+row]);
  if(data.every(empty))continue;
  if(!empty(s['G'+row])||!empty(s['O'+row])||textValue(s['H'+row])!=='Thẻ CCCD/Số định danh cá nhân')
   throw Error('05-3 ngoài phạm vi CCCD thống nhất tại dòng '+row+'.');
  if(data.some(c=>c?.f||c?.F||c?.t==='e'))throw Error('Không dùng công thức hay ô lỗi trong dòng 05-3.');
  values.push([...'CDEFIJKL'].map(col=>textValue(s[col+row])));
 }
 if(mode==='--none'){
  if(values.length!==1)throw Error('Đã xác nhận không có NPT nhưng 05-3 không trống.');
  return [];
 }
 if(values.length===1)throw Error('Phụ lục trống không chứng minh không có người phụ thuộc.');
 return Q.review(values);
}
function reconcile(main,annex,mode){
 const {claim,subtotal}=mainBook(main);
 const dependents=annexBook(annex,mode);
 for(const dependent of dependents){
  const p=claim.get(dependent.mst);
  if(!p||p.name!==dependent.payer)throw Error('Người đăng ký 05-3 không khớp mã và tên trên 05-1.');
  p.expected++;
 }
 for(const p of claim.values())if(p.declared!==p.expected)
  throw Error('Lệch số người phụ thuộc ở dòng 05-1 '+p.row+': đã khai '+p.declared+', đối chứng '+p.expected+'.');
 if(subtotal!==dependents.length)throw Error('Lệch [22].');
 return {subtotal,byRow:[...claim.values()].map(({row,declared,expected})=>[row,declared,expected])};
}
function read(filename,ext,signature){
 if(path.extname(filename).toLowerCase()!==ext||!fs.statSync(filename).isFile()||fs.statSync(filename).size>1_500_000)
  throw Error('Sai định dạng tệp hoặc vượt 1,5 MB.');
 const raw=fs.readFileSync(filename);
 if(!raw.subarray(0,signature.length).equals(signature))throw Error('Không dùng tệp đổi đuôi.');
 return raw;
}
function run(mode,main,annex,out){
 if(!out||path.extname(out).toLowerCase()!=='.xlsx')throw Error('Chọn tệp kết quả XLSX mới.');
 const mainBytes=path.extname(main).toLowerCase()==='.xlsx'?read(main,'.xlsx',xlsx):read(main,'.xls',biff);
 const files=[mainBytes,read(annex,'.xlsx',xlsx)];
 const [m,a]=files.map(f=>X.read(f,{type:'buffer',cellFormula:true,cellNF:true}));
 const v=reconcile(m,a,mode), result=X.utils.book_new();
 // Workbook contains no person names / identifiers.
 X.utils.book_append_sheet(result,X.utils.aoa_to_sheet([
  ['05/QTT-TNCN TT80 2025 | Chỉ so chỉ tiêu [22], không dùng nộp'],
  ['Dòng 05-1','[16] khai','Số đã đối chiếu từ 05-3'],...v.byRow,['[22]',v.subtotal,v.subtotal]
 ]),'SoatXet');
 X.utils.book_append_sheet(result,X.utils.aoa_to_sheet([['Nguồn','SHA256'],['05-QTT',sha(files[0])],
  ['05-3',sha(files[1])],['Phạm vi',mode==='--none'?'Đã xác nhận không có':'Đã xác nhận đủ cùng hồ sơ']]),'DauVet');
 fs.writeFileSync(out,X.write(result,{type:'buffer',bookType:'xlsx'}),{flag:'wx'});
 return v;
}
if(require.main===module){
 try{
  if(process.argv[2]==='--audit-template'){auditReference(read(process.argv[3],'.xls',biff));console.log('PASS: exact installer TT80 BIFF, [16] and [22] links only.');}
  else run(...process.argv.slice(2));
 }catch(err){console.error('Chưa đạt: '+err.message);process.exitCode=2;}
}
module.exports={auditReference,reconcile,run};

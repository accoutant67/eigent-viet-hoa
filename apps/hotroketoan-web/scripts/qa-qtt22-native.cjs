'use strict';
// Reproducible independent fixture: actual models + explicit synthetic values.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const X=require('../dist/mst-vendor/xlsx.full.min.js'), Q=require('../dist/qtt-053'),
      Check=require('./check-qtt22-native.cjs');
const [stockPath,annexPath,out]=process.argv.slice(2);
const original=fs.readFileSync(stockPath), stockAnnex=fs.readFileSync(annexPath);
Check.auditReference(original);
const buffer=book=>X.write(book,{type:'buffer',bookType:'xlsx'});
const mkStr=v=>({t:'s',v}), mkNum=(v,f)=>({t:'n',v,...(f?{f}:{})});
const AN='0000000001', BINH='0000000002', A='Người Thử An', B='Người Thử Bình';
const identity=[A,AN,B,BINH];
function main(opts={}){
 const b=X.read(original,{type:'buffer',cellFormula:true});
 const h=b.Sheets.Header,a=b.Sheets['05-1'],m=b.Sheets['05'];
 h.V48=mkStr('2025');
 a.D23=mkStr(A);a.E23=mkStr(AN);a.U23=mkNum(opts.zero?0:2);
 a.D24=mkStr(B);a.E24=mkStr(BINH);a.U24=mkNum(0);
 a.U26=mkNum(opts.zero?0:2,'SUM(U23:V25)');
 m.U59=mkNum(opts.cached??(opts.zero?0:2),"'05-1'!U26");
 if(opts.missing)delete a.U24;
 if(opts.embedded)b.Sheets['05-3'].C24=mkStr(A);
 if(opts.wrongYear)h.V48=mkStr('2026');
 return buffer(b);
}
const batch=[Q.headers,
 [A,AN,'Người Thử Lan','13/04/2019','000000000031','Con','01/2025','12/2025'],
 [A,AN,'Người Thử Cúc','01/07/2025','000000000032','Con','07/2025','12/2025']];
const filled=async input=>Buffer.from((await Q.fill(X,stockAnnex,input)).bytes);

(async()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'qa-qtt22-'));
 try{
  const draft=path.join(temp,'main.xlsx'), ann=path.join(temp,'annex.xlsx'), output=path.join(temp,'soat-xet.xlsx');
  const annex=await filled(batch);
  function probe(mode,mainBytes,annexBytes,error=null,expected=2){
   fs.writeFileSync(draft,mainBytes);fs.writeFileSync(ann,annexBytes);
   if(fs.existsSync(output))fs.unlinkSync(output);
   if(error){
    assert.throws(()=>Check.run(mode,draft,ann,output),error);
    assert(!fs.existsSync(output));
   }else{
    const r=Check.run(mode,draft,ann,output);
    assert.deepEqual(r,{subtotal:expected,byRow:[[23,expected,expected],[24,0,0]]});
    const book=X.read(fs.readFileSync(output),{type:'buffer'});
    assert.deepEqual([book.Sheets.SoatXet.A5.v,book.Sheets.SoatXet.B5.v,book.Sheets.SoatXet.C5.t],['[22]',expected,'n']);
    assert(!JSON.stringify(book.Sheets.SoatXet).includes(identity[1]));
    assert.throws(()=>Check.run(mode,draft,ann,output),/EEXIST/);
   }
   assert(fs.readFileSync(draft).equals(mainBytes));assert(fs.readFileSync(ann).equals(annexBytes));
  }
  probe('--complete',main(),annex);
  if(out)fs.copyFileSync(output,out,fs.constants.COPYFILE_EXCL);
  const moved=await filled([Q.headers,batch[1],[B,BINH,...batch[2].slice(2)]]);
  probe('--complete',main(),moved,/dòng 05-1 23.*khai 2.*đối chứng 1/);
  probe('--complete',main({cached:1}),annex,/Tổng đã lưu/);
  probe('--complete',main({cached:18}),annex,/phải có rõ/);
  probe('--complete',main({missing:true}),annex,/phải có rõ/);
  probe('--complete',main({embedded:true}),annex,/05-3 nhúng/);
  probe('--complete',main({wrongYear:true}),annex,/năm 2025 lần đầu/);
  probe('--complete',main({zero:true}),stockAnnex,/Phụ lục trống/);
  probe('--none',main({zero:true}),stockAnnex,null,0);
  probe('--none',main({zero:true}),annex,/không trống/);
  console.log('PASS 10 actual XLSX cases; two dependents/18 months, per-person mismatch with same aggregate, explicit zero only.');
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

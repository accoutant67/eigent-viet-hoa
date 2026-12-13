'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=require('../dist/template-reading.js');
const png=(w,h)=>{
 const b=Buffer.alloc(33);
 Buffer.from('89504e470d0a1a0a','hex').copy(b);b.writeUInt32BE(13,8);b.write('IHDR',12);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);return b;
};
function pdfFixture(){
 const text='BT /F1 16 Tf 50 740 Td (MAU THU NOI BO 012345) Tj ET';
 const p=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(text)+' >>\nstream\n'+text+'\nendstream'];
 let out='%PDF-1.4\n';const pos=[];
 p.forEach((v,i)=>{pos.push(Buffer.byteLength(out));out+=(i+1)+' 0 obj\n'+v+'\nendobj\n';});
 const off=Buffer.byteLength(out);
 out+='xref\n0 '+(p.length+1)+'\n0000000000 65535 f \n'+pos.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(p.length+1)+' /Root 1 0 R >>\nstartxref\n'+off+'\n%%EOF\n';
 return new Uint8Array(Buffer.from(out));
}
test('Template local reader recognizes content signatures, checks signal limits and avoids alternate file parsing',()=>{
 assert.equal(R.classify(pdfFixture(),'test.pdf').type,'pdf');
 assert.deepEqual(R.classify(png(400,800),'TEST.PNG'),{type:'image',ext:'png',width:400,height:800});
 const jpg=Buffer.from('ffd8ffc0000b080100020001011100ff-d9'.replace('-',''),'hex');
 assert.deepEqual(R.classify(jpg,'demo.jpg'),{type:'image',ext:'jpeg',width:512,height:256});
 assert.throws(()=>R.classify(png(12000,20000),'x.png'),/12 triệu/);
 assert.throws(()=>R.classify(Buffer.from('%PDF-1.7'),'x.png'),/không khớp/);
 assert.throws(()=>R.classify(Buffer.from('<svg></svg>'),'x.png'),/Chỉ hỗ trợ/);
 assert.throws(()=>R.classify(Buffer.alloc(R.limits.maxBytes+1),'big.pdf'),/15 MB/);
});
test('PDF positioning preserves separate columns and no masked control bytes',()=>{
 const i=(str,x,y,width,hasEOL=false)=>({str,transform:[10,0,0,10,x,y],width,height:10,hasEOL});
 const res=R.pdfText([i('Mã',10,100,11),i('số',23,100,11),i('012&A',200,100,35),i('Dòng 2',10,83,40,true)]);
 assert.equal(res.text,'Mã số  012&A\nDòng 2');assert.equal(res.layout,true);
 assert.equal(R.pdfText([i('A\u202e1\u0000',10,42,12,true)]).text,'A1');
});
test('Vendored PDF.js reads a generated real PDF without access to any public source or server',async t=>{
 if(!fs.existsSync(path.resolve(__dirname,'../dist/template-reading-vendor/pdf.min.mjs')))return t.skip('Build local assets: bash scripts/vendor-template-reading.sh');
 // Bare Node has no DOMMatrix; the chosen text-only fixture never requests graphics.
 const old=global.DOMMatrix;global.DOMMatrix=old||class DOMMatrix{};
 const mod=await import('../dist/template-reading-vendor/pdf.min.mjs');
 mod.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
 const fontDir=path.resolve(__dirname,'../dist/template-reading-vendor/standard_fonts')+'/';
 const loading=mod.getDocument({data:pdfFixture(),useSystemFonts:false,isEvalSupported:false,useWasm:false,standardFontDataUrl:fontDir});
 try{
  const doc=await loading.promise;assert.equal(doc.numPages,1);
  const p=await doc.getPage(1),raw=await p.getTextContent(),out=R.pdfText(raw.items);
  assert.equal(out.text,'MAU THU NOI BO 012345');
 }finally{await loading.destroy();if(!old)delete global.DOMMatrix;}
});
test('All same-site OCR/browser worker dependencies have nonempty local deployment files',t=>{
 const vendor=path.resolve(__dirname,'../dist/template-reading-vendor');
 if(!fs.existsSync(vendor))return t.skip('Build local assets: bash scripts/vendor-template-reading.sh');
 for(const name of ['pdf.min.mjs','pdf.worker.min.mjs','tesseract.min.js','worker.min.js','tesseract-core-lstm.js','tesseract-core-lstm.wasm','vie.traineddata.gz','eng.traineddata.gz'])assert.ok(fs.statSync(path.join(vendor,name)).size>100,name);
});

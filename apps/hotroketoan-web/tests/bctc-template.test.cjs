'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const C=require('../dist/bctc-template.js');
const result={out:true,issues:[],difference:{opening:0n,closing:0n},sourceControl:{opening:0n,movement:0n,closing:0n},
 groups:{TAI_SAN:{opening:1100n,closing:1400n},NO_PHAI_TRA:{opening:400n,closing:500n},VON_CHU_SO_HUU:{opening:700n,closing:900n}}};
const mapping=['TAI_SAN','NO_PHAI_TRA','VON_CHU_SO_HUU'].map((group,i)=>({sheet:'x',group,labelCell:'A'+(i+2),label:'label '+i,opening:'B'+(i+2),closing:'C'+(i+2)}));
test('refuses unreconciled balance, bad/multiple label rows and too-large exact integer',()=>{
 a.throws(()=>C.plan(mapping,{...result,out:false}),/hết ngoại lệ/);
 a.throws(()=>C.plan(mapping,{...result,sourceControl:{...result.sourceControl,movement:1n}}),/cân/);
 a.throws(()=>C.plan([{...mapping[0],closing:'C8'},...mapping.slice(1)],result),/cùng hàng/);
 a.throws(()=>C.plan([mapping[0],mapping[1],mapping[1]],result),/ba dòng/);
 a.throws(()=>C.plan(mapping,{...result,groups:{...result.groups,TAI_SAN:{opening:10n**15n,closing:0n}}}),/15 chữ số/);
});
test('fill six cells on actual OOXML; formulas/original intact; refuse nonblank or wrong template',{skip:!process.env.SKILL_TEST_JSDOM},async()=>{
 const {JSDOM}=require(process.env.SKILL_TEST_JSDOM),read=n=>fs.readFileSync(path.resolve(__dirname,'../dist',n),'utf8');
 const dom=new JSDOM('',{runScripts:'outside-only'});
 try{
  const w=dom.window;Object.assign(w,{TextDecoder,TextEncoder,File,Blob,DecompressionStream});
  const api=w.eval(['vat-input.js','vat-engine.js','bctc-template.js'].map(read).join('\n')+'\n({BctcTemplate,VatInput})');
  const d=api.BctcTemplate.demo(),before=new Uint8Array(await d.file.arrayBuffer());
  const out=await api.BctcTemplate.fill(d.file,d.mapping,result);a.equal(out.cellsWritten,6);
  const readZip=await api.VatInput.zipReader(out.blob),sheet=await readZip('xl/worksheets/sheet1.xml');
  a.match(sheet,/<c r="B2"><v>1100<\/v>/);a.match(sheet,/<c r="C4"><v>900<\/v>/);a.match(sheet,/<f>C3\+C4<\/f>/);
  a.deepEqual(new Uint8Array(await d.file.arrayBuffer()),before);
  const other=await api.VatInput.zipReader(d.file);
  for(const f of other.entries.filter(n=>n!=='xl/worksheets/sheet1.xml'))a.deepEqual(await readZip.take(f),await other.take(f),f);
  await a.rejects(()=>api.BctcTemplate.fill(d.file,[{...d.mapping[0],label:'wrong'},...d.mapping.slice(1)],result),/Nhãn không khớp/);
  const filled=new File([out.blob],'already-filled.xlsx');
  await a.rejects(()=>api.BctcTemplate.fill(filled,d.mapping,result),/không phải ô số trống/);
  if(process.env.BCTC_INDEPENDENT_CHECK){
   const code='import sys,openpyxl,io; w=openpyxl.load_workbook(io.BytesIO(sys.stdin.buffer.read()));s=w["Mau thu"]; assert [[s[c+str(r)].value for c in "BC"] for r in (2,3,4)]==[[1100,1400],[400,500],[700,900]]; assert s["B5"].value=="=B3+B4"';
   const p=spawnSync('python3',['-c',code],{input:Buffer.from(await out.blob.arrayBuffer())});a.equal(p.status,0,p.stderr.toString());
  }
 }finally{dom.window.close();}
});

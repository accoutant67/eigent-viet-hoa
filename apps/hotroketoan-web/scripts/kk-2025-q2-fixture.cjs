'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),p=require('node:path');
const [lib,path,out]=process.argv.slice(2),X=require(p.resolve(lib)),raw=fs.readFileSync(path);
assert.equal(createHash('sha256').update(raw).digest('hex'),'3ce979a51388f872d4e881ffef944961f18c86cdd3ac6f5f8c61b7f4b5897f8f');
const taxId='0123456701', Q='2025-Q2';
const head=['period','entity_ref','source_ref','allocation','ct_16','ct_17','ct_19','ct_20','ct_22','ct_23','ct_24','ct_25','ct_25_1','ct_27','ct_28','ct_30','ct_31','ct_32'];
const independent=[Q,'VUNG-TEST','SO-DOI-CHUNG-TEST','NO',8,6,3,1,600e6,80e6,0,0,0,210e6,80e6,9e6,16e6,0];
const writes={38:8,39:6,40:4,41:3,42:1,43:680e6,44:600e6,45:80e6,49:290e6,50:210e6,51:80e6,52:25e6,53:9e6,54:16e6};
const n=(v)=>({t:typeof v==='string'?'s':'n',v});
const save=(file,b,bookType='xlsx')=>fs.writeFileSync(p.join(out,file),X.write(b,{type:'buffer',bookType}));
for(const [mode,ext] of [['ok','xlsx'],['ok','xls'],['month','xlsx'],['blank','xlsx'],['leak','xlsx'],['allocation','xlsx'],['allocation-second','xlsx'],['allocation-formula','xlsx'],['allocation-structure','xlsx'],['allocation-text-zero','xlsx'],['same-total','xlsx'],['amended','xlsx'],['wrong-frame','xlsx'],['bad-formula','xlsx']]){
 const b=X.read(raw,{type:'buffer',cellNF:true}),h=b.Sheets.Header,s=b.Sheets['01'];
 for(const [i,c] of Array.from('CDEFGHIJKL').entries())h[c+'2']=n(taxId[i]);
 for(const c of 'NOP')h[c+'2']=n('');
 h.C3=n('ĐƠN VỊ GIẢ LẬP');
 Object.assign(h,Object.fromEntries(Object.entries({V24:'864',V27:'2.9.3',V28:'C',V29:'',V30:'Q',V31:'2/2025',V32:'01/04/2025',V33:'30/06/2025',V47:2,V48:2025}).map(([k,v])=>[k,n(v)])));
 s.K3.v=' Kỳ tính thuế: Quý 2 năm 2025';s.I5.v=h.C3.v;s.I6.v=taxId;
 for(const [r,v] of Object.entries(writes))s['U'+r].v=v;
 if(mode==='same-total'){s.U53.v+=100000;s.U54.v-=100000;}
 if(mode==='blank')delete s.U53.v;
 if(mode==='leak')s.U48.v=200000;
 const annex=b.Sheets['01-1'];
 if(mode==='allocation'){annex.L44.v=200000;annex.P44.v=20000;}
 if(mode==='allocation-second')annex.M74.v=12345;
 if(mode==='allocation-formula')annex.P46.f='0';
 if(mode==='allocation-structure')annex.M72.v='[23]';
 if(mode==='allocation-text-zero')annex.P44=n('0');
 if(mode==='month'){h.V30=n('M');h.V46=n(6);s.K3.v=' Kỳ tính thuế: Tháng 6 năm 2025';}
 if(mode==='amended'){h.V29=n(1);s.R4.v=1;s.L4.v='';}
 if(mode==='wrong-frame')s.R48.v='[26]';
 if(mode==='bad-formula')s.U52.f='U53-U54';
 save(mode+'.'+ext,b,ext==='xls'?'biff8':'xlsx');
 if(mode==='same-total'){
  const check=X.read(fs.readFileSync(p.join(out,mode+'.'+ext)),{type:'buffer'}).Sheets['01'];
  assert.equal(check.U52.v,25e6);assert.equal(check.U53.v+check.U54.v,25e6);
 }
}
for(const [mode,source] of [['source',independent]]){
 const b=X.utils.book_new();
 X.utils.book_append_sheet(b,X.utils.aoa_to_sheet([head,source]),'SoatNguon');save(mode+'.xlsx',b);
}

'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('../dist/document-core'),P=require('../dist/dossier-plan'),H=require('../dist/hr-decisions'),V=require('../dist/vat-engine');
const rows=require('./fixtures/documents-500.cjs');
const plain=s=>String(s??'').toLocaleLowerCase('vi');
const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const include=(str,token)=>a.ok(plain(str).includes(plain(token)),String(token)+' missing from '+str);
const results=[];
const out=process.env.DOSSIER_QA_500_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
function docResult(fn,data,status,sources,output,row){
 const archive=fn(data,V.zip);
 a.equal(Buffer.from(archive).readUInt32LE(),0x04034b50);
 if(out)fs.writeFileSync(path.join(out,row.id+'.docx'),archive);
 return {status,sources,output,document:true};
}
function inspect(fn,data,doInspect){
 let parts;
 fn(data,p=>parts=p);
 a.ok(parts['[Content_Types].xml']);
 a.ok(parts['_rels/.rels']);
 doInspect(parts['word/document.xml']);
}
function word(r,q){
 const {input,check}=r;
 a.equal(q.kind,'draft');
 a.equal(q.draft.taxId,String(input.taxId));
 a.equal(q.draft.representative,input.representative);
 include(q.draft.body,check);
 if(input.format==='pdf'){
  a.equal(D.output('explanation',input.dossier,input.format).direct,true);
  return {status:'pdf-eligible',sources:[q.draft.method.source],output:q.draft.body,document:false};
 }
 inspect(D.make,q.draft,xml=>{
  a.doesNotMatch(xml,/DỰ THẢO · CHƯA KÝ/);
  include(xml,'ngày 04 tháng 12 năm 2026');
  include(xml,E(check));
  include(xml,E(input.taxId));
  if(input.enclosures)for(const s of input.enclosures.split('\n'))include(xml,E(s));
 });
 return docResult(D.make,q.draft,'draft',[q.draft.method.source],q.draft.body,r);
}
function checklist(r,q){
 const details=[q.title,q.form,...q.checklist].filter(Boolean).join('\n');
 const check=['procedure','regulatory'].includes(r.lane)?r.check.point:r.check;
 a.equal(q.kind,'checklist');a.ok(q.sources.length);
 a.ok(q.sources.every(s=>new URL(s.url).protocol==='https:'));
 include(details,check);
 if(r.lane==='procedure'){
  const spec=r.check;a.equal(q.key,spec.key);
  if(spec.mode==='form')a.match(q.form,new RegExp('^Mẫu số '+spec.num+' · Phụ lục '+spec.appendix+' \\('));
  else {
   a.equal(q.form,null);
   include(details,spec.mode==='future'?'sau mốc rà soát nguồn':'Chưa xác định được phiên bản');
  }
 }else if(r.lane==='regulatory'){
  a.equal(q.key,r.check.key);a.equal(q.form,null);
  const hosts=q.sources.map(u=>new URL(u.url).hostname);
  a.ok(r.check.key==='bhx'?hosts.every(x=>x==='baohiemxahoi.gov.vn'):hosts.includes('vanban.chinhphu.vn'));
 }else{
  a.equal(q.key,r.want);
  if(/^Mẫu số \d+$/.test(check))a.ok(q.form?.startsWith(check+' · '),q.form);
 }
 inspect(D.checklistWord,q,xml=>{
  a.match(xml,/KHÔNG DÙNG NỘP THAY HỒ SƠ/);
  a.doesNotMatch(xml,/CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/);
  if(r.input.taxId)a.ok(!xml.includes(r.input.taxId),'MST synthetic must not leak to generic checklist');
  include(xml,E(check));
 });
 return docResult(D.checklistWord,q,'checklist',q.sources.map(s=>s.url),details,r);
}
function invoice(r,q){
 a.equal(q.kind,'invoice');
 const i=D.invoiceResult(r.input);
 const output=i.issue+(i.filing?' · Cần kiểm hai thủ tục: hóa đơn và khai bổ sung.':'');
 if(r.lane==='invoice'){
  include(output,r.check.point);a.equal(i.filing,r.check.filing);
 }else if(r.lane==='invalid')include(output,'04/SS-HĐĐT');
 else include(output,r.check);
 a.equal(new URL(i.source).hostname,'vanban.chinhphu.vn');
 return {status:'review',sources:[i.source],output,document:false};
}
function hr(r){
 const {input,want,check:key}=r;
 const q=H.assess(input);
 a.ok(q,'Rule did not recognize a decision request');
 a.equal(q.key,key);
 if(want==='blocked'){
  a.equal(q.kind,'blocked',JSON.stringify(q));
  a.ok(q.issue?.trim());
  return {status:'blocked',sources:[],output:q.issue,document:false};
 }
 a.equal(q.kind,'hr-draft',q.issue);
 a.equal(q.employee,input.hr.employee);
 a.equal(q.effective,input.hr.effective);
 a.equal(q.signer,input.representative);
 a.equal(new URL(q.source).hostname,'vanban.chinhphu.vn');
 const output=[q.title,...q.basis,...q.lines].join('\n');
 include(output,input.hr.basis);
 if(input.hr.reason)include(output,input.hr.reason);
 if(key==='salary-decision'){
  a.equal(q.oldSalary,input.hr.oldSalary);
  a.equal(q.newSalary,input.hr.newSalary);
  for(const v of [q.oldSalary,q.newSalary])include(output,BigInt(v).toLocaleString('vi-VN'));
  include(output,input.hr.payBasis==='base'?'theo công việc/chức danh':'trước các khoản khấu trừ');
 }else{
  include(output,input.hr.newPosition);
  if(input.hr.term==='fixed'){
   const [y,m,d]=input.hr.termEnd.split('-');
   include(output,'Đến hết ngày '+d+' tháng '+m+' năm '+y);
  }else include(output,'Không ấn định ngày kết thúc');
 }
 inspect(D.hrWord,q,xml=>{
  a.doesNotMatch(xml,/DỰ THẢO NỘI BỘ · CHƯA KÝ/);
  include(xml,E(input.hr.employee));include(xml,E(input.hr.basis));
  for(const label of ['Điều 1.','Điều 2.','Điều 3.'])include(xml,label);
  a.doesNotMatch(xml,/<(?:w:)?(object|drawing|pict)[ >]/i);
 });
 return docResult(D.hrWord,q,'hr-draft',[q.source],output,r);
}
async function source(r){
 const {kind,mode}=r.input,ev=kind==='invoice'?D.invoiceEvidence:D.evidence;
 a.ok(ev);
 let fetched=0,hashed=0,method='';
 const network=async(url,init)=>{
  fetched++;method=init.method;
  a.equal(url,ev.url);
  a.equal(init.method,'GET');
  a.equal(init.credentials,'omit');a.equal(init.referrerPolicy,'no-referrer');a.equal(init.redirect,'error');
  a.equal(init.cache,'no-store');a.ok(!('body' in init));a.ok(init.signal instanceof AbortSignal);
  const status=/^(403|404|429|500|503)$/.test(mode)?Number(mode):200;
  if(mode==='net')throw Error('Mất kết nối mô phỏng');
  if(mode==='204')return new Response(null,{status:204,headers:{'content-type':'application/pdf'}});
  let len=ev.size;
  if(/^short/.test(mode))len-=mode==='short1'?1:41;
  if(/^long/.test(mode))len++;
  const portions=new Uint8Array(len);
  const stream=/(chunks|long-chunks)$/.test(mode)?new ReadableStream({start(c){c.enqueue(portions.subarray(0,31));c.enqueue(portions.subarray(31,451));c.enqueue(portions.subarray(451));c.close();}}):portions;
  const mime={'type-params':'APPLICATION/PDF; version=1.7','type-charset':'application/pdf; charset=binary',html:'text/html',json:'application/json'};
  const headers=mode==='no-type'?{}:{'content-type':mime[mode]||'application/pdf'};
  return new Response(stream,{status,headers});
 };
 const digest={digest:async(algorithm,data)=>{
  hashed++;a.equal(algorithm,'SHA-256');a.equal(data.byteLength,ev.size);
  if(mode==='bad-digest')throw Error('Không đọc được SHA-256');
  return mode==='digest'?Buffer.alloc(32,255):Buffer.from(ev.sha256,'hex');
 }};
 const promise=D.verifySource({kind,fetcher:network,digest});
 let output='';
 if(r.want==='source-ok'){
  a.equal(await promise,true);
  output='Đúng loại tệp, kích thước và dấu băm dự kiến (mô phỏng).';
 }else{
  await a.rejects(promise);
  output='Từ chối nguồn mô phỏng trước khi sử dụng mẫu.';
 }
 a.equal(fetched,1);a.equal(method,'GET');
 a.equal(hashed,(['ok','chunks','type-params','type-charset','digest','bad-digest'].includes(mode)?1:0));
 return {status:r.want,sources:[ev.url],output,document:false};
}
test('Exactly 500 distinct synthetic cases and the preregistered subdivision',()=>{
 a.equal(rows.length,500);a.equal(new Set(rows.map(x=>x.id)).size,500);
 a.deepEqual(rows.reduce((acc,r)=>(acc[r.lane]=(acc[r.lane]||0)+1,acc),{}),{legacy:100,procedure:80,regulatory:80,letter:40,invalid:40,invoice:40,source:40,hr:80});
});
for(const r of rows)test(r.id+' '+r.scenario+' · '+r.input.dossier,async()=>{
 try{
  let got;
  if(r.lane==='hr')got=hr(r);
  else if(r.lane==='source')got=await source(r);
  else{
   const q=P.assess(D,r.input);
   if(r.want==='draft')got=word(r,q);
   else if(r.want==='invoice')got=invoice(r,q);
   else if(['blocked','hold','invalid'].includes(r.want)){
    a.equal(q.kind,'blocked',JSON.stringify(q));
    if(r.lane==='letter')include(q.issue,'không có mẫu Excel');
    else include(q.issue,r.check);
    got={status:'blocked',sources:[],output:q.issue,document:false};
   }else got=checklist(r,q);
  }
  results.push({...r,...got,pass:true});
 }catch(e){
  results.push({...r,status:'failed',pass:false,sources:[],output:e.message,document:false});
  throw e;
 }
});
test.after(()=>{if(out){const ordered=results.sort((x,y)=>x.id.localeCompare(y.id));fs.writeFileSync(path.join(out,'matrix-500.json'),JSON.stringify(ordered,null,2));}});

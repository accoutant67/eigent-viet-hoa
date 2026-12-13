'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const D=require('../dist/document-core'),P=require('../dist/dossier-plan'),V=require('../dist/vat-engine'),rows=require('./fixtures/documents-100.cjs');
const strip=x=>x.toLocaleLowerCase('vi');
const X=x=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const results=[];
const out=process.env.DOSSIER_QA_OUT;
if(out)fs.mkdirSync(out,{recursive:true});
test('Corpus: exactly 100 distinct synthetic cases, ten separately defined groups',()=>{
 a.equal(rows.length,100);a.equal(new Set(rows.map(r=>r.id)).size,100);
 const group=new Map();for(const r of rows)group.set(r.group,(group.get(r.group)||0)+1);
 a.equal(group.size,10);a.deepEqual([...group.values()],Array(10).fill(10));
 a.ok(rows.every(r=>r.input.company.startsWith('ĐƠN VỊ GIẢ LẬP')));
});
for(const row of rows)test(row.id+' '+row.input.dossier,()=>{
 const {want,check,input}=row,q=P.assess(D,input);
 let result={},archive=null;
 if(want==='draft'){
  a.equal(q.kind,'draft');
  a.ok(strip(q.draft.body).includes(strip(check)));
  a.equal(q.draft.taxId,input.taxId);a.equal(q.draft.representative,input.representative);
  let parts;D.make(q.draft,v=>parts=v);const content=parts['word/document.xml'];
  a.doesNotMatch(content,/DỰ THẢO · CHƯA KÝ/);a.match(content,/ngày 04 tháng 12 năm 2026/);
  a.ok(strip(content).includes(strip(X(check))));a.ok(content.includes(input.taxId));
  archive=D.make(q.draft,V.zip);
  result={status:'Có bản Word dự thảo',source:[q.draft.method.source],output:q.draft.body};
 }else if(want==='invoice'){
  a.equal(q.kind,'invoice');
  const invoice=D.invoiceResult(input),details=invoice.issue+(invoice.filing?' · Cần kiểm hai thủ tục: hóa đơn và khai bổ sung.':'');
  a.ok(strip(details).includes(strip(check)),details);
  result={status:'Đối chiếu, không xuất',source:[invoice.source],output:details};
 }else if(want==='hold'||want==='invalid'){
  a.equal(q.kind,'blocked');a.ok(strip(q.issue).includes(strip(check)),q.issue);
  result={status:'Chặn đúng tình huống',source:[],output:q.issue};
 }else{
  a.equal(q.kind,'checklist');a.equal(q.key,want);a.ok(q.sources.length);
  const plaintext=[q.title,q.form,...q.checklist].join('\n');
  a.ok(strip(plaintext).includes(strip(check)),plaintext);
  if(/^Mẫu số \d+$/.test(check))a.ok(q.form?.startsWith(check+' · '),q.form);
  a.ok(q.sources.every(s=>new URL(s.url).protocol==='https:'));
  let parts;D.checklistWord(q,v=>parts=v);const content=parts['word/document.xml'];
  a.match(content,/KHÔNG DÙNG NỘP THAY HỒ SƠ/);a.doesNotMatch(content,/CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM/);
  a.doesNotMatch(content,new RegExp(input.taxId));a.ok(strip(content).includes(strip(X(check))));
  archive=D.checklistWord(q,V.zip);
  result={status:'Chỉ có bảng rà soát',source:q.sources.map(s=>s.url),output:plaintext};
 }
 if(out&&archive)fs.writeFileSync(path.join(out,row.id+'.docx'),archive);
 results.push({...row,...result});
});
test('Guardrails outside the 100 case sample',()=>{
 for(const date of ['', '2025-07-01', '2027-01-01','2026-11-31']){
  const q=P.assess(D,{dossier:'Thành lập hộ kinh doanh',body:'Một cá nhân',date,taxId:''});
  a.equal(q.kind,'checklist');a.equal(q.form,null);
 }
 const q=P.assess(D,{dossier:'Thành lập hộ kinh doanh',body:'Một cá nhân',date:'2026-12-04',taxId:''});
 a.equal(q.form,'Mẫu số 1 · Phụ lục II (tham chiếu 28/2026/VBHN-TT-BTC)');
 a.equal(P.assess(D,{dossier:'Đăng ký công ty mới',date:'2026-12-04'}).form,null);
});
test.after(()=>{if(out)fs.writeFileSync(path.join(out,'matrix.json'),JSON.stringify(results,null,2));});

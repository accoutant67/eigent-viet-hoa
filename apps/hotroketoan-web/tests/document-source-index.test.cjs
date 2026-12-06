'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),D=require('../dist/document-source-index.js');
const q=(dossier,extra={})=>D.match({dossier,date:'2026-12-04',...extra});
test('finds own household/start/company variants, not the misleading generic title',()=>{
 assert.equal(q('Công văn đề nghị thành lập hộ kinh doanh')[0].id,'house-start');
 assert.equal(q('Cấp lại giấy chứng nhận đăng ký hộ kinh doanh')[0].id,'house-reissue');
 assert.ok(!q('Cấp lại giấy chứng nhận đăng ký hộ kinh doanh').some(x=>x.id==='house-start'));
 assert.equal(q('Thành lập Công ty TNHH 2 thành viên')[0].id,'company-many');
 assert.equal(q('Thành lập công ty TNHH một thành viên')[0].id,'company-one');
 assert.equal(q('Đăng ký thay đổi nội dung hoạt động chi nhánh')[0].id,'company-branch-change');
});
test('clerical reference cannot override a recognized prescribed procedure',()=>{
 assert.equal(q('Công văn đề nghị dời lịch')[0].type,'standard');
 assert.equal(q('Công văn đề nghị đăng ký thành lập hộ kinh doanh').find(x=>x.id==='clerical'),undefined);
});
test('exact identifiers, party and dates are tracked separately without legal assertions',()=>{
 const r=q('',{notice:'01/TB-BSTT-NNT',applicant:'enterprise'})[0];
 assert.equal(r.issuer,'agency');assert.equal(r.status,'issuer-mismatch');assert.equal(r.canAutoApply,false);
 assert.equal(q('',{notice:'04/SS-HDDT',date:'2026-02-30'})[0].status,'verify-date');
 assert.equal(q('',{notice:'04/SS-HĐĐT',date:'2026-06-30'})[0].status,'outside-date');
 assert.equal(q('',{notice:'04/SS-HĐĐT',date:'2026-12-05'})[0].status,'review-stale');
 assert.equal(q('Khai bổ sung thuế')[0].status,'transition');
 assert.equal(q('',{notice:'01/HDDT-HDTT'}).length,0);
});
test('source lookup is local, bounded, and has no query data in its output URLs',()=>{
 const r=q('Công văn giải trình',{body:'Công ty Giả Lập số 000123. Hóa đơn thay thế; sai sót trong tờ khai.',notice:'01/HDDT-HDTT'});
 assert.equal(r[0].id,'invoice-law');
 for(const x of r){assert.match(x.url,/^https:\/\//);assert.doesNotMatch(x.url,/000123|Giả Lập/);assert.equal(x.publicAccess,'read-only-public-link');assert.equal(x.redistribution,'not-asserted');}
 assert.deepEqual(D.match(null),[]);
 assert.equal(D.match({dossier:'Đăng ký thuế'},{limit:0}).length,0);
});
test('finds labor and BHXH sources while not conflating templates and authority',()=>{
 assert.equal(q('Quyết định tăng lương')[0].id,'salary-labor');
 assert.equal(q('Quyết định bổ nhiệm Giám đốc')[0].id,'appointment-authority');
 assert.equal(q('Báo tăng BHXH 600')[0].id,'bhx-d02');
 assert.equal(q('',{notice:'TK1-TS'})[0].type,'procedure');
 assert.equal(q('Đăng ký thuế cá nhân')[0].id,'tax-reg');
});

'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),
      {matrix,cases,synchronize,verifyDocument}=require('../scripts/qa-38.cjs');
test('Tracks one distinct acceptance scenario for every catalogue entry and no false approval',()=>{
 a.equal(Object.keys(cases).length,38);
 a.equal(new Set(Object.values(cases)).size,38);
 const doc=fs.readFileSync(require.resolve('../docs/QA-38.md'),'utf8');
 verifyDocument(doc);
 a.equal(synchronize(doc),doc,'regenerating leaves dated evidence unchanged');
 a.match(matrix(),/Không phải 38 mục đã được nghiệm thu/);
});
test('Fails on false review status and repairs only the generated material',()=>{
 const official=matrix(),notes='\n### Bằng chứng bổ sung 09/12, 15:30 ICT\n\n- Đã đối chiếu; chưa nhập HTKK.\n';
 const wrong=official.replace('Lịch nghĩa vụ thuế | Mới có giao diện','Lịch nghĩa vụ thuế | Đã kiểm thử mẫu');
 a.notEqual(wrong,official);
 a.throws(()=>verifyDocument(wrong+notes),{code:'ERR_ASSERTION'});
 a.equal(synchronize(wrong+notes),official+notes);
 verifyDocument(official+notes);
 a.equal(synchronize(''),official);
 a.throws(()=>synchronize(official+notes+notes),/Chỉ dùng một mục/);
 a.throws(()=>synchronize(official+notes.slice(1)),/Cần dòng trống/);
});

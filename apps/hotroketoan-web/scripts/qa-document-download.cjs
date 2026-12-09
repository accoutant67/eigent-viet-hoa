'use strict';
// DOM integration of the shipped /document page. Optional QA dependencies only:
// Node >= 22, jsdom@26.1.0, Python with python-docx. Does not contact any network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const vm = require("node:vm");
const {JSDOM} = require('jsdom');

const dist = path.resolve(__dirname, '../dist');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-docx-qa-'));
const python = (source, ...args) => execFileSync(process.env.PYTHON || 'python3', ['-c', source, ...args], {stdio: 'inherit'});

async function run() {
 const template = path.join(temp, 'synthetic-template.docx');
 const plain = path.join(temp, 'synthetic-unmarked.docx');
 const output = path.join(temp, 'download.docx');
 python(String.raw`
from docx import Document
import sys
d = Document()
p = d.add_paragraph()
p.add_run('Đơn vị: {{TEN_').bold = True
p.add_run('CONG_TY}}').italic = True
d.add_paragraph('Mã số thuế: {{MA_SO_THUE}}')
d.add_paragraph('Ngày lập: {{NGAY_LAP}}')
d.add_paragraph('Nội dung: {{NOI_DUNG}}')
d.add_table(rows=1, cols=1).cell(0, 0).text = 'Kính gửi: {{KINH_GUI}}'
d.sections[0].header.paragraphs[0].text = 'MẪU GIẢ LẬP · KHÔNG DÙNG ĐỂ NỘP'
d.save(sys.argv[1])
d = Document()
d.add_paragraph('Tài liệu không đánh dấu ô điền.')
d.save(sys.argv[2])
`, template, plain);

 const dom = new JSDOM(fs.readFileSync(path.join(dist, 'document.html'), 'utf8'), {
  url: 'https://skillketoan.example.invalid/document', runScripts: 'outside-only', pretendToBeVisual: true
 });
 try {
  const {window: w} = dom;
  const requests = [];
  const downloads = [];
  let blob;
  w.fetch = (...args) => { requests.push(args); throw Error('Unexpected network request'); };
  Object.assign(w, {TextDecoder, TextEncoder, Uint8Array, ArrayBuffer, Blob, DecompressionStream});
  Object.defineProperty(w, "crypto", {value: require("node:crypto").webcrypto});
  w.URL.createObjectURL = value => { blob = value; return 'blob:https://skillketoan.example.invalid/fake'; };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () { downloads.push({name: this.download, file: blob}); };
  for (const file of ['vat-engine.js', 'document-core.js', 'dossier-plan.js', 'hr-decisions.js',
   'document-source-index.js', 'template-docx.js', 'document-ui.js']) {
   vm.runInContext(fs.readFileSync(path.join(dist, file), 'utf8'), dom.getInternalVMContext(), {filename: file});
  }
  const field = id => w.document.getElementById('dc-' + id);
  const set = (id, value) => {
   field(id).value = value;
   field(id).dispatchEvent(new w.Event('input', {bubbles: true}));
  };
  const upload = file => {
   let bytes = fs.readFileSync(file);
   Object.defineProperty(field('template'), 'files', {
    configurable: true,
    value: [new File([bytes], path.basename(file))]
   });
   field('template').dispatchEvent(new w.Event('change', {bubbles: true}));
  };
  const waitIdle = async () => {
   for (let i = 0; i < 200; i++) {
    if (!field('run').disabled) return;
    await new Promise(resolve => setTimeout(resolve, 10));
   }
   throw Error('Document form remained busy');
  };
  const generate = async () => {
   field('run').click();
   assert.equal(field('spinner').hidden, false, 'submission visibly indicates work');
   await waitIdle();
   assert.equal(field('spinner').hidden, true, 'spinner clears after work');
  };
  for (const [key, value] of Object.entries({
   format: 'docx', company: 'Công ty Giả Lập & Đối chiếu', date: '2026-12-04',
   body: 'Dòng một: <đối chiếu>\nDòng hai: chưa xác nhận.', recipient: 'Đơn vị Thử nghiệm'
  })) set(key, value);
  upload(template);
  await generate();
  assert.equal(field('export').hidden, true, 'missing mapped data blocks export');
  assert.match(field('status').textContent, /MA_SO_THUE/);
  field('export').click();
  assert.equal(downloads.length, 0);

  set('taxId', '0000000000');
  await generate();
  assert.equal(field('export').hidden, false, field('status').textContent);
  assert.match(field('status').textContent, /Chưa xác minh tính pháp định/);
  field('export').click();
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].name, 'MAU_WORD_DA_DIEN.docx');
  assert.equal(downloads[0].file.type, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  fs.writeFileSync(output, Buffer.from(await downloads[0].file.arrayBuffer()));
  python(String.raw`
from docx import Document
import sys
d = Document(sys.argv[1])
assert [p.text for p in d.paragraphs] == [
  'Đơn vị: Công ty Giả Lập & Đối chiếu',
  'Mã số thuế: 0000000000',
  'Ngày lập: 04/12/2026',
  'Nội dung: Dòng một: <đối chiếu>\nDòng hai: chưa xác nhận.',
]
assert d.paragraphs[0].runs[0].bold is True
assert d.paragraphs[0].runs[1].italic is True
assert d.tables[0].cell(0, 0).text == 'Kính gửi: Đơn vị Thử nghiệm'
assert d.sections[0].header.paragraphs[0].text == 'MẪU GIẢ LẬP · KHÔNG DÙNG ĐỂ NỘP'
assert '{{TEN_CONG_TY}}' in Document(sys.argv[2]).paragraphs[0].text
`, output, template);

  set('recipient', 'Thông tin đã thay đổi');
  assert.equal(field('export').hidden, true, 'editing disables stale download');
  field('export').click();
  assert.equal(downloads.length, 1);
  upload(plain);
  await generate();
  assert.equal(field('export').hidden, true);
  assert.match(field('status').textContent, /chưa có ô đánh dấu/);
  assert.deepEqual(requests, [], 'template-mode generation never calls fetch');
  console.log('PASS: shipped document form -> marked DOCX upload -> actual downloaded Blob -> independent python-docx check.');
  console.log('PASS: missing value and unmarked template block export, edited form invalidates stale download, template mode did not call fetch.');
  console.log('Synthetic DOM integration: no physical browser, local Word application, OCR, or statutory acceptance exercised.');
 } finally {
  wClose(dom);
 }
}
function wClose(dom) { dom.window.close(); }
run().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => fs.rmSync(temp, {recursive: true, force: true}));

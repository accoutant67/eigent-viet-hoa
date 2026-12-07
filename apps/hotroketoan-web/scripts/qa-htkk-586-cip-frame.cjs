'use strict';
// Observe only a blank 5.8.6 installer workbook. This does not write or import a return.
const fs=require('node:fs'), assert=require('node:assert/strict');
const {createHash}=require('node:crypto'), XLSX=require('../dist/mst-vendor/xlsx.full.min.js');
const filepath=process.argv[2];
assert.ok(filepath,'Pass the original installer Excel B01a workbook');
const bytes=fs.readFileSync(filepath);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
 '6ebea484ce00adb397281e45eb65206bea6d15405d08fc974343c2ce47529783',
 'Workbook not byte-identical to the observed HTKK 5.8.6 reference');
const s=XLSX.read(bytes,{type:'buffer'}).Sheets['01'];
assert.ok(s);
assert.match(s.C59.v,/Bất động sản đầu tư/);
assert.equal(s.N59.v,160);
assert.match(s.C62.v,/XDCB dở dang/);
assert.equal(s.N62.v,170);
console.log('PASS native HTKK B01a installer Excel: C62/N62 CIP 170; C59/N59 investment property 160');

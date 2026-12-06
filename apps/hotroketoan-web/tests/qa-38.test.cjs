'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),{matrix,cases}=require('../scripts/qa-38.cjs');
test('Tracks one distinct acceptance scenario for every catalogue entry and no false approval',()=>{
 a.equal(Object.keys(cases).length,38);
 a.equal(new Set(Object.values(cases)).size,38);
 a.equal(matrix(),fs.readFileSync(require.resolve('../docs/QA-38.md'),'utf8'));
 a.match(matrix(),/Không phải 38 mục đã được nghiệm thu/);
});

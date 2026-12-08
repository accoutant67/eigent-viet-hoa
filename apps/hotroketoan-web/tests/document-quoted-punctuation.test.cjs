'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../dist/document-core');
test('Balanced final quotes keep their terminal punctuation, with no extra stop',()=>{
 for(const s of ['Đối tác ghi “2,5 triệu, mã 000045.”','Đối tác ghi “Chốt chưa?”','Đối tác ghi «Đã chốt!»','Đối tác ghi "Đợi thêm…"','Đối tác ghi “Chú thích ‘2,5 triệu.’”']){
  a.equal(D.administrativeBody(s),s+'\nTrân trọng.');
 }
});
test('When not terminal or balanced normal sentence completion still applies; never delete externally supplied punctuation',()=>{
 for(const [s,want] of [
  ['Đối tác ghi “Mã 000045”','Đối tác ghi “Mã 000045”.'],
  ['Đối tác ghi “Mã 000045”.','Đối tác ghi “Mã 000045”.'],
  ['Đối tác ghi “Mã 000045.”?','Đối tác ghi “Mã 000045.”?'],
  ['Đối tác ghi “Mã 000045','Đối tác ghi “Mã 000045.'],
  ['Mã 000045.”','Mã 000045.”.'],
  ['Đối chiếu 2.500,75 đồng, mã 000045','Đối chiếu 2.500,75 đồng, mã 000045.'],
 ])a.equal(D.administrativeBody(s),want+'\nTrân trọng.');
});

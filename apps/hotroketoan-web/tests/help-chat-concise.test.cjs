'use strict';
const assert=require('node:assert/strict'), {test}=require('node:test');
const H=require('../dist/help-chat-dialogue-core');
const {records}=require('../dist/workflow-registry');
const data=H.build(records);
test('Short follow-up retains the output or validation context and key caution',()=>{
 for(const [previous,previousIntent,route,word] of [
  ['van-ban','output','/document',/Word.*PDF.*Mẫu bắt buộc/],
  ['bhxh','verify','/bhxh',/chưa thử nhập lại trên VNPT Windows/],
  ['mst','verify','/#mst',/chưa thử nhập lại trên HTKK Windows/],
  ['to-khai','output','/vat',/không nhập HTKK, không dùng để nộp/],
 ]){
  const previousState={previous,previousIntent,turn:2};
  const reply=H.converse(data,'Nói gọn hơn',previousState);
  assert.equal(reply.short,true);
  assert.deepEqual(reply.rows.map(x=>x.route),[route]);
  assert.match(reply.text,word);
  assert.equal(H.converse(data,'Nói gọn hơn 012345678912',previousState).kind,'private');
  const unspecified=H.converse(data,'Tóm tắt lại',{previous,turn:3});
  assert.equal(unspecified.kind,'clarify');
  assert.equal(unspecified.rows,undefined);
 }
});

test('Shortening after a tax correction still links to the selected tax',()=>{
 for(const previousTax of ['tncn','tndn']){
  const r=H.converse(data,'Nói gọn hơn',{previous:'quyet-toan',previousIntent:'overview',previousTax,turn:3});
  assert.equal(r.short,true);
  assert.equal(r.rows[0].route,'/'+previousTax);
  assert.match(r.text,/không dùng nộp/);
  assert.doesNotMatch(r.text,new RegExp(previousTax==='tncn'?'TNDN':'TNCN'));
 }
});

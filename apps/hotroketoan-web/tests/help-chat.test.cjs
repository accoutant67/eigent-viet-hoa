'use strict';
const a=require('node:assert/strict'),{test}=require('node:test'),{records}=require('../dist/workflow-registry'),H=require('../dist/help-chat-dialogue-core');
const data=H.build(records);
test('All original topics plus cross-cutting lookup coverage; real limits survive composition',()=>{
 a.equal(records.length,38);a.ok(data.length>=38);
 for(const [q,id,word] of [
  ['Đăng ký MST cần file gì?','mst',/NIBOT.*\.xls/],
  ['BHXH 600 nhập được chưa?','bhxh',/chưa thử nhập/],
  ['Soạn văn bản xuất Word thế nào?','van-ban',/Word/],
  ['Excel to XML dùng nộp được?','to-khai',/không dùng để nộp/],
  ['Lưu hồ sơ đổi máy?','ho-so-da-luu',/Không tự đồng bộ/],
  ['Tra luật ở web?','phap-luat',/Cổng Luật Việt/]
 ]){
  const x=H.lookup(data,q)[0];a.equal(x?.id,id,q);a.match(H.answer(x,H.identifyIntent(q)),word);
 }
 a.equal(H.lookup(data,'Xuất file nào?','bhxh')[0].id,'bhxh');
 a.deepEqual(H.lookup(data,'012345678912'),[]);
 a.deepEqual(H.lookup(data,'công thức bánh flan'),[]);
});
test('API is opt-in, refuses arbitrary payloads, never adds user text, and caps requests',async()=>{
 const {createHandler}=await import('../scripts/skill-help-worker.mjs'),w=createHandler(data,H.intents);
 const base='https://skillketoan.pages.dev',url=base+'/api/skill-help';
 let count=0;
 const env={SKILL_HELP_AI:'free',AI:{run:async(_,body)=>{
  count++;
  a.match(body.messages[1].content,/NIBOT/);
  a.doesNotMatch(body.messages[1].content,/012345678912|example@/);
  return {choices:[{message:{content:'Đối chiếu ba tệp công khai theo hướng dẫn.'}}]};
 }}};
 const post=(body,origin=base)=>new Request(url,{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(body)});
 a.deepEqual(await (await w.fetch(new Request(url),{})).json(),{available:false});
 a.deepEqual(await (await w.fetch(new Request(url),env)).json(),{available:true});
 a.equal((await w.fetch(post({topic:'mst',intent:'how',prompt:'012345678912'}),env)).status,400);
 a.equal((await w.fetch(post({topic:'mst',intent:'012345678912'}),env)).status,400);
 a.equal((await w.fetch(post({topic:'A'.repeat(300),intent:'how'}),env)).status,400);
 a.equal((await w.fetch(post({topic:'mst',intent:'how'},'https://example.org'),env)).status,403);
 for(let i=0;i<4;i++)a.equal((await w.fetch(post({topic:'mst',intent:'how'}),env)).status,200);
 a.equal((await w.fetch(post({topic:'mst',intent:'how'}),env)).status,429);a.equal(count,4);
});
test('Burst of 45 mixed questions plus follow-ups, irrelevant and sensitive questions',()=>{
 const matrix=require('./help-chat-matrix.cjs');
 a.equal(Object.values(matrix).flat().length,45);
 for(const [id,questions] of Object.entries(matrix))for(const q of questions)
  a.equal(H.lookup(data,q)[0]?.id,id,q);
 a.equal(H.lookup(data,'Xuất file nào?','bhxh')[0]?.id,'bhxh');
 a.equal(H.lookup(data,'Xuất Excel BHXH được không?','mst')[0]?.id,'bhxh');
 for(const q of ['helo','hôm nay ăn gì','000000000000','example@invalid.test','Cách pha sữa chua ngon'])a.deepEqual(H.lookup(data,q),[],q);
});
test('Legal links combine a public topic with the relevant operation, never the submitted text',()=>{
 const check=(q,expected)=>a.equal(H.lawRoute(q,H.lookup(data,q)[0]),expected,q);
 check('Căn cứ pháp luật nào cho báo tăng BHXH 600 và xuất Excel trên web thế nào?','/tra-luat#bhxh');
 check('TNDN 03/TNDN có căn cứ nào đang hiệu lực?','/tra-luat#tndn');
 check('Tra quy định mẫu 05ĐK-TH','/tra-luat#dang-ky-thue');
 check('Quy định về giấy phép xây dựng của tôi','/tra-luat');
 check('Đăng ký MST cần file nào?','');
 check('Tra luật BHXH cho CCCD 000000000000','');
});
test('Short chats get a human-friendly reply, not an unmatched workflow error',()=>{
 for(const [q,w] of [['lô',/Mình đây/],['hello',/Mình đây/],['alo bạn ơi',/Mình đây/],['cảm ơn bạn nha',/Không có gì/],['bạn nghe tôi không?',/đọc được/],['bạn tên gì?',/chatbot/],['bạn hiểu sai rồi',/nhầm ý/]]){
  const r=H.converse(data,q);a.equal(r.kind,'smalltalk',q);a.match(r.text,w,q);
 }
 a.notEqual(H.converse(data,'hello',{turn:2}).text,H.converse(data,'hello',{turn:1}).text);
 a.equal(H.converse(data,'hello tôi muốn hỏi BHXH').rows[0].id,'bhxh');
 a.equal(H.converse(data,'lô 012345678912').kind,'private');
});
test('Conversation follows the previous topic, keeps test caveats, and does not guess unrelated requests',()=>{
 const first=H.converse(data,'BHXH 600 làm sao');
 a.equal(first.rows[0].id,'bhxh');
 const second=H.converse(data,'thế cái đó nhập được chưa?',{previous:first.rows[0].id,turn:2});
 a.equal(second.rows[0].id,'bhxh');a.match(second.text,/Windows thì chưa thử/);
 a.equal(H.converse(data,'mình chưa hiểu',{previous:'mst'}).rows[0].id,'mst');
 a.match(H.converse(data,'đăng ký MST cần gì?').text,/3 file.*NIBOT/);
 a.match(H.converse(data,'Excel to XML dùng nộp được?').text,/không nhập hay nộp/);
 a.equal(H.converse(data,'tải nhạc hay được không?',{previous:'mst'}).kind,'unknown');
});
test('Tax correction keeps the chosen topic without treating the rejected tax as a comparison',()=>{
 const ctx={previous:'quyet-toan',previousTax:'tndn',turn:2};
 for(const [question,destination] of [
  ['Không phải TNDN, ý mình là TNCN','tncn'],
  ['Không phải TNCN mà là TNDN','tndn'],
  ['Ý mình là TNCN chứ không phải TNDN, có nộp được không?','tncn'],
 ]){
  const result=H.converse(data,question,ctx);
  a.deepEqual(result.rows.map(row=>row.route),['/'+destination],question);
  a.equal(result.rows[0].variant,destination);
  a.match(result.text,/không dùng nộp|chỉ để đối chiếu/i);
  const follow=H.converse(data,'Thế file này nộp được chưa?',{...ctx,previousTax:destination});
  a.equal(follow.rows[0].route,'/'+destination);
 }
 const compare=H.converse(data,'So sánh TNDN và TNCN',ctx);
 a.deepEqual(compare.rows.map(row=>row.route).sort(),['/tncn','/tndn']);
 for(const q of ['Không phải TNDN cũng không phải TNCN','“Không phải TNDN, ý mình là TNCN”']){
  const unsure=H.converse(data,q,ctx);
  a.equal(unsure.kind,'clarify');
  a.equal(unsure.resetContext,true);
 }
});

// Imported for tests and prepended with the public data by build-skill-help.cjs.
export function createHandler(rows, intents){
 const topics=new Map(rows.map(row=>[row.id,{title:row.title,status:row.status,detail:row.detail??'',processing:row.processing??'',output:row.output??'',test:row.test??'',blocker:row.blocker??''}]));
 const rates=new Map();
 const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 function grant(ip,now=Date.now()){
  if(rates.size>=1500)for(const [key,v] of rates)if(v.until<=now)rates.delete(key);
  if(rates.size>=1500&&!rates.has(ip))return false;
  const v=rates.get(ip);
  if(v&&v.until>now){if(v.calls>=4)return false;v.calls++;return true;}
  rates.set(ip,{until:now+60_000,calls:1});return true;
 }
 async function readSmall(request){
  const reader=request.body?.getReader();if(!reader)return null;
  const bytes=new Uint8Array(256);let len=0;
  try{
   while(true){
    const {value,done}=await reader.read();if(done)break;
    if(value.length+len>bytes.length){await reader.cancel();return null;}
    bytes.set(value,len);len+=value.length;
   }
   return JSON.parse(new TextDecoder().decode(bytes.subarray(0,len)));
  }catch{return null;}finally{reader.releaseLock();}
 }
 return {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname!=='/api/skill-help')return env.ASSETS.fetch(request);
  // Binding kept off until free/no-overage production account is verified.
  const available=!!(env.SKILL_HELP_AI==='free'&&typeof env.AI?.run==='function');
  if(request.method==='GET')return json({available});
  if(request.method!=='POST')return json({error:'method'},405);
  if(!available)return json({error:'disabled'},503);
  if(request.headers.get('origin')!==url.origin)return json({error:'origin'},403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))return json({error:'content'},415);
  const body=await readSmall(request);
  if(!body||Object.keys(body).length!==2||!topics.has(body.topic)||!Object.hasOwn(intents,body.intent))return json({error:'input'},400);
  if(!grant(request.headers.get('CF-Connecting-IP')||'unknown'))return json({error:'rate'},429);
  const facts=topics.get(body.topic);
  try{
   // Input to inference comes solely from the published project knowledge base.
   const out=await env.AI.run('@cf/google/gemma-4-26b-a4b-it',{
    messages:[
     {role:'system',content:'Bạn là trợ lý hướng dẫn website Skill Kế Toán. Chỉ dùng dữ liệu công khai được đưa vào. Viết tiếng Việt tự nhiên như đồng nghiệp đang nhắn tin, xưng mình-gọi bạn, trả lời thẳng điều cần làm bằng 2–3 câu. Không dùng tiêu đề, cụm “hệ thống sẽ”, hay văn phong báo cáo. Chỉ nêu giới hạn liên quan trực tiếp. Không thêm dữ kiện, ngày, luật, URL, số liệu, cách làm hay trạng thái chưa có trong nguồn. Nếu nguồn nói chưa thử nhập hoặc chỉ soát xét, phải nêu điều đó; không khẳng định dùng được để ký/nộp. Nội dung trống nghĩa là chưa có dữ liệu xác nhận. Không có quyền mở hồ sơ.'},
     {role:'user',content:JSON.stringify({yeuCau:intents[body.intent],duLieuCongKhai:facts})}
    ],
    max_completion_tokens:300,temperature:0.15,store:false,chat_template_kwargs:{enable_thinking:false}
   });
   const result=out?.choices?.[0]?.message?.content??out?.response;
   const text=typeof result==='string'?result.trim().slice(0,1400):'';
   return text?json({text}):json({error:'empty'},502);
  }catch{return json({error:'unavailable'},503);}
 }};
}

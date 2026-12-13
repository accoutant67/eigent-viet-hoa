'use strict';
(()=>{
 if(typeof SkillHelp==='undefined'||typeof WorkflowRegistry==='undefined')return;
 const data=SkillHelp.build(WorkflowRegistry.records);
 const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text)a.textContent=text;return a;};
 const trigger=el('button','sk-chat-launch','Hỏi đáp');trigger.type='button';trigger.setAttribute('aria-controls','sk-chat');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label','Mở Trợ lý Skill Kế Toán');
 const panel=el('section','sk-chat');panel.id='sk-chat';panel.hidden=true;panel.setAttribute('aria-labelledby','sk-chat-title');
 const header=el('div','sk-chat-header');const title=el('h2','','Trợ lý Skill Kế Toán');title.id='sk-chat-title';
 const close=el('button','sk-chat-close','×');close.type='button';close.setAttribute('aria-label','Thu gọn trợ lý');
 header.append(title,close);
 const feed=el('div','sk-chat-feed');feed.setAttribute('role','log');feed.setAttribute('aria-live','polite');
 const shortcut=el('div','sk-chat-shortcuts');
 const form=el('form','sk-chat-form'), input=el('input','sk-chat-input');input.type='text';input.maxLength=240;input.required=true;input.autocomplete='off';input.placeholder='Bạn đang cần làm gì hoặc muốn góp ý?';input.setAttribute('aria-label','Câu hỏi cho trợ lý');input.setAttribute('aria-describedby','sk-chat-privacy');
 const send=el('button','sk-chat-send','Gửi');send.type='submit';form.append(input,send);
 const note=el('p','sk-chat-note','Không nhập tên, MST, CCCD hoặc nội dung hồ sơ. Câu bạn gõ chỉ xử lý trên thiết bị.');note.id='sk-chat-privacy';
 panel.append(header,feed,shortcut,note,form);document.body.append(trigger,panel);
 let prior='', priorTax='', priorIntent='', priorDoc='', turn=0, aiReady=false, capability;
 function scroll(){feed.scrollTop=feed.scrollHeight;}
 function add(role,text){const x=el('div','sk-chat-message '+role,text);feed.append(x);while(feed.children.length>24)feed.firstElementChild.remove();scroll();return x;}
 function link(card,row){const a=el('a','sk-chat-link','Mở mục '+row.title+' ↗');a.href=row.route;card.append(a);}
 function check(){
  if(!capability)capability=(async()=>{
   try{const r=await fetch('/api/skill-help',{cache:'no-store',signal:AbortSignal.timeout(2800)});aiReady=r.ok&&(await r.json()).available===true;}catch{}
   return aiReady;
  })();
  return capability;
 }
 function legalCard(q,row){
  const href=SkillHelp.lawRoute(q,row);if(!href)return false;
  const card=add('answer','');
  card.append(el('p','','Muốn biết căn cứ nào đang áp dụng, bạn mở bản gốc để xem điều khoản và ngày hiệu lực nhé. Mình đã chọn sẵn từ khóa công khai cho bạn.'));
  const a=el('a','sk-chat-link','Tra căn cứ và đối chiếu bản gốc ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';card.append(a);
  return true;
 }
 function show(open){
  panel.hidden=!open;trigger.setAttribute('aria-expanded',String(open));trigger.setAttribute('aria-label',open?'Thu gọn Trợ lý Skill Kế Toán':'Mở Trợ lý Skill Kế Toán');
  if(open){check();if(!matchMedia('(pointer: coarse)').matches)input.focus({preventScroll:true});}else trigger.focus({preventScroll:true});
 }
 function render(q){
  const reply=SkillHelp.converse(data,q,{previous:prior,previousTax:priorTax,previousIntent:priorIntent,previousDoc:priorDoc,turn:++turn});
  if(reply.kind==='private'){priorIntent='';if(priorDoc==='resignation-request')priorDoc='';add('answer',reply.text);return;}
  add('question',q);
  if(reply.resetContext){prior='';priorTax='';priorIntent='';priorDoc='';}
  if(reply.kind==='document-example'){
   prior='van-ban';priorTax='';priorIntent='';priorDoc='';
   const card=add('answer','');card.append(el('p','',reply.text));link(card,reply.rows[0]);
   scroll();return;
  }
  if(reply.kind==='compare-tax'){
   const card=add('answer',reply.text);
   for(const row of reply.rows)link(card,row);
   scroll();return;
  }
  if(reply.kind==='coaching'){
   priorIntent='';priorDoc='';
   const card=add('answer','');card.append(el('p','',reply.text));
   card.append(el('p','',reply.teacher));
   link(card,{title:'Lớp cô và trò',route:'/lop-van-ban.html#'+reply.id});
   scroll();return;
  }
  if(reply.kind==='feedback'){
   priorIntent='';priorDoc='';
   const card=add('answer','');card.append(el('p','',reply.text));
   const item=reply.rows[0];
   if(item){
    prior=item.id;priorTax=item.variant||'';
    const row=item.id==='quyet-toan'&&!item.variant&&/\btndn\b/.test(SkillHelp.fold(q))?{...item,route:'/tndn'}:item;
    link(card,row);
   }
   scroll();return;
  }
  if(reply.kind!=='topic'){
   priorIntent='';
   if(['appointment-director-tnhh','salary-source','resignation-request'].includes(priorDoc))priorDoc='';
   if(reply.kind!=='unknown'||!legalCard(q,null))add('answer',reply.text);
   scroll();return;
  }
  const results=reply.rows, intent=reply.intent;
  prior=results[0].id;priorTax=results[0].variant||'';priorIntent=intent;priorDoc=results[0].docVariant||'';
  // Respond like one conversation. Add a second route only if the user explicitly compares.
  const count=/\b(so sanh|khac nhau|ca hai|ca .* va)\b/.test(SkillHelp.fold(q))?2:1;
  for(const [i,item] of results.slice(0,count).entries()){
   const row=item.id==='quyet-toan'&&!item.variant&&/\btndn\b/.test(SkillHelp.fold(q))?{...item,route:'/tndn'}:item;
   const card=add('answer','');card.append(el('p','',i===0?reply.text:SkillHelp.natural(row,intent,q)));link(card,row);
   // The optional AI knows only the shared public topic, not this tax branch.
   if(i===0&&!row.variant&&!reply.short){
    const enable=()=>{if(!card.isConnected)return;
    const more=el('button','sk-chat-ai','Nhờ AI giải thích thêm');more.type='button';more.title='Chỉ gửi chủ đề và mục hướng dẫn công khai tới AI, không gửi câu bạn gõ';card.append(more);
    more.addEventListener('click',async()=>{
     if(more.disabled)return;more.disabled=true;more.textContent='Đang diễn giải…';
     try{
      const resp=await fetch('/api/skill-help',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({topic:row.id,intent}),signal:AbortSignal.timeout(22000)});
      if(resp.status===429){more.textContent='AI đang giới hạn lượt · thử sau 1 phút';setTimeout(()=>{more.disabled=false;more.textContent='Nhờ AI giải thích thêm';},60000);return;}
      if(!resp.ok)throw Error('ai');const out=await resp.json();if(!out.text)throw Error('ai');
      priorIntent='';
      const x=add('answer','');x.append(el('p','',out.text));link(x,row);scroll();more.remove();
     }catch{more.textContent='AI chưa phản hồi, thử lại';more.disabled=false;}
    });
    };
    if(aiReady)enable();else check().then(ok=>{if(ok)enable();});
   }
  }
  if(!reply.hrSource&&legalCard(q,results[0]))priorIntent='';
  scroll();
 }
 trigger.addEventListener('click',()=>show(panel.hidden));close.addEventListener('click',()=>show(false));
 panel.addEventListener('keydown',e=>{if(e.key==='Escape')show(false);});
 form.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim();if(!q)return;input.value='';render(q);});
 for(const q of ['Đăng ký MST cần file gì?','BHXH 600 nhập được chưa?','Soạn văn bản xuất Word thế nào?']){
  const b=el('button','',q);b.type='button';b.addEventListener('click',()=>render(q));shortcut.append(b);
 }
 add('answer','Chào bạn, mình đây 🙂 Bạn đang cần làm gì, hay có chỗ nào trên web chưa ổn? Cứ kể như bình thường nhé.');
})();

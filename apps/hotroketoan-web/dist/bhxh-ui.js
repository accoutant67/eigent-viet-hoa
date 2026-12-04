'use strict';
(()=>{
 const f=n=>document.getElementById('bhxh-'+n);
 const state={template:null,source:null};
 let rev=0,busy=false,model=null,form=null,pendingDraft=null;
 let inspection=Promise.resolve();
 const say=x=>{f('status').textContent=x;};
 function sync(){
  f('input').disabled=busy||!model;
  f('run').disabled=busy||!model||!form;
  f('run-source').disabled=busy||!model||!state.source;
  f('run').textContent=busy?'Đang kiểm tra…':'Tạo và tải Excel BHXH';
 }
 function download(name,bytes){
  const u=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 }
 async function inspect(){
  const seq=++rev;model=null;form=null;
  f('form').textContent=state.template?'Đang mở form nhập…':'Chọn mẫu trắng để mở form nhập.';
  if(!state.template){busy=false;sync();return;}
  busy=true;sync();say('Đang kiểm tra cấu trúc mẫu VNPT…');
  try{
   const b=await Bhxh.open(state.template,f('code').value);
   if(seq!==rev)return;
   model=b;form=BhxhForm.mount(f('form'),b,pendingDraft?.code===b.code?pendingDraft.groups:null);
   if(pendingDraft?.code===b.code)pendingDraft=null;
   say('Đã nhận mẫu '+b.code+(b.version?' · '+b.version:'')+'. Nhập thông tin và tải Excel.');
  }catch(e){if(seq===rev){f('form').textContent='Chưa mở form; kiểm tra mẫu đã chọn.';say(e.message||'Không đọc được mẫu VNPT.');}}
  finally{if(seq===rev){busy=false;sync();}}
 }
 function choose(kind,files){
  const x=files?.length===1?files[0]:null;
  state[kind]=x&&/\.xlsx$/i.test(x.name)&&x.size>0&&x.size<=12*1024*1024?x:null;
  f('name-'+kind).textContent=state[kind]?.name??'Chưa chọn tệp.';
  if(kind==='template')inspection=inspect();else sync();
  if(!state[kind])say('Chọn một tệp XLSX cho mỗi ô, tối đa 12 MB.');
 }
 for(const k of Object.keys(state)){
  const input=f('file-'+k),drop=f('drop-'+k);
  input.addEventListener('change',()=>choose(k,input.files));
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over');});
  drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');input.value='';choose(k,e.dataTransfer.files);});
 }
 f('code').addEventListener('change',()=>{say('');inspection=inspect();});
 document.addEventListener('workbench:draft-export',e=>{
  const groups=form?.snapshot();
  e.detail.provide(groups?{code:f('code').value,groups}:pendingDraft);
 });
 document.addEventListener('workbench:draft-import',e=>{
  const x=e.detail.extra;
  if(!x||typeof x!=='object'||!x.groups||x.code!==f('code').value)return;
  const task=(async()=>{
   await inspection;
   if(model?.code!==x.code){pendingDraft=x;return 'needs-template';}
   form=BhxhForm.mount(f('form'),model,x.groups);sync();return 'applied';
  })();
  e.detail.apply(task);
 });
 f('input').addEventListener('click',()=>{if(model&&!busy)download('VNPT_'+model.code+'_BANG_NHAP.xlsx',Bhxh.source(model));});
 async function run(batch){
  if(!model||!form||busy||batch&&!state.source)return;
  const tick=++rev, file=batch?state.source:null, template=state.template, code=f('code').value;
  const tables=file?null:form.data();
  busy=true;sync();say('Đang kiểm dữ liệu và điền mẫu trên thiết bị…');
  try{
   const fresh=await Bhxh.open(template,code);
   const out=file?await Bhxh.fill(fresh,file):await Bhxh.fillData(fresh,tables);
   if(tick!==rev||file&&file!==state.source)return;
   download('VNPT_'+code+'_DA_DIEN_CAN_DOI_CHIEU.xlsx',out.bytes);
   say('Đã tải Excel: '+out.counts.map(([k,v])=>k+' '+v+' dòng').join(' · ')+'. Chưa ký, chưa gửi.');
  }catch(e){if(tick===rev&&(!file||file===state.source))say(e.message||'Không tạo được Excel.');}
  finally{if(tick===rev){busy=false;sync();}}
 }
 f('run').addEventListener('click',()=>void run(false));
 f('run-source').addEventListener('click',()=>void run(true));
})();

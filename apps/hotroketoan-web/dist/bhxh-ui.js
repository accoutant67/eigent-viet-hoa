'use strict';
(()=>{
 const f=n=>document.getElementById('bhxh-'+n);
 const state={template:null,source:null};
 let rev=0,busy=false,model=null;
 const say=x=>{f('status').textContent=x;};
 function sync(){
  f('input').disabled=busy||!model;
  f('run').disabled=busy||!model||!state.source;
  f('run').textContent=busy&&state.source?'Đang kiểm tra…':'Tạo và tải Excel BHXH';
 }
 function download(name,bytes){
  const u=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 }
 async function inspect(){
  const seq=++rev;model=null;
  if(!state.template){busy=false;sync();return;}
  busy=true;sync();say('Đang kiểm tra cấu trúc mẫu VNPT…');
  try{
   const b=await Bhxh.open(state.template,f('code').value);
   if(seq!==rev)return;
   model=b;say('Đã nhận mẫu '+b.code+(b.version?' · '+b.version:'')+'. Tải bảng nhập trống hoặc chọn bảng đã điền.');
  }catch(e){if(seq===rev)say(e.message||'Không đọc được mẫu VNPT.');}
  finally{if(seq===rev){busy=false;sync();}}
 }
 function choose(kind,files){
  const x=files?.length===1?files[0]:null;
  state[kind]=x&&/\.xlsx$/i.test(x.name)&&x.size>0&&x.size<=12*1024*1024?x:null;
  f('name-'+kind).textContent=state[kind]?.name??'Chưa chọn tệp.';
  if(kind==='template')void inspect();else sync();
  if(!state[kind])say('Chọn một tệp XLSX cho mỗi ô, tối đa 12 MB.');
 }
 for(const k of Object.keys(state)){
  const input=f('file-'+k),drop=f('drop-'+k);
  input.addEventListener('change',()=>choose(k,input.files));
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over');});
  drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');input.value='';choose(k,e.dataTransfer.files);});
 }
 f('code').addEventListener('change',()=>{say('');void inspect();});
 f('input').addEventListener('click',()=>{if(model&&!busy)download('VNPT_'+model.code+'_BANG_NHAP.xlsx',Bhxh.source(model));});
 f('run').addEventListener('click',async()=>{
  if(!model||!state.source||busy)return;
  const tick=++rev, file=state.source, template=state.template, code=f('code').value;
  busy=true;sync();say('Đang kiểm dữ liệu và điền mẫu trên thiết bị…');
  try{
   const out=await Bhxh.fill(await Bhxh.open(template,code),file);
   if(tick!==rev||file!==state.source)return;
   download('VNPT_'+code+'_DA_DIEN_CAN_DOI_CHIEU.xlsx',out.bytes);
   say('Đã tải Excel: '+out.counts.map(([k,v])=>k+' '+v+' dòng').join(' · ')+'. Chưa ký, chưa gửi.');
  }catch(e){if(tick===rev&&file===state.source)say(e.message||'Không tạo được Excel.');}
  finally{if(tick===rev){busy=false;sync();}}
 });
})();

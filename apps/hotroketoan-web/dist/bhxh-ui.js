'use strict';
(()=>{
 const f=n=>document.getElementById('bhxh-'+n);
 const state={template:null,source:null,roster:null};
 let rosterData=null, rosterSeq=0;
 let rev=0,busy=false,model=null,form=null,pendingDraft=null;
 let inspection=Promise.resolve();
 const say=x=>{f('status').textContent=x;};
 function sync(){
  f('input').disabled=busy||!model;
  f('run').disabled=busy||!model||!form;
  f('run-source').disabled=busy||!model||!state.source;
  f('run').textContent=busy?'Đang kiểm tra…':'Điền và tải Excel (.xlsx)';
  f('worker').disabled=!rosterData?.rows?.length;
  f('use-worker').disabled=busy||!form||!rosterData||f('worker').value==='';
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
  const ext=kind==='roster'?/\.xlsx?$/i:/\.xlsx$/i;
  state[kind]=x&&ext.test(x.name)&&x.size>0&&x.size<=12*1024*1024?x:null;
  f('name-'+kind).textContent=state[kind]?.name??'Chưa chọn tệp.';
  if(kind==='template')inspection=inspect();
  else if(kind==='roster')void inspectRoster(x);
  else sync();
  if(!state[kind]&&kind!=='roster')say('Chọn một tệp XLSX cho mỗi ô, tối đa 12 MB.');
 }
 for(const k of Object.keys(state)){
  const input=f('file-'+k),drop=f('drop-'+k);
  input.addEventListener('change',()=>choose(k,input.files));
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over');});
  drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');input.value='';choose(k,e.dataTransfer.files);});
 }

 async function inspectRoster(pick){
  const seq=++rosterSeq,file=state.roster;rosterData=null;
  const select=f('worker'),stat=f('roster-status'), empty=document.createElement('option');
  empty.value='';empty.textContent='Chọn người…';select.replaceChildren(empty);sync();
  if(!file){stat.textContent=pick?'Chọn một Excel .xlsx/.xls tối đa 12 MB.':'';return;}
  stat.textContent='Đang đọc danh sách công nhân trên thiết bị…';
  try{
   const parsed=BhxhRoster.load(MstHtkk.tables(XLSX,new Uint8Array(await file.arrayBuffer())));
   if(seq!==rosterSeq)return;
   rosterData=parsed;
   if(parsed.rows.length>5000)throw Error('Danh sách vượt 5.000 người; dùng Excel đã lọc bộ phận trước.');
   for(const [i,row] of parsed.rows.entries()){
    const o=document.createElement('option');o.value=String(i);
    o.textContent=row.name+' · giấy tờ …'+row.id.slice(-4)+(row.bhxh?'':' · chưa có số BHXH');
    select.appendChild(o);
   }
   stat.textContent='Đọc '+parsed.rows.length+' người từ '+parsed.refs.join(', ')+
    (parsed.conflicts?' · '+parsed.conflicts+' định danh mâu thuẫn cần rà riêng':'')+
    (parsed.ignored?' · '+parsed.ignored+' dòng không đủ họ tên/giấy tờ':'')+
    (parsed.optionalConflict?' · '+parsed.optionalConflict+' người có thông tin phụ khác nhau; không tự điền các ô đó':'')+'.';
  }catch(e){if(seq===rosterSeq){rosterData=null;stat.textContent=e.message||'Không đọc được danh sách.';}}
  finally{if(seq===rosterSeq)sync();}
 }
 f('worker').addEventListener('change',sync);
 f('use-worker').addEventListener('click',()=>{
  if(!form||!rosterData||f('worker').value==='')return;
  const row=rosterData.rows[Number(f('worker').value)];if(!row)return;
  try{
   const id=form.addValues(BhxhRoster.fields(row,f('code').value));
   f('roster-status').textContent='Đã điền vào dòng ID '+id+'. '+(!row.bhxh?'Danh sách không có số BHXH hợp lệ của người này; bổ sung nếu thủ tục yêu cầu. ':'')+'Kiểm tra trước khi tải.';
  }catch(e){f('roster-status').textContent=e.message;}
 });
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

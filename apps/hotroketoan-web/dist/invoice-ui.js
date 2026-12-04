'use strict';
(()=>{
 const get=id=>document.getElementById('inv-'+id);
 const make=(tag,value)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=String(value);return e;};
 let files=[],results=null,tick=0;
 function clear(msg=''){
  tick++;results=null;get('report').disabled=true;get('summary').textContent=msg;get('rows').replaceChildren();
 }
 function setFiles(list){
  files=Array.from(list);get('file').value='';clear();
  get('names').textContent=files.length+' tệp đã chọn.';
 }
 function draw(out){
  results=out;get('report').disabled=false;
  const n=out.filter(r=>r.flags.length>0).length;
  get('summary').textContent=out.length+' mục · '+n+' mục cần rà · '+(out.length-n)+' mục không phát hiện sai lệch cơ bản. Chỉ hiện tối đa 100 mục; CSV có đầy đủ.';
  const target=get('rows');target.replaceChildren();
  for(const r of out.slice(0,100)){
   const row=make('tr');
   for(const v of [r.source,r.line,r.ngay,r.so,r.ky_hieu,r.tong,r.flags.length?r.flags.map(x=>x.info).join(' '):'Không phát hiện sai lệch cơ bản'])row.append(make('td',v??''));
   target.append(row);
  }
 }
 function fileProblem(file,error){
  return {source:file.name,line:0,ngoai_le:'Tệp không đọc được: '+(error.message||'không rõ lỗi')};
 }
 async function run(){
  clear('Đang đọc dữ liệu trên thiết bị…');const stamp=tick,current=files.slice();
  try{
   const p=get('period').value,buyer=get('buyer').value;InvoiceCore.period(p);InvoiceCore.buyer(buyer);
   if(!current.length)throw Error('Chọn ít nhất một CSV hoặc XML.');
   if(current.length>50||current.reduce((s,f)=>s+f.size,0)>25*1024*1024)throw Error('Tối đa 50 tệp và 25 MiB tổng cộng.');
   const rows=[];
   for(const f of current){
    try{
     if(f.size>8*1024*1024)throw Error('Tệp vượt 8 MiB.');
     if(!/\.(csv|xml)$/i.test(f.name))throw Error('Chỉ hỗ trợ CSV và XML.');
     const content=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
     const batch=/\.csv$/i.test(f.name)?InvoiceCore.csv(SkillEngine.csv(content),f.name):InvoiceCore.xml(f.name,content);
     if(rows.length+batch.length>20000)throw RangeError('Vượt 20.000 dòng; chia theo đợt nhỏ hơn.');
     rows.push(...batch);
    }catch(e){if(e instanceof RangeError)throw e;rows.push(fileProblem(f,e));}
    if(stamp!==tick)return;
   }
   if(stamp===tick)draw(InvoiceCore.analyze(rows,p,buyer));
  }catch(e){if(stamp===tick)get('summary').textContent=e.message;}
 }
 function download(name,content){
  const URLref=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=UTF-8'}));
  const a=make('a');a.href=URLref;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(URLref),3000);
 }
 get('file').addEventListener('change',e=>setFiles(e.target.files));
 get('period').addEventListener('input',()=>clear());
 get('buyer').addEventListener('input',()=>clear());
 get('drop').addEventListener('dragover',e=>e.preventDefault());
 get('drop').addEventListener('drop',e=>{e.preventDefault();setFiles(e.dataTransfer.files);});
 get('run').addEventListener('click',run);
 get('sample').addEventListener('click',()=>{
  clear();files=[];get('file').value='';get('names').textContent='4 dòng giả lập (không gửi đi).';
  get('period').value='2026-07';get('buyer').value='';
  const sampleXML='<HDon><DLHDon><TTChung><NLap>2026-07-01</NLap><SHDon>0001</SHDon><KHHDon>TESTA</KHHDon><DVTTe>VND</DVTTe></TTChung><NDHDon><NBan><MST>0000000001</MST></NBan><TToan><TgTCThue>1000000</TgTCThue><TgTThue>80000</TgTThue><TgTTTBSo>1080000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>';
  try{
   const fixtureCSV=SkillEngine.safeCsv([InvoiceCore.fields,...InvoiceCore.sample.slice(1).map(r=>InvoiceCore.fields.map(k=>r[k]))]);
   draw(InvoiceCore.analyze([...InvoiceCore.xml('gia-lap.xml',sampleXML),...InvoiceCore.csv(SkillEngine.csv(fixtureCSV),'gia-lap.csv')],'2026-07'));
  }catch(e){get('summary').textContent=e.message||'Không đọc được số giả.';}
 });
 get('template').addEventListener('click',()=>download('HOA_DON_GIA_LAP.csv',SkillEngine.safeCsv([InvoiceCore.fields,...InvoiceCore.sample.map(r=>InvoiceCore.fields.map(k=>r[k]))])));
 get('report').addEventListener('click',()=>{if(results)download('SOAT_XET_HOA_DON.csv',SkillEngine.safeCsv(InvoiceCore.exportRows(results)));});
 get('reset').addEventListener('click',()=>{setFiles([]);get('period').value='';get('buyer').value='';});
})();

'use strict';
const baseline=[
 ['01/GTGT · TT80','01_GTGT_TT80_2026.xlsx','GTGT · 2026 theo tên tệp'],
 ['01/GTGT · TT89','01_GTGT_TT89_2026.xlsx','GTGT · 2026 theo tên tệp'],
 ['03/TNDN · TT80','03_TNDN_TT80_2025.xlsx','Quyết toán TNDN · 2025 theo tên tệp'],
 ['05/QTT-TNCN · TT80','05_QTT_TNCN_TT80_2025.xlsx','Quyết toán TNCN · 2025 theo tên tệp'],
 ['05/QTT-TNCN · TT89','05_QTT_TNCN_TT89_2026.xlsx','Quyết toán TNCN · 2026 theo tên tệp'],
 ['200/BCTC','200_BCTC_2026.xlsx','Báo cáo tài chính · 2026 theo tên tệp'],
 ['58/BCTC','58_BCTC_2026.xlsx','Báo cáo tài chính · 2026 theo tên tệp'],
 ['05ĐK-TH','Bang_Ke_05DK_TH.xls','Bảng kê đăng ký thuế']
];
const el=id=>document.getElementById(id);
const clean=v=>String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ');
const valid=n=>/\.(xlsx|xls|xml|xsd)$/i.test(n)&&!n.startsWith('~$');
let selected=null,local=[],root=null,timer=null,serial=0,token=0;
function render(){
 const target=el('forms'), query=clean(el('form-search').value).trim(), chosen=selected?.[1];
 target.replaceChildren();
 const baselineKeys=new Set(baseline.map(r=>r[1].toLowerCase()));
 const combined=[...baseline,...local.filter(x=>!baselineKeys.has(x.name.toLowerCase())).map(x=>[x.name,x.path,'Tệp từ folder · Chưa xác minh'])];
 for(const row of combined){
  if(query&&!query.split(/\s+/).every(t=>clean(row.join(' ')).includes(t)))continue;
  const wrap=document.createElement('div');wrap.setAttribute('role','listitem');
  const b=document.createElement('button'); b.type='button';b.className='form-row';b.setAttribute('aria-pressed',String(row[1]===chosen)); 
  const title=document.createElement('strong'),note=document.createElement('small');title.textContent=row[0];note.textContent=row[2]+' · '+row[1];b.append(title,note);
  b.addEventListener('click',()=>{selected=row;el('picked').textContent='Mẫu đã chọn: '+row[0];el('copy-request').disabled=false;target.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));el('request-status').textContent='';});
  wrap.append(b);target.append(wrap);
 }
 if(!target.children.length){const p=document.createElement('p');p.textContent='Không có mẫu khớp.';p.className='hint';target.append(p);}
}
function stopTimer(){if(timer!==null)clearInterval(timer);timer=null;}
function display(entries,prefix){
 local=entries.sort((a,b)=>a.path.localeCompare(b.path,'vi'));
 el('folder-status').textContent=prefix+' · '+local.length+' tệp.';
 el('folder-summary').textContent='Tệp từ folder ('+local.length+')';el('folder-files').replaceChildren();
 for(const e of local){const li=document.createElement('li');li.textContent=e.path;el('folder-files').append(li);}
 if(selected&&selected[2].startsWith('Tệp từ')&&!local.some(f=>f.path===selected[1])){selected=null;el('picked').textContent='Tệp đã chọn không còn trong folder.';el('copy-request').disabled=true;}
 render();
}
async function fromDir(dir){
 const out=[];let folders=0,entries=0;
 async function walk(h,p,d){
  if(++folders>500||d>12)throw Error('Folder có quá nhiều thư mục hoặc quá sâu.');
  for await(const [name,item] of h.entries()){
   if(++entries>10000)throw Error('Folder vượt 10.000 mục; hãy chọn thư mục mẫu nhỏ hơn.');
   if(item.kind==='directory')await walk(item,p+name+'/',d+1);
   else if(item.kind==='file'&&valid(name))out.push({name,path:p+name});
   if(out.length>2000)throw Error('Folder vượt 2.000 tệp mẫu.');
  }
 }
 await walk(dir,'',0);return out;
}
async function scan(){
 const dir=root;if(!dir||serial)return; const gen=token;serial=gen;
 try{const entries=await fromDir(dir);if(gen!==token)return;display(entries,'Tự rà khi trang mở · '+new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}));el('rescan').disabled=false;}
 catch(e){if(gen!==token)return;stopTimer();el('folder-status').textContent=e.message||'Không đọc được folder. Hãy chọn lại hoặc dùng chế độ quét một lần.';}
 finally{if(serial===gen)serial=0;}
}
el('link-dir').addEventListener('click',async()=>{
 if(!window.showDirectoryPicker){el('folder-status').textContent='Trình duyệt này không hỗ trợ tự rà folder. Hãy dùng Chrome/Edge hoặc quét một lần bên dưới.';return;}
 try{
  const dir=await window.showDirectoryPicker({mode:'read'});stopTimer();root=dir;token++;serial=0;el('forget-dir').disabled=false;
  await scan();if(root===dir&&el('folder-status').textContent.startsWith('Tự rà'))timer=setInterval(()=>{if(!document.hidden)scan();},15000);
 }catch(e){if(e.name!=='AbortError')el('folder-status').textContent='Trình duyệt không cho đọc folder này. Hãy dùng chế độ quét một lần.';}
});
el('rescan').addEventListener('click',scan);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&root)scan();});
el('forget-dir').addEventListener('click',()=>{stopTimer();root=null;token++;serial=0;el('rescan').disabled=true;el('folder-input').value='';el('forget-dir').disabled=true;display([],'Đã ngắt folder');});
el('folder-input').addEventListener('change',()=>{
 stopTimer();root=null;token++;serial=0;el('rescan').disabled=true;el('forget-dir').disabled=false;
 const arr=Array.from(el('folder-input').files).filter(f=>valid(f.name));if(arr.length>2000){display([],'Folder vượt 2.000 tệp mẫu');return;}
 display(arr.map(f=>({name:f.name,path:(f.webkitRelativePath||f.name).split('/').slice(f.webkitRelativePath?1:0).join('/')})),'Đã quét một lần · chọn lại folder để làm mới');
});
el('form-search').addEventListener('input',render);
el('copy-request').addEventListener('click',async()=>{
 if(!selected)return;
 const s='Lập mẫu '+selected[0]+' theo kỳ, dữ liệu và mẫu tôi đính kèm. Tôi cần cùng lúc hai file: Excel giữ đúng mẫu/công thức và XML điền đủ chỉ tiêu bắt buộc, cùng nguồn số liệu. Đối chiếu trường và tổng của hai file. Chỉ gọi XML dùng được sau khi xác minh cấu trúc và thử nhập đúng phiên bản HTKK; nếu thiếu XML đối chứng, mẫu/XSD hoặc dữ liệu, nêu đúng phần còn thiếu. Không ký, nộp hoặc dùng dữ liệu giả cho hồ sơ thực.';
 const box=el('request-status');
 try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(s);box.textContent='Đã sao chép. Mở cuộc chat riêng của bạn, dán yêu cầu và đính kèm các tệp cần xử lý.';}
 catch{box.textContent='Chọn và sao chép yêu cầu sau:';const t=document.createElement('textarea');t.value=s;t.readOnly=true;box.append(t);t.select();}
});
el('base-count').textContent=String(baseline.length);render();

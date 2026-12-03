'use strict';
(()=>{
const f=x=>document.getElementById('dc-'+x),e=(tag,t)=>{const el=document.createElement(tag);if(t!=null)el.textContent=t;return el;};
const ids=['kind','dossier','company','recipient','representative','body','signRole','number','place','date','period'];
let latest=null;
const reset=()=>{latest=null;f('word').disabled=true;f('copy-status').textContent='';f('copy-fallback')?.remove();f('result').replaceChildren();f('status').textContent='Chưa soạn.';};
for(const id of ids)f(id).addEventListener('input',reset);
f('confirmed').addEventListener('change',reset);
function link(title,url){const a=e('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
const values=()=>({...Object.fromEntries(ids.map(k=>[k,f(k).value])),confirmed:f('confirmed').checked});
function showLookup(data){
 const r=DocumentDraft.lookup(data.kind,data.dossier);
 f('result').append(e('p','Nhóm tra cứu: '+r.label+'. Các nguồn dưới đây là điểm bắt đầu, chưa xác nhận mẫu còn hiệu lực cho hồ sơ này.'));
 const list=e('ul');
 for(const a of [link('Mở nguồn chính thức',r.source),link('Tìm trên các cổng chính thức',r.search)]){const li=e('li');li.append(a);list.append(li);}
 f('result').append(list);
}
function run(){
 reset();const data=values();
 try{
  if(!data.dossier.trim())throw Error('Nhập hồ sơ hoặc trích yếu để chọn mẫu.');
  const r=DocumentDraft.classify(data.kind,data.dossier);
  if(!r.allow){
   f('status').textContent='Cần đối chiếu mẫu riêng. Không xuất công văn chung thay thế.';
   showLookup(data);return;
  }
  latest=DocumentDraft.prepare(data);
  f('status').textContent=latest.method.label+' · Dự thảo chưa ký.';
  const view=e('div');view.className='notice';view.append(e('p',latest.company),e('p','V/v: '+latest.dossier),e('p','Kính gửi: '+latest.to));
  for(const s of latest.body.split(/\r?\n/))view.append(e('p',s));
  view.append(e('p','Người đại diện: '+latest.representative));
  f('result').append(view,e('p',DocumentDraft.sourceNote),link('Xem mẫu trình bày 1.5 trên Cổng Chính phủ',latest.method.source));
  f('word').disabled=false;
 }catch(err){f('status').textContent=err.message;}
}
f('run').onclick=run;
f('lookup').onclick=()=>{reset(); f('status').textContent='Nguồn tra cứu theo loại hồ sơ'; showLookup(values());};
f('demo').onclick=()=>{
 const a={kind:'explanation',dossier:'Bổ sung chứng từ giả lập',company:'CÔNG TY GIẢ LẬP\nHồ sơ thử nghiệm, không sử dụng',recipient:'Bộ phận tiếp nhận (giả lập)',body:'Đơn vị trình bày nội dung bổ sung chứng từ theo yêu cầu đối chiếu.\nĐề nghị bộ phận tiếp nhận xem xét nội dung đã cung cấp.',representative:'Người đại diện giả lập',signRole:'Đại diện đơn vị',place:'Hà Nội',date:'2026-12-03',number:''};for(const id of ids)f(id).value=a[id]??'';f('confirmed').checked=true;run();
};
f('word').onclick=()=>{
 if(!latest)return;
 const a=e('a'),blob=new Blob([DocumentDraft.make(latest,VatDraft.zip)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 a.href=URL.createObjectURL(blob);a.download='CONG_VAN_DU_THAO.docx';document.body.append(a);a.click();const url=a.href;a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
f('help').onclick=async()=>{
 if(!f('dossier').value.trim()){f('copy-status').textContent='Nhập tên hồ sơ trước khi sao chép.';f('dossier').focus();return;}
 const msg=DocumentDraft.privateRequest(values());
 f('copy-fallback')?.remove();
 try{await navigator.clipboard.writeText(msg);f('copy-status').textContent='Đã sao chép, chưa gửi. Dán vào cuộc chat riêng với Skill Kế Toán.';}
 catch{const p=e('textarea');p.id='dc-copy-fallback';p.setAttribute('aria-label','Yêu cầu soạn hồ sơ để sao chép');p.value=msg;p.readOnly=true;f('copy-status').after(p);p.focus();p.select();f('copy-status').textContent='Thiết bị không cho tự sao chép. Hãy sao chép đoạn đã chọn rồi dán vào chat riêng.';}
};
})();

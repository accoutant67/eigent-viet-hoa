'use strict';
(()=>{
const f=x=>document.getElementById('dc-'+x),e=(tag,t)=>{const el=document.createElement(tag);if(t!=null)el.textContent=t;return el;};
const ids=['kind','dossier','company','recipient','representative','body','signRole','number','place','date'];
let latest=null;
const reset=()=>{latest=null;f('word').disabled=true;f('help').hidden=true;f('result').replaceChildren();f('status').textContent='Chưa soạn.';};
for(const id of ids)f(id).addEventListener('input',reset);
f('confirmed').addEventListener('change',reset);
function link(title,url){const a=e('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function run(){
 reset();const data={...Object.fromEntries(ids.map(k=>[k,f(k).value])),confirmed:f('confirmed').checked};
 try{
  if(!data.dossier.trim())throw Error('Nhập hồ sơ hoặc trích yếu để chọn mẫu.');
  const r=DocumentDraft.classify(data.kind,data.dossier);
  if(!r.allow){
   f('status').textContent='Chưa xác định đúng mẫu bắt buộc. Không lấy công văn chung thay thế.';
   f('result').append(e('p','Xác minh theo thủ tục, nơi nhận và kỳ/ngày áp dụng. Không cần tải mẫu lên.'),link('Mở nguồn thủ tục chính thức',r.source));
   f('help').hidden=false;return;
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
f('demo').onclick=()=>{
 const a={kind:'explanation',dossier:'Bổ sung chứng từ giả lập',company:'CÔNG TY GIẢ LẬP\nHồ sơ thử nghiệm, không sử dụng',recipient:'Bộ phận tiếp nhận (giả lập)',body:'Đơn vị trình bày nội dung bổ sung chứng từ theo yêu cầu đối chiếu.\nĐề nghị bộ phận tiếp nhận xem xét nội dung đã cung cấp.',representative:'Người đại diện giả lập',signRole:'Đại diện đơn vị',place:'Hà Nội',date:'2026-12-03',number:''};for(const id of ids)f(id).value=a[id];f('confirmed').checked=true;run();
};
f('word').onclick=()=>{
 if(!latest)return;
 const a=e('a'),blob=new Blob([DocumentDraft.make(latest,VatDraft.zip)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 a.href=URL.createObjectURL(blob);a.download='CONG_VAN_DU_THAO.docx';document.body.append(a);a.click();const url=a.href;a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
f('help').onclick=async()=>{
 if(f('help').hidden)return;
 // Only the public dossier classification goes in the prompt, not taxpayer or content.
 const msg='Tìm mẫu chính thức hiện hành cho loại hồ sơ '+f('dossier').value.trim()+'. Hỏi tôi kỳ/ngày áp dụng, cơ quan nhận hoặc biến thể còn thiếu nếu cần. Dẫn nguồn chính thức và điền trên bản nháp từ dữ liệu tôi gửi riêng. Không ký, gửi hoặc nộp hồ sơ.';
 try{await navigator.clipboard.writeText(msg);f('status').textContent='Đã sao chép yêu cầu. Dán vào chat riêng để tra đúng mẫu.';}
 catch{const p=e('textarea');p.value=msg;p.readOnly=true;f('result').append(p);p.select();f('status').textContent='Sao chép nội dung đã chọn.';}
};
})();

'use strict';
(()=>{
const f=x=>document.getElementById('dc-'+x),e=(tag,t)=>{const el=document.createElement(tag);if(t!=null)el.textContent=t;return el;};
const ids=['kind','format','dossier','company','recipient','representative','body','signRole','number','place','date','period'];
let latest=null;
const reset=()=>{latest=null;f('export').disabled=true;f('export').textContent=f('format').value==='pdf'?'In / lưu PDF':f('format').value==='docx'?'Tải Word dự thảo':'Chưa có mẫu để xuất';f('print').replaceChildren();f('copy-status').textContent='';f('copy-fallback')?.remove();f('result').replaceChildren();f('status').textContent='Chưa soạn.';};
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
  if(!DocumentDraft.output(data.kind,data.dossier,data.format).direct){
   f('status').textContent='Định dạng đã chọn cần đối chiếu hồ sơ và mẫu áp dụng.';
   showLookup({...data,kind:'prescribed'});return;
  }
  latest=DocumentDraft.prepare(data);
  f('status').textContent=latest.method.label+' · Dự thảo chưa ký.';
  const view=e('div');view.className='notice';view.append(e('p',latest.company),e('p','V/v: '+latest.dossier),e('p','Kính gửi: '+latest.to));
  for(const s of latest.body.split(/\r?\n/))view.append(e('p',s));
  view.append(e('p','Người đại diện: '+latest.representative));
  f('result').append(view,e('p',DocumentDraft.sourceNote),link('Xem mẫu trình bày 1.5 trên Cổng Chính phủ',latest.method.source));
  f('export').disabled=false;
 }catch(err){f('status').textContent=err.message;}
}
f('run').onclick=run;
f('lookup').onclick=()=>{reset(); f('status').textContent='Nguồn tra cứu theo loại hồ sơ'; showLookup(values());};
f('demo').onclick=()=>{
 const a={format:f('format').value==='pdf'?'pdf':'docx',kind:'explanation',dossier:'Bổ sung chứng từ giả lập',company:'CÔNG TY GIẢ LẬP\nHồ sơ thử nghiệm, không sử dụng',recipient:'Bộ phận tiếp nhận (giả lập)',body:'Đơn vị trình bày nội dung bổ sung chứng từ theo yêu cầu đối chiếu.\nĐề nghị bộ phận tiếp nhận xem xét nội dung đã cung cấp.',representative:'Người đại diện giả lập',signRole:'Đại diện đơn vị',place:'Hà Nội',date:'2026-12-03',number:''};for(const id of ids)f(id).value=a[id]??'';f('confirmed').checked=true;run();
};
f('export').onclick=()=>{
 if(!latest)return;
 if(f('format').value==='pdf'){
  const x=latest, head=e('div'),left=e('div'),right=e('div'),sign=e('div');
  head.className='doc-print-head';sign.className='doc-print-sign';
  left.append(e('strong',x.company.split(/\r?\n/)[0]),...x.company.split(/\r?\n/).slice(1).map(line=>e('p',line)),e('p','Số: '+x.number),e('p','V/v: '+x.dossier));
  right.append(e('strong','CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'),e('p','Độc lập - Tự do - Hạnh phúc'),e('p','________________'),e('p',x.place+', '+x.date));
  head.append(left,right);
  const mid=e('div');mid.className='doc-print-mid';mid.append(e('strong','DỰ THẢO · CHƯA KÝ'),e('p','Kính gửi: '+x.to));
  for(const line of x.body.split(/\r?\n/)) {const p=e('p',line||' ');p.className='doc-print-body';mid.append(p);}
  const recipients=e('div');recipients.append(e('strong','Nơi nhận:'),e('p','- Như trên;'),e('p','- Lưu: [Cần xác định].'));
  const signer=e('div');signer.append(e('strong',x.signRole),e('p',' '),e('p',' '),e('strong',x.representative));
  sign.append(recipients,signer);f('print').replaceChildren(head,mid,sign);
  f('copy-status').textContent='Trong hộp in, chọn Lưu thành PDF nếu thiết bị hỗ trợ.';
  window.print();return;
 }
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

'use strict';
(()=>{
const f=x=>document.getElementById('dc-'+x),e=(tag,t)=>{const el=document.createElement(tag);if(t!=null)el.textContent=t;return el;};
const ids=['dossier','format','company','taxId','address','recipient','representative','place','date','body','notice','enclosures','signRole'];
const values=()=>Object.fromEntries(ids.map(k=>[k,f(k).value]));
let latest=null, gen=0;
const clear=()=>{latest=null;f('export').hidden=true;f('result').replaceChildren();f('print').replaceChildren();f('status').textContent='';};
const busy=on=>{f('spinner').hidden=!on;f('run').disabled=on;f('run-label').textContent=on?'Đang kiểm tra nguồn và tạo…':'Tạo văn bản';f('result').setAttribute('aria-busy',String(on));};
for(const id of ids) f(id).addEventListener('input',()=>{gen++;clear();busy(false);});
function view(result){
 const section=e('div');section.className='notice';
 section.append(e('h2','Bản dự thảo chưa ký'),e('p',result.company),e('p','Mã số thuế: '+result.taxId),e('p','Địa chỉ: '+result.address),e('p',result.place+', '+result.date),e('p','V/v: '+result.dossier),e('p','Kính gửi: '+result.to));
 for(const s of result.body.split(/\r?\n/))section.append(e('p',s));
 section.append(e('p','Người đại diện: '+result.representative));
 const a=e('a','Xem nguồn tham khảo: Mẫu 1.5');a.href=result.method.source;a.target='_blank';a.rel='noopener noreferrer';
 const note=e('details');note.append(e('summary','Nguồn và phạm vi'),e('p',DocumentDraft.sourceNote),a);
 f('result').append(section,note);
}
f('form').addEventListener('submit',async event=>{
 event.preventDefault();if(f('run').disabled)return;
 const my=++gen;clear();const data=values();let draft;
 try{draft=DocumentDraft.makeRequest(data);}catch(err){
  f('status').textContent=err.message;
  if(DocumentDraft.needsInvoiceCheck(data.dossier+' '+data.body+' '+data.notice)){
   const a=e('a','Xem biểu mẫu hóa đơn trong Thông tư 91/2026/TT-BTC (từ 01/07/2026)');a.href=DocumentDraft.invoiceRules;a.target='_blank';a.rel='noopener noreferrer';f('result').append(a);
  }
  return;
 }
 busy(true);f('status').textContent='Đang đối chiếu bản mẫu tham khảo từ Cổng Chính phủ.';
 try{
  await DocumentDraft.verifySource();if(my!==gen)return;
  latest=draft;view(draft);
  f('status').textContent='Đã đối chiếu thể thức tham khảo và soạn bản dự thảo.';
  f('export').textContent=data.format==='pdf'?'In / lưu PDF':'Tải Word';f('export').hidden=false;
 }catch(err){if(my===gen)f('status').textContent='Không đối chiếu được bản mẫu chính thức. Thử lại sau. Web chưa tạo tệp.';}
 finally{if(my===gen)busy(false);}
});
f('export').onclick=()=>{
 if(!latest)return;
 if(f('format').value==='pdf'){
  const x=latest, head=e('div'),left=e('div'),right=e('div'),sign=e('div');
  head.className='doc-print-head';sign.className='doc-print-sign';
  left.append(e('strong',x.company.split(/\r?\n/)[0]),...x.company.split(/\r?\n/).slice(1).map(line=>e('p',line)),e('p','Mã số thuế: '+x.taxId),e('p','Địa chỉ: '+x.address),e('p','Số: '+x.number),e('p','V/v: '+x.dossier));
  right.append(e('strong','CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM'),e('p','Độc lập - Tự do - Hạnh phúc'),e('p','________________'),e('p',x.place+', '+x.date));
  head.append(left,right);
  const mid=e('div');mid.className='doc-print-mid';mid.append(e('strong','DỰ THẢO · CHƯA KÝ'),e('p','Kính gửi: '+x.to));
  for(const line of x.body.split(/\r?\n/)) {const p=e('p',line||' ');p.className='doc-print-body';mid.append(p);}
  const recipients=e('div');recipients.append(e('strong','Nơi nhận:'),e('p','- Như trên;'),e('p','- Lưu: [Cần xác định].'));
  const signer=e('div');signer.append(e('strong',x.signRole),e('p',' '),e('p',' '),e('strong',x.representative));
  sign.append(recipients,signer);f('print').replaceChildren(head,mid,sign);
  f('status').textContent='Trong hộp in, chọn Lưu thành PDF nếu thiết bị hỗ trợ.';
  window.print();return;
 }
 const a=e('a'),blob=new Blob([DocumentDraft.make(latest,VatDraft.zip)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 a.href=URL.createObjectURL(blob);a.download='CONG_VAN_DU_THAO.docx';document.body.append(a);a.click();const url=a.href;a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
})();

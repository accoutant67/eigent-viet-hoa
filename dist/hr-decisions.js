'use strict';
const HrDecisions=(()=>{
 const labor='https://vanban.chinhphu.vn/?docid=198540&lang=vi&pageid=27160';
 const enterprise='https://vanban.chinhphu.vn/?docid=200447&lang=vi&pageid=27160';
 const s=x=>String(x??'').trim();
 const fold=x=>s(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
 function identify(dossier){
  const x=fold(dossier);
  const salary=/\b(?:tang luong|nang luong|dieu chinh tang luong)\b/.test(x);
  const appointment=/\bbo nhiem\b/.test(x)&&!/\b(?:tai bo nhiem|mien nhiem|thoi bo nhiem|huy bo nhiem)\b/.test(x);
  const decision=/\bquyet dinh\b/.test(x);
  if(!decision)return null;
  return salary&&appointment?'hr-ambiguous':salary?'salary-decision':appointment?'appointment-decision':null;
 }
 // Only this title names the corporate form and officer needed to pin Article 55.
 function appointmentTnhhTitle(dossier){
  return /^(?:(?:hay )?(?:soan|tao|lap|viet)(?: (?:giup|cho)(?: toi| minh)?)? )?quyet dinh (?:ve viec )?bo nhiem giam doc cong ty (?:tnhh|trach nhiem huu han) (?:hai|2) thanh vien(?: tro len)?[.!?]?$/.test(fold(dossier).replace(/\s+/g,' '));
 }
 function readDate(x,label){
  const v=s(x);
  if(!/^(19\d{2}|20\d{2})-\d{2}-\d{2}$/.test(v))throw Error('Nhập '+label+' hợp lệ.');
  const d=new Date(v+'T00:00:00Z');
  if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==v)throw Error('Kiểm tra '+label+': ngày không tồn tại.');
  return v;
 }
 function longDate(v){return 'ngày '+v.slice(8)+' tháng '+v.slice(5,7)+' năm '+v.slice(0,4);}
 function field(x,label,max=180,multi=false){
  const v=s(x);
  if(!v)throw Error('Thiếu '+label+'.');
  if(v.length>max||(!multi&&/[\r\n]/.test(v))||/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(v)) throw Error('Kiểm tra '+label+': nội dung không hợp lệ hoặc quá dài.');
  return v;
 }
 function money(x,label){
  const v=s(x);
  if(!/^\d{1,14}$/.test(v)||BigInt(v)<=0n)throw Error(label+' phải là số nguyên VND dương; không nhập dấu phân cách.');
  return BigInt(v);
 }
 function assess(x){
  const key=identify(x?.dossier);
  if(!key)return null;
  const blocked=issue=>({kind:'blocked',key,issue});
  if(key==='hr-ambiguous')return blocked('Tạo riêng quyết định tăng lương và quyết định bổ nhiệm; không gộp hai thẩm quyền trong một bản tự động.');
  const h=x.hr??{}, salary=key==='salary-decision';
  if(h.authorityConfirmed!==true)return blocked('Xác nhận đã đối chiếu thẩm quyền và căn cứ nội bộ của người ký trước khi soạn.');
  if(x.format!=='docx')return blocked('Quyết định nội bộ hiện xuất bản dự thảo Word (.docx).');
  if(s(x.notice))return blocked('Yêu cầu có mã mẫu hoặc thông báo riêng. Không dùng quyết định nội bộ thay hồ sơ theo mẫu.');
  try{
   const company=field(x.company,'tên doanh nghiệp'), signer=field(x.representative,'họ tên người ký'), role=field(x.signRole,'chức danh người ký',120);
   const place=field(x.place,'địa danh',80), issued=readDate(x.date,'ngày lập'), effective=readDate(h.effective,'ngày hiệu lực');
   if(effective<issued)throw Error('Ngày hiệu lực trước ngày lập cần rà soát riêng; web không tự lập quyết định hồi tố.');
   const employee=field(h.employee,'họ tên người lao động'),basis=field(h.basis,'căn cứ nội bộ đã xác minh',700,true).split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
   const reason=s(h.reason);if(reason)field(reason,'nội dung bổ sung',800,true);
   const number=s(h.number||x.number);if(number)field(number,'số quyết định',80);
   const taxId=s(x.taxId);if(taxId&&!/^\d{10}(?:-\d{3})?$/.test(taxId))throw Error('Kiểm tra mã số thuế (nếu nhập).');
   const dateText=place+', '+longDate(issued), effectiveText='Từ '+longDate(effective)+'.', displayInt=a=>a.toLocaleString('vi-VN');
   const title=salary?'QUYẾT ĐỊNH TĂNG LƯƠNG':'QUYẾT ĐỊNH BỔ NHIỆM',lines=[];
   let oldSalary=null,newSalary=null;
   if(salary){
    const position=field(h.position,'chức danh hiện tại');
    oldSalary=money(h.oldSalary,'Lương cũ');newSalary=money(h.newSalary,'Lương mới');
    if(newSalary<=oldSalary)throw Error('Mức lương mới phải cao hơn mức cũ cho quyết định tăng lương.');
    if(h.payBasis!=='gross'&&h.payBasis!=='base')throw Error('Chọn rõ loại lương: trước khấu trừ hoặc theo công việc/chức danh.');
    const basisName=h.payBasis==='gross'?'Tiền lương trước các khoản khấu trừ':'Mức lương theo công việc/chức danh';
    lines.push('Điều 1. Điều chỉnh mức lương của '+employee+', chức danh: '+position+'.',basisName+' trước điều chỉnh: '+displayInt(oldSalary)+' đồng/tháng.',basisName+' sau điều chỉnh: '+displayInt(newSalary)+' đồng/tháng.');
    if(reason)lines.push('Nội dung bổ sung đã được xác nhận: '+reason);
    lines.push('Điều 2. '+effectiveText+' Đối chiếu thỏa thuận sửa đổi hợp đồng lao động và hồ sơ BHXH nếu có thay đổi thuộc diện phải điều chỉnh.');
    lines.push('Điều 3. Người lao động và các bộ phận có liên quan phối hợp thực hiện quyết định này.');
   }else{
    const position=field(h.newPosition,'chức danh bổ nhiệm');
    if(appointmentTnhhTitle(x.dossier)&&fold(position)!=='giam doc')throw Error('Chức danh không khớp tên quyết định bổ nhiệm Giám đốc. Nhập “Giám đốc” hoặc sửa tên văn bản.');
    if(s(h.position)&&fold(h.position)===fold(position))throw Error('Chức danh bổ nhiệm trùng chức danh cũ; trường hợp bổ nhiệm lại cần xử lý riêng.');
    if(h.term!=='fixed'&&h.term!=='indefinite')throw Error('Chọn rõ thời hạn bổ nhiệm hoặc xác nhận không ấn định ngày kết thúc.');
    if(h.term==='indefinite'&&s(h.termEnd))throw Error('Có ngày kết thúc nhưng thời hạn đang chọn là không ấn định ngày kết thúc.');
    let term='Không ấn định ngày kết thúc trong quyết định này.';
    if(h.term==='fixed'){const end=readDate(h.termEnd,'ngày kết thúc nhiệm kỳ');if(end<=effective)throw Error('Ngày kết thúc nhiệm kỳ phải sau ngày có hiệu lực.');term='Đến hết '+longDate(end)+'.';}
    lines.push('Điều 1. Bổ nhiệm '+employee+' giữ chức danh '+position+'.','Điều 2. '+effectiveText+' '+term);
    if(reason)lines.push('Nội dung bổ sung đã được xác nhận: '+reason);
    lines.push('Điều 3. Người được bổ nhiệm và các bộ phận có liên quan phối hợp thực hiện quyết định này.');
   }
   return {kind:'hr-draft',key,title,source:salary?labor:enterprise,company,taxId,address:s(x.address),signer,role,place,date:issued,dateText,effective,employee,basis,lines,number:number||'[Bổ sung số, ký hiệu]',oldSalary:oldSalary?.toString()??null,newSalary:newSalary?.toString()??null};
  }catch(e){return blocked(e.message);}
 }
 return {identify,appointmentTnhhTitle,assess};
})();
if(typeof module!=='undefined')module.exports=HrDecisions;

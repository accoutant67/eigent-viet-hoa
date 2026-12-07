'use strict';
// Synthetic TT80 Q1/2025 read-only comparison, not an HTKK exporter.
const VatQ12025=(()=>{
 const fields=[['22','[22] Còn khấu trừ kỳ trước'],['23','[23] Giá trị mua vào'],['24','[24] Thuế mua vào'],['25','[25] Thuế đủ điều kiện khấu trừ'],['26','[26] Doanh thu không chịu thuế'],['29','[29] Doanh thu 0%'],['30','[30] Doanh thu 5%'],['31','[31] Thuế 5% thực tế'],['base8','Doanh thu 8%'],['vat8','Thuế 8% thực tế'],['base10','Doanh thu 10%'],['vat10','Thuế 10% thực tế'],['32a','[32a] Doanh thu theo chỉ tiêu 32a'],['annexBase','Mục II Phụ lục IV [07]: doanh thu giảm, tổng cột (3)'],['annexCut','Mục II Phụ lục IV [08]: tiền thuế được giảm, tổng cột (6)']];
 function check(raw,scope){
  const errors=[], s={};
  for(const [k,label] of fields){
   const v=String(raw?.[k]??'').trim();
   if(!/^\d{1,15}$/.test(v))errors.push(label+': điền số nguyên VND; ô trống không phải số 0.');
   else s[k]=BigInt(v);
  }
  if(scope!==true)errors.push('Xác nhận đây là số giả, lần đầu quý I/2025, cùng phạm vi, không điều chỉnh/hoàn/nhập khẩu.');
  if(errors.length)return {ok:false,errors};
  if(s.base8===0n)errors.push('Bản thử này dành cho bộ giả có nhóm giảm thuế 8%.');
  if(s.annexBase!==s.base8)errors.push('Doanh thu 8% lệch tổng cột (3) Mục II Phụ lục IV.');
  if(s.annexCut*100n!==s.base8*2n)errors.push('Tiền được giảm lệch [08] (tổng cột 6) trong phạm vi số thử không làm tròn.');
  if(s.vat8*100n!==s.base8*8n||s.vat10*10n!==s.base10||s['31']*20n!==s['30'])errors.push('Thuế thực tế không khớp ca giả số nguyên, không làm tròn của nhóm 5/8/10%; chưa xử lý trường hợp khác.');
  if(s['25']>s['24'])errors.push('[25] vượt [24].');
  const summary=Object.fromEntries(Object.keys(s).filter(k=>/^\d/.test(k)).map(k=>[k,s[k]]));
  summary['32']=s.base8+s.base10;summary['33']=s.vat8+s.vat10;
  summary['27']=s['29']+s['30']+summary['32']+s['32a'];summary['28']=s['31']+summary['33'];
  summary['34']=s['26']+summary['27'];summary['35']=summary['28'];summary['36']=summary['35']-s['25'];
  const due=summary['36']-s['22'];
  summary['40a']=summary['40']=due>0n?due:0n;summary['41']=summary['43']=due<0n?-due:0n;
  if(Object.values(summary).some(n=>n>999999999999999n))errors.push('Chỉ tiêu tổng vượt 15 chữ số.');
  return errors.length?{ok:false,errors}:{ok:true,errors,summary,canExport:false};
 }
 return {check,fields};
})();
if(typeof module!=='undefined')module.exports=VatQ12025;
if(typeof document!=='undefined')(()=>{
 const form=document.getElementById('vat-q1-form');if(!form)return;
 const fields=form.querySelector('fieldset'), output=document.getElementById('vat-q1-result'), status=document.getElementById('vat-q1-status');
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e;};
 for(const [k,label] of VatQ12025.fields){
  const l=make('label',label), v=document.createElement('input');
  v.name=k;v.inputMode='numeric';v.autocomplete='off';v.maxLength=15;l.append(v);fields.append(l);
 }
 form.addEventListener('input',()=>{output.replaceChildren();status.textContent='Số đã đổi. Đối chiếu lại.';});
 form.addEventListener('submit',e=>{
  e.preventDefault();output.replaceChildren();
  const x=VatQ12025.check(Object.fromEntries(new FormData(form)),form.elements.scope.checked);
  if(!x.ok){status.textContent=x.errors[0];return;}
  status.textContent='Đã khớp ca tổng hợp giả. Chỉ xem; chưa xác minh tờ khai và phụ lục chạy cùng nhau trong HTKK.';
  output.append(...['22','23','24','25','26','27','28','29','30','31','32','33','32a','34','35','36','40','43'].flatMap(k=>[
   make('dt','['+k+']'),make('dd',new Intl.NumberFormat('vi-VN').format(x.summary[k])+' ₫')]));
 });
})();

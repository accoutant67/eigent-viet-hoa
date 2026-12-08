'use strict';
const GuidedTT80=(()=>{
 const buy=[
  ['22','Thuế GTGT còn được khấu trừ từ kỳ trước [22]'],
  ['23','Tổng giá trị mua vào chưa thuế [23]'],['24','Tổng thuế GTGT mua vào [24]'],
  ['23a','Trong tổng mua vào: giá trị nhập khẩu [23a]'],['24a','Trong tổng thuế mua vào: thuế nhập khẩu [24a]'],
  ['25','Thuế mua vào đủ điều kiện khấu trừ [25]']
 ];
 const sell=[
  ['26','Doanh thu không chịu thuế [26]'],['29','Doanh thu chịu thuế suất 0% [29]'],
  ['30','Doanh thu chịu thuế suất 5% [30]'],['31','Tiền thuế thực tế nhóm 5% [31]'],
  ['base8','Doanh thu đủ điều kiện giảm còn 8%'],['tax8','Tiền thuế thực tế nhóm 8%'],
  ['base10','Doanh thu chịu thuế suất 10%'],['tax10','Tiền thuế thực tế nhóm 10%'],
  ['32a','Doanh thu bán ra không tính thuế [32a]']
 ];
 const annex=[['annexBase','Mục II [07] (tổng cột 3): doanh thu bán ra được giảm thuế'],['annexCut','Mục II [08] (tổng cột 6): tiền thuế GTGT được giảm']];
 const annexPurchase=[
  ['purchaseBase','Nguồn mua vào đã rà: giá trị chưa thuế của hàng được giảm'],
  ['purchaseTax','Nguồn mua vào đã rà: tiền thuế của hàng được giảm'],
  ['annexPurchaseBase','Mục I [05]: tổng giá trị mua vào chưa thuế'],
  ['annexPurchaseTax','Mục I [06]: tổng tiền thuế GTGT mua vào']
 ];
 const rows=[
  ['Thuế được khấu trừ từ kỳ trước',null,'22'],
  ['I. Giá trị và thuế của hàng hóa, dịch vụ mua vào','23','24'],
  ['Trong đó: hàng hóa, dịch vụ nhập khẩu','23a','24a'],
  ['Thuế mua vào đủ điều kiện khấu trừ',null,'25'],
  ['II. Hàng bán ra không chịu thuế','26',null],['Hàng bán ra chịu thuế','27','28'],
  ['Hàng bán ra chịu thuế suất 0%','29',null],
  ['Hàng bán ra chịu thuế suất 5%','30','31'],
  ['Dòng thuế suất 10% trên mẫu, gồm phần giảm còn 8% nếu có','32','33'],
  ['Hàng bán ra không tính thuế','32a',null],
  ['Tổng doanh thu và thuế bán ra','34','35'],['III. Thuế phát sinh trong kỳ',null,'36'],
  ['VI. Thuế phải nộp của hoạt động sản xuất kinh doanh',null,'40a'],
  ['Thuế GTGT còn phải nộp',null,'40'],['Thuế chưa khấu trừ hết kỳ này',null,'41'],['Thuế chuyển khấu trừ kỳ sau',null,'43']
 ];
 const limit=999999999999999n,own=(o,k)=>Object.hasOwn(o,k);
 const isAmount=v=>/^\d{1,15}$/.test(String(v??'').trim());
 const reduced=raw=>['base8','tax8'].some(k=>isAmount(raw[k])&&BigInt(raw[k])>0n);
 function noActivity(raw){
  const conflict=[...buy.slice(1),...sell,...annex,...(raw.annexPurchase===true?annexPurchase:[])].find(([k])=>{
   const value=String(raw[k]??'').trim();
   return value&&!/^0{1,15}$/.test(value);
  });
  if(conflict)return {message:'Không thể đánh dấu [21] vì vẫn có số phát sinh hoặc ô không hợp lệ: '+conflict[1]+'.'};
  if(raw.reduced===true||raw.annexPurchase===true)return {message:'Không thể đánh dấu [21] đồng thời xác nhận phát sinh nhóm 8%.'};
  if(!isAmount(raw['22']))return {message:'Điền [22] từ [43] kỳ trước đã đối chiếu. Nếu chắc chắn không có số chuyển kỳ thì gõ 0.'};
  const carry=Number(raw['22']),summary={'22':carry};
  // Do not mark or export [21] based on blank input. Scope and lack of
  // activity are independent explicit confirmations.
  if(raw.scope!==true)return {summary,message:'Xác nhận phạm vi kỳ khai để đối chiếu chỉ tiêu [21] và số chuyển kỳ.'};
  for(const k of ['23','24','23a','24a','25','26','27','28','29','30','31','32','33','32a','34','35','36','40a','40'])summary[k]=0;
  summary['41']=summary['43']=carry;
  return {version:'TT80',period:raw.period,complete:true,previewOnly:false,noActivity:true,summary,
   message:'Đối chiếu [21]: Không phát sinh mua, bán. [43] bằng số kỳ trước chuyển sang [22]. Chỉ xuất bảng chỉ tiêu nội bộ.'};
 }
 function review(raw){
  const previewOnly=reduced(raw), missing=[], s=Object.create(null);
  if(!['2025-03','2025-Q1'].includes(raw.period))return {message:'Chọn kỳ tháng 03/2025 hoặc quý I/2025.'};
  if(raw.noActivity===true)return noActivity(raw);
  const checkPurchase=raw.annexPurchase===true;
  if(checkPurchase&&!previewOnly)return {message:'Bước soát Mục I này chỉ hỗ trợ hồ sơ đã có bán ra thuộc nhóm giảm 8%; trường hợp khác cần kiểm riêng.'};
  for(const [k,label] of [...buy,...sell,...(previewOnly?annex:[]),...(checkPurchase?annexPurchase:[])]){
   if(!isAmount(raw[k])){
    if(String(raw[k]??'').trim())return {message:label+': nhập một số nguyên VND không âm, tối đa 15 chữ số; không lấy phần đầu của dữ liệu dán.'};
    missing.push(label);
   }
   else s[k]=BigInt(raw[k]);
  }
  if(missing.length)return {message:'Chưa đủ dữ liệu yêu cầu: '+missing[0]+'. Ô trống không phải số 0.'};
  if(s['23a']>s['23']||s['24a']>s['24'])return {message:'Phần nhập khẩu [23a]/[24a] phải nằm trong tổng mua vào [23]/[24].'};
  if(s['25']>s['24'])return {message:'Thuế đủ khấu trừ [25] vượt tổng thuế mua vào [24].'};
  if(s['23']===0n&&s['24']!==0n)return {message:'Có thuế mua vào nhưng chưa có giá trị mua vào.'};
  if(s['23a']===0n&&s['24a']!==0n)return {message:'Có thuế nhập khẩu nhưng chưa có giá trị nhập khẩu.'};
  for(const [base,tax,label] of [['30','31','5%'],['base8','tax8','8%'],['base10','tax10','10%']]){
   if((s[base]===0n)!==(s[tax]===0n))return {message:'Rà lại doanh thu và tiền thuế nhóm '+label+'.'};
  }
  for(const [base,tax,rate] of [['30','31',5n],['base10','tax10',10n]]){
   const skew=s[tax]*100n-s[base]*rate;
   if(skew>100n||skew< -100n)
    return {message:'Tiền thuế nhóm '+rate+'% lệch quá 1 đồng so với kiểm tra nhanh theo thuế suất. Đối chiếu từng hóa đơn nếu có làm tròn; không tự sửa số.'};
  }
  if(previewOnly){
   if(raw.reduced!==true)return {message:'Xác nhận căn cứ nhóm 8% và Phụ lục IV của đúng kỳ.'};
   if(s.annexBase!==s.base8||s.annexCut*100n!==s.base8*2n||s.tax8*100n!==s.base8*8n)
    return {message:'Nhóm 8% không khớp Phụ lục IV: đối chiếu doanh thu [07] và tiền thuế được giảm [08]. Cột (4) là thuế suất trước giảm, không phải tiền. Trường hợp làm tròn theo từng dòng chưa được kiểm.'};
  }
  let purchaseAnnex;
  if(previewOnly)purchaseAnnex={status:'not_checked'};
  if(checkPurchase){
   if(s.annexPurchaseTax>0n&&s.annexPurchaseTax>=s.annexPurchaseBase)
    return {message:'Mục I: [06] tiền thuế phải nhỏ hơn [05] giá trị chưa thuế khi có tiền thuế.'};
   if(s.annexPurchaseBase!==s.purchaseBase)
    return {message:'Mục I [05] khác giá trị chưa thuế nhóm mua vào đã rà. Không lấy toàn bộ mua vào [23].'};
   if(s.annexPurchaseTax!==s.purchaseTax)
    return {message:'Mục I [06] khác tiền thuế nhóm mua vào đã rà. Tổng [24] vẫn có thể đúng khi hai nhóm lệch bù nhau.'};
   if(s.purchaseBase>s['23']||s.purchaseTax>s['24'])
    return {message:'Mục I [05]/[06] không được vượt tổng mua vào [23]/[24]. Chưa xác nhận điều kiện khấu trừ [25].'};
   purchaseAnnex={status:'matched','05':Number(s.annexPurchaseBase),'06':Number(s.annexPurchaseTax)};
  }
  const summary=Object.fromEntries(Object.entries(s).filter(([k])=>/^\d/.test(k)));
  summary['32']=s.base8+s.base10;summary['33']=s.tax8+s.tax10;
  summary['27']=summary['29']+summary['30']+summary['32']+summary['32a'];
  summary['28']=summary['31']+summary['33'];summary['34']=summary['26']+summary['27'];summary['35']=summary['28'];
  summary['36']=summary['35']-summary['25'];
  if(!(summary['23']||summary['34']))return {message:'Không phát sinh mua/bán: cần xử lý riêng chỉ tiêu [21].'};
  if(raw.scope===true){
   const net=summary['36']-summary['22'];
   summary['40a']=summary['40']=net>0n?net:0n;summary['41']=summary['43']=net<0n?-net:0n;
  }
  const oversized=Object.entries(summary).find(([,v])=>v>limit||v< -limit);
  if(oversized)return {message:'Chỉ tiêu ['+oversized[0]+'] vượt giới hạn 15 chữ số của Excel. Không xuất tệp và không tự làm tròn.'};
  return {version:'TT80',period:raw.period,complete:raw.scope===true,previewOnly,errors:[],...(purchaseAnnex?{purchaseAnnex}:{}),
   summary:Object.fromEntries(Object.entries(summary).map(([k,v])=>[k,Number(v)])),
   message:raw.scope!==true?'Đã ráp số vào khung. Xác nhận phạm vi để xem [40]/[43].'
    :previewOnly?'Đã ráp nhóm 8% vào đúng chỉ tiêu. '+(checkPurchase?'Mục I [05]/[06] khớp số mua vào đã rà. ':'Chưa đối chiếu Mục I [05]/[06]. ')+'Chỉ xem; chưa xuất tờ khai và phụ lục.'
    :'Đã ráp số vào khung TT80. Kiểm lại rồi tải Excel.'};
 }
 function direct(raw){
  if(!['2025-03','2025-Q1'].includes(raw.period))return {};
  const values=Object.fromEntries([...buy,...sell].filter(([k])=>/^\d/.test(k)&&isAmount(raw[k])).map(([k])=>[k,Number(raw[k])]));
  return values;
 }
 return {buy,sell,annex,annexPurchase,rows,reduced,review,direct,own};
})();
if(typeof module!=='undefined')module.exports=GuidedTT80;
if(typeof document!=='undefined')(()=>{
 const get=k=>document.getElementById('guided-'+k);
 const form=get('form'), output=get('result'), status=get('status'), file=get('template'), exp=get('export'), reviewExport=get('export-review'), expStatus=get('export-status');
 const make=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
 for(const [section,fields] of [['buy',GuidedTT80.buy],['sell',GuidedTT80.sell],['annex-fields',GuidedTT80.annex],['annex-purchase-fields',GuidedTT80.annexPurchase]]){
  for(const [key,label] of fields){
   const l=make('label',label),i=make('input');
   i.name=key;i.inputMode='numeric';i.autocomplete='off';l.append(i);get(section).append(l);
  }
 }
 const frameQuery=period=>({workflow:'to-khai',authority:'HTKK',form:'01/GTGT',regime:'TT80',nativeVersion:'2.8.3',periodKind:'quarter',period,filing:'initial',format:'xlsx'});
 const automatic=period=>Boolean(VerifiedAccountingFrames.find(frameQuery(period)));
 const canExport=r=>r.complete&&!r.previewOnly&&!r.noActivity&&(automatic(r.period)||file.files.length===1);
 const nf=new Intl.NumberFormat('vi-VN');
 let latest, generation=0, busy=false, selectedPeriod='';
 function display(){
  generation++;busy=false;expStatus.textContent='';
  const raw=Object.fromEntries(new FormData(form));
  const hasReduced=GuidedTT80.reduced(raw);
  if(!hasReduced){form.elements.reduced.checked=false;form.elements.annexPurchase.checked=false;}
  get('annex-purchase-wrap').hidden=!hasReduced||!form.elements.annexPurchase.checked;
  raw.scope=form.elements.scope.checked;raw.reduced=form.elements.reduced.checked;
  raw.noActivity=form.elements.noActivity.checked;raw.annexPurchase=form.elements.annexPurchase.checked;
  get('annex').hidden=!hasReduced;
  latest=GuidedTT80.review(raw);status.textContent=latest.message;
  const visible=latest.summary??GuidedTT80.direct(raw);
  output.replaceChildren(...GuidedTT80.rows.map(([label,...codes])=>{
   const r=make('tr'), h=make('th',label);h.scope='row';r.append(h);
   for(const code of codes){
    const td=make('td',code?'['+code+'] ':'—');
    if(code){
     const value=make('strong',GuidedTT80.own(visible,code)?nf.format(visible[code]):'—');
     value.id='guided-value-'+code;td.append(value);
    }
    r.append(td);
   }
   return r;
  }));
  reviewExport.disabled=!(latest.complete&&!latest.previewOnly);
  const chosen=raw.period;
  get('template-label').hidden=chosen!=='2025-03';
  get('frame-note').textContent=automatic(chosen)?
   'Quý I/2025: web tự lấy đúng khung 01/GTGT TT80 và điền số. Phần thông tin doanh nghiệp chưa nhập; chưa dùng để nộp hoặc nhập HTKK.':
   chosen==='2025-03'?'Tháng 03/2025 chưa gắn tự động. Có thể chọn tệp TT80 đã kiểm để xuất số đối chiếu.':
   'Chọn kỳ để xem cách xuất. File Excel dùng để đối chiếu, chưa dùng để nộp hoặc nhập HTKK.';
  exp.disabled=!canExport(latest);
 }
 form.addEventListener('input',e=>{
  if(e.target===get('period')){
   const next=get('period').value;
   if(selectedPeriod&&selectedPeriod!==next){
    file.value='';
    for(const i of form.querySelectorAll('input'))i.type==='checkbox'?i.checked=false:i.value='';
   }
   selectedPeriod=next;
  }
  display();
 });
 form.addEventListener('submit',e=>e.preventDefault());
 file.addEventListener('change',display);
 reviewExport.addEventListener('click',()=>{
  if(reviewExport.disabled)return;
  const r=latest;
  try{
   const rows=[['Mã chỉ tiêu','Nội dung','Số tiền (VND)']];
   if(latest.noActivity)rows.push(['[21]','Không phát sinh hoạt động mua, bán trong kỳ (đánh dấu)','']);
   for(const [label,...codes] of GuidedTT80.rows)
    for(const code of codes)if(code&&GuidedTT80.own(r.summary,code))rows.push(['['+code+']',label,r.summary[code]]);
   XlsxWorkflow.save('01-GTGT-TT80-'+r.period+'-CHI-TIEU-NOI-BO.xlsx',
    {'Chi tieu':rows,'Pham vi':[['Phạm vi'],['Bảng đối chiếu nội bộ, không phải tờ khai hoặc khung gốc. Không dùng để nộp hay nhập HTKK.'],['Kỳ đã chọn',r.period]]});
  }catch(e){expStatus.textContent=e.message;}
 });
 exp.addEventListener('click',async()=>{
  if(busy||exp.disabled)return;
  busy=true;exp.disabled=true;const g=generation,result=latest;
  expStatus.textContent='Đang kiểm mẫu trắng và điền các ô đầu vào…';
  try{
   const out=automatic(result.period)?await VatTemplate.fillVerifiedQuarter(await VerifiedAccountingFrames.load(frameQuery(result.period)),result):await VatTemplate.fill(file.files[0],result);
   if(g!==generation)return;
   const u=URL.createObjectURL(new Blob([out.bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
   const a=make('a');a.href=u;a.download='01-GTGT-TT80-'+result.period+'-BAN-DOI-CHIEU.xlsx';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);
   expStatus.textContent=automatic(result.period)?'Đã điền 13 ô và kỳ Quý I/2025 vào đúng tờ khai; giữ công thức. Chưa có thông tin doanh nghiệp, chưa kiểm nhập HTKK.':'Đã điền 13 ô. Thông tin doanh nghiệp và kỳ vẫn trống trong Excel. Chưa kiểm nhập HTKK.';
  }catch(e){if(g===generation)expStatus.textContent=e.message;}
  finally{if(g===generation){busy=false;exp.disabled=!canExport(latest);}}
 });
 display();
})();

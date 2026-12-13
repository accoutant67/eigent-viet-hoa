'use strict';
(()=>{
 const $=x=>document.getElementById(x), result=$('b01-result'), status=$('b01-status'), save=$('b01-save'), run=$('b01-run');
 const fmt=new Intl.NumberFormat('vi-VN'), checkHead=['Kỳ','Phép kiểm','Số đã lưu','Đối chứng','Lệch (VND)','Kết quả','Ô nguồn'];
 let id=0,current;
 function clear(){id++;current=null;save.disabled=true;run.disabled=false;result.replaceChildren();status.textContent='Chưa kiểm.';}
 for(const k of ['b01-file','b01-tax','b01-date'])$(k).addEventListener(k==='b01-file'?'change':'input',clear);
 const p=(text,parent=result)=>{const el=document.createElement('p');el.textContent=text;parent.append(el);};
 const checkRows=r=>r.checks.map(c=>[c.period,c.name,c.observed,c.expected,c.delta,c.ok?'Khớp':'Cần rà',c.source.join(' · ')]);
 run.onclick=async()=>{
  clear();const at=id;run.disabled=true;status.textContent='Đang đọc báo cáo…';
  try{
   const r=await B01aHtkkXlsx.decode($('b01-file').files[0],{expectedTaxId:$('b01-tax').value,
    expectedClosingDate:$('b01-date').value},{...VatInput,numberFormats:XLSX.SSF.get_table(),isDateFormat:XLSX.SSF.is_date});
   if(at!==id)return;
   current=r;save.disabled=false;
   status.textContent=r.differences?'Có '+r.differences+' phép kiểm lệch; đối chiếu ô nguồn.':'Không thấy sai lệch trong '+r.checks.length+' phép kiểm B01a.';
   p(r.taxpayer+' · Ngày chốt '+r.closingDate+' · '+r.source+' / sheet '+r.sheet);
   for(const [k,e] of Object.entries(r.amounts))p('['+k+'] '+e.label+' · đầu năm '+fmt.format(e.opening)+' ('+e.openingCell+'); cuối năm '+fmt.format(e.closing)+' ('+e.closingCell+').');
   for(const c of r.checks.filter(c=>!c.ok))p(c.period+' · '+c.name+' · lệch '+fmt.format(c.delta)+' VND · ô '+c.source.join(', '));
   p('Chỉ soát xét B01a. '+r.statementCash+' Chưa kiểm 112, nhật ký hoặc sao kê. Không chạy công thức trong tệp; số đã lưu ở các ô tổng được đối chiếu với các ô thành phần.');
  }catch(e){if(at===id)status.textContent='Chưa kiểm được: '+e.message;}
  finally{if(at===id)run.disabled=false;}
 };
 save.onclick=()=>{
  if(!current)return;
  const r=current;
  try{XlsxWorkflow.save('soat-b01a-'+r.closingDate+'.xlsx',{
   PhamVi:[['Phạm vi','B01a nội bộ, không phải tờ khai'],['Nguồn',r.source],
    ['Sheet',r.sheet],['Đường dẫn worksheet',r.path],['MST',r.taxId],['Ngày chốt',r.closingDate],
    ['Sao kê','Chưa kiểm'],['Chú ý',r.statementCash]],
   SoLieu:[['Chỉ tiêu','Nhãn','Đầu năm','Cuối năm','Mã dòng','Ô đầu năm','Ô cuối năm','Nguồn đầu năm','Nguồn cuối năm'],
    ...Object.entries(r.amounts).map(([k,e])=>[k,e.label,e.opening,e.closing,e.codeCell,e.openingCell,e.closingCell,e.openCached?'Công thức đã lưu':'Số tĩnh',e.closeCached?'Công thức đã lưu':'Số tĩnh'])],
   PhepKiem:[checkHead,...checkRows(r)]
  });}catch(e){status.textContent='Chưa xuất được Excel: '+e.message;}
 };
})();

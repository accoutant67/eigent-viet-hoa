'use strict';
(()=>{
 const $=id=>document.getElementById('cash-'+id);
 const cols=['id','ngay','loai','so_tien','ngay_kich_ban'];
 let file,r,tick=0,exampleStart=false,exampleOpening=false,resultDemo=false;
 function invalidate(){tick++;r=null;resultDemo=false;$('out').replaceChildren();$('save').disabled=true;$('status').textContent='Chưa tính.';}
 const demo=[cols,['A','2026-12-07','THU','500','2026-12-14'],['B','2026-12-13','CHI','1200','']];
 function calculate(input,isDemo=false){
  const rows=input.slice(),header=rows.shift()?.map(x=>x.trim());
  if(!header||header.join(',')!==cols.join(','))throw Error('Dùng đúng tiêu đề Excel như hướng dẫn.');
  const a=rows.map((x,i)=>({x,line:i+2})).filter(o=>o.x.some(x=>x.trim())).map(o=>{
   if(o.x.length!==5)throw Error('Sai số cột ở dòng '+o.line+'.');
   const [id,date,side,amount,scenarioDate]=o.x;return {id,date,side,amount,scenarioDate,line:o.line};
  });
  r=CashForecast.forecast($('start').value,$('opening').value,a);
  if(r.blocked){$('status').textContent='Chưa tính vì có '+r.issues.length+' dòng lỗi.';const ul=document.createElement('ul');for(const e of r.issues.slice(0,20)){const li=document.createElement('li');li.textContent='Dòng '+e.line+': '+e.reason;ul.append(li);}$('out').append(ul);return;}
  resultDemo=isDemo;
  $('status').textContent=(isDemo?'Giả lập · ':'')+'Đã tính 13 tuần. Số dư cuối tuần thấp nhất: '+r.lowestBase+' VND (gốc), '+r.lowestScenario+' VND (kịch bản). '+r.outside.length+' dòng nằm ngoài khung ở ít nhất một phương án.';
  const table=document.createElement('table');table.className='vat-table';for(const [i,row] of summary(r).entries()){
   const tr=table.insertRow();for(const v of row){const td=document.createElement(i?'td':'th');td.textContent=String(v);tr.append(td);}
  }$('out').append(table);$('save').disabled=false;
 }
 function summary(a){return [['Tuần','Từ ngày','Đến ngày','Đầu gốc','Thu gốc','Chi gốc','Cuối gốc','Đầu KB','Thu KB','Chi KB','Cuối KB','Chênh'],...a.weeks.map(w=>[w.week,w.start,w.end,w.base.open,w.base.in,w.base.out,w.base.close,w.alt.open,w.alt.in,w.alt.out,w.alt.close,w.difference])];}
 $('start').oninput=()=>{exampleStart=false;$('confirm').checked=false;invalidate();};
 $('opening').oninput=()=>{exampleOpening=false;$('confirm').checked=false;invalidate();};
 $('confirm').onchange=invalidate;
 $('files').onchange=e=>{
  file=e.target.files[0];
  if(exampleStart)$('start').value='';
  if(exampleOpening)$('opening').value='';
  exampleStart=exampleOpening=false;
  $('confirm').checked=false;invalidate();
 };
 $('run').onclick=async()=>{
  invalidate();const rev=tick;
  if(!$('confirm').checked){
   $('status').textContent='Xác nhận ngày bắt đầu, số dư đầu kỳ và cùng phạm vi trước khi tính.';return;
  }
  try{
   const rows=await XlsxWorkflow.readRows(file);
   if(rev===tick&&$('confirm').checked)calculate(rows);
  }catch(e){if(rev===tick)$('status').textContent=e.message;}
 };
 $('sample').onclick=()=>{
  invalidate();file=null;$('files').value='';$('confirm').checked=false;
  $('start').value='2026-12-07';$('opening').value='1000';
  exampleStart=exampleOpening=true;calculate(demo,true);
 };
 $('sample-file').onclick=()=>XlsxWorkflow.save('Mau-du-bao-dong-tien.xlsx',{DuKien:demo});
 $('save').onclick=()=>{
  if(!r||r.blocked||(!resultDemo&&!$('confirm').checked))return;
  try{
   const detail=[['Dòng Excel','Mã','Ngày gốc','Ngày kịch bản','Loại','Số tiền','Tuần gốc','Tuần kịch bản'],...r.audited.map(x=>[x.line,x.id,x.date,x.scenario||x.date,x.side,x.amount,x.base===null?'Ngoài kỳ':x.base+1,x.alt===null?'Ngoài kỳ':x.alt+1])];
   XlsxWorkflow.save(resultDemo?'Gia-lap-du-bao-dong-tien-13-tuan.xlsx':'Du-bao-dong-tien-13-tuan.xlsx',{
    DuBao13Tuan:summary(r),Nguon:detail,
    'Pham vi':[
     ['Chỉ tiêu','Giá trị','Đơn vị'],
     ['Loại dữ liệu',resultDemo?'Giả lập; không dùng ghi sổ':'Kế hoạch theo nguồn/ngày và số dư do người dùng xác nhận'],
     ['Bắt đầu',r.weeks[0].start],['Kết thúc',r.weeks.at(-1).end],
     ['Số dư đầu kỳ',r.weeks[0].base.open,'VND'],
     ['Cuối tuần thấp nhất gốc',r.lowestBase,'VND'],['Cuối tuần thấp nhất kịch bản',r.lowestScenario,'VND'],
     ['Dòng ngoài khung ở ít nhất một phương án',r.outside.length],
     ['Giới hạn','Chỉ số dư cuối tuần, không phát hiện thiếu tiền trong ngày; không phải dòng tiền đã thực hiện.'],
     ['Độ chính xác','Số vượt 15 chữ số lưu dạng Văn bản để giữ nguyên giá trị.']
    ]
   });
  }catch(e){$('status').textContent=e.message;}
 };
})();

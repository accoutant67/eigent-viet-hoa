'use strict';
(()=>{
 const $=id=>document.getElementById('cash-'+id);
 const cols=['id','ngay','loai','so_tien','ngay_kich_ban'];
 let file,r,tick=0;
 function invalidate(){tick++;r=null;$('out').replaceChildren();$('save').disabled=true;$('status').textContent='Chưa tính.';}
 async function readForecast(file){
  let raw,sheetName;
  const reader={zipReader:VatInput.zipReader,async getSheets(checked){
   raw=await checked.arrayBuffer();
   const models=await VatInput.getSheets(checked);
   sheetName=models[0]?.name;return models;
  }};
  const rows=await XlsxWorkflow.readRows(file,{reader});
  if(cols.some((key,i)=>rows[0]?.[i]?.trim()!==key))return rows; // Ordinary validator gives the header error.
  const book=XLSX.read(raw,{type:'array',raw:true,cellNF:true,cellStyles:true,cellHTML:false,cellText:false,cellFormula:false});
  const sheet=book.Sheets[sheetName];
  if(!sheet||book.SheetNames.length!==1)throw Error('Không đối chiếu được kiểu ô trong tệp dự báo.');
  // Forecast from the visible, confirmed scope only; do not silently
  // include excluded cash movements or omit them from the calculations.
  const concealed=rows.findIndex((row,r)=>sheet['!rows']?.[r]?.hidden===true&&row.some(v=>String(v??'').trim()));
  if(concealed>=0)throw Error('Dòng Excel '+(concealed+1)+' có dữ liệu và đang ẩn. Hiện lại dòng hoặc lưu riêng phạm vi dự báo vào bản sao Excel rồi kiểm lại.');
  for(let r=1;r<rows.length;r++)for(const c of [0,3]){
   const value=rows[r]?.[c]?.trim();if(!value)continue;
   const address=XLSX.utils.encode_cell({r,c}),cell=sheet[address];
   if(c===0&&(cell?.t!=='s'||typeof cell.v!=='string'||cell.v.trim()!==value))
    throw Error('Ô '+address+' (id) cần lưu mã dưới dạng Văn bản. Nhập lại từ mã gốc, gồm số 0 đầu; chỉ đổi định dạng không khôi phục mã.');
   if(c===3&&(cell?.t==='d'||(typeof cell?.z==='string'&&XLSX.SSF.is_date(cell.z))))
    throw Error('Ô '+address+' (so_tien) đang có định dạng ngày/giờ. Đối chiếu số tiền gốc và nhập lại, không dùng số sê-ri.');
   if(c===3){
   const numberFormat=(cell?.t==='n'&&typeof cell.z==='string')?cell.z.normalize('NFKC'):'';
  // Remove locale-only tags and explicit VND tags; preserve foreign unit tags for review.
  const units=numberFormat.replace(/\[\$(?:VND|₫|Đ|đ)?(?:-[a-z0-9-]+)?\]/giu, '');
  if(/%|‰|‱/.test(units)||[...units.matchAll(/\p{Sc}/gu)].some(m=>m[0]!=='₫')||
     /(?:^|[^a-z])(?:USD|EUR|GBP|JPY|CNY|RMB|KRW|SGD|THB|AUD|CAD|CHF|HKD|TWD|MYR|IDR|PHP|INR)(?=$|[^a-z])/i.test(units))
   throw Error('Ô '+address+' (so_tien) có định dạng phần trăm hoặc ngoại tệ. Đối chiếu VND từ nguồn; không tự đổi đơn vị hoặc tỷ giá.');
   }
  }
  return rows;
 }
 function calculate(input){
  const rows=input.slice(),header=rows.shift()?.map(x=>x.trim());
  if(!header||header.join(',')!==cols.join(','))throw Error('Dùng đúng tiêu đề Excel như hướng dẫn.');
  const a=rows.map((x,i)=>({x,line:i+2})).filter(o=>o.x.some(x=>x.trim())).map(o=>{
   if(o.x.length!==5)throw Error('Sai số cột ở dòng '+o.line+'.');
   const [id,date,side,amount,scenarioDate]=o.x;return {id,date,side,amount,scenarioDate,line:o.line};
  });
  r=CashForecast.forecast($('start').value,$('opening').value,a);
  if(r.blocked){$('status').textContent='Chưa tính vì có '+r.issues.length+' dòng lỗi.';const ul=document.createElement('ul');for(const e of r.issues.slice(0,20)){const li=document.createElement('li');li.textContent='Dòng '+e.line+': '+e.reason;ul.append(li);}$('out').append(ul);return;}
  $('status').textContent='Đã tính 13 tuần. Số dư cuối tuần thấp nhất: '+r.lowestBase+' VND (gốc), '+r.lowestScenario+' VND (kịch bản). '+r.outside.length+' dòng nằm ngoài khung ở ít nhất một phương án.';
  const table=document.createElement('table');table.className='vat-table';for(const [i,row] of summary(r).entries()){
   const tr=table.insertRow();for(const v of row){const td=document.createElement(i?'td':'th');td.textContent=String(v);tr.append(td);}
  }$('out').append(table);$('save').disabled=false;
 }
 function summary(a){return [['Tuần','Từ ngày','Đến ngày','Đầu gốc','Thu gốc','Chi gốc','Cuối gốc','Đầu KB','Thu KB','Chi KB','Cuối KB','Chênh'],...a.weeks.map(w=>[w.week,w.start,w.end,w.base.open,w.base.in,w.base.out,w.base.close,w.alt.open,w.alt.in,w.alt.out,w.alt.close,w.difference])];}
 $('start').oninput=()=>{$('confirm').checked=false;invalidate();};
 $('opening').oninput=()=>{$('confirm').checked=false;invalidate();};
 $('confirm').onchange=invalidate;
 $('files').onchange=e=>{
  file=e.target.files[0];
  $('confirm').checked=false;invalidate();
 };
 $('run').onclick=async()=>{
  invalidate();const rev=tick;
  if(!$('confirm').checked){
   $('status').textContent='Xác nhận ngày bắt đầu, số dư đầu kỳ và cùng phạm vi trước khi tính.';return;
  }
  try{
   const rows=await readForecast(file);
   if(rev===tick&&$('confirm').checked)calculate(rows);
  }catch(e){if(rev===tick)$('status').textContent=e.message;}
 };
 $('sample-file').onclick=()=>CashForecastFrame.blank('Mau-du-bao-dong-tien.xlsx','DuKien',cols);
 $('save').onclick=()=>{
  if(!r||r.blocked||!$('confirm').checked)return;
  try{
   const detail=[['Dòng Excel','Mã','Ngày gốc','Ngày kịch bản','Loại','Số tiền','Tuần gốc','Tuần kịch bản'],...r.audited.map(x=>[x.line,x.id,x.date,x.scenario||x.date,x.side,x.amount,x.base===null?'Ngoài kỳ':x.base+1,x.alt===null?'Ngoài kỳ':x.alt+1])];
   CashForecastFrame.save('Du-bao-dong-tien-13-tuan.xlsx',{
    DuBao13Tuan:summary(r),Nguon:r.audited.length?detail:[...detail,[null,null,null,null,"Không có giao dịch"]],
    'Pham vi':[
     ['Chỉ tiêu','Giá trị','Đơn vị'],
     ['Loại dữ liệu','Kế hoạch theo nguồn/ngày và số dư do người dùng xác nhận'],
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

'use strict';
(()=>{
 const $=id=>document.getElementById('cash-'+id);
 const cols=['id','ngay','loai','so_tien','ngay_kich_ban'];
 let file,r,tick=0;
 function invalidate(){tick++;r=null;$('out').replaceChildren();$('save').disabled=true;$('status').textContent='Chưa tính.';}
 function calculate(text){
  const rows=SkillEngine.csv(text), header=rows.shift()?.map(x=>x.trim());
  if(!header||header.join(',')!==cols.join(','))throw Error('Dùng đúng tiêu đề CSV như hướng dẫn.');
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
 function summary(a){return [['Tuần','Từ ngày','Đến ngày','Đầu gốc','Thu gốc','Chi gốc','Cuối gốc','Đầu KB','Thu KB','Chi KB','Cuối KB','Chênh'],...a.weeks.map(w=>[w.week,w.start,w.end,w.base.open,w.base.in,w.base.out,w.base.close,w.alt.open,w.alt.in,w.alt.out,w.alt.close,w.difference].map(x=>typeof x==='bigint'?x.toString():x))];}
 for(const x of ['start','opening'])$(x).oninput=invalidate;
 $('files').onchange=e=>{file=e.target.files[0];invalidate();};
 $('run').onclick=async()=>{invalidate();const rev=tick;try{
  if(!file||!/\.csv$/i.test(file.name)||file.size>5*1024*1024)throw Error('Chọn một CSV UTF-8 tối đa 5 MB.');
  const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  if(rev===tick)calculate(text);
 }catch(e){if(rev===tick)$('status').textContent=e.message;}};
 $('sample').onclick=()=>{invalidate();file=null;$('files').value='';$('start').value='2026-12-07';$('opening').value='1000';calculate(cols.join(',')+'\nA,2026-12-07,THU,500,2026-12-14\nB,2026-12-13,CHI,1200,');};
 $('save').onclick=()=>{if(!r||r.blocked)return;
  const book=XLSX.utils.book_new();
  const detail=[['Dòng CSV','Mã','Ngày gốc','Ngày kịch bản','Loại','Số tiền','Tuần gốc','Tuần kịch bản'],...r.audited.map(x=>[x.line,x.id,x.date,x.scenario||x.date,x.side,x.amount.toString(),x.base===null?'Ngoài kỳ':x.base+1,x.alt===null?'Ngoài kỳ':x.alt+1])];
  for(const [name, rows] of [['DuBao13Tuan',summary(r)],['Nguon',detail]])XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),name);
  XLSX.writeFile(book,'Du-bao-dong-tien-13-tuan.xlsx');
 };
})();

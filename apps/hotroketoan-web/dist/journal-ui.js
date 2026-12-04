'use strict';
(()=>{
const $=x=>document.getElementById(x), csv=SkillEngine.safeCsv, fmt=new Intl.NumberFormat('vi-VN');
let r=null,rev=0, mode=false, posts=null, accounts=null;
const btn=$('jour-export'), check=$('jour-confirm');
function elt(tag,text,cls){const e=document.createElement(tag);if(text!==null)e.textContent=text;if(cls)e.className=cls;return e;}
function reset(){
 rev++;r=null;btn.disabled=true;check.hidden=true;check.querySelector('input').checked=false;$('jour-result').replaceChildren();$('jour-status').textContent='';
}
function set(id,file){
 mode=false;if(id==='jour-posts')posts=file;else accounts=file;reset();
 $(id+'-name').textContent=file?.name||'Chưa chọn tệp.';
}
for(const id of ['jour-posts','jour-accounts']){
 $(id).onchange=e=>set(id,e.target.files?.[0]||null);
 const drop=$(id+'-drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
 drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');$(id).value='';if(e.dataTransfer?.files?.length!==1){reset();if(id==='jour-posts')posts=null;else accounts=null;mode=false;$(id+'-name').textContent='Chưa chọn tệp.';$('jour-status').textContent='Mỗi ô chỉ nhận một tệp CSV.';return;}set(id,e.dataTransfer.files[0]);};
}
$('jour-period').oninput=reset;
const inputFile=async(file,label)=>{
 if(!file)throw Error('Thiếu tệp '+label+'.');
 if(!/\.csv$/i.test(file.name)||file.size>5*1024*1024)throw Error('Chỉ nhận CSV UTF-8, tối đa 5 MB mỗi tệp.');
 const s=await file.text();if(s.includes('\uFFFD'))throw Error('Không đọc được mã hóa. Hãy dùng CSV UTF-8.');return s;
};
function lineTable(result){
 const parent=$('jour-result');
 const cols=['TK','Dư Nợ đầu','Dư Có đầu','Phát sinh Nợ','Phát sinh Có','Dư Nợ cuối','Dư Có cuối'];
 const table=elt('table',null,'jour-table');table.append(elt('caption','Bảng cân đối phát sinh để soát xét'));
 const head=elt('thead',null), hr=elt('tr',null);for(const c of cols){const t=elt('th',c);t.scope='col';hr.append(t);}head.append(hr);table.append(head);
 const body=elt('tbody',null);
 function row(values,footer=false){const n=elt('tr',null);values.forEach((v,i)=>{const c=elt(i===0?'th':'td',i===0?String(v):v===null?'—':fmt.format(v));if(i===0)c.scope='row';n.append(c);});return n;}
 for(const rowdata of result.lines.slice(0,120))body.append(row(rowdata));table.append(body);
 const foot=elt('tfoot',null);foot.append(row(['Tổng',...result.totals.slice(1)],true));table.append(foot);
 const wrap=elt('div',null,'jour-scroll');wrap.append(table);parent.append(wrap);
 if(result.lines.length>120)parent.append(elt('p','Xem trước 120 tài khoản. CSV sẽ có toàn bộ tài khoản.'));
 if(!result.opening)parent.append(elt('p','Không có số dư đầu kỳ, nên để trống dư đầu và dư cuối. Không giả định bằng 0.'));
}
function draw(result){
 const parent=$('jour-result');
 parent.append(elt('p','Dòng đạt: '+result.accepted+' · Lỗi: '+result.issues.length+' · Cảnh báo: '+result.warnings.length));
 for(const [xs,label] of [[result.issues,'Lỗi chặn xuất'],[result.warnings,'Cảnh báo phải rà']])if(xs.length){
  parent.append(elt('h3',label));const ul=elt('ul',null);
  for(const v of xs.slice(0,50))ul.append(elt('li',v.source+(v.line?' · dòng dữ liệu '+v.line:'')+': '+v.reason));
  if(xs.length>50)ul.append(elt('li','Chỉ hiện 50 mục đầu. Rà các mục hiện có rồi chạy lại.'));parent.append(ul);
 }
 if(result.out)lineTable(result);
 const tooManyWarnings=result.warnings.length>50;
 if(tooManyWarnings)parent.append(elt('p','Không xuất khi số cảnh báo vượt phần xem. Rà từng nhóm trùng trong tệp gốc và chạy lại.'));
 check.hidden=!result.out||!result.warnings.length||tooManyWarnings;btn.disabled=!result.out||result.warnings.length>0;
 $('jour-status').textContent=result.out?'Đã đối chiếu tổng với các dòng nguồn.':'Chưa xuất được; kiểm tra lại các lỗi bên dưới.';
}
$('jour-run').onclick=async()=>{
 reset();const run=rev;$('jour-status').textContent='Đang kiểm…';
 try{
  const rows=mode?[csv([Journal.cols,...Journal.seedPosts]),csv([Journal.accounts,...Journal.seedAccounts])]:
   await Promise.all([inputFile(posts,'nhật ký'),inputFile(accounts,'danh mục tài khoản')]);
  if(run!==rev)return;
  const input=Journal.parsePostings?Journal.parsePostings(rows[0],SkillEngine.csv):{legs:false,rows:Journal.parse(rows[0],Journal.cols,SkillEngine.csv)};
  r=Journal.review(input.rows,Journal.parse(rows[1],Journal.accounts,SkillEngine.csv),$('jour-period').value.trim(),input.legs);
  draw(r);
 }catch(e){if(run===rev)$('jour-status').textContent=e.message;}
};
function download(name,text){const u=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
$('jour-use-seed').onclick=()=>{mode=true;posts=null;accounts=null;for(const id of ['jour-posts','jour-accounts']){$(id).value='';$(id+'-name').textContent='Đang dùng dữ liệu giả lập.';}$('jour-period').value='2026-07';$('jour-run').click();};
$('jour-sample-posts').onclick=()=>download('journal_mau_gia_lap.csv',csv([Journal.cols,...Journal.seedPosts]));
$('jour-sample-accounts').onclick=()=>download('tai_khoan_mau_gia_lap.csv',csv([Journal.accounts,...Journal.seedAccounts]));
if($('jour-sample-legs'))$('jour-sample-legs').onclick=()=>download('journal_nhieu_dong_mau_gia_lap.csv',csv([Journal.legCols,['2026-07-03','CT01','1','156','Nợ','250000'],['2026-07-03','CT01','2','331','Có','200000'],['2026-07-03','CT01','3','112','Có','50000']]));
check.querySelector('input').onchange=e=>{btn.disabled=!r?.out||r.warnings.length>50||!e.target.checked;};
btn.onclick=()=>{try{if(!r?.out||r.warnings.length>50)return;download('can_doi_phat_sinh_soat_xet_'+r.period+'.csv',Journal.result(r,csv,check.querySelector('input').checked));}catch(e){$('jour-status').textContent=e.message;}};
})();

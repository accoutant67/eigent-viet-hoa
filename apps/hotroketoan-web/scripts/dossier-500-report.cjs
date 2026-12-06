'use strict';
// Usage: node scripts/dossier-500-report.cjs /tmp/qa500/matrix-500.json dist/kiem-thu-500.html
const fs=require('node:fs'),a=require('node:assert/strict');
const fixtures=require('../tests/fixtures/documents-500.cjs');
const [matrix,out]=process.argv.slice(2), rows=JSON.parse(fs.readFileSync(matrix,'utf8'));
a.deepEqual(rows.map(r=>r.id),fixtures.map(r=>r.id));
const E=s=>String(s??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const shorten=(x,n)=>{const s=String(x??'');return s.length>n?s.slice(0,n)+'… [tổng '+s.length+' ký tự]':s;};
const summarizeCheck=x=>typeof x==='object'?Object.entries(x).map(([key,v])=>key+': '+v).join(' · '):x;
const gov=u=>{try{const x=new URL(u);return x.protocol==='https:'&&/\.(?:gov\.vn|chinhphu\.vn)$/.test(x.hostname);}catch{return false;}};
const labels={
 draft:'Công văn Word dự thảo', 'hr-draft':'Quyết định nội bộ Word dự thảo',
 checklist:'Bảng rà soát Word (không thay hồ sơ)',review:'Đối chiếu hóa đơn, không xuất',
 blocked:'Chặn, không xuất','source-ok':'Nguồn mô phỏng đạt đối chiếu','source-blocked':'Từ chối nguồn mô phỏng',
 'pdf-eligible':'Chỉ xác nhận luồng PDF, không tạo tệp',failed:'Ca không đạt kỳ vọng'
};
const expected={
 draft:'Dự thảo công văn hoặc kiểm định dạng', 'hr-draft':'Dự thảo quyết định nội bộ',
 checklist:'Bảng rà soát có nguồn; không phải hồ sơ nộp',review:'Đối chiếu hóa đơn',
 invoice:'Đối chiếu hóa đơn, không dùng công văn thay thế',blocked:'Chặn gửi dữ liệu thiếu, sai hoặc mâu thuẫn',
 invalid:'Báo dữ liệu cần sửa',hold:'Không giả lập cơ quan nhà nước hoặc suy đoán mẫu',
 'source-ok':'Chấp nhận tệp mô phỏng khớp đối chiếu','source-blocked':'Chặn tệp mô phỏng không khớp',
 'hk-start':'Rà soát thành lập hộ kinh doanh','hk-change':'Rà soát thay đổi hộ kinh doanh',
 'dn-start':'Rà soát thành lập doanh nghiệp','dn-change':'Rà soát thay đổi doanh nghiệp',
 tax:'Rà soát thuế',bhx:'Rà soát BHXH'
};
const groupNames=[...new Set(rows.map(r=>r.group))];
const quantities=Object.fromEntries(Object.keys(labels).map(k=>[k, rows.filter(r=>r.status===k).length]));
const countDoc=rows.filter(r=>r.document).length,pass=rows.filter(r=>r.pass).length;
const textField=(label,v)=>v===undefined||v===''||v===null?'':'<li><b>'+E(label)+':</b> '+E(shorten(v,450))+'</li>';
function fields(r){
 const x=r.input;
 if(r.lane==='source')return '<ul>'+textField('Nhánh nguồn',x.kind)+textField('Biến thể mô phỏng',x.mode)+'</ul>';
 return '<ul>'+Object.entries({'Đơn vị':x.company,'MST giả':x.taxId,'Địa chỉ':x.address,'Nơi nhận':x.recipient,'Người ký':x.representative,
 'Địa danh':x.place,'Ngày lập':x.date,'Nội dung':x.body,'Định dạng':x.format,'Mã thông báo':x.notice, 'Chức danh ký':x.signRole,
 'Tài liệu kèm':x.enclosures,...Object.fromEntries(Object.entries(x.hr||{}).map(([k,v])=>['HR · '+k,v]))}).map(([k,v])=>textField(k,v)).join('')+'</ul>';
}
const sections=groupNames.map((g,i)=>{
 const subset=rows.filter(r=>r.group===g);
 return '<section class="workspace kp-group" id="g'+i+'"><h2>'+E(g)+' <small>'+subset.length+' ca</small></h2>'+subset.map(r=>{
  const refs=r.sources.filter(gov);
  return '<details class="kp-case"><summary><span>'+E(r.id+' · '+shorten(r.input.dossier,130))+'</span><small>'+E(labels[r.status])+' · '+E(r.scenario)+'</small></summary>'+
  '<p><b>Kỳ vọng:</b> '+E(expected[r.want]||r.want)+'</p>'+fields(r)+'<p><b>Điểm kiểm:</b> '+E(summarizeCheck(r.check))+'</p>'+
  '<div class="kp-evidence"><b>Kết quả quan sát:</b> <span>'+E(shorten(r.output,2000))+'</span></div>'+
  (refs.length?'<ul>'+refs.map((u,j)=>'<li><a href="'+E(u)+'" rel="noreferrer noopener" target="_blank">Nguồn '+(j+1)+' ('+E(new URL(u).hostname)+')</a></li>').join('')+'</ul>':'')+'</details>';
 }).join('')+'</section>';
}).join('');
const stats=Object.entries(quantities).filter(([,n])=>n>0).map(([k,n])=>'<div><dt>'+E(labels[k])+'</dt><dd>'+n+'</dd></div>').join('');
const headline=pass===500?'500/500 ca khớp kỳ vọng kiểm thử':'Có '+(500-pass)+' ca chưa khớp kỳ vọng';
const page='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'"><title>500 ca kiểm thử hồ sơ | Skill Kế Toán</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/dossier-report.css"></head>'+
 '<body><header><a class="brand" href="/"><span class="mark">▦</span><div><b>Skill Kế Toán</b><small>KIỂM THỬ HỒ SƠ</small></div></a></header>'+
 '<main class="kp-main"><section class="workspace kp-hero"><p class="eyebrow">KIỂM THỬ HỒ SƠ · DỮ LIỆU GIẢ LẬP</p><h1>500 ca kiểm thử hồ sơ</h1><p><b>'+headline+'.</b> Đây là số ca khớp các kiểm tra đã định nghĩa, không phải độ chính xác pháp lý trên hồ sơ thật. Không ca nào được xác nhận đủ điều kiện nộp.</p>'+
 '<dl class="kp-cards">'+stats+'</dl><p>Chạy bộ xử lý thực cho 100 tình huống cũ và 400 tình huống bổ sung: đăng ký doanh nghiệp/hộ kinh doanh, BHXH, thuế, công văn, dữ liệu sai, hóa đơn, nguồn kiểm chứng và quyết định tăng lương/bổ nhiệm.</p>'+
 '<p><b>Bằng chứng:</b> Tạo '+countDoc+' gói DOCX từ các nhánh công văn, bảng rà soát và quyết định nội bộ; kiểm nội dung và cấu trúc gói. 40 tình huống độ tin cậy nguồn chạy trên dữ liệu mạng mô phỏng. PDF ở ca đủ điều kiện chỉ xác nhận định dạng được tiếp nhận.</p>'+
 '<p><b>Giới hạn:</b> Bộ 500 này không phải thử khả năng nhận dạng tệp Word/PDF/ảnh đã tải lên; việc đó được kiểm thử riêng. Không kiểm mọi bố cục Word, kết quả in PDF, chữ ký số, nguồn trực tuyến theo thời gian thực, hay hệ thống tiếp nhận của cơ quan nhà nước.</p><p><a href="/document.html">Mở trang Tạo văn bản</a></p></section>'+
 '<nav class="workspace kp-nav" aria-label="Nhóm ca kiểm thử">'+groupNames.map((g,i)=>'<a href="#g'+i+'">'+E(g)+'</a>').join('')+'</nav>'+sections+
 '<footer><a href="/document.html">Về trang Tạo văn bản</a></footer></main></body></html>';
fs.writeFileSync(out,page);
console.log(JSON.stringify({rows:rows.length,pass,countDoc,quantities,bytes:Buffer.byteLength(page)}));

'use strict';
(()=>{
 const f=k=>document.getElementById('qtt-main-'+k);
 if(!f('panel'))return;
 let rev=0;
 const status=x=>{f('status').textContent=x;},fmt=new Intl.NumberFormat('vi-VN');
 for(const k of ['form','one','two','scope'])f(k).onchange=()=>{rev++;if(k!=='scope')f('scope').checked=false;status('Đã đổi nguồn. Cần đối chiếu lại.');f('rows').replaceChildren();};
 const read=async (k,re)=>{
  const file=f(k).files[0];if(!file||!re.test(file.name)||file.size>4*1024*1024||!file.size)throw Error('Chọn đủ tệp Excel, tối đa 4 MB/tệp.');
  return file.arrayBuffer();
 };
 f('run').onclick=async()=>{
  const token=++rev;f('rows').replaceChildren();
  try{
   if(!f('scope').checked)throw Error('Cần xác nhận cùng đơn vị, kỳ 2025 lần đầu và không có trường hợp đặc thù.');
   const [b,p,q]=await Promise.all([read('form',/\.xls[x]?$/i),read('one',/\.xlsx$/i),read('two',/\.xlsx$/i)]);
   const one=Qtt051.review(QttMainReview.source(XLSX,p,7)),two=Qtt052.review(QttMainReview.source(XLSX,q,6));
   const r=QttMainReview.compare(QttMainReview.workbook(XLSX,b),Qtt052.bridge(two,one));
   if(token!==rev)return;
   for(const x of r.items){
    const a=document.createElement('dt'),d=document.createElement('dd');
    a.textContent='['+x.id+']';d.textContent='Tờ chính '+fmt.format(x.actual)+' · Đối chứng '+fmt.format(x.expected)+' · Lệch '+fmt.format(x.difference);
    f('rows').append(a,d);
   }
   status(r.matched?'Khớp 6/6 chỉ tiêu. Chỉ so sáu số lưu trong Excel, không xác nhận hồ sơ nộp.':'Có '+r.items.filter(x=>x.difference!==0n).length+' chỉ tiêu lệch. Không sử dụng kết quả khi chưa đối chiếu lại.');
  }catch(e){if(token===rev)status(e.message);}
 };
})();

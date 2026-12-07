'use strict';
(()=>{
 const element=k=>document.getElementById('vuf-'+k);
 const panes=['buy','sell','decl'];
 let revision=0;
 function clear(){revision++;element('status').textContent='Chưa kiểm.';element('output').replaceChildren();element('run').disabled=false;}
 for(const key of panes)element(key).addEventListener('change',clear);
 element('run').onclick=async()=>{
  clear();
  const token=revision;
  const files=Object.fromEntries(panes.map(k=>[k,element(k).files[0]]));
  if(!panes.every(k=>files[k])){element('status').textContent='Chọn đủ bảng mua vào, bảng bán ra và mẫu 01/GTGT.';return;}
  element('run').disabled=true;
  element('status').textContent='Đang kiểm cấu trúc trên thiết bị…';
  try{
   const x=await VatUserFrames.inspect(files);
   if(token!==revision)return;
   const statements=[
    'Mua vào: '+x.buy.details+' dòng nhận diện, '+x.buy.footers.length+' dòng tổng không tính như hóa đơn.',
    'Bán ra: '+x.sell.details+' dòng nhận diện, giữ riêng '+x.sell.sections.length+' nhóm.',
    '01/GTGT: khớp '+x.decl.inputCount+' vị trí nhập và '+x.decl.formulaCount+' công thức của khung kiểu TT80.',
    x.sameTaxpayer?'MST của đơn vị trùng nhau giữa hai bảng kê.':'MST của đơn vị thiếu hoặc khác giữa hai bảng kê, không ghép số.',
    ...(x.buy.unresolved+x.sell.unresolved?['Cần rà '+(x.buy.unresolved+x.sell.unresolved)+' dòng thiếu, sai cấu trúc.']:[]),
    ...(x.decl.hasFilledInputs?['Tờ khai đang có số liệu. Giữ nguyên tệp gốc; không dùng làm mẫu trắng.']:[])
   ];
   const list=document.createElement('ul');
   for(const msg of statements){const li=document.createElement('li');li.textContent=msg;list.append(li);}
   element('output').append(list);
   element('status').textContent='Đã nhận diện cấu trúc. Chưa xác nhận mẫu đúng kỳ, chưa tạo tờ khai.';
  }catch(e){if(token===revision)element('status').textContent=e.message||'Không đọc được tệp.';}
  finally{if(token===revision)element('run').disabled=false;}
 };
})();

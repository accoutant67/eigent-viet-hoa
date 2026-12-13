'use strict';
const HTKKCatalogView=(()=>{
 const normalize=s=>String(s??'').toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').trim();
 const simplify=s=>normalize(s).replace(/[^a-z0-9]+/g,'');
 const variant=s=>{const x=normalize(s);return /(?:thong tu so\s*|tt\s*)89\b|89\/2026/.test(x)?'TT89':/(?:thong tu so\s*|tt\s*)80\b|80\/2021/.test(x)?'TT80':'Khác';};
 function filter(rows,{query='',group='',form=''}={}){
  const trimmed=query.trim();
  // The pinned menu uses three/four digit declaration codes alongside older two-digit labels.
  const exactCode=/^[0-9]{3,4}$/.test(trimmed)?trimmed:null;
  const terms=trimmed.split(/\s+/).map(simplify).filter(Boolean);
  return rows.filter(row=>{
   if(group&&row.group!==group||form&&variant(row.legal+' '+row.title)!==form)return false;
   if(exactCode!==null)return row.code===exactCode;
   const all=simplify([row.title,row.code,row.group,row.version,row.legal,variant(row.legal+' '+row.title),...row.sheets].join(' / '));
   return terms.every(q=>all.includes(q));
  });
 }
 return {filter,variant};
})();
if(typeof module!=='undefined')module.exports=HTKKCatalogView;
if(typeof document!=='undefined')(()=>{
 const $=id=>document.getElementById('cat-'+id),rows=HTKK_CATALOG,view=HTKKCatalogView;
 let limit=24;
 const put=(n,tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;n.append(e);return e;};
 for(const name of [...new Set(rows.map(r=>r.group))].sort((a,b)=>a.localeCompare(b,'vi'))){const o=put($('group'),'option',name);o.value=name;}
 function render(){
  const next=view.filter(rows,{query:$('query').value,group:$('group').value,form:$('form').value});
  $('status').textContent=next.length+'/'+rows.length+' mục'+(next.length>limit?' · đang hiện '+limit:'');
  const stage=$('results');stage.replaceChildren();
  if(!next.length)put(stage,'p','Không tìm thấy. Thử mã 01/GTGT, 05/QTT-TNCN hoặc xóa bộ lọc.');
  for(const r of next.slice(0,limit)){
   const box=put(stage,'article');box.className='cat-row';
   put(box,'p',r.group).className='eyebrow';
   put(box,'h3',r.title);
   put(box,'p',(r.code?'Mã HTKK '+r.code:'Chưa có mã khai báo trong danh mục')+(r.version?' · XML '+r.version:''));
   const how=put(box,'a','Xem cách lập và nộp');how.href='/nop-thue.html?mau='+encodeURIComponent(r.id);
   const details=put(box,'details');
   put(details,'summary','Xem phiên bản, trang biểu và trạng thái xuất');
   put(details,'p','Trang danh mục không xuất Excel hoặc XML để nộp; mã và phiên bản chỉ để đối chiếu.');
   if(r.legal)put(details,'p',r.legal);
   if(r.from||r.to)put(details,'p','Phạm vi hiển thị trong bộ cài: '+(r.from||'không ghi')+' đến '+(r.to||'không ghi')+'. Không dùng thay ngày hiệu lực pháp lý.');
   const list=put(details,'ul');for(const s of r.sheets)put(list,'li',s);
   if(!r.sheets.length)put(list,'li','Danh mục không ghi trang biểu riêng.');
  }
  $('more').hidden=next.length<=limit;
 }
 const reset=()=>{limit=24;render();};
 $('query').oninput=reset;$('group').onchange=reset;$('form').onchange=reset;
 $('clear').onclick=()=>{for(const x of ['query','group','form'])$(x).value='';reset();$('query').focus();};
 $('more').onclick=()=>{limit+=24;render();};
 render();
})();

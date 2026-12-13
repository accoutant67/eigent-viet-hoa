'use strict';
(()=>{
 const a=id=>document.getElementById('tax-'+id),rows=HTKK_CATALOG, T=TaxFiling;
 const option=(text,value='')=>new Option(text,value);
 const scrub=x=>String(x||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');
 const param=new URLSearchParams(location.search);
 let selected='', imported=null, seq=0;
 a('count').textContent=String(rows.length);
 for(const k of T.keys)a('form').append(option(k+' · '+T.labels[k],k));
 function listed(){
  const tokens=a('query').value.trim().split(/\s+/).map(scrub).filter(Boolean);
  const items=rows.filter(r=>tokens.every(t=>scrub(r.title+' '+r.code+' '+r.id+' '+r.group+' '+r.version).includes(t)));
  const subset=items.slice(0,60);
  if(selected&&!subset.some(r=>r.id===selected)){const item=rows.find(r=>r.id===selected);if(item)subset.unshift(item);}
  a('entry').replaceChildren(option('Chọn mục HTKK…'),...subset.map(r=>option(r.title+' · '+(r.code||'—')+' / '+(r.version||'—'),r.id)));
  a('entry').value=selected;
  a('filter-status').textContent=items.length+'/'+rows.length+' mục khớp'+(items.length>60?'. Hiện 60 mục đầu, nhập mã để thu hẹp.':'.');
 }
 const register=k=>['05-ĐKT-TH','20-ĐKT-TH'].includes(k);
 function controls(preserve=true){
  const k=a('form').value,reg=register(k),kh=k==='01/KHBS',known=!!k,annual=['05/QTT-TNCN','02/QTT-TNCN','03/TNDN'].includes(k);
  const prevType=preserve?a('type').value:'',prevPeriod=preserve?a('period').value:'';
  a('type').replaceChildren(option('Chọn loại…'),...(reg?[['Đăng ký lần đầu','initial'],['Cập nhật không đổi cơ quan thuế','update']]:[['Nộp lần đầu','first'],['Bổ sung','supplement']]).map(v=>option(...v)));
  a('type').value=[...a('type').options].some(o=>o.value===prevType)?prevType:'';
  a('period').replaceChildren(...(annual?[['Năm','annual']]:[['Chọn kỳ…',''],['Tháng','monthly'],['Quý','quarterly']]).map(v=>option(...v)));
  if(!annual&&[...a('period').options].some(o=>o.value===prevPeriod))a('period').value=prevPeriod;
  a('date-label').hidden=a('period-label').hidden=!known||reg||kh;
  a('type').parentNode.hidden=!known||kh;
  slots();
 }
 function slots(){
  const k=a('period').value, old=a('slot').value, n=k==='monthly'?12:k==='quarterly'?4:0;
  a('slot-label').hidden=a('period-label').hidden||!n;
  a('slot').replaceChildren(option('Chọn '+(k==='monthly'?'tháng…':'quý…')),...Array.from({length:n},(_,i)=>option(String(i+1),String(i+1))));
  if([...a('slot').options].some(o=>o.value===old))a('slot').value=old;
 }
 const append=(parent,tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;parent.append(el);return el;};
 const anchor=(parent,label,url,cls)=>{const b=append(parent,'a',label);b.href=url;if(cls)b.className=cls;
  if(url.startsWith('https://')){b.target='_blank';b.rel='noopener noreferrer';}return b;};
 function show(){
  const p=T.guidePlan({id:selected,form:a('form').value,year:a('year').value.trim(),type:a('type').value,period:a('period').value,slot:a('slot').value,conflict:imported?.conflict,xml:!!imported},rows);
  a('state').textContent={verified:'ĐÃ ĐỐI CHIẾU LUỒNG',guide:'CÓ TRANG THỦ TỤC CHÍNH THỨC',input:'CẦN CHỌN THÊM',catalog:'CHỈ TRA DANH MỤC',hold:'CẦN RÀ TRƯỚC KHI NỘP'}[p.status];
  a('head').textContent=p.title;
  const c=p.candidate;
  a('meta').textContent=[p.procedure&&'Thủ tục '+p.procedure,p.rule,c?.code&&'Mã HTKK '+c.code,c?.version&&'XML '+c.version].filter(Boolean).join(' · ');
  a('notes').replaceChildren();for(const note of p.notes)append(a('notes'),'li',note);
  a('buttons').replaceChildren();
  if(p.route)anchor(a('buttons'),p.route.label,p.route.url,'action');
  if(p.tool)anchor(a('buttons'),p.tool.label,p.tool.url,'action alt');
  if(p.status==='catalog')anchor(a('buttons'),'Tra trên Cổng Thuế',T.catalog,'action alt');
  a('links').replaceChildren();for(const x of p.refs)anchor(append(a('links'),'li',''),x.label,x.url);
 }
 function selectEntry(id){
  const row=rows.find(r=>r.id===id);selected=row?.id||'';a('form').value=row?T.family(row):'';controls();listed();show();
 }
 function forget(){seq++;imported=null;a('read').textContent='';}
 a('query').addEventListener('input',listed);
 a('entry').addEventListener('change',()=>{forget();selectEntry(a('entry').value);});
 a('form').addEventListener('change',()=>{forget();selected='';a('entry').value='';controls(false);show();});
 a('year').addEventListener('input',()=>{forget();show();});
 a('type').addEventListener('change',()=>{forget();show();});
 a('period').addEventListener('change',()=>{forget();slots();show();});
 a('slot').addEventListener('change',()=>{forget();show();});
 a('file').addEventListener('change',async()=>{
  const f=a('file').files[0], v=++seq;a('file').value='';if(!f)return;
  a('read').textContent='Đang nhận diện cấu trúc XML trên thiết bị…';
  try{
   if(!/\.xml$/i.test(f.name)||!f.size||f.size>8*1024*1024)throw Error('Chọn một tệp XML của HTKK, tối đa 8 MB.');
   const b=new Uint8Array(await f.arrayBuffer());
   const label=b[0]===255&&b[1]===254?'utf-16le':b[0]===254&&b[1]===255?'utf-16be':'utf-8';
   const m=T.xmlMeta(new TextDecoder(label,{fatal:true}).decode(b),DOMParser,rows);if(v!==seq)return;
   selected=m.id;a('form').value=m.form;a('year').value=m.year;controls(false);
   a('period').value=m.period;a('type').value=m.type;slots();a('slot').value=String(Number(m.slot)||'');
   imported=m;listed();show();
   a('read').textContent='Đã đọc: mã '+m.code+', XML '+m.version+'. '+(m.conflict||'Đây chỉ là kiểm tra thông tin ban đầu, không xác nhận XML nộp được.');
  }catch(e){if(v!==seq)return;imported={conflict:e.message};show();a('read').textContent=e.message;}
 });
 controls(false);listed();
 if(rows.some(r=>r.id===param.get('mau'))){a('details').open=true;selectEntry(param.get('mau'));}
 else if(T.keys.includes(param.get('form'))){a('form').value=param.get('form');controls();}
 if(/^20\d{2}$/.test(param.get('year')||''))a('year').value=param.get('year');
 if([...a('type').options].some(o=>o.value===param.get('type')))a('type').value=param.get('type');
 show();
})();

'use strict';
(()=>{
const g=id=>document.getElementById(id), add=(n,t)=>{const e=document.createElement(n);e.textContent=t;return e;};
const src='https://github.com/accoutant67/eigent-viet-hoa/tree/codex/hotroketoan-web/apps/hotroketoan-web';
for(const label of WorkflowRegistry.labels){const o=add('option',label);o.value=label;g('progress-filter').append(o);}
let current=[];
function render(){const t=SkillEngine.norm(g('progress-search').value),f=g('progress-filter').value;
current=WorkflowRegistry.records.filter(r=>(!f||r.status===f)&&(!t||SkillEngine.norm(r.title+' '+r.group+' '+r.blocker).includes(t)));
const list=g('progress-rows');list.replaceChildren();
for(const r of current){const tr=add('tr',''),title=add('th','');title.scope='row';if(r.route){const a=add('a',r.title);a.href=r.route;title.append(a);}else title.textContent=r.title;tr.append(title);
for(const k of ['status','interface','processing','output','test','blocker','next'])tr.append(add('td',r[k]));
const td=add('td',''),a=add('a','GitHub');a.href=src;a.target='_blank';a.rel='noopener noreferrer';td.append(a);tr.append(td);list.append(tr);}
g('progress-summary').textContent=current.length+' / '+WorkflowRegistry.records.length+' mục.';
g('progress-download').disabled=current.length===0;
}
g('progress-search').addEventListener('input',render);g('progress-filter').addEventListener('change',render);
function saveProgress(data){
 const book=XlsxWorkflow.workbook({TienDo:data}),sheet=book.Sheets.TienDo;
 sheet['!cols']=[31,22,25,35,25,37,44,44,57].map(wch=>({wch}));
 sheet['!rows']=data.map((_,i)=>({hpt:i===0?28:44}));
 if(data.length>1)sheet['!autofilter']={ref:sheet['!ref']};
 const zip=XLSX.CFB.read(new Uint8Array(XLSX.write(book,{type:'array',bookType:'xlsx'})),{type:'array'});
 const patch=(path,format)=>{
  const item=XLSX.CFB.find(zip,'Root Entry/xl/'+path);
  if(!item)throw Error('Thiếu phần định dạng Excel.');
  const old=new TextDecoder().decode(item.content), next=format(old);
  if(next===old)throw Error('Không tạo được khung tiến độ.');
  item.content=new TextEncoder().encode(next);item.size=item.content.length;
 };
 const edge=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFBDD2E0"/></${x}>`).join('');
 patch('styles.xml',x=>x.replace('<fonts count="1">','<fonts count="2">')
  .replace('</fonts>','<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>')
  .replace('<fills count="2">','<fills count="3">')
  .replace('</fills>','<fill><patternFill patternType="solid"><fgColor rgb="FF17466D"/><bgColor indexed="64"/></patternFill></fill></fills>')
  .replace('<borders count="1">','<borders count="2">')
  .replace('</borders>',`<border>${edge}<diagonal/></border></borders>`)
  .replace('<cellXfs count="1">','<cellXfs count="3">')
  .replace('</cellXfs>','<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs>'));
 patch('worksheets/sheet1.xml',x=>x
  .replace('<sheetView workbookViewId="0"/>','<sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>')
  .replace(/<c r="[A-Z]+(\d+)"/g,(m,r)=>`${m} s="${r==='1'?1:2}"`));
 const bytes=new Uint8Array(XLSX.CFB.write(zip,{type:'array',fileType:'zip',compression:true}));
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download='TIEN_DO_KE_TOAN.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
g('progress-download').addEventListener('click',()=>{if(!current.length)return;const data=[['Chức năng','Tiến độ','Giao diện','Xử lý','Xuất file','Kiểm thử','Còn thiếu','Việc tiếp theo','Mã nguồn'],...current.map(r=>[r.title,r.status,r.interface,r.processing,r.output,r.test,r.blocker,r.next,src])];try{saveProgress(data);}catch(e){g('progress-summary').textContent=e.message;}});
render();
})();

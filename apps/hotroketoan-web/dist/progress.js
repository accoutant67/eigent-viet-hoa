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
}
g('progress-search').addEventListener('input',render);g('progress-filter').addEventListener('change',render);
g('progress-download').addEventListener('click',()=>{const data=[['Chức năng','Tiến độ','Giao diện','Xử lý','Xuất file','Kiểm thử','Còn thiếu','Việc tiếp theo','Mã nguồn'],...current.map(r=>[r.title,r.status,r.interface,r.processing,r.output,r.test,r.blocker,r.next,src])];const a=add('a','');a.href=URL.createObjectURL(new Blob([SkillEngine.safeCsv(data)],{type:'text/csv;charset=utf-8'}));a.download='TIEN_DO_KE_TOAN.csv';document.body.append(a);a.click();const u=a.href;a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);});
render();
})();

'use strict';
// Preverified, synthetic private frame bundles only. Edit numeric slots, not styles/codes/formulas.
const FrameReports=(()=>{
 const addr=/^[DE][1-9]\d{0,3}$/;
 function inputSlots(id,r){
  const a=Object.fromEntries(r.accounts.map(x=>[x.id,x]));
  if(id==='CDKT'){
   const out={};
   for(const [col,f] of [['D','ending'],['E','opening']]) {
    const p={'111':r.totals[f].cash,'131':a['131'][f],'141':a['156'][f],'151':a['242'][f],'222':a['2111'][f],'223':a['2141'][f],
    '312':-a['331'][f],'314':-a['33311'][f]-a['3334'][f],'315':-a['334'][f],'319':-a['3383'][f],'411':-a['4111'][f],'420':-a['4212'][f]};
    out[col]=p;
   }
   return out;
  }
  if(id==='KQKD')return {D:{'01':r.income.sales,'11':r.income.cost,'25':r.income.admin,'51':r.income.tax}};
  if(id==='LCTT')return {D:{...r.cash.indicators,'60':r.cash.opening,'61':0n}};
  throw Error('Khung chưa được xác minh.');
 }
 function render(bundle,r){
  if(!r?.ok||bundle.length!==3)throw Error('Chưa khớp sổ hoặc thiếu khung.');
  return bundle.map(f=>{
   const src=inputSlots(f.id,r),slots=new Map(f.slots.map(s=>[s.cell,s]));
   if(slots.size!==f.slots.length)throw Error('Khung có mã vị trí lặp.');
   const memo=new Map(),stack=new Set();
   const resolve=c=>{
    if(memo.has(c))return memo.get(c);
    const s=slots.get(c);
    if(!addr.test(c)||!s||stack.has(c))throw Error('Khung có công thức vòng hoặc tham chiếu chưa duyệt.');
    stack.add(c);
    let val;
    if(s.fx){
     if(!/^[DE][1-9]\d{0,3}(?:[+-][DE][1-9]\d{0,3})*$/.test(s.fx))throw Error('Công thức trong khung không đúng phạm vi.');
     val=[...s.fx.matchAll(/([+-]?)([DE][1-9]\d{0,3})/g)].reduce((n,m)=>n+(m[1]==='-'?-1n:1n)*resolve(m[2]),0n);
    }else{
     if(!Object.hasOwn(src,c[0]))throw Error('Không tự điền năm so sánh khi thiếu nguồn.');
     val=src[c[0]][s.code]??0n;
    }
    stack.delete(c);memo.set(c,val);return val;
   };
   for(const s of f.slots)resolve(s.cell);
   const must=f.id==='CDKT'?{'D64':r.totals.ending.assets,'D106':r.totals.ending.assets,'E64':r.totals.opening.assets,'D12':r.cash.ending}:
    f.id==='KQKD'?{'D26':r.income.pretax,'D29':r.income.pat}:{'D20':r.cash.operating,'D29':r.cash.investing,'D37':r.cash.financing,'D41':r.cash.ending};
   for(const [c,v] of Object.entries(must))if(memo.get(c)!==v)throw Error('Khung '+f.id+' chưa khớp ở '+c+'.');
   let replacements=0;
   const files={...f.parts};
   files['xl/worksheets/sheet1.xml']=files['xl/worksheets/sheet1.xml'].replace(/(<(?:x:)?v>)SLOT_([DE][1-9]\d{0,3})(<\/(?:x:)?v>)/g,(_,a,c,z)=>{
    if(!memo.has(c))throw Error('Ô ngoài khung cho phép.');
    replacements++;return a+memo.get(c).toString()+z;
   });
   if(replacements!==slots.size)throw Error('Không thể ghi tất cả ô trong khung.');
   return {name:f.name,type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',body:VatDraft.zip(files)};
  });
 }
 return {render};
})();

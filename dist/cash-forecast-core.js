'use strict';
const CashForecast=(()=>{
 const day=86400000;
 const iso=d=>new Date(d).toISOString().slice(0,10);
 const epoch=s=>{if(!/^20\d{2}-\d{2}-\d{2}$/.test(s))return NaN;const t=Date.parse(s);return Number.isFinite(t)&&iso(t)===s?t:NaN;};
 const str=x=>String(x??'').trim();
 const hiddenId=/\p{Default_Ignorable_Code_Point}/u, controlId=/\p{Cc}/u;
 const signed=s=>/^-?\d{1,15}$/.test(s)?BigInt(s):null;
 function forecast(start,opening,entries){
  const first=epoch(start),initial=signed(str(opening));
  if(!Number.isFinite(first)||new Date(first).getUTCDay()!==1)throw Error('Ngày đầu phải là thứ Hai, định dạng YYYY-MM-DD.');
  if(initial===null)throw Error('Ghi số dư đầu kỳ bằng VND nguyên, kể cả 0.');
  if(!Array.isArray(entries)||entries.length>10000)throw Error('Tối đa 10.000 giao dịch.');
  const end=first+91*day, keys=new Map(), input=entries.map((r,i)=>{
   const rawId=String(r.id??''),id=str(rawId).normalize('NFC'),key=id.toUpperCase(),hasHiddenId=hiddenId.test(rawId)||controlId.test(id);if(id&&!hasHiddenId)keys.set(key,(keys.get(key)||0)+1);
   return {line:r.line??i+2,id,hasHiddenId,date:str(r.date),side:str(r.side).toUpperCase(),amount:signed(str(r.amount)),scenario:str(r.scenarioDate)};
  });
  const issues=[],outside=[], audited=[];
  for(const r of input){
   const at=epoch(r.date), changed=r.scenario?epoch(r.scenario):at;
   const reasons=[];
   if(r.hasHiddenId)reasons.push('Mã giao dịch có ký tự ẩn hoặc ký tự điều khiển; kiểm tra và nhập lại mã gốc dạng Văn bản');
   else if(!r.id||keys.get(r.id.toUpperCase())!==1)reasons.push('Thiếu mã hoặc trùng mã giao dịch');
   if(!Number.isFinite(at)||!Number.isFinite(changed))reasons.push('Ngày không hợp lệ');
   if(r.side!=='THU'&&r.side!=='CHI')reasons.push('Chọn THU hoặc CHI');
   if(r.amount===null||r.amount<=0n)reasons.push('Số tiền phải là VND nguyên dương');
   if(reasons.length){issues.push({line:r.line,id:r.id,reason:reasons.join('; ')});continue;}
   const base=at<first||at>=end?null:Math.floor((at-first)/(7*day));
   const alt=changed<first||changed>=end?null:Math.floor((changed-first)/(7*day));
   if(base===null||alt===null)outside.push({line:r.line,id:r.id,base,alt});
   const {hasHiddenId,...accepted}=r;
   audited.push({...accepted,base,alt});
  }
  if(issues.length)return {issues,outside,audited:[],weeks:[],blocked:true};
  const weeks=Array.from({length:13},(_,i)=>({week:i+1,start:iso(first+7*day*i),end:iso(first+(7*i+6)*day),base:{in:0n,out:0n},alt:{in:0n,out:0n}}));
  for(const r of audited)for(const k of ['base','alt'])if(r[k]!==null)weeks[r[k]][k][r.side==='THU'?'in':'out']+=r.amount;
  let b=initial,a=initial;
  for(const w of weeks){
   w.base.open=b;w.alt.open=a;
   b+=w.base.in-w.base.out;a+=w.alt.in-w.alt.out;
   w.base.close=b;w.alt.close=a;w.difference=a-b;
  }
  return {weeks,issues,outside,audited,blocked:false,lowestBase:weeks.reduce((mn,w)=>w.base.close<mn?w.base.close:mn,weeks[0].base.close),lowestScenario:weeks.reduce((mn,w)=>w.alt.close<mn?w.alt.close:mn,weeks[0].alt.close)};
 }
 return {forecast};
})();
if(typeof module!=='undefined')module.exports=CashForecast;

'use strict';
/* Reconciles confirmed VND amounts only. No eligibility, rate, rounding or tax computation. */
const PayrollReconcile = (() => {
 const money = Object.freeze(['basePay','benefits','insurance','withholdingTax','otherWithholdings','declaredNet']);
 const fields = Object.freeze([...money,'gross','deductions','computedNet','difference']);
 const text = value => typeof value === 'string' ? value.trim() : '';
 // Reserve exact aggregate labels only. Compare on a copy; preserve the source ID.
 const aggregateLabels=new Set(['tong','tong cong','cong','tong phu','total','subtotal','sub total','grand total']);
 function aggregateLabel(id){
  return aggregateLabels.has(id.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
   .replace(/\s+/g,' ').replace(/:$/,'').trim().toLowerCase());
 }
 const validPeriod = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value);
 function parseVnd(value) {
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? BigInt(value) : null;
  const raw = text(value);
  return /^\d{1,24}$/.test(raw) ? BigInt(raw) : null;
 }
 const stringify = amounts => Object.fromEntries(fields.map(key => [key,amounts[key].toString()]));
 function reconcile(rows,{period} = {}) {
  period = text(period);
  if (!validPeriod(period)) throw new Error('Chọn kỳ lương hợp lệ theo YYYY-MM.');
  if (!Array.isArray(rows)||!rows.length) throw new Error('Cần ít nhất một dòng bảng lương.');
  const input = Array.from(rows,(row,index)=>{
   const employeeId = text(row?.employeeId), rowPeriod = text(row?.period);
   const issues=[];
   if (!employeeId) issues.push('Thiếu mã nhân viên dạng văn bản.');
   else if(aggregateLabel(employeeId)) issues.push('Nhãn giống dòng tổng, không tính vào lương nhân viên. Kiểm tra lại cột mã nhân viên.');
   if (!validPeriod(rowPeriod)) issues.push('Thiếu kỳ từng dòng hoặc kỳ sai YYYY-MM.');
   else if(rowPeriod!==period) issues.push('Kỳ dòng không khớp kỳ đang đối chiếu.');
   const amounts={};
   for(const key of money){
    const amount=parseVnd(row?.[key]);
    if(amount===null) issues.push(key+': cần số nguyên VND không âm đã xác nhận; ghi 0 nếu không phát sinh.');
    else amounts[key]=amount;
   }
   return {rowNumber:index+1,employeeId,period:rowPeriod,issues,amounts};
  });
  const duplicateGroups=new Map();
  for(const row of input) if(row.employeeId&&row.period===period){
   // NFC only for comparison: do not merge visually similar but distinct codes.
   const comparisonKey=row.employeeId.normalize('NFC');
   const group=duplicateGroups.get(comparisonKey)??[];
   group.push(row);
   duplicateGroups.set(comparisonKey,group);
  }
  for(const group of duplicateGroups.values()) if(group.length>1)
   for(const row of group) row.issues.push('Trùng mã nhân viên trong kỳ; đối chiếu các dòng '+group.map(x=>x.rowNumber).join(', ')+'.');
  const total=Object.fromEntries(fields.map(key=>[key,0n]));
  const valid=[],invalid=[];
  for(const {rowNumber, employeeId, period:rowPeriod, issues, amounts} of input){
   if(!issues.length){
    amounts.gross=amounts.basePay+amounts.benefits;
    amounts.deductions=amounts.insurance+amounts.withholdingTax+amounts.otherWithholdings;
    amounts.computedNet=amounts.gross-amounts.deductions;
    if(amounts.computedNet<0n) issues.push('Tổng khấu trừ vượt tổng thu nhập; cần đối chiếu, không tự bù.');
   }
   if(issues.length){invalid.push({rowNumber,employeeId,period:rowPeriod,issues});continue;}
   // A positive difference means the declared net exceeds calculated net.
   amounts.difference=amounts.declaredNet-amounts.computedNet;
   for(const key of fields) total[key]+=amounts[key];
   valid.push({rowNumber,employeeId,period:rowPeriod,status:amounts.difference===0n?'matched':'mismatch',...stringify(amounts)});
  }
  const discrepancyCount=valid.filter(row=>row.status==='mismatch').length;
  return {period,ok:!invalid.length&&!discrepancyCount,scope:invalid.length?'partial':'all',
   counts:{input:input.length,matched:valid.length-discrepancyCount,mismatch:discrepancyCount,invalid:invalid.length},
   totals:valid.length?stringify(total):null,rows:valid,invalid};
 }
 return {reconcile,money};
})();
if(typeof module!=='undefined')module.exports=PayrollReconcile;

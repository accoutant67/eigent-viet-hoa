'use strict';
/* Reconcile roster clock intervals only; no payroll, statutory holiday or overtime rules. */
const ShiftReconciliation = (() => {
 const DAY = 1440;
 const text = value => typeof value === 'string' ? value.trim() : '';
 const parseDay = value => {
  const iso = text(value);
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(iso)) return null;
  const ms = Date.parse(iso + 'T00:00:00Z');
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== iso) return null;
  return ms / 86400000;
 };
 const parseTime = value => {
  const time = text(value);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [h,m] = time.split(':').map(Number);
  return h * 60 + m;
 };
 const isoDay = day => new Date(day * 86400000).toISOString().slice(0, 10);
 function reconcile(rows, {holidays = []} = {}) {
  if (!Array.isArray(rows) || !Array.isArray(holidays)) throw new TypeError('Danh sách ca và ngày nghỉ phải là mảng.');
  const holidayDays = new Set(holidays.map(value => {
   const day = parseDay(value);
   if (day === null) throw new Error('Ngày nghỉ do người dùng nhập phải là ngày hợp lệ YYYY-MM-DD.');
   return day;
  }));
  const groups = new Map(), shifts = [], invalid = [], conflicts = [];
  for (const [i,row] of rows.entries()) {
   const rowNumber = i + 1;
   const employeeId = text(row?.employeeId), day = parseDay(row?.date);
   const begin = parseTime(row?.start), finish = parseTime(row?.end);
   const issues = [];
   if (!employeeId) issues.push('Thiếu mã nhân viên dạng văn bản');
   if (day === null) issues.push('Thiếu ngày ca hoặc sai YYYY-MM-DD');
   if (begin === null || finish === null) issues.push('Giờ phải là HH:MM');
   if (begin !== null && begin === finish) issues.push('Giờ bắt đầu và kết thúc trùng nhau; không suy ca 24 giờ');
   if (employeeId && !groups.has(employeeId)) groups.set(employeeId, {employeeId, items:[], invalid:0});
   const group = groups.get(employeeId);
   if (issues.length) {
    if (group) group.invalid++;
    invalid.push({rowNumber, employeeId, issues});
    continue;
   }
   const start = day * DAY + begin, end = day * DAY + finish + (finish < begin ? DAY : 0);
   const dayParts = [];
   for (let d = day; d * DAY < end; d++) {
    const minutes = Math.min(end, (d + 1) * DAY) - Math.max(start, d * DAY);
    if (minutes > 0) dayParts.push({date:isoDay(d), minutes, holiday:holidayDays.has(d)});
   }
   const shift = {rowNumber, employeeId, start, end, minutes:end - start,
    holidayMinutes:dayParts.filter(p => p.holiday).reduce((sum,p) => sum + p.minutes, 0), dayParts, conflict:false};
   shifts.push(shift);
   group.items.push(shift);
  }
  const employees = [];
  for (const {employeeId,items,invalid:invalidCount} of groups.values()) {
   items.sort((a,b) => a.start - b.start || a.rowNumber - b.rowNumber);
   let farthest;
   for (const current of items) {
    if (farthest && current.start < farthest.end) {
     farthest.conflict = current.conflict = true;
     conflicts.push({employeeId, rows:[farthest.rowNumber,current.rowNumber],
      overlapMinutes:Math.min(farthest.end,current.end) - current.start});
    }
    if (!farthest || current.end > farthest.end) farthest = current;
   }
   const conflictedCount = items.filter(item => item.conflict).length;
   const reconciled = !invalidCount && !conflictedCount;
   employees.push({employeeId, invalidCount, conflictedCount, reconciled,
    minutes:reconciled ? items.reduce((sum,x) => sum + x.minutes,0) : null,
    holidayMinutes:reconciled ? items.reduce((sum,x) => sum + x.holidayMinutes,0) : null});
  }
  return {ok:!invalid.length && !conflicts.length, shifts, employees, invalid, conflicts};
 }
 return {reconcile};
})();
if (typeof module !== 'undefined') module.exports = ShiftReconciliation;

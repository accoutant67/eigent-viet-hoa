'use strict';
const TaxCalendar=(()=>{
 const source='https://vanban.chinhphu.vn/?classid=1&docid=218690&orggroupid=2&pageid=27160';
 function candidate(input={}){
  const {obligation,frequency,period}=input;
  if(obligation!=='routine-tax-return'||typeof period!=='string')throw Error('Chỉ hỗ trợ hồ sơ khai thuế định kỳ thông thường; không phải hạn nộp tiền.');
  const m=frequency==='monthly'&&/^2026-(0[7-9]|1[0-2])$/.exec(period);
  const q=frequency==='quarterly'&&/^2026-Q([34])$/.exec(period);
  if(!m&&!q)throw Error('Chưa hỗ trợ kỳ này; phạm vi tháng 07–12 và quý 3–4 năm 2026.');
  const date=new Date(m?Date.UTC(2026,+m[1],20):Date.UTC(2026,+q[1]*3+1,0));
  return {candidateDate:date.toISOString().slice(0,10),finalDate:null,requiresReview:true,source,article:m?'Điều 10 khoản 2':'Điều 10 khoản 3',notice:'Mốc theo công thức, chưa kiểm ngày nghỉ, ngày làm bù, gia hạn hoặc ngoại lệ của người nộp thuế.'};
 }
 return {candidate};
})();
if(typeof module!=='undefined')module.exports=TaxCalendar;

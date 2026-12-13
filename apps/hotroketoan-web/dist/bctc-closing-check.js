'use strict';
// Internal B02 reconciliation only. No posting, statutory form, or account defaults.
const BctcClosingCheck=(()=>{
 const clean=x=>typeof x==='string'?x.normalize('NFC').trim():'';
 const valid=(x,max=160)=>clean(x)!==''&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
 const key=x=>clean(x).replace(/\s+/gu,' ').toUpperCase();
 const account=x=>typeof x==='string'&&/^[A-Z0-9][A-Z0-9._/-]{0,39}$/.test(key(x));
 const date=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 const exact=x=>typeof x==='bigint'?x:typeof x==='string'&&/^-?\d{1,24}$/.test(x)?BigInt(x):null;
 const closedYear=(s,e)=>{
  if(!date(s)||!date(e))return false;
  const d=new Date(s);const m=d.getUTCMonth(),n=d.getUTCDate();
  d.setUTCFullYear(d.getUTCFullYear()+1);
  return d.getUTCMonth()===m&&d.getUTCDate()===n&&new Date(+d-86400000).toISOString().slice(0,10)===e;
 };
 function verify(input={}){
  const {profile,b02,transfers,balance}=input??{};
  const issues=[],issue=(code,detail,row)=>issues.push({code,detail,...(row===undefined?{}:{row})});
  const result={ok:false,status:'blocked',issues,trace:[],profitAfterTax:null,posted:null,difference:null,endingDebit:null,endingCredit:null};
  const r=key(profile?.resultAccount),e=key(profile?.retainedAccount);
  if(!profile||profile.reviewed!==true||!['entity','regime','scope'].every(k=>valid(profile[k]))||!closedYear(profile.start,profile.end)||
     !account(profile.resultAccount)||!account(profile.retainedAccount)||r===e){
   issue('PROFILE','Cần xác nhận đơn vị, chế độ, phạm vi, năm tài chính đủ 12 tháng và hai tài khoản khác nhau.');
   return result;
  }
  const sources=[['B02',b02],['TRANSFERS',transfers],['BALANCE',balance]],refs=new Set();
  for(const [name,src] of sources){
   if(!src||src.reviewed!==true||!valid(src.ref,240)||!['entity','regime','scope','start','end'].every(k=>src[k]===profile[k])){
    issue(name+'_EVIDENCE','Thiếu nguồn đã duyệt, tham chiếu hoặc phạm vi cùng năm: '+name+'.');continue;
   }
   const k=key(src.ref);
   if(refs.has(k))issue('SOURCE_NOT_INDEPENDENT','B02, chứng từ kết chuyển và đối chiếu số dư cần tham chiếu riêng.');
   refs.add(k);
  }
  if(issues.length)return result;
  const pat=exact(b02.profitAfterTax);
  result.profitAfterTax=pat;
  if(pat===null)issue('B02_AMOUNT','Thiếu lợi nhuận sau thuế B02 dạng số nguyên VND; không tự gán bằng 0.');
  if(key(balance.account)!==r||balance.afterClosing!==true)issue('BALANCE_ACCOUNT','Phải lấy số dư của tài khoản xác định kết quả sau khi kết chuyển.');
  else{
   const debit=exact(balance.debit),credit=exact(balance.credit);
   result.endingDebit=debit;result.endingCredit=credit;
   if(debit===null||credit===null||debit<0n||credit<0n)issue('BALANCE_AMOUNT','Cần đủ số dư Nợ và Có sau kết chuyển, ghi 0 rõ ràng.');
   else if(debit!==0n||credit!==0n)issue('BALANCE_RESIDUAL','Tài khoản xác định kết quả vẫn còn dư Nợ hoặc Có; không bù trừ hai bên.');
  }
  if(transfers.complete!==true||!Array.isArray(transfers.rows)||transfers.rows.length>10000){
   issue('TRANSFER_SCOPE','Cần bộ dòng kết chuyển đầy đủ đã xác nhận, không giả định không có dòng là 0.');
   return result;
  }
  const ids=new Set();let posted=0n, bad=false;
  for(const [i,row] of transfers.rows.entries()){
   const n=i+1,id=key(row?.id),debit=key(row?.debit),credit=key(row?.credit),amount=exact(row?.amount);
   const fail=(code,detail)=>{bad=true;issue(code,detail,n);};
   if(!valid(row?.id,80)){fail('TRANSFER_ID','Thiếu mã dòng chứng từ kết chuyển.');continue;}
   if(ids.has(id)){fail('TRANSFER_DUPLICATE','Mã dòng kết chuyển bị lặp, không tự cộng.');continue;}
   ids.add(id);
   if(row.postedClosing!==true||!date(row.date)||row.date<profile.start||row.date>profile.end){fail('TRANSFER_PERIOD','Dòng chưa xác nhận là kết chuyển đã ghi sổ trong đúng kỳ.');continue;}
   const sign=debit===r&&credit===e?1n:debit===e&&credit===r?-1n:0n;
   if(!sign||amount===null||amount<=0n){fail('TRANSFER_PAIR','Dòng phải có đúng cặp tài khoản đã xác nhận và số tiền nguyên VND dương.');continue;}
   if(pat!==null&&(pat===0n||sign!==(pat<0n?-1n:1n))){fail('TRANSFER_DIRECTION','Chiều kết chuyển không phù hợp với lãi/lỗ B02; dòng đảo hoặc bút toán bù trừ cần rà ngoài bộ kiểm này.');continue;}
   posted+=sign*amount;
   result.trace.push({id:clean(row.id),line:n,date:row.date,debit,credit,amount,signed:sign*amount});
  }
  if(!bad){
   result.posted=posted;
   if(pat!==null){
    result.difference=posted-pat;
    if(!transfers.rows.length&&pat!==0n)issue('TRANSFER_MISSING','B02 khác 0 nhưng chưa có dòng kết chuyển.');
    else if(result.difference!==0n)issue('TRANSFER_MISMATCH','Tổng kết chuyển đã ghi sổ không khớp lợi nhuận sau thuế B02.');
   }
  }
  result.ok=issues.length===0;
  result.status=result.ok?'matched-internal':'blocked';
  return result;
 }
 return Object.freeze({verify});
})();
if(typeof module!=='undefined')module.exports=BctcClosingCheck;

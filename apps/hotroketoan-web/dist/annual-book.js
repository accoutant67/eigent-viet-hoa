'use strict';
// Internal annual account-to-report pipeline for approved, already-posted VND journals.
const AnnualBook=(()=>{
 const position=new Map(Object.entries({cash:'assets',receivable:'assets',inventory:'assets',ppe:'assets',accumDep:'assets',prepaid:'assets',otherAsset:'assets',payable:'liabilities',vatDue:'liabilities',taxDue:'liabilities',wagesDue:'liabilities',insuranceDue:'liabilities',otherLiability:'liabilities',capital:'equity',retained:'equity'}));
 const income=new Set(['sales','deductions','cost','financeIncome','financeCost','selling','admin','otherIncome','otherCost','incomeTax']);
 const flow=new Set(['operating','investing','financing']);
 const direct={operating:{D:['01','06'],C:['02','03','04','05','07']},investing:{D:['22','24','26','27'],C:['21','23','25']},financing:{D:['31','33'],C:['32','34','35','36']}};
 // TT133 B03 [22] can contain signed cash receipts and paid disposal costs.
 // A reviewed, independently sourced disposal scope is required for this exception.
 const disposalInScope=p=>p.policyRef==='TT133-SYNTHETIC'&&p.start==='2025-01-01'&&p.end==='2025-12-31';
 const cashCodes=Object.values(direct).flatMap(v=>[...v.D,...v.C]);
 const iso=s=>typeof s==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const code=s=>typeof s==='string'&&/^[A-Z0-9][A-Z0-9._/-]{0,59}$/.test(s);
 const money=v=>typeof v==='string'&&/^\d{1,18}$/.test(v)?BigInt(v):null;
 const sum=(arr,fn)=>arr.reduce((a,x)=>a+fn(x),0n);
 const year=(s,e)=>{if(!iso(s)||!iso(e))return false;const d=new Date(s);d.setUTCFullYear(d.getUTCFullYear()+1);return d.toISOString().slice(5,10)===s.slice(5,10)&&new Date(+d-86400000).toISOString().slice(0,10)===e;};
 const blocking=(code,ref,message)=>({ok:false,issues:[{code,ref,message}]});
 function build(spec){
  const {profile,accounts,journal,cashRegister,disposalCash}=spec??{};
  if(profile?.approved!==true||profile.currency!=='VND'||!code(profile.entityRef)||!code(profile.policyRef)||!year(profile.start,profile.end))return blocking('PERIOD','','Cần năm tài chính, đơn vị, chế độ đã duyệt và VND.');
  if(!Array.isArray(accounts)||!accounts.length||accounts.length>2000||!Array.isArray(journal)||!journal.length||journal.length>10000||
     cashRegister?.approved!==true||!code(cashRegister.ref)||cashRegister.ref===profile.journalRef||!code(profile.journalRef)||
     !Array.isArray(cashRegister.rows)||cashRegister.rows.length>10000||!['entityRef','start','end','currency'].every(k=>cashRegister[k]===profile[k]))
   return blocking('SOURCES','','Cần danh mục, nhật ký và sổ tiền đối chứng cùng đơn vị, cùng kỳ, có tham chiếu riêng.');
  const useDisposal=disposalInScope(profile), disposal=new Map();
  if(disposalCash!==undefined){
   if(!useDisposal||disposalCash?.approved!==true||disposalCash.form!=='B03-DNN-TT133-DIRECT'||
      !code(disposalCash.ref)||[profile.journalRef,cashRegister.ref].includes(disposalCash.ref)||
      !['entityRef','start','end','currency'].every(k=>disposalCash[k]===profile[k])||
      !Array.isArray(disposalCash.rows)||disposalCash.rows.length<1||disposalCash.rows.length>10000)
    return blocking('DISPOSAL_SCOPE','','Cần chứng từ tiền thanh lý độc lập đã duyệt, cùng đơn vị và kỳ TT133 thử.');
   for(const r of disposalCash.rows){
    const n=money(r?.amount), side=r?.kind==='receipt'?'D':r?.kind==='paidCost'?'C':null;
    if(!code(r?.id)||disposal.has(r.id)||!code(r.account)||!code(r.evidenceRef)||!side||n===null||n<=0n||
       !iso(r.date)||r.date<profile.start||r.date>profile.end)
     return blocking('DISPOSAL_PROOF',r?.id,'Dòng chứng từ thanh lý thiếu hoặc không hợp lệ.');
    disposal.set(r.id,{...r,n,side});
   }
  }
  const a=new Map(), vouchers=new Set(), expected=new Map(), audit=[];
  const cashByGroup={operating:0n,investing:0n,financing:0n},cashByCode=Object.fromEntries(cashCodes.map(k=>[k,0n]));
  for(const r of accounts){
   const d=money(r?.debit),c=money(r?.credit);
   if(!code(r?.id)||a.has(r.id)||d===null||c===null||(d>0n&&c>0n)||(!position.has(r.kind)&&!income.has(r.kind)&&r.kind!=='result')||(!position.has(r.kind)&&(d||c)))return blocking('ACCOUNT',r?.id,'Tài khoản chi tiết, nhóm hoặc số dư đầu kỳ không hợp lệ.');
   // In the pinned TT133 synthetic ledger only, 821 is the sole income-tax expense source.
   // A reviewed real chart must supply its own mapping; never treat this fixture as general rules.
   if(profile.policyRef==='TT133-SYNTHETIC'&&((r.id==='821')!==(r.kind==='incomeTax')))
    return blocking('B02_TAX_MAPPING',r.id,'Bộ đối chứng TT133 giả lập lấy chi phí thuế TNDN từ TK 821, không gộp vào chi phí quản lý hoặc lấy tài khoản khác thay.');
   a.set(r.id,{...r,opening:d-c,d:0n,c:0n,pre:0n});
  }
  for(const id of a.keys()){
   for(let end=3;end<id.length;end++){
    const parent=id.slice(0,end);
    if(a.has(parent)&&(/^\d+$/.test(id)||/[._/-]/.test(id[end])))return blocking('PARENT_CHILD',id,'Không trộn tài khoản cha và con.');
   }
  }
  const all=[...a.values()];
  if(sum(all,r=>r.opening)!==0n)return blocking('OPENING','','Dư Nợ và Có đầu năm không khớp.');
  for(const v of journal){
   if(!code(v?.id)||vouchers.has(v.id)||!iso(v.date)||v.date<profile.start||v.date>profile.end||
     !['regular','closing'].includes(v.phase)||!Array.isArray(v.legs)||v.legs.length<2||v.legs.length>60)
     return blocking('VOUCHER',v?.id,'Chứng từ lặp, kỳ sai hoặc thiếu dòng.');
   vouchers.add(v.id);let d=0n,c=0n;const legs=[],moneyLegs=[];
   for(const [idx,l] of v.legs.entries()){
    const acc=a.get(l?.account),n=money(l?.amount);
    if(!acc||n===null||n<=0n||!['D','C'].includes(l.side))return blocking('LEG',v.id,'Dòng thiếu tài khoản, vế hoặc số tiền hợp lệ.');
    const closingAllowed=income.has(acc.kind)||['result','retained'].includes(acc.kind);
    if((v.phase==='closing'&&!closingAllowed)||(v.phase==='regular'&&acc.kind==='result'))return blocking('PHASE',v.id,'Tài khoản không khớp với loại bút toán trước/sau kết chuyển.');
    if(l.side==='D')d+=n;else c+=n;
    const leg={id:v.id+'/'+(idx+1),date:v.date,account:acc.id,side:l.side,amount:n};
    legs.push({...leg,acc});if(acc.kind==='cash')moneyLegs.push(leg);
   }
   if(d!==c)return blocking('UNBALANCED',v.id,'Phát sinh Nợ và Có không bằng nhau.');
   if(v.phase==='closing'&&(!legs.some(l=>l.acc.kind==='result')||!legs.some(l=>l.acc.kind!=='result')))return blocking('CLOSING_PAIR',v.id,'Bút toán kết chuyển phải có tài khoản kết quả và tài khoản đối ứng.');
   if(moneyLegs.length){
    if(v.flow==='internal'){
     if(v.cashCode||legs.length!==2||moneyLegs.length!==2||moneyLegs[0].account===moneyLegs[1].account)return blocking('INTERNAL',v.id,'Chuyển tiền nội bộ cần hai tài khoản tiền khác nhau.');
    }else if(flow.has(v.flow)&&moneyLegs.length===1){
     const l=moneyLegs[0];
     if(useDisposal&&(v.cashCode==='22'||disposal.has(l.id))){
      const x=disposal.get(l.id);
      if(v.cashCode!=='22'||v.flow!=='investing'||!x||x.side!==l.side||x.n!==l.amount||x.date!==l.date||x.account!==l.account)
       return blocking('DISPOSAL_CASH',l.id,'Chỉ tiêu [22] phải khớp tiền thu/chi thanh lý đã xác nhận độc lập.');
      disposal.delete(l.id);
     }else if(!direct[v.flow][l.side].includes(v.cashCode))return blocking('CASH_CODE',v.id,'Mã lưu chuyển trực tiếp không khớp nhóm hoặc chiều tiền.');
     const signed=l.side==='D'?l.amount:-l.amount;
     cashByGroup[v.flow]+=signed;cashByCode[v.cashCode]+=signed;
    }
    else return blocking('CASH_CLASS',v.id,'Thiếu phân loại lưu chuyển đã duyệt hoặc chứng từ có nhiều chân tiền.');
    for(const l of moneyLegs)expected.set(l.id,{...l,cashCode:v.cashCode??null});
   }else if(v.flow||v.cashCode)return blocking('NONCASH',v.id,'Không gán dòng tiền cho chứng từ phi tiền tệ.');
   for(const {acc,side,amount,...l} of legs){
    acc[side.toLowerCase()]+=amount;
    if(v.phase==='regular')acc.pre+=side==='D'?amount:-amount;
    audit.push({...l,voucher:v.id,side,amount,phase:v.phase,flow:v.flow??'',cashCode:v.cashCode??null});
   }
  }
  if(disposal.size)return blocking('DISPOSAL_CASH',disposal.keys().next().value,'Chứng từ thanh lý chưa có dòng tiền tương ứng.');
  const seen=new Set();
  for(const row of cashRegister.rows){
   const ref=expected.get(row?.id);
   if(!ref||seen.has(row.id)||!['date','account','side'].every(k=>ref[k]===row[k])||ref.amount!==money(row.amount)||ref.cashCode!==(row.cashCode??null))
    return blocking('CASH_REGISTER',row?.id,'Dòng tiền không khớp nguồn độc lập.');
   seen.add(row.id);
  }
  if(seen.size!==expected.size)return blocking('CASH_REGISTER','','Sổ tiền đối chứng thiếu dòng.');
  for(const r of all){
   r.ending=r.opening+r.d-r.c;
   if((income.has(r.kind)||r.kind==='result')&&r.ending!==0n)return blocking('UNCLOSED',r.id,'Tài khoản kết quả hoặc doanh thu/chi phí còn số dư.');
  }
  const val=(g,f)=>sum(all.filter(r=>r.kind===g),r=>r[f]);
  const totals={};
  for(const f of ['opening','ending']){
   const at=g=>sum(all.filter(r=>position.get(r.kind)===g),r=>r[f]);
   totals[f]={assets:at('assets'),liabilities:-at('liabilities'),equity:-at('equity'),cash:val('cash',f)};
   if(totals[f].assets!==totals[f].liabilities+totals[f].equity)return blocking('B01','','Tổng tài sản lệch nợ và vốn.');
  }
  const sale=-val('sales','pre'),net=sale-val('deductions','pre'),cost=val('cost','pre'),gross=net-cost,admin=val('admin','pre');
  const operating=gross-val('financeIncome','pre')-val('financeCost','pre')-val('selling','pre')-admin;
  const pretax=operating-val('otherIncome','pre')-val('otherCost','pre'),tax=val('incomeTax','pre'),pat=pretax-tax;
  const transfer=sum(all.filter(r=>r.kind==='retained'),r=>-(r.ending-r.opening-r.pre));
  if(transfer!==pat)return blocking('B02_CLOSING','','Lợi nhuận sau thuế không khớp số kết chuyển vào lợi nhuận giữ lại.');
  const move=sum([...flow],k=>cashByGroup[k]);
  if(totals.opening.cash+move!==totals.ending.cash)return blocking('B03_B01','','Tiền cuối kỳ LCTT lệch tiền trên B01; không tự bù.');
  return {ok:true,issues:[],scope:profile,totals,
   income:{sales:sale,netSales:net,cost,gross,admin,operating,pretax,tax,pat},
   cash:{...cashByGroup,indicators:cashByCode,opening:totals.opening.cash,move,ending:totals.ending.cash},
   accounts:all.map(({id,kind,opening,d,c,ending})=>({id,kind,opening,d,c,ending})),audit};
 }
 return {build};
})();
if(typeof module!=='undefined')module.exports=AnnualBook;

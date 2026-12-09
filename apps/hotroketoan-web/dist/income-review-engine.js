'use strict';
// Internal profit-and-loss reconciliation only. Never infer legal account groups or tax.
const IncomeReview = (() => {
 const groups=Object.freeze({
  SALES: 'CREDIT', SALES_REDUCTIONS: 'DEBIT', COST_OF_SALES: 'DEBIT',
  FINANCIAL_INCOME: 'CREDIT', FINANCIAL_EXPENSE: 'DEBIT',
  SELLING_EXPENSE: 'DEBIT', ADMIN_EXPENSE: 'DEBIT',
  OTHER_INCOME: 'CREDIT', OTHER_EXPENSE: 'DEBIT',
  CURRENT_TAX: 'DEBIT', DEFERRED_TAX: 'DEBIT'
 });
 const ids=Object.freeze(Object.keys(groups)), taxIds=new Set(['CURRENT_TAX','DEFERRED_TAX']);
 const hasGroup=g=>typeof g==='string'&&Object.hasOwn(groups,g);
 const account=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9._/-]{0,39}$/i.test(s.trim())?s.trim().toUpperCase():'';
 const reference=s=>typeof s==='string'&&s.trim().length>0&&s.length<=240&&!/[\u0000-\u001f\u007f]/.test(s);
 const refKey=s=>s.normalize('NFC').trim().replace(/\s+/gu,' ').toUpperCase();
 // Read one posting level only; a heading and its child both carrying
 // movements can double-count even if the control totals also include both.
 function activeAncestor(code,active){
  // A detailed numeric account can carry an additional branch suffix (e.g. 5111-01).
  // The numeric stem is still hierarchical; do not infer ancestry from bare alphanumeric codes.
  const stem=code.match(/^(\d{3,})(?=$|[._/-][A-Z0-9])/)?.[1]??'';
  for(let i=3;i<code.length;i++){
   const prefix=code.slice(0,i),next=code[i];
   if(active.has(prefix)&&(i<stem.length||(/[._/-]/.test(next)&&/[A-Z0-9]/.test(code[i+1]||''))))return prefix;
  }
  return '';
 }
 const digits=s=>typeof s==='string'&&/^\d{1,22}$/.test(s);
 const P='POSTED_PRE_CLOSE'; // Approved movements after adjustments but excluding closing entries.
 // Review-only cutoff: one qualifying trade reduction, originally a sale in
 // the immediately preceding calendar FY. No filing rules or ledger writeback.
 const cutoffDate=x=>typeof x==='string'&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(x)&&
   Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 function checkTradeCutoff(proof,approval,postingRefs,controls,reported,issue){
  const flag=(code,message)=>issue(code,'cutoff',0,message,'SALES_REDUCTIONS');
  const {reviewed,regime,scopeRef,reportYear,onlyQualifyingReduction,kind,sale,event,issuance}=proof??{};
  const sources=[sale,event,issuance];
  if(reviewed!==true||regime!=='TT133-2016'||scopeRef!==approval.scopeRef||
     typeof reportYear!=='string'||!/^20[0-9]{2}$/.test(reportYear)||Number(reportYear)<2001||
     approval.periodRef!==reportYear+'-01-01/'+reportYear+'-12-31'||onlyQualifyingReduction!==true||
     !['TRADE_ALLOWANCE','TRADE_DISCOUNT','SALES_RETURN'].includes(kind)||
     sources.some(s=>s?.timezone!=='Asia/Ho_Chi_Minh'||!cutoffDate(s.on)||!reference(s.ref))||
     sale.on.slice(0,4)!==String(Number(reportYear)-1)||
     [event,issuance].some(s=>s.on.slice(0,4)!==reportYear)||
     !digits(event.amount)||BigInt(event.amount)<=0n){
   flag('TRADE_CUTOFF_EVIDENCE','Cần đúng phạm vi TT133 năm dương lịch, ca giảm trừ duy nhất đã xác nhận, số tiền và ba chứng từ ngày giờ Việt Nam.');
   return;
  }
  const seen=new Set([...postingRefs,...controls.filter(c=>reference(c.ref)).map(c=>refKey(c.ref))]);
  for(const source of sources){
   const key=refKey(source.ref);
   if(seen.has(key)){
    flag('TRADE_CUTOFF_NOT_INDEPENDENT','Tham chiếu của chứng từ bán, phát sinh giảm trừ và phát hành phải riêng, không dùng lại nguồn số liệu đang kiểm.');
    return;
   }
   seen.add(key);
  }
  if(event.on===issuance.on){
   flag('TRADE_CUTOFF_SAME_DAY','Phát sinh cùng ngày phát hành: bản thử không đủ thứ tự thời điểm, giữ để soát xét.');
   return;
  }
  const expected=event.on<issuance.on?0n:BigInt(event.amount);
  if(reported!==expected)
   flag('TRADE_CUTOFF_MISMATCH','Số giảm trừ năm đang kiểm không khớp kỳ của chứng từ. Không tự chuyển số sang kỳ khác.');
 }
 /**
  * movements: [{account, debit, credit, ref}], one row per detailed account; amounts strings VND.
  * mapping: [{account, group}], signed group selection must be checked against applicable policy.
  * controls: [{group,state:'ROWS'|'ZERO'|'UNKNOWN',debit,credit,ref}].
  * ROWS needs matching independent gross debit/credit totals, ZERO explicitly needs '0'/'0'.
  * UNKNOWN is allowed only on a tax group, without amount or posted row.
  * approval: {mappingReviewed:true,evidenceReviewed:true,basis:'POSTED_PRE_CLOSE',scopeRef,periodRef}.
  * ref is an internal evidence/schedule locator, not an assertion that the module verifies vouchers.
  */
 function review({movements=[],mapping=[],controls=[],approval={},tradeReductionCutoff}={}){
  const issues=[],trace=[], reporting={}, map=new Map(), source=new Set(), active=new Map(), movementRefs=new Set(), check=new Map();
  const actual=new Map(ids.map(g=>[g,{debit:0n,credit:0n,rows:0}]));
  const issue=(code,section,line,message,key=null)=>issues.push({code,section,line,key,message});
  if(approval.mappingReviewed!==true)issue('MAPPING_NOT_APPROVED','approval',0,'Chưa duyệt phân loại tài khoản.');
  if(approval.evidenceReviewed!==true||approval.basis!==P||!reference(approval.periodRef)||!reference(approval.scopeRef))
   issue('SOURCE_NOT_APPROVED','approval',0,'Cần chốt phạm vi, kỳ và xác nhận sổ đã kiểm chứng từ, đã chỉnh cuối kỳ nhưng chưa gồm bút toán kết chuyển.');
  for(const [i,m] of mapping.entries()){
   const k=account(m.account),n=i+1;
   if(!k){issue('MAPPING_ACCOUNT','mapping',n,'Mã tài khoản không hợp lệ.');continue;}
   if(map.has(k)){issue('MAPPING_DUPLICATE','mapping',n,'Một tài khoản không được phân loại nhiều lần.',k);continue;}
   map.set(k,{g:m.group,n});
   if(!hasGroup(m.group))issue('MAPPING_GROUP','mapping',n,'Nhóm chưa được hỗ trợ; không tự suy nhóm.',k);
  }
  for(const [i,m] of movements.entries()){
   const k=account(m.account),n=i+1;
   if(!k){issue('SOURCE_ACCOUNT','movement',n,'Mã tài khoản không hợp lệ.');continue;}
   if(source.has(k)){issue('SOURCE_DUPLICATE','movement',n,'Tài khoản lặp trong nguồn; không cộng hai lần.',k);continue;}
   source.add(k);
   if(!reference(m.ref)){issue('SOURCE_REFERENCE','movement',n,'Thiếu tham chiếu sổ, chứng từ hoặc bảng chi tiết.',k);continue;}
   if(!digits(m.debit)||!digits(m.credit)){issue('SOURCE_AMOUNT','movement',n,'Phát sinh Nợ và Có phải là số nguyên VND không âm; không được để trống.',k);continue;}
   const debit=BigInt(m.debit),credit=BigInt(m.credit);
   if(!debit&&!credit){issue('SOURCE_EMPTY_ROW','movement',n,'Dòng không có phát sinh; xác nhận số 0 qua bảng đối chiếu nhóm.',k);continue;}
   active.set(k,n);movementRefs.add(refKey(m.ref));
   const resolved=map.get(k);
   if(!resolved){issue('MAPPING_MISSING','movement',n,'Chưa có phân loại cho tài khoản phát sinh.',k);continue;}
   if(!hasGroup(resolved.g))continue;
   const a=actual.get(resolved.g);
   a.debit+=debit;a.credit+=credit;a.rows++;
   trace.push({account:k,group:resolved.g,amount:net(resolved.g,debit,credit),debit,credit,sourceLine:n,mappingLine:resolved.n,ref:m.ref.trim()});
  }
  for(const [k,n] of active){
   const parent=activeAncestor(k,active);
   if(parent)issue('SOURCE_ACCOUNT_LEVELS','movement',n,'Tài khoản tổng hợp '+parent+' (dòng '+active.get(parent)+') và tài khoản chi tiết '+k+' đều có phát sinh. Chọn một cấp nguồn, không tự bỏ hoặc cộng hai cấp.',k);
  }
  for(const [k,m] of map)if(!source.has(k))issue('MAPPING_UNUSED','mapping',m.n,'Tài khoản phân loại không xuất hiện trong dữ liệu phát sinh.',k);
  for(const [i,c] of controls.entries()){
   const g=c.group,n=i+1;
   if(!hasGroup(g)){issue('CONTROL_GROUP','control',n,'Mã nhóm đối chiếu không hợp lệ.');continue;}
   if(check.has(g)){issue('CONTROL_DUPLICATE','control',n,'Nhóm đối chiếu bị lặp.',g);continue;}
   check.set(g,{c,n});
  }
  for(const g of ids){
   const a=actual.get(g),m=check.get(g);
   reporting[g]={state:'UNRESOLVED',amount:null,debit:a.debit,credit:a.credit,rows:a.rows,controlRef:null};
   const r=reporting[g];
   if(!m){issue('CONTROL_MISSING','control',0,'Thiếu trạng thái và số đối chiếu riêng của nhóm.',g);continue;}
   const {c,n}=m,flag=(code,message)=>issue(code,'control',n,message,g);
   if(!reference(c.ref)){flag('CONTROL_REFERENCE','Thiếu tham chiếu nguồn độc lập hoặc lý do chưa xác định.');continue;}
   if(c.state==='UNKNOWN'){
    if(!taxIds.has(g)||a.rows||!empty(c.debit)||!empty(c.credit)){flag('CONTROL_UNKNOWN','Chỉ thuế TNDN chưa rõ và chưa có phát sinh mới được để chưa xác định, không điền số.');continue;}
    r.state='UNKNOWN';r.controlRef=c.ref.trim();continue;
   }
   if(movementRefs.has(refKey(c.ref))){flag('CONTROL_NOT_INDEPENDENT','Mã nguồn đối chiếu trùng tham chiếu dòng phát sinh; cần nguồn đối chiếu riêng.');continue;}
   if(!['ZERO','ROWS'].includes(c.state)||!digits(c.debit)||!digits(c.credit)){flag('CONTROL_FORMAT','Nhập trạng thái ROWS/ZERO và đủ phát sinh Nợ/Có đã xác nhận.');continue;}
   const d=BigInt(c.debit),k=BigInt(c.credit);
   if(c.state==='ZERO'&&(a.rows||d||k)){flag('CONTROL_ZERO_CONFLICT','Không thể xác nhận số 0 khi nguồn hoặc số đối chiếu có phát sinh.');continue;}
   if(c.state==='ROWS'&&!a.rows){flag('CONTROL_EXPECT_ROWS','Đối chiếu khai có dòng nhưng không tìm thấy tài khoản nhóm trong nguồn.');continue;}
   if(d!==a.debit||k!==a.credit){flag('CONTROL_MISMATCH','Tổng phát sinh Nợ/Có không khớp bảng đối chiếu; không tự chèn chênh lệch.');continue;}
   r.state=c.state;r.amount=net(g,d,k);r.controlRef=c.ref.trim();
  }
  if(!issues.length&&tradeReductionCutoff!==undefined)
   checkTradeCutoff(tradeReductionCutoff,approval,movementRefs,controls,reporting.SALES_REDUCTIONS.amount,issue);
  if(issues.length)return {out:false,mode:'BLOCKED',report:null,groupStatus:reporting,issues,trace};
  const n=g=>reporting[g].amount;
  const netSales=n('SALES')-n('SALES_REDUCTIONS');
  const gross=netSales-n('COST_OF_SALES');
  const operations=gross+n('FINANCIAL_INCOME')-n('FINANCIAL_EXPENSE')-n('SELLING_EXPENSE')-n('ADMIN_EXPENSE');
  const other=n('OTHER_INCOME')-n('OTHER_EXPENSE');
  const pretax=operations+other;
  const taxComplete=n('CURRENT_TAX')!==null&&n('DEFERRED_TAX')!==null;
  // Independent identity from posted legs, not from report subtotals.
  const signed=(groupsToCheck)=>groupsToCheck.reduce((amount,g)=>amount+actual.get(g).credit-actual.get(g).debit,0n);
  const tax=taxComplete?n('CURRENT_TAX')+n('DEFERRED_TAX'):null, aftertax=taxComplete?pretax-tax:null;
  if(signed(ids.filter(g=>!taxIds.has(g)))!==pretax||(taxComplete&&signed(ids)!==aftertax)){
   issue('NET_RECONCILE','report',0,'Lợi nhuận không khớp tổng phát sinh ròng theo dữ liệu nguồn.');
   return {out:false,mode:'BLOCKED',report:null,groupStatus:reporting,issues,trace};
  }
  return {out:true,mode:taxComplete?'INTERNAL_AFTER_TAX':'PRE_TAX_ONLY',groupStatus:reporting,issues,trace,
   report:{netSales,gross,operations,other,pretax,currentTax:n('CURRENT_TAX'),deferredTax:n('DEFERRED_TAX'),tax,aftertax}};
 }
 const empty=x=>x===undefined||x===null||x==='';
 const net=(g,d,c)=>groups[g]==='DEBIT'?d-c:c-d;
 return {ids,groups,review};
})();
if(typeof module!=='undefined')module.exports=IncomeReview;

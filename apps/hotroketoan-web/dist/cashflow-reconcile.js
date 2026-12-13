'use strict';
const CashflowReconcile=(()=>{
// Internal reconciliation, not a statutory B03-DN output or source of classifications.
const classes=['operating','investing','financing'];
const cashCategories=new Set([...classes,'internal']);
const allocations=new Set([...cashCategories,'noncash']);
const validId=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/.test(v);
const id=v=>typeof v==='string'?v.toUpperCase():'';
const date=v=>{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!/^20/.test(v))return false;
 const ms=Date.parse(v+'T00:00:00Z');return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===v;
};
const amount=(v,allowZero=false)=>{
 if(typeof v!=='string'||!/^\d{1,18}$/.test(v))return null;
 const n=BigInt(v);
 return n>0n||allowZero?n:null;
};
function reconcile(input){
 const rows=input?.rows, b01=input?.b01, scope=input?.period, errors=[];
 const add=(line,code,message)=>errors.push({line,code,message});
 if(!scope||!date(scope.start)||!date(scope.end)||scope.start>scope.end)add(0,'BAD_PERIOD','Cần ngày đầu và cuối kỳ hợp lệ.');
 if(input?.complete!==true||!validId(input?.sourceRef))add(0,'UNCONFIRMED_SOURCE','Xác nhận nguồn đã bao quát đủ biến động tiền trong kỳ và ghi mã tham chiếu.');
 if(!b01||b01.approved!==true||!validId(b01.sourceRef)||!validId(b01.cashScopeRef))add(0,'UNCONFIRMED_B01','Cần số dư B01 đã duyệt và mã phạm vi tiền/tiền tương đương.');
 if(!b01||b01.currency!=='VND'||b01.start!==scope?.start||b01.end!==scope?.end||b01.cashScopeRef!==input?.cashScopeRef||!validId(input?.cashScopeRef))
  add(0,'B01_SCOPE_MISMATCH','B01 và nguồn biến động phải cùng kỳ, phạm vi tiền và đơn vị VND.');
 if(b01&&id(b01.sourceRef)===id(input?.sourceRef))add(0,'B01_NOT_INDEPENDENT','Mã nguồn B01 phải khác mã nguồn biến động.');
 const opening=amount(b01?.opening,true),closing=amount(b01?.closing,true);
 if(opening===null||closing===null)add(0,'BAD_B01_BALANCE','Số dư đầu/cuối VND phải được nhập riêng; không mặc định ô trống là 0.');
 if(!Array.isArray(rows)||rows.length>10000)add(0,'BAD_ROWS','Cần danh sách tối đa 10.000 dòng; danh sách rỗng chỉ dùng khi đã xác nhận đầy đủ.');
 const register=input?.register;
 const lineProof=register?.bankLinesReviewed!==undefined||register?.bankEvidenceRef!==undefined||
   (Array.isArray(register?.rows)&&register.rows.some(r=>r?.bankTxnRef!==undefined))||
   (Array.isArray(rows)&&rows.some(r=>r?.bankTxnRef!==undefined));
 if(lineProof&&(!register||register.bankLinesReviewed!==true||!validId(register.bankEvidenceRef)||
   [input?.sourceRef,b01?.sourceRef,register.sourceRef,register.classificationRef,register.transferProofRef].map(id).includes(id(register.bankEvidenceRef))))
  add(0,'CASH_LINE_SCOPE','Cần nguồn giao dịch gốc đã duyệt, tham chiếu riêng cho đối chiếu mã dòng tiền.');
 if(errors.length)return {ok:false,errors};

 const rawLines=new Set(),registerRawLines=new Set();
 const rawKey=(account,ref)=>JSON.stringify([id(account),id(ref)]);
 const totals=Object.fromEntries(classes.map(k=>[k,{in:0n,out:0n,net:0n}]));
 const excluded={noncash:0,internal:0},internal=new Map(),paired=new Map(),seen=new Set(),audit=[],actual=new Map();
 for(const [i,r] of rows.entries()){
  const line=i+1;
  if(!r||!validId(r.id)){add(line,'BAD_ID','Thiếu mã dòng nguồn duy nhất.');continue;}
  const key=id(r.id);
  if(seen.has(key)){add(line,'DUPLICATE_ID','Trùng mã dòng nguồn.');continue;}
  seen.add(key);
  if(!date(r.date)||r.date<scope.start||r.date>scope.end){add(line,'OUT_OF_PERIOD','Ngày dòng không hợp lệ hoặc ngoài kỳ.');continue;}
  if(r.approved!==true||!validId(r.evidenceRef)||!allocations.has(r.category)){
   add(line,'UNVERIFIED_CLASS','Cần nhóm lưu chuyển do người dùng xác nhận cùng mã bằng chứng; không suy từ diễn giải.');continue;
  }
  if(r.category==='noncash'){
   if(r.cashAccount||r.direction||r.transferId||r.bankTxnRef!==undefined||amount(r.amount,true)!==0n){
    add(line,'NONCASH_CONTRADICTION','Dòng phi tiền tệ phải xác nhận 0 VND biến động tiền và không có tài khoản tiền, chiều tiền hoặc mã chuyển.');continue;
   }
   excluded.noncash++;
   audit.push({line,id:r.id,category:r.category,date:r.date,evidenceRef:r.evidenceRef,included:false});
   continue;
  }
  const n=amount(r.amount);
  if(n===null||(r.direction!=='in'&&r.direction!=='out')||!validId(r.cashAccount)){
   add(line,'BAD_CASH_MOVE','Dòng tiền cần chiều vào/ra, tài khoản tiền và số VND nguyên dương.');continue;
  }
  if(lineProof){
   if(!validId(r.bankTxnRef)){add(line,'CASH_LINE_REF','Thiếu mã giao dịch gốc theo tài khoản.');continue;}
   const ref=rawKey(r.cashAccount,r.bankTxnRef);
   if(rawLines.has(ref)){add(line,'CASH_LINE_DUPLICATE','Một dòng tiền gốc trong cùng tài khoản không được tính lại, dù khác mã sổ, chiều hoặc nhóm.');continue;}
   rawLines.add(ref);
  }
  actual.set(key,{line,date:r.date,account:id(r.cashAccount),direction:r.direction,n,category:r.category,rawRef:id(r.bankTxnRef)});
  if(r.category==='internal'){
   if(!validId(r.transferId)){add(line,'MISSING_TRANSFER','Cần mã ghép chuyển tiền nội bộ.');continue;}
   const transfer=id(r.transferId);
   if(!internal.has(transfer))internal.set(transfer,[]);
   internal.get(transfer).push({line,id:r.id,direction:r.direction,n,account:id(r.cashAccount),date:r.date,evidenceRef:r.evidenceRef,bankTxnRef:r.bankTxnRef});
   continue;
  }
  if(r.transferId){add(line,'CONFLICTING_TRANSFER','Không tính vào B03 dòng vừa mang mã chuyển nội bộ vừa thuộc nhóm lưu chuyển.');continue;}
  totals[r.category][r.direction]+=n;
  totals[r.category].net+=r.direction==='in'?n:-n;
  audit.push({line,id:r.id,category:r.category,date:r.date,evidenceRef:r.evidenceRef,...(lineProof?{bankTxnRef:r.bankTxnRef}:{}),amount:n,direction:r.direction,included:true});
 }
 for(const [transfer, legs] of internal){
  const [a,b]=legs;
  if(legs.length!==2||a.account===b.account||a.direction===b.direction||a.n!==b.n){
   for(const leg of legs)add(leg.line,'UNBALANCED_TRANSFER','Chuyển nội bộ '+transfer+' phải có hai chân đối chiều, cùng tiền, khác tài khoản.');
   continue;
  }
  excluded.internal+=2;
  paired.set(id(a.id),id(b.id));
  paired.set(id(b.id),id(a.id));
  for(const leg of legs)audit.push({line:leg.line,id:leg.id,category:'internal',date:leg.date,evidenceRef:leg.evidenceRef,...(lineProof?{bankTxnRef:leg.bankTxnRef}:{}),transferId:transfer,included:false});
 }
 if(errors.length)return {ok:false,...(lineProof?{registerVerified:false,cashLinesVerified:false}:{}),errors};
 // An independently reviewed register catches offsetting omissions even when ending cash matches.
 let transferPairsVerified=false;
 if(register!==undefined){
  if(!register||register.approved!==true||!validId(register.sourceRef)||
     [id(input.sourceRef),id(b01.sourceRef)].includes(id(register.sourceRef))||
     register.start!==scope.start||register.end!==scope.end||register.currency!=='VND'||
     register.cashScopeRef!==input.cashScopeRef||!Array.isArray(register.rows)||register.rows.length>10000){
   add(0,'CASH_REGISTER_SCOPE','Sổ tiền phải được duyệt, dùng nguồn riêng và khớp kỳ, đơn vị tiền, phạm vi.');
  }else{
   const expected=new Set(), proofPairs=new Map();
   const scopeClasses=register.categoriesReviewed!==undefined||register.classificationRef!==undefined||
      register.rows.some(r=>r?.category!==undefined);
   if(scopeClasses&&(register.categoriesReviewed!==true||!validId(register.classificationRef)||
      [id(input.sourceRef),id(b01.sourceRef),id(register.sourceRef)].includes(id(register.classificationRef))))
    add(0,'CASH_CLASS_SOURCE','Cần đối chứng phân loại đã duyệt từ chứng từ riêng, không dùng chung mã với sổ tiền, bộ tổng hợp hoặc B01.');
   const proofScope=register.transferPairsReviewed!==undefined||register.transferProofRef!==undefined||
      register.rows.some(r=>r?.transferGroup!==undefined);
   const proofReady=proofScope&&register.transferPairsReviewed===true&&scopeClasses&&
      register.categoriesReviewed===true&&validId(register.transferProofRef)&&
      ![input.sourceRef,b01.sourceRef,register.sourceRef,register.classificationRef].map(id).includes(id(register.transferProofRef));
   if(proofScope&&!proofReady)
    add(0,'TRANSFER_PROOF_SOURCE','Cần chứng từ ghép chuyển tiền đã duyệt, dùng mã riêng với các nguồn soát xét.');
   for(const [i,r] of register.rows.entries()){
    const key=id(r?.id), n=amount(r?.amount);
    if(!validId(r?.id)||!validId(r?.cashAccount)||!date(r?.date)||r.date<scope.start||r.date>scope.end||
       !['in','out'].includes(r.direction)||n===null||expected.has(key)){
     add(i+1,'CASH_REGISTER_ROW','Dòng sổ tiền thiếu thông tin, ngoài kỳ hoặc trùng mã.');continue;
    }
    expected.add(key);
    if(lineProof){
     if(!validId(r.bankTxnRef)){add(i+1,'CASH_LINE_REF','Dòng đối chiếu thiếu mã giao dịch gốc theo tài khoản.');continue;}
     const ref=rawKey(r.cashAccount,r.bankTxnRef);
     if(registerRawLines.has(ref)){add(i+1,'CASH_LINE_REGISTER_DUPLICATE','Lặp mã giao dịch gốc của tài khoản trong bảng đối chiếu.');continue;}
     registerRawLines.add(ref);
    }
    if(scopeClasses&&!cashCategories.has(r.category)){
     add(i+1,'CASH_CLASS_INCOMPLETE','Thiếu nhóm lưu chuyển đã đối chứng ở dòng: '+r.id+'.');
    }
    if(proofReady&&r.category==='internal'){
     if(!validId(r.transferGroup))add(i+1,'TRANSFER_PROOF_MISSING','Thiếu mã chứng từ ghép hai chân chuyển tiền: '+r.id+'.');
     else{
      const grp=id(r.transferGroup);
      if(!proofPairs.has(grp))proofPairs.set(grp,[]);
      proofPairs.get(grp).push({key,line:i+1,date:r.date,direction:r.direction,account:id(r.cashAccount),n});
     }
    }else if(proofReady&&r.transferGroup!==undefined){
     add(i+1,'TRANSFER_PROOF_EXTRA','Chứng từ ghép chuyển nội bộ không được gắn vào khoản thanh toán bên ngoài.');
    }
    const row=actual.get(key);
    if(!row)add(i+1,'CASH_REGISTER_MISSING','Thiếu dòng sổ tiền: '+r.id+'.');
    else if(row.date!==r.date||row.account!==id(r.cashAccount)||row.direction!==r.direction||row.n!==n)
     add(row.line,'CASH_REGISTER_MISMATCH','Dòng không khớp ngày, tài khoản, chiều hoặc số tiền với sổ.');
    else if(lineProof&&row.rawRef!==id(r.bankTxnRef))
     add(row.line,'CASH_LINE_REF_MISMATCH','Mã giao dịch gốc không trùng hai nguồn.');
    else if(scopeClasses&&cashCategories.has(r.category)&&row.category!==r.category)
     add(row.line,'CASH_CLASS_MISMATCH','Nhóm lưu chuyển không khớp chứng từ phân loại độc lập ở dòng: '+r.id+'.');
   }
   for(const [key,r] of actual)if(!expected.has(key))add(r.line,'CASH_REGISTER_EXTRA','Dòng tiền không có trong sổ đối chiếu.');
   if(proofReady){
    for(const group of proofPairs.values()){
     const [a,b]=group;
     if(group.length!==2||a.date!==b.date||a.direction===b.direction||a.account===b.account||a.n!==b.n){
      add(a.line,'TRANSFER_PROOF_SCOPE','Chỉ kiểm được hai chân cùng ngày, cùng số tiền, đối chiều và khác tài khoản.');
     }else if(paired.get(a.key)!==b.key||paired.get(b.key)!==a.key){
      add(a.line,'TRANSFER_PROOF_MISMATCH','Hai chân được ghép khác với chứng từ đối chứng, không được loại trừ như cặp đã xác nhận.');
     }
    }
    transferPairsVerified=paired.size>0&&errors.length===0;
   }
  }
 }
 if(lineProof&&errors.length)return {ok:false,registerVerified:false,cashLinesVerified:false,errors};
 const movement=classes.reduce((n,k)=>n+totals[k].net,0n);
 const calculatedClosing=opening+movement,difference=closing-calculatedClosing;
 if(difference!==0n)add(0,'UNBALANCED_B01','Số dư tính lại không khớp B01. Không tự tạo dòng cân đối.');
 return {ok:errors.length===0,...(lineProof?{cashLinesVerified:errors.length===0}:{}),registerVerified:register!==undefined&&errors.length===0,transferPairsVerified:transferPairsVerified&&errors.length===0,errors,opening,closing,calculatedClosing,difference,movement,totals,excluded,
  evidence:{movement:input.sourceRef,b01:b01.sourceRef,cashScopeRef:input.cashScopeRef,...(lineProof?{bankEvidence:register.bankEvidenceRef}:{})},audit:audit.sort((a,b)=>a.line-b.line)};
}
return {classes,reconcile};
})();
if(typeof module!=='undefined')module.exports=CashflowReconcile;

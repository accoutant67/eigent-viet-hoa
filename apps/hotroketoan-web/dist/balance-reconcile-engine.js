'use strict';
// Internal reconciliation only. The reviewer supplies account-to-group mapping.
const BalanceReconcile = (() => {
 const sourceCols=['tai_khoan','du_no_dau','du_co_dau','phat_sinh_no','phat_sinh_co','du_no_cuoi','du_co_cuoi'];
 const mappingCols=['tai_khoan','nhom','tinh_chat'];
 const groups=['TAI_SAN','NO_PHAI_TRA','VON_CHU_SO_HUU'];
 const closedGroup='KQKD_DA_KET_CHUYEN';
 const isCode=s=>/^[A-Z0-9][A-Z0-9._/-]{0,39}$/.test(s);
 // A source must contain one posting level. Numeric account ancestors
 // (112 / 1121) and explicit subaccount separators (112 / 112-01)
 // are ambiguous if both have amounts. Never discard one automatically.
 function activeAncestor(code, active){
  for(let i=3;i<code.length;i++){
   const prefix=code.slice(0,i), next=code[i];
   if(!active.has(prefix))continue;
   if((/^\d{3,}$/.test(prefix)&&/^\d+$/.test(code))||(/[._/-]/.test(next)&&/[A-Z0-9]/.test(code[i+1]||'')))return prefix;
  }
  return '';
 }
 const sumKeys=[1,2,3,4,5,6];
 const uniqueRow=(a,r,line)=>Object.fromEntries([...a.map((k,j)=>[k,r[j].trim()]),['line',line]]);
 function parse(text,columns,csv){
  const parsed=csv(text),rows=parsed.map((r,i)=>({r,i})).filter(({r})=>r.some(s=>s.trim()!==''));
  if(rows.length<2||rows.length>10002)throw Error('CSV phải có tiêu đề và từ 1 đến 10.000 tài khoản, có thể kèm dòng TONG.');
  const hdr=rows[0].r.map(s=>s.trim().toLowerCase());
  if(hdr.length!==columns.length||columns.some(col=>hdr.filter(x=>x===col).length!==1))throw Error('Sai tiêu đề: '+columns.join(', '));
  return rows.slice(1).map(({r,i})=>{
   if(r.length!==hdr.length)throw Error('Sai số cột tại dòng CSV '+(i+1)+'.');
   return uniqueRow(columns,columns.map(c=>r[hdr.indexOf(c)]),i+1);
  });
 }
 function amount(s){
  // BigInt preserves amounts exactly; upper bound applies per cell only.
  if(typeof s!=='string'||!/^\d{1,22}$/.test(s))throw Error('Mọi cột số phải là số nguyên VND không âm; ghi 0 rõ ràng, không để trống.');
  return BigInt(s);
 }
 function reconcile(source,mapping,{mappingApproved=false}={}){
  const issues=[], trace=[], closedProfitLoss=[], cats=new Map(groups.map(g=>[g,{opening:0n,closing:0n}]));
  const issue=(code,tab,line,account,message)=>issues.push({code,tab,line,account,message});
  const maps=new Map(),accounts=new Set();
  if(mappingApproved!==true)issue('MAP_APPROVAL','mapping',0,null,'Phải xác nhận đã rà soát bảng phân loại đã nạp.');
  if(!mapping.length)issue('MAP_EMPTY','mapping',0,null,'Thiếu bảng phân loại.');
  if(!source.length)issue('SOURCE_EMPTY','trial-balance',0,null,'Thiếu bảng cân đối phát sinh.');
  for(const m of mapping){
   const k=String(m.tai_khoan??'').toUpperCase();
   if(!isCode(k)||k==='TONG'){issue('MAP_CODE','mapping',m.line,k,'Mã tài khoản phân loại không hợp lệ.');continue;}
   if(maps.has(k)){issue('MAP_DUPLICATE','mapping',m.line,k,'Mã tài khoản phân loại bị lặp.');continue;}
   maps.set(k,m);
   if(m.nhom===closedGroup?m.tinh_chat!=='THONG_THUONG':!groups.includes(m.nhom)||!['THONG_THUONG','GIAM_TRU'].includes(m.tinh_chat))issue('MAP_TYPE','mapping',m.line,k,'Nhóm hoặc tính chất tài khoản không hợp lệ.');
  }
  const totals=Array(6).fill(0n);
  let expected=null, sawTotal=false;
  const active=new Map();
  for(const s of source){
   const k=String(s.tai_khoan??'').toUpperCase();
   const flag=(c,msg)=>issue(c,'trial-balance',s.line,k,msg);
   if(sawTotal){flag('SOURCE_AFTER_TOTAL','Dòng TONG phải nằm cuối, không được lặp.');continue;}
   if(!isCode(k)){flag('SOURCE_CODE','Mã tài khoản không hợp lệ.');continue;}
   if(k==='TONG')sawTotal=true;
   else if(accounts.has(k)){flag('SOURCE_DUPLICATE','Tài khoản bị lặp; không tự cộng trùng.');continue;}
   else accounts.add(k);
   let nums;
   try{nums=sumKeys.map(i=>amount(s[sourceCols[i]]));}catch(e){flag('SOURCE_AMOUNT',e.message);continue;}
   if(k==='TONG'){expected=nums;continue;}
   const [od,oc,d,c,ed,ec]=nums;
   nums.forEach((n,i)=>{totals[i]+=n;});
   if(nums.some(n=>n!==0n))active.set(k,s.line);
   if(od&&oc||ed&&ec){flag('SOURCE_BOTH_SIDES','Một tài khoản trong mẫu giản lược không được có đồng thời dư Nợ và dư Có; cần tách tài khoản chi tiết.');continue;}
   if(od-oc+d-c!==ed-ec){flag('SOURCE_ROLL_FORWARD','Dư đầu kỳ cộng phát sinh ròng không khớp số dư cuối kỳ trên dòng này.');continue;}
   const m=maps.get(k),g=m?.nhom;
   if(!m){flag('MAP_MISSING','Tài khoản chưa được phân loại; không tự gán nhóm.');continue;}
   if(g===closedGroup){
    if(m.tinh_chat!=='THONG_THUONG')continue;
    if(od!==0n||oc!==0n||ed!==0n||ec!==0n||d!==c){
     flag('CLOSED_PL_RESIDUAL','Tài khoản kết quả kinh doanh đã kết chuyển phải có dư đầu/cuối bằng 0 và phát sinh Nợ bằng Có. Không loại khỏi tổng khi còn số dư.');
     continue;
    }
    // No classification by account prefix. Preserve both gross turnovers and source/mapping lines;
    // this role does not itself prove which movements are pre-close B02 expense or revenue.
    closedProfitLoss.push({account:k,sourceLine:s.line,mappingLine:m.line,group:g,nature:m.tinh_chat,opening:0n,closing:0n,debit:d,credit:c});
    continue;
   }
   if(!groups.includes(g)||!['THONG_THUONG','GIAM_TRU'].includes(m.tinh_chat))continue;
   const sign=g==='TAI_SAN'?1n:-1n;
   const opening=sign*(od-oc),closing=sign*(ed-ec);
   const reduction=m.tinh_chat==='GIAM_TRU';
   if(reduction?(opening>0n||closing>0n):(opening<0n||closing<0n)){
    flag('MAP_SIDE','Dư đầu kỳ hoặc cuối kỳ ngược với tính chất đã xác nhận; không tự đổi nhóm.');continue;
   }
   const cat=cats.get(g);cat.opening+=opening;cat.closing+=closing;
   trace.push({account:k,sourceLine:s.line,mappingLine:m.line,group:g,nature:m.tinh_chat,opening,closing});
  }
  for(const [k,line] of active){
   const parent=activeAncestor(k,active);
   if(parent)issue('SOURCE_ACCOUNT_LEVELS','trial-balance',line,k,'Cùng có số liệu ở tài khoản '+parent+' (dòng '+active.get(parent)+') và tài khoản chi tiết '+k+'. Dùng một cấp tài khoản hoặc đối chiếu nguồn trước khi xuất; web không tự bỏ dòng.');
  }
  if(!accounts.size)issue('SOURCE_NO_ACCOUNTS','trial-balance',0,null,'Không có dòng tài khoản.');
  if(!trace.length&&closedProfitLoss.length)issue('CLOSED_PL_ONLY','output',0,null,'Chỉ có tài khoản kết quả kinh doanh đã kết chuyển; còn thiếu tài khoản có nhóm B01 đã duyệt.');
  for(const [k,m] of maps)if(!accounts.has(k))issue('MAP_UNUSED','mapping',m.line,k,'Tài khoản phân loại không có trong bảng cân đối phát sinh.');
  if(expected&&expected.some((n,i)=>n!==totals[i]))issue('SOURCE_TOTAL_ROW','trial-balance',0,'TONG','Dòng TONG không khớp tổng tự tính từ các dòng.');
  const sourceControl={opening:totals[0]-totals[1],movement:totals[2]-totals[3],closing:totals[4]-totals[5]};
  if(Object.values(sourceControl).some(v=>v!==0n))issue('SOURCE_UNBALANCED','trial-balance',0,null,'Tổng phát sinh hoặc tổng dư đầu/cuối kỳ không cân Nợ/Có.');
  const assets=cats.get('TAI_SAN'),liab=cats.get('NO_PHAI_TRA'),equity=cats.get('VON_CHU_SO_HUU');
  const difference={opening:assets.opening-liab.opening-equity.opening,closing:assets.closing-liab.closing-equity.closing};
  if(difference.opening||difference.closing)issue('REPORT_UNBALANCED','output',0,null,'Tổng tài sản khác tổng nợ phải trả và vốn chủ sở hữu.');
  return {out:issues.length===0&&trace.length>0,issues,trace,closedProfitLoss,groups:Object.fromEntries(cats),difference,sourceControl};
 }
 function output(result){
  if(!result.out)throw Error('Chưa đủ điều kiện xuất kết quả soát xét nội bộ.');
  const rows=[
   ['doi_chieu_noi_bo_khong_phai_bctc','du_dau_VND','du_cuoi_VND'],
   ...groups.map(g=>[g,result.groups[g].opening,result.groups[g].closing]),
   ['CHENH_LECH',result.difference.opening,result.difference.closing],
   [],
   ['tai_khoan','dong_nguon','dong_phan_loai','nhom','tinh_chat','du_dau_VND','du_cuoi_VND'],
   ...result.trace.map(r=>[r.account,r.sourceLine,r.mappingLine,r.group,r.nature,r.opening,r.closing])
  ];
  if(result.closedProfitLoss?.length)rows.push([],['tai_khoan_kqkd_da_ket_chuyen','dong_nguon','dong_phan_loai','phat_sinh_no_VND','phat_sinh_co_VND'],
   ...result.closedProfitLoss.map(r=>[r.account,r.sourceLine,r.mappingLine,r.debit,r.credit]));
  // Only BigInt results may emit a negative sign unchanged. All text is escaped.
  return '\ufeff'+rows.map(r=>r.map(v=>{
   let s=String(v);
   if(typeof v!=='bigint'&&/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;
   return '"'+s.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
 }
 return {sourceCols,mappingCols,closedGroup,parse,reconcile,output};
})();
if(typeof module!=='undefined')module.exports=BalanceReconcile;

'use strict';
const BctcReview=(()=>{
const specs={
 report:{TamDoiChieu:['ma','dau_ky','cuoi_ky']},
 journal:{NhatKy:['ngay','chung_tu','dong','tk_no','tk_co','so_tien','ma_sao_ke']},
 bank:{SoDu:['dau_ky','cuoi_ky'],SaoKe:['ngay','ma_sao_ke','chieu','so_tien']}
};
const head=['don_vi','tu_ngay','den_ngay','tien_te','ma_tai_khoan_ngan_hang','tk_nhat_ky'];
for(const schema of Object.values(specs))schema.PhamVi=head;
const keys=['TAI_SAN','NO_PHAI_TRA','VON_CHU','TIEN_VA_TUONG_DUONG','TIEN_GUI_TK_KIEM'];
const posKeys=new Set(['TAI_SAN','NO_PHAI_TRA','TIEN_VA_TUONG_DUONG','TIEN_GUI_TK_KIEM']);
const idRule=/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/;
const bankDetail=v=>v.length>3&&v.startsWith('112');
const tag={report:'BCTC',journal:'Nhật ký chung',bank:'Sao kê'};
const code=s=>String(s??'').trim();
const location=(kind,sheet,i)=>tag[kind]+' · '+sheet+' · dòng '+(i+1);
function date(v){
 return /^20\d{2}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&
   new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
}
function unsigned(v){return /^\d{1,15}$/.test(v);}
function items(kind,book){
 if(!Object.hasOwn(specs,kind)||!Array.isArray(book))throw Error('Không nhận diện nhóm tệp.');
 const schema=specs[kind], names=Object.keys(schema);
 if(book.length!==names.length||!names.every(n=>book.filter(s=>s.name===n).length===1))
   throw Error(tag[kind]+': cần đúng các sheet '+names.join(', ')+'.');
 const map={};
 for(const sh of book){
  const rows=sh.rows, expected=schema[sh.name], first=rows[0]??[];
  if(first.length!==expected.length||!expected.every((v,i)=>code(first[i])===v))
   throw Error(tag[kind]+' · '+sh.name+': cột không đúng mẫu hoặc không nằm ở dòng 1.');
  if(rows.length>10001)throw Error(tag[kind]+' · '+sh.name+': tối đa 10.000 dòng.');
  map[sh.name]=[];
  rows.slice(1).forEach((r,n)=>{
   if(!r.some(x=>code(x)))return;
   const loc=location(kind,sh.name,n+1);
   if(r.length>expected.length)throw Error(loc+': có ô ngoài mẫu.');
   const fields={loc,rowNumber:n+2};
   expected.forEach((k,j)=>{fields[k]=code(r[j]);});
   map[sh.name].push(fields);
  });
 }
 const scope=map.PhamVi[0];
 if(map.PhamVi.length!==1||!head.every(k=>scope[k])||!idRule.test(scope.don_vi)||
   !date(scope.tu_ngay)||!date(scope.den_ngay)||scope.tu_ngay>scope.den_ngay||
   scope.tien_te!=='VND'||!idRule.test(scope.ma_tai_khoan_ngan_hang)||!/^112[0-9A-Za-z./-]{0,32}$/.test(scope.tk_nhat_ky))
  throw Error(tag[kind]+' · PhamVi: cần một dòng mã đơn vị, kỳ đúng, VND, mã sao kê và tài khoản chi tiết 112 đã xác nhận.');
 return {scope,...map};
}
function amount(value,where,{signed=false,positive=false}={}){
 if(!(signed?/^-?\d{1,15}$/.test(value):unsigned(value))||(positive&&BigInt(value)===0n))
  throw Error(where+': cần số VND nguyên '+(positive?'dương':'đúng dấu')+'; ghi 0 nếu không phát sinh.');
 return BigInt(value);
}
function checkDate(id,min,max,loc){
 if(!date(id)||id<min||id>max)throw Error(loc+': ngày không hợp lệ hoặc không thuộc kỳ kiểm.');
}
function examine(data){
 const report=items('report',data.report), journal=items('journal',data.journal), bank=items('bank',data.bank);
 const s=report.scope;
 for(const [kind,source] of [['journal',journal],['bank',bank]])if(head.some(k=>source.scope[k]!==s[k]))
  throw Error(tag[kind]+': mã đơn vị, kỳ, tiền tệ hoặc tài khoản không trùng PhamVi của BCTC.');
 const statement=new Map(), entries=new Map(), movements=[], figures=new Map(), checks=[];
 for(const r of report.TamDoiChieu){
  if(!keys.includes(r.ma)||figures.has(r.ma))throw Error(r.loc+': mã chỉ tiêu lạ hoặc trùng.');
  figures.set(r.ma,[amount(r.dau_ky,r.loc,{signed:!posKeys.has(r.ma)}),amount(r.cuoi_ky,r.loc,{signed:!posKeys.has(r.ma)}),r.loc]);
 }
 if(figures.size!==keys.length)throw Error('BCTC · TamDoiChieu: thiếu chỉ tiêu bắt buộc; không tự điền 0.');
 if(bank.SoDu.length!==1)throw Error('Sao kê · SoDu: cần đúng một dòng số dư đầu và cuối kỳ.');
 const bal=bank.SoDu[0], start=amount(bal.dau_ky,bal.loc), end=amount(bal.cuoi_ky,bal.loc);
 let incoming=0n,outgoing=0n;
 for(const r of bank.SaoKe){
  checkDate(r.ngay,s.tu_ngay,s.den_ngay,r.loc);
  if(!idRule.test(r.ma_sao_ke)||statement.has(r.ma_sao_ke)||!['VAO','RA'].includes(r.chieu))
   throw Error(r.loc+': mã giao dịch không hợp lệ/trùng hoặc chiều không phải VAO/RA.');
  const sum=amount(r.so_tien,r.loc,{positive:true});
  statement.set(r.ma_sao_ke,{...r,sum});
  if(r.chieu==='VAO')incoming+=sum;else outgoing+=sum;
 }
 const witnesses=new Map(), vouchers=new Map();
 for(const r of journal.NhatKy){
  checkDate(r.ngay,s.tu_ngay,s.den_ngay,r.loc);
  const rowID=r.chung_tu+'/'+r.dong;
  if(!idRule.test(r.chung_tu)||!/^[1-9]\d{0,7}$/.test(r.dong)||
     !idRule.test(r.tk_no)||!idRule.test(r.tk_co)||r.tk_no===r.tk_co||
     witnesses.has(rowID)|| (vouchers.has(r.chung_tu)&&vouchers.get(r.chung_tu)!==r.ngay))
    throw Error(r.loc+': tài khoản/mã dòng sai hoặc lặp, hoặc cùng chứng từ khác ngày.');
  // An explicitly affirmed legacy 112 remains usable only if no detailed 112 row can be omitted.
  if(s.tk_nhat_ky==='112'){
    const detailed=[['D',r.tk_no],['E',r.tk_co]].filter(([,v])=>bankDetail(v));
    if(detailed.length){
      const row=r.rowNumber;
      const refs=detailed.map(([col,v])=>'NhatKy!'+col+row+' ('+v+')');
      throw Error('Nhật ký chung · '+refs.join(' và ')+': phạm vi đang ghi mã tổng hợp 112 nhưng có tài khoản chi tiết. Xác nhận mã chi tiết của đúng sao kê trong PhamVi; không gộp các tài khoản.');
    }
  }
  // A generic 112 leg has no independently confirmed account when a specific detail is selected.
  // Never drop it silently or use a matching amount to attribute it to the chosen bank.
  if(bankDetail(s.tk_nhat_ky)&&(r.tk_no==='112'||r.tk_co==='112')){
    const ref='NhatKy!'+(r.tk_no==='112'?'D':'E')+r.rowNumber+' (112)';
    throw Error('Nhật ký chung · '+ref+': mã 112 chưa xác định thuộc sao kê nào. Đối chiếu chứng từ và bổ sung mã tài khoản chi tiết gốc; không tự gán vào '+s.tk_nhat_ky+'.');
  }
  witnesses.set(rowID,r);vouchers.set(r.chung_tu,r.ngay);
  const sum=amount(r.so_tien,r.loc,{positive:true});
  if(r.tk_no!==s.tk_nhat_ky&&r.tk_co!==s.tk_nhat_ky){
    if(r.ma_sao_ke)throw Error(r.loc+': mã sao kê được gắn cho dòng không thuộc tài khoản được kiểm.');
    continue;
  }
  if(!idRule.test(r.ma_sao_ke)||entries.has(r.ma_sao_ke))
    throw Error(r.loc+': dòng ngân hàng thiếu mã sao kê dạng Văn bản hoặc không ghép được duy nhất 1–1.');
  entries.set(r.ma_sao_ke,{...r,sum,chieu:r.tk_no===s.tk_nhat_ky?'VAO':'RA'});
 }
 const diff=(label,actual,expected,src)=>checks.push({label,actual,expected,delta:actual-expected,source:src,ok:actual===expected});
 const guard=(label,result,src)=>checks.push({label,actual:'',expected:'',delta:'',source:src,ok:result});
 const debit=(name,i)=>figures.get(name)[i], src=(...list)=>list.map(k=>figures.get(k)[2]).join(' | ');
 const bookBank=figures.get('TIEN_GUI_TK_KIEM');
 for(let i=0;i<2;i++){
  const title=i===0?'đầu kỳ':'cuối kỳ';
  diff('Tài sản = Nợ phải trả + Vốn chủ sở hữu · '+title,debit('TAI_SAN',i),debit('NO_PHAI_TRA',i)+debit('VON_CHU',i),src('TAI_SAN','NO_PHAI_TRA','VON_CHU'));
  const allCash=debit('TIEN_VA_TUONG_DUONG',i), assets=debit('TAI_SAN',i);
  checks.push({label:'Rà tiền và tương đương vượt tổng tài sản · '+title,actual:allCash,expected:assets,
   delta:allCash>assets?allCash-assets:0n,source:src('TIEN_VA_TUONG_DUONG','TAI_SAN'),ok:allCash<=assets});
  guard('Tổng tiền và tương đương không thấp hơn khoản tiền gửi riêng · '+title,debit('TIEN_VA_TUONG_DUONG',i)>=bookBank[i],src('TIEN_VA_TUONG_DUONG','TIEN_GUI_TK_KIEM'));
  diff('Tiền gửi BCTC khớp sao kê · '+title,bookBank[i],i===0?start:end,bookBank[2]+' | '+bal.loc);
 }
 diff('Sao kê: Số dư cuối = Số dư đầu + Thu − Chi',end,start+incoming-outgoing,bal.loc+' | Sao kê · SaoKe');
 let journalIn=0n,journalOut=0n;
 for(const v of entries.values())if(v.chieu==='VAO')journalIn+=v.sum;else journalOut+=v.sum;
 diff('Nhật ký thu ngân hàng khớp sao kê',journalIn,incoming,'Nhật ký chung · NhatKy | Sao kê · SaoKe');
 diff('Nhật ký chi ngân hàng khớp sao kê',journalOut,outgoing,'Nhật ký chung · NhatKy | Sao kê · SaoKe');
 diff('Tiền gửi BCTC cuối kỳ khớp số dư đầu + thu − chi theo nhật ký',bookBank[1],bookBank[0]+journalIn-journalOut,bookBank[2]+' | Nhật ký chung · NhatKy');
 for(const id of new Set([...statement.keys(),...entries.keys()])){
  const a=entries.get(id),b=statement.get(id);
  const reason=!a?'Thiếu trong nhật ký':!b?'Thiếu trong sao kê':
    [a.ngay===b.ngay?'':'Lệch ngày',a.chieu===b.chieu?'':'Lệch chiều',a.sum===b.sum?'':'Lệch số tiền'].filter(Boolean).join('; ');
  movements.push({ok:!reason,id,reason:reason||'Khớp 1–1',journal:a,bank:b});
 }
 return {scope:s,checks,movements,countJournal:witnesses.size,differences:checks.filter(x=>!x.ok).length+movements.filter(x=>!x.ok).length};
}
return {specs,head,keys,examine};
})();
if(typeof module!=='undefined')module.exports=BctcReview;

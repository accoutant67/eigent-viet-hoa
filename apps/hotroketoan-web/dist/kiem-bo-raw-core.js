'use strict';
/* One account, three sources. Exact evidence mapping only; no automatic matching or posting. */
const RawBundle=(()=>{
 const b02Sheet='SoDoiChieuB02', b02Cols=['mst','nam','che_do','tien_te','ma_b02','so_vnd','tham_chieu_so','nguoi_ra_soat'];
 const fxSheet='SoDoiChieuTyGia', fxCols=['mst','tu_ngay','den_ngay','tien_te','pham_vi','so_vnd','tham_chieu_so','nguoi_ra_soat'];
 const supplierSheet='SoDoiChieu331', supplierMoney=['no_dau','co_dau','no_cuoi','co_cuoi'];
 const supplierCols=['mst','tu_ngay','den_ngay','che_do','tien_te','tai_khoan','ma_ncc',...supplierMoney,'tham_chieu_so','nguoi_ra_soat'];
 const customerSheet='SoDoiChieu131', customerCols=supplierCols.map(k=>k==='ma_ncc'?'ma_kh':k);
 const fundSheet='SoDoiChieu353', fundCols=['mst','tu_ngay','den_ngay','che_do','tien_te','tai_khoan','co_dau','co_cuoi','tham_chieu_so','nguoi_ra_soat'];
 const classCols=['ma_sao_ke','dong_nhat_ky','so_chung_tu','ma_b03','tham_chieu_chung_tu','nguoi_ra_soat'];
 const specs={
  PhamVi:['mst','tu_ngay','den_ngay','tien_te','ma_tai_khoan','tk_nhat_ky'],
  SoDu:['dau_ky_sao_ke','cuoi_ky_sao_ke','dau_ky_so','cuoi_ky_so'],
  SaoKe:['ngay','ma_sao_ke','chieu','so_tien'],
  DoiChieu:['ma_sao_ke','dong_nhat_ky','so_chung_tu']
 };
 const tidy=x=>String(x??'').normalize('NFC').trim().replace(/\s+/gu,' ');
 const val=x=>String(x??'').trim(), id=/^[A-Za-z0-9][A-Za-z0-9._/-]{0,79}$/;
 const date=x=>/^20\d{2}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
 const money=(v,loc,positive=false)=>{
  if(!/^\d{1,14}$/.test(v)||positive&&BigInt(v)===0n)throw Error(loc+': cần số VND nguyên '+(positive?'dương':'không âm, nhập rõ 0 nếu không phát sinh')+'.');
  return BigInt(v);
 };
 const pair=(x,y)=>JSON.stringify([x,y]);
 const columns=name=>specs[name]??({[b02Sheet]:b02Cols,[fxSheet]:fxCols,[supplierSheet]:supplierCols,[customerSheet]:customerCols,[fundSheet]:fundCols,PhanLoaiB03:classCols}[name]);
 function evidence(book){
  const names=Object.keys(specs), cls='PhanLoaiB03', withClass=Array.isArray(book)&&book.some(s=>s.name===cls);
  if(withClass)names.push(cls);
  if(Array.isArray(book)&&book.some(s=>s.name===b02Sheet))names.push(b02Sheet);
  if(Array.isArray(book)&&book.some(s=>s.name===fxSheet))names.push(fxSheet);
  if(Array.isArray(book)&&book.some(s=>s.name===supplierSheet))names.push(supplierSheet);
  if(Array.isArray(book)&&book.some(s=>s.name===customerSheet))names.push(customerSheet);
  if(Array.isArray(book)&&book.some(s=>s.name===fundSheet))names.push(fundSheet);
  if(!Array.isArray(book)||book.length!==names.length||names.some(n=>book.filter(s=>s.name===n).length!==1))
   throw Error('Excel căn cứ cần bốn sheet chuẩn; chỉ hỗ trợ thêm PhanLoaiB03, SoDoiChieuB02, SoDoiChieuTyGia, SoDoiChieu331, SoDoiChieu131 và SoDoiChieu353 (tùy chọn).');
  const parsed={};
  for(const sh of book){
   const cols=columns(sh.name), rows=sh.rows;
   if(rows.length>10001||!rows[0]||rows[0].length!==cols.length||!cols.every((k,i)=>val(rows[0][i])===k))
    throw Error(sh.name+': tiêu đề, vị trí cột hoặc số dòng không đúng khung.');
   parsed[sh.name]=rows.slice(1).flatMap((row,i)=>{
    if(!row.some(v=>val(v)))return [];
    const loc=sh.name+'!'+(i+2);
    if(row.slice(cols.length).some(v=>val(v)))throw Error(loc+': có dữ liệu ngoài khung.');
    return [{loc,...Object.fromEntries(cols.map((k,j)=>[k,val(row[j])]))}];
   });
  }
  const [s]=parsed.PhamVi;
  if(parsed.PhamVi.length!==1||!s||!/^\d{10}(?:-\d{3})?$/.test(s.mst)||!date(s.tu_ngay)||!date(s.den_ngay)||
   s.tu_ngay!==s.den_ngay.slice(0,4)+'-01-01'||s.den_ngay.slice(5)!=='12-31'||s.tien_te!=='VND'||
   !id.test(s.ma_tai_khoan)||!/^112[0-9A-Za-z./-]{1,32}$/.test(s.tk_nhat_ky))
   throw Error('PhamVi: yêu cầu cùng MST, năm dương lịch trọn kỳ, VND, mã ngân hàng và tài khoản sổ chi tiết dưới 112.');
  if(parsed.SoDu.length!==1)throw Error('SoDu cần một dòng số dư đầy đủ, lấy sao kê và sổ kế toán từ hai nguồn độc lập.');
  return {scope:s, balances:parsed.SoDu[0],bank:parsed.SaoKe,links:parsed.DoiChieu,classified:parsed.PhanLoaiB03??null,b02Ledger:parsed[b02Sheet]??null,fxLedger:parsed[fxSheet]??null,supplierLedger:parsed[supplierSheet]??null,customerLedger:parsed[customerSheet]??null,fundLedger:parsed[fundSheet]??null};
 }
 const counterparties={
  '331':{sheet:supplierSheet,field:'ma_ncc',party:'nhà cung cấp',plural:'người bán',debit:'132',credit:'311'},
  '131':{sheet:customerSheet,field:'ma_kh',party:'khách hàng',plural:'khách hàng',debit:'131',credit:'312'}
 };
 function counterpartyB01(b01,scope,records,account){
  const {sheet,field,party,plural,debit,credit}=counterparties[account];
  if(b01?.scope!=='B01A_ONLY'||b01.taxId!==scope?.mst||b01.closingDate!==scope?.den_ngay||
     !b01.amounts?.[debit]||!b01.amounts?.[credit])throw Error('Cần đúng B01a-DNN TT133 cùng MST và ngày chốt để so TK '+account+'.');
  if(!Array.isArray(records)||!records.length||records.length>1000)
   throw Error(sheet+': cần 1–1.000 dòng '+plural+' đã rà cả hai thời điểm.');
  const seen=new Set(), totals=[0n,0n,0n,0n], details=[];
  for(const z of records){
   const key=String(z[field]??'').toUpperCase();
   if(z.mst!==scope.mst||z.tu_ngay!==scope.tu_ngay||z.den_ngay!==scope.den_ngay||
      z.che_do!=='TT133'||z.tien_te!=='VND'||z.tai_khoan!==account)
    throw Error(z.loc+': cần cùng MST, kỳ, TT133, VND và TK '+account+'.');
   if(!id.test(z[field])||seen.has(key)||!id.test(z.tham_chieu_so)||!id.test(z.nguoi_ra_soat))
    throw Error(z.loc+': mã '+party+' không hợp lệ hoặc trùng, hoặc thiếu căn cứ/mã người rà.');
   seen.add(key);
   const v=supplierMoney.map(k=>money(z[k],z.loc+' · '+k));
   if((v[0]!==0n&&v[1]!==0n)||(v[2]!==0n&&v[3]!==0n))
    throw Error(z.loc+': có đồng thời dư Nợ và Có của một '+party+' cùng thời điểm; cần soát chi tiết, không tự bù trừ.');
   v.forEach((x,i)=>{totals[i]+=x;});
   details.push([z.loc,z[field],...v,z.tham_chieu_so,z.nguoi_ra_soat]);
  }
  const checks=[[debit,'opening','Đầu năm','H'],[credit,'opening','Đầu năm','I'],[debit,'closing','Cuối năm','J'],[credit,'closing','Cuối năm','K']].map(([code,when,period,col],i)=>{
   const report=b01.amounts[code], observed=report[when],expected=totals[i];
   if(observed<0n)throw Error('B01a ['+code+'] '+period+': số dư âm ngoài phạm vi đối chứng.');
   return {name:period+' · B01a ['+code+']',observed,expected,delta:observed-expected,ok:observed===expected,
    source:'01!'+report[when+'Cell']+' · '+sheet+' cột '+col+' ('+details.length+' dòng, xem NguonTK'+account+')'};
  });
  return {checks,details};
 }
 const supplierB01=(b,scope,rows)=>counterpartyB01(b,scope,rows,'331');
 const customerB01=(b,scope,rows)=>counterpartyB01(b,scope,rows,'131');
 function fundB01(b01,scope,records){
  const report=b01?.amounts?.['319'];
  if(!report||b01.taxId!==scope?.mst||b01.closingDate!==scope?.den_ngay)
   throw Error('Cần đúng B01a-DNN TT133 cùng MST và ngày chốt để so TK 353.');
  if(!Array.isArray(records)||records.length!==1)
   throw Error(fundSheet+': cần đúng một dòng tổng dư Có TK 353 đã rà ở cả đầu và cuối năm.');
  const [v]=records;
  if(v.mst!==scope.mst||v.tu_ngay!==scope.tu_ngay||v.den_ngay!==scope.den_ngay||
   v.che_do!=='TT133'||v.tien_te!=='VND'||v.tai_khoan!=='353'||!id.test(v.tham_chieu_so)||!id.test(v.nguoi_ra_soat))
   throw Error(v.loc+': cần cùng MST, kỳ, TT133, VND, TK 353 và mã tra sổ/mã người rà.');
  const row=v.loc.split('!').at(-1);
  return [['opening','Đầu năm','co_dau','G'],['closing','Cuối năm','co_cuoi','H']].map(([when,period,key,col])=>{
   const src=fundSheet+'!'+col+row,expected=money(v[key],src),observed=report[when];
   return {name:period+' · B01a [319]',observed,expected,delta:observed-expected,ok:observed===expected,
    source:'01!'+report[when+'Cell']+' · '+src+' ('+v.tham_chieu_so+'; '+v.nguoi_ra_soat+')'};
  });
 }
 function compareFx(b03,s,items){
  const fx=b03.reportedFx;
  const unresolved=q=>({state:'unverified',observed:q.amount,expected:null,delta:null,source:q.cell});
  const out={current:unresolved(fx.current),prior:unresolved(fx.prior)};
  if(!items?.length)return out;
  if(items.length>2)throw Error(fxSheet+': nhận tối đa một dòng căn cứ cho mỗi năm nay/năm trước.');
  const prior=String(Number(s.den_ngay.slice(0,4))-1);
  for(const d of items){
   const period=d.tu_ngay===s.tu_ngay&&d.den_ngay===s.den_ngay?'current':
    d.tu_ngay===prior+'-01-01'&&d.den_ngay===prior+'-12-31'?'prior':null;
   if(!period||d.mst!==s.mst||d.tien_te!=='VND'||
     d.pham_vi!=='TOAN_BO_TIEN_VA_TUONG_DUONG' || !/^-?\d{1,14}$/.test(d.so_vnd) ||
     !id.test(d.tham_chieu_so)||!id.test(d.nguoi_ra_soat))
    throw Error(d.loc+': cần số đánh giá lại có dấu, căn cứ và mã người rà cho toàn bộ tiền/tương đương tiền cùng MST, đủ năm nay/năm trước.');
   if(out[period].state!=='unverified')throw Error(d.loc+': trùng kỳ đối chứng tỷ giá [61].');
   const expected=BigInt(d.so_vnd),observed=fx[period].amount;
   const amountCell='F'+d.loc.split('!').at(-1);
   out[period]={state:observed===expected?'match':'difference',observed,expected,delta:observed-expected,
     source:fx[period].cell+' | '+fxSheet+'!'+amountCell+' · '+d.tham_chieu_so+' · '+d.nguoi_ra_soat};
  }
  return out;
 }
 function compare(b01, journal, e){
  const {scope:s,balances:z,bank,links}=e,year=s.den_ngay.slice(0,4);
  if(b01.scope!=='B01A_ONLY'||b01.taxId!==s.mst||b01.closingDate!==s.den_ngay)
   throw Error('B01a không cùng MST hoặc ngày khóa sổ trong PhamVi.');
  if(!tidy(journal.entity)||tidy(journal.entity).toLocaleLowerCase('vi')!==tidy(b01.taxpayer).toLocaleLowerCase('vi')||journal.year!==year)
   throw Error('Tên đơn vị hoặc năm trên Nhật ký chung không khớp B01a và PhamVi.');
  if(!journal.rows.length||!journal.footer)throw Error('Chỉ kiểm trang S03a có phát sinh và tổng cuối trang khớp; chưa xác nhận được trang nguồn.');
  const inScope=d=>date(d)&&d>=s.tu_ngay&&d<=s.den_ngay;
  const bankBy=new Map(),jBy=new Map(),allVoucher=new Map(),mb=new Map(),mj=new Set(), checks=[], rows=[];
  const add=(name,a,b,loc)=>checks.push({name,observed:a,expected:b,delta:a-b,ok:a===b,source:loc});
  const positions={bankIn:0n,bankOut:0n,jourIn:0n,jourOut:0n};
  for(const item of bank){
   if(!inScope(item.ngay)||!id.test(item.ma_sao_ke)||!['VAO','RA'].includes(item.chieu)||bankBy.has(item.ma_sao_ke))
    throw Error(item.loc+': ngày ngoài kỳ, hướng sai hoặc mã sao kê thiếu/trùng.');
   const sum=money(item.so_tien,item.loc,true);
   positions[item.chieu==='VAO'?'bankIn':'bankOut']+=sum;
   bankBy.set(item.ma_sao_ke,{...item,sum});
  }
  for(const item of journal.rows){
   const loc=journal.sheet+'!'+item.line;
   if(!inScope(item.ngay)||!id.test(item.chung_tu)||!['Nợ','Có'].includes(item.ben)||
       !Number.isSafeInteger(item.line)||item.line<2)throw Error(loc+': dòng nguồn hoặc mã chứng từ không hợp lệ trong kỳ.');
   const v=allVoucher.get(item.chung_tu)??{debits:0n,credits:0n,loc,legs:[]};
   const sum=money(item.so_tien,loc,true);
   v[item.ben==='Nợ'?'debits':'credits']+=sum;v.legs.push({...item,sum});allVoucher.set(item.chung_tu,v);
   if(item.tai_khoan!==s.tk_nhat_ky)continue;
   const dir=item.ben==='Nợ'?'VAO':'RA';
   positions[dir==='VAO'?'jourIn':'jourOut']+=sum;
   const key=pair(String(item.line),item.chung_tu);
   if(jBy.has(key))throw Error(loc+': dòng giao dịch ngân hàng trong sổ bị lặp.');
   jBy.set(key,{...item,loc,sum,dir});
  }
  for(const [voucher,v] of allVoucher)if(v.debits!==v.credits)add('Cân Nợ/Có chứng từ '+voucher,v.debits,v.credits,v.loc);
  for(const m of links){
   const line=m.dong_nhat_ky;
   if(!id.test(m.ma_sao_ke)||!id.test(m.so_chung_tu)||!/^\d{1,5}$/.test(line)||Number(line)<2||String(Number(line))!==line)
    throw Error(m.loc+': cần đủ mã sao kê, dòng Excel nguyên và số chứng từ nguyên dạng.');
   const key=pair(line,m.so_chung_tu);
   if(mb.has(m.ma_sao_ke)||mj.has(key))throw Error(m.loc+': một dòng bị ghép hơn một lần; chỉ hỗ trợ đối chứng 1–1.');
   mb.set(m.ma_sao_ke,{...m,key});mj.add(key);
  }
  for(const code of new Set([...bankBy.keys(),...mb.keys()])){
   const b=bankBy.get(code),m=mb.get(code),j=m?jBy.get(m.key):null;
   let reason=!m?'Chưa có khóa ghép đã đối chứng':!b?'Mã ghép không có trong sao kê':
     !j?'Dòng/mã ghép không nằm trong Nhật ký hoặc không thuộc đúng TK':
     [b.ngay===j.ngay?'':'Lệch ngày',b.chieu===j.dir?'':'Lệch chiều',b.sum===j.sum?'':'Lệch số tiền'].filter(Boolean).join('; ');
   const legs=j?allVoucher.get(j.chung_tu)?.legs:null;
   const contra=legs?.length===2?legs.find(y=>y.line!==j.line):null;
   const cleanContra=contra&&contra.ben!==j.ben&&contra.sum===j.sum&&contra.ngay===j.ngay;
   const otherCashAccount=cleanContra&&contra.tai_khoan!==j.tai_khoan&&/^112[0-9A-Za-z./-]{1,32}$/.test(contra.tai_khoan);
   const directFixedAsset=cleanContra&&j.ben==='Có'&&/^211[123]?(?:[./-][0-9A-Za-z./-]{1,32})?$/.test(contra.tai_khoan);
   const directLoan=cleanContra&&/^3411(?:[./-][0-9A-Za-z./-]{1,32})?$/.test(contra.tai_khoan);
   const directHeldInvestmentRecovery=cleanContra&&j.ben==='Nợ'&&/^1288(?:[./-][0-9A-Za-z./-]{1,32})?$/.test(contra.tai_khoan);
   const directEquity=cleanContra&&j.ben==='Nợ'&&/^4111(?:[./-][0-9A-Za-z./-]{1,32})?$/.test(contra.tai_khoan);
   const directProfitDistribution=cleanContra&&j.ben==='Có'&&/^421[12]?(?:[./-][0-9A-Za-z./-]{1,32})?$/.test(contra.tai_khoan);
   const directIncomeTax=cleanContra&&j.ben==='Có'&&/^3334(?:[./-][0-9A-Za-z./-]{1,32})?$/.test(contra.tai_khoan);
   const directOutputVat=cleanContra&&j.ben==='Có'&&/^33311(?:[./-][0-9A-Za-z./-]{1,32})?$/.test(contra.tai_khoan);
   rows.push({ok:!reason,code,reason:reason||'Khớp theo khóa đã đối chứng',bank:b,journal:j,mapping:m,
    contraCash:otherCashAccount?journal.sheet+'!'+contra.line:null,
    contraFixedAsset:directFixedAsset?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null,
    contraBorrowing:directLoan&&j.ben==='Nợ'?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null,
    contraLoanRepayment:directLoan&&j.ben==='Có'?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null,
    contraHeldInvestmentRecovery:directHeldInvestmentRecovery?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null,
    contraEquity:directEquity?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null,
    contraProfitDistribution:directProfitDistribution?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null,
    contraIncomeTax:directIncomeTax?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null,
    contraOutputVat:directOutputVat?{loc:journal.sheet+'!'+contra.line,tk:contra.tai_khoan}:null});
  }
  for(const [key,j] of jBy)if(!mj.has(key))rows.push({ok:false,code:'',reason:'Dòng Nhật ký TK ngân hàng chưa được ghép',journal:j});
  const start=money(z.dau_ky_sao_ke,z.loc),end=money(z.cuoi_ky_sao_ke,z.loc),l0=money(z.dau_ky_so,z.loc),l1=money(z.cuoi_ky_so,z.loc);
  const {bankIn,bankOut,jourIn,jourOut}=positions;
  add('Sao kê: dư cuối đối chiếu từ đầu kỳ và phát sinh',end,start+bankIn-bankOut,z.loc+' · SaoKe');
  add('Sổ chi tiết: dư cuối đối chiếu từ đầu kỳ và Nhật ký',l1,l0+jourIn-jourOut,z.loc+' · '+journal.sheet);
  add('Sổ chi tiết và sao kê: dư đầu',l0,start,z.loc);
  add('Sổ chi tiết và sao kê: dư cuối',l1,end,z.loc);
  add('Phát sinh thu: Nhật ký và sao kê',jourIn,bankIn,journal.sheet+' · SaoKe');
  add('Phát sinh chi: Nhật ký và sao kê',jourOut,bankOut,journal.sheet+' · SaoKe');
  // An exact two-leg payroll disbursement outside the selected account falsifies
  // the coverage declaration for [03]; one-account totals cannot prove it absent.
  const payrollBeyondScope=[];
  for(const {legs} of allVoucher.values()){
   if(legs.length!==2)continue;
   const debit=legs.find(x=>x.ben==='Nợ'), credit=legs.find(x=>x.ben==='Có');
   if(debit&&credit&&debit.ngay===credit.ngay&&debit.sum===credit.sum&&
      /^334[0-9A-Za-z./-]{0,32}$/.test(debit.tai_khoan)&&
      /^11[12][0-9A-Za-z./-]{0,32}$/.test(credit.tai_khoan)&&credit.tai_khoan!==s.tk_nhat_ky)
    payrollBeyondScope.push({debit:journal.sheet+'!'+debit.line,credit:journal.sheet+'!'+credit.line,account:credit.tai_khoan});
  }
  return {scope:s,b01,checks,rows,payrollBeyondScope,count:rows.filter(x=>!x.ok).length+checks.filter(x=>!x.ok).length+b01.differences,
   values:positions,source:{journal:journal.name+'/'+journal.sheet,bank:e.name},fullBctcValidated:false};
 }
 function classification(b03,matched,records,complete){
  const keys={'01':'VAO','02':'RA','03':'RA'}, result=[], excluded=[];
  if(!b03||!records)throw Error('Cần chọn B03 trực tiếp và có sheet PhanLoaiB03 để so phân loại.');
  const okSource=new Map(matched.rows.filter(x=>x.ok).map(x=>[x.code,x]));
  const usedBank=new Set(),results=Object.fromEntries(Object.keys(keys).map(k=>[k,{amount:0n,refs:[]}]));
  for(const z of records){
   const [k,d,v,code,ref,who]=classCols.map(c=>z[c]);
   const m=okSource.get(k);
   if(!m||m.mapping.dong_nhat_ky!==d||m.journal.chung_tu!==v||usedBank.has(k))
    throw Error(z.loc+': khóa sao kê/dòng Nhật ký/số chứng từ lệch, chưa khớp hoặc bị lặp.');
   if(!id.test(ref)||!id.test(who)||!(Object.hasOwn(keys,code)||code==='NGOAI_PHAM_VI'))
    throw Error(z.loc+': cần mã 01/02/03/NGOAI_PHAM_VI, tham chiếu chứng từ và mã người rà soát.');
   usedBank.add(k);
   if(code==='NGOAI_PHAM_VI'){
    excluded.push({sheet:z.loc,bank:k,journal:m.journal.loc,voucher:v,code,reference:ref,reviewedBy:who,
     value:m.bank.sum*(m.bank.chieu==='RA'?-1n:1n)});
    continue;
   }
   if(m.contraCash)throw Error(z.loc+': ['+code+'] không nhận cặp chuyển giữa hai TK112 chi tiết ('+m.journal.loc+' và '+m.contraCash+'). Rà chứng từ và giữ ngoài các mã 01/02/03.');
   if((code==='02'||code==='03')&&m.contraFixedAsset)throw Error(z.loc+': ['+code+'] không nhận khoản chi ghi trực tiếp Nợ TK '+m.contraFixedAsset.tk+
    ' / Có TK112 ('+m.contraFixedAsset.loc+' và '+m.journal.loc+'). Rà tính chất đầu tư và căn cứ [21]; không tự chuyển số.');
   if(code==='01'&&m.contraBorrowing)throw Error(z.loc+': [01] không nhận khoản thu ghi trực tiếp Nợ TK112 / Có TK '+m.contraBorrowing.tk+
    ' ('+m.journal.loc+' và '+m.contraBorrowing.loc+'). Rà hồ sơ vay và căn cứ [33]; không tự chuyển số.');
   if(code==='02'&&m.contraLoanRepayment)throw Error(z.loc+': [02] không nhận khoản chi ghi trực tiếp Nợ TK '+m.contraLoanRepayment.tk+
    ' / Có TK112 ('+m.contraLoanRepayment.loc+' và '+m.journal.loc+'). Rà chứng từ trả gốc và căn cứ [34]; không tự chuyển số.');
   if(code==='01'&&m.contraHeldInvestmentRecovery)throw Error(z.loc+': [01] không nhận khoản thu ghi trực tiếp Nợ TK112 / Có TK '+m.contraHeldInvestmentRecovery.tk+
    ' ('+m.journal.loc+' và '+m.contraHeldInvestmentRecovery.loc+'). Rà chứng từ thu hồi gốc đầu tư và căn cứ [24], tách lãi và đối chiếu điều kiện tương đương tiền; không tự chuyển số.');
   if(code==='01'&&m.contraEquity)throw Error(z.loc+': [01] không nhận khoản thu ghi trực tiếp Nợ TK112 / Có TK '+m.contraEquity.tk+
    ' ('+m.journal.loc+' và '+m.contraEquity.loc+'). Rà hồ sơ vốn góp và căn cứ [31]; không tự chuyển số.');
   if(code==='03'&&m.contraProfitDistribution)throw Error(z.loc+': [03] không nhận khoản chi ghi trực tiếp Nợ TK '+m.contraProfitDistribution.tk+
    ' / Có TK112 ('+m.contraProfitDistribution.loc+' và '+m.journal.loc+'). Rà chứng từ chi lợi nhuận/cổ tức và căn cứ [35]; không tự chuyển số.');
   if(code==='03'&&m.contraIncomeTax)throw Error(z.loc+': ['+code+'] không nhận khoản chi ghi trực tiếp Nợ TK '+m.contraIncomeTax.tk+
    ' / Có TK112 ('+m.contraIncomeTax.loc+' và '+m.journal.loc+'). Rà giấy nộp thuế TNDN và căn cứ [05]; không tự chuyển số.');
   if((code==='02'||code==='03')&&m.contraOutputVat)throw Error(z.loc+': ['+code+'] không nhận khoản chi ghi trực tiếp Nợ TK '+m.contraOutputVat.tk+
    ' / Có TK112 ('+m.contraOutputVat.loc+' và '+m.journal.loc+'). Rà giấy nộp thuế GTGT và căn cứ [07]; không tự chuyển số.');
   if(m.bank.chieu!==keys[code])throw Error(z.loc+': chiều giao dịch không khớp chỉ tiêu ['+code+'].');
   const part=results[code];
   part.amount+=m.bank.sum*(keys[code]==='RA'?-1n:1n);
   part.refs.push({sheet:z.loc,bank:k,journal:m.journal.loc,voucher:v,code,reference:ref,reviewedBy:who,
    value:m.bank.sum*(keys[code]==='RA'?-1n:1n)});
  }
  if(!usedBank.size)throw Error('PhanLoaiB03 chưa có dòng đã đối chứng.');
  if(complete&&matched.payrollBeyondScope?.length){
   const {debit,credit,account}=matched.payrollBeyondScope[0];
   throw Error('[03] còn khoản chi trực tiếp từ TK '+account+' ngoài tài khoản đang đối chiếu ('+
    debit+' và '+credit+'). Bỏ xác nhận toàn kỳ để xem phần đã ghép; rà sổ lương và nguồn tiền còn thiếu.');
  }
  if(complete&&excluded.length)
   throw Error(excluded[0].sheet+': không xác nhận đối chứng đầy đủ khi còn dòng NGOAI_PHAM_VI. Bỏ xác nhận toàn kỳ để xem phần đã đối chứng và giữ vết chứng từ.');
  if(complete&&(matched.count!==0||usedBank.size!==okSource.size))
   throw Error('Chưa đủ căn cứ để đối chiếu tổng ba mã: phải ghép, phân loại toàn bộ giao dịch trong phạm vi và xử lý sai lệch B01a/ngân hàng.');
  for(const [code,a] of Object.entries(results)){
   const b=b03.labels[code], delta=complete?b.amount-a.amount:null;
   result.push({code,reported:b.amount,covered:complete||a.refs.length?a.amount:null,observed:complete?delta:null,cell:b.cell,
    complete,trace:a.refs,missing:complete&&delta!==0n});
  }
  return {results:result,excluded};
 }
 function ledgerB02(b02,scope,records){
  if(!b02||!Array.isArray(records))throw Error('Cần chọn B02 và có sheet '+b02Sheet+' từ hai năm sổ đã rà.');
  const now=scope.den_ngay.slice(0,4), prior=String(Number(now)-1), years=[now,prior], baseCodes=['01','02','11'], optionalCodes=['21','22','23','24','31','32','51'], codes=[...baseCodes,...optionalCodes];
  const rows=new Map();
  for(const z of records){
   const k=pair(z.nam,z.ma_b02);
   if(z.mst!==scope.mst||!years.includes(z.nam)||z.che_do!=='TT133'||z.tien_te!=='VND'||!codes.includes(z.ma_b02))
    throw Error(z.loc+': lệch MST, năm, chế độ, VND hoặc mã B02 không thuộc [01], [02], [11], [21], [22], [23], [24], [31], [32], [51].');
   if(rows.has(k))throw Error(z.loc+': trùng chỉ tiêu trong một năm.');
   if(!/^-?(?:0|[1-9]\d{0,14})$/.test(z.so_vnd)||z.so_vnd==='-0'||!id.test(z.tham_chieu_so)||!id.test(z.nguoi_ra_soat))
    throw Error(z.loc+': cần số VND nguyên đã rà, tham chiếu nguồn sổ và mã người rà; ghi rõ 0 khi không phát sinh.');
   if(z.ma_b02==='21'&&z.so_vnd.startsWith('-'))throw Error(z.loc+': [21] âm ngoài phạm vi kết chuyển Nợ 515/Có 911 đã kiểm; cần soát riêng.');
   if(z.ma_b02==='22'&&z.so_vnd.startsWith('-'))throw Error(z.loc+': [22] âm ngoài phạm vi kết chuyển Nợ 911/Có 635 đã kiểm; cần soát riêng.');
   if(z.ma_b02==='31'&&z.so_vnd.startsWith('-'))throw Error(z.loc+': [31] âm ngoài phạm vi thu nhập khác đã rà; không ghi khoản lỗ thanh lý vào [31].');
   if(z.ma_b02==='32'&&z.so_vnd.startsWith('-'))throw Error(z.loc+': [32] âm ngoài phạm vi chi phí khác đã rà; ghi khoản lỗ thanh lý theo số dương.');
   rows.set(k,{...z,amount:BigInt(z.so_vnd)});
  }
  if(!years.every(y=>baseCodes.every(code=>rows.has(pair(y,code)))))throw Error(b02Sheet+': thiếu chỉ tiêu năm nay hoặc năm trước; mỗi năm cần đủ [01], [02], [11].');
  const added=optionalCodes.filter(code=>years.some(y=>rows.has(pair(y,code))));
  for(const code of added)if(!years.every(y=>rows.has(pair(y,code))))
   throw Error(b02Sheet+': đã chọn ['+code+'] thì cần số từ sổ đã rà của cả hai năm; không suy 0 từ dòng thiếu.');
  const results=[];
  for(const [i,year] of years.entries()){
   const v=code=>rows.get(pair(year,code));
   // Coefficients from TT133 B02-DNN, flattened to reviewed ledger inputs.
   // [23] is a disclosure within [22], never a second subtraction.
   const operations=[['01',1],['02',-1],['11',-1],['21',1],['22',-1],['24',-1]];
   const other=[['31',1],['32',-1]], preTax=[...operations,...other];
   const checks=[['01',[['01',1]]],['02',[['02',1]]],['10',[['01',1],['02',-1]]],['11',[['11',1]]],
    ['20',operations.slice(0,3)],...added.map(code=>[code,[[code,1]]]),
    ['30',operations],['40',other],['50',preTax],['60',[...preTax,['51',-1]]]];
   for(const [code,terms] of checks){
    if(!terms.every(([id])=>v(id)))continue; // No amount is imputed for missing evidence.
    const report=b02.amounts[code], observed=i?report.prior:report.current;
    const trace=terms.map(([id])=>v(id));
    const expected=terms.reduce((a,[id,sign])=>a+BigInt(sign)*v(id).amount,0n);
    const source='01-1!'+(i?report.priorCell:report.currentCell)+' · '+trace.map(z=>z.loc+' ('+z.tham_chieu_so+'; '+z.nguoi_ra_soat+')').join(' | ');
    results.push({name:year+' · B02 ['+code+']',observed,expected,delta:observed-expected,ok:observed===expected,source});
   }
  }
  return results;
 }
 return {specs,columns,supplierSheet,supplierCols,supplierMoney,supplierB01,customerSheet,customerCols,customerB01,fundSheet,fundCols,fundB01,classCols,b02Cols,b02Sheet,fxSheet,fxCols,evidence,compare,compareFx,classification,ledgerB02};
})();
if(typeof module!=='undefined')module.exports=RawBundle;

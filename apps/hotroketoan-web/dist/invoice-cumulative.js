'use strict';
/* Cumulative document review, not a declaration engine. Nothing is uploaded. */
const InvoiceCumulative=(()=>{
 const I=typeof module==='undefined'?InvoiceCore:require('./invoice-core.js');
 const DRAFT='SKILL_HD_LUY_KE_V1';
 const keys=['source','sha','ngay','so','ky_hieu','mau_so','mst_ban','mst_mua','tien_te','tien_hang','tien_thue','tong','rateEvidence','error'];
 const indexCols=['mau_so','ky_hieu','so','mst_ban','ngay','chieu','trang_thai'];
 const stamp=/^[a-f0-9]{64}$/;
 const mst=/^\d{10}(?:-?\d{3})?$/;
 const positive=x=>/^\d{1,20}$/.test(x)&&/[1-9]/.test(x);
 const codes=new Set(['0%','5%','8%','10%','KCT','KKKNT','KTPVDC','KTGTT']);
 const clean=x=>String(x??'').trim();
 const norm=x=>clean(x).replace(/-/g,'');
 const limit=5000, fileLimit=2*1024*1024, batchLimit=40*1024*1024;
 const bigfmt=v=>{const n=v/100n,f=v%100n;return n.toString()+(f?'.'+f.toString().padStart(2,'0'):'');};
 const excelAmount=v=>v%100n===0n&&v<=999999999999999n?Number(v)/100:bigfmt(v);
 function splitRate(vat, totals){
  const groupList=vat.groups;
  if(!Array.isArray(groupList)||!groupList.length||groupList.length>codes.size)
   return {error:'Thiếu bảng tiền theo từng thuế suất trên XML.'};
  const seen=new Set(),parts=[];
  for(const g of groupList){
   if(!g||!codes.has(g.code)||g.declared!==g.code||seen.has(g.code))
    return {error:'Có nhóm thuế suất thiếu mã gốc hoặc trùng.'};
   const base=I.money(g.base),tax=I.money(g.tax);
   if(base===null||tax===null||(g.code==='0%'&&tax!==0n))
    return {error:'Số tiền nhóm thuế chưa hợp lệ.'};
   seen.add(g.code);parts.push({code:g.code,base,tax});
  }
  if(!Array.isArray(vat.lineCodes)||vat.codes.length!==seen.size||new Set(vat.codes).size!==seen.size||
     vat.codes.some(k=>!seen.has(k))||
     (vat.lineCodes.length&&(new Set(vat.lineCodes).size!==seen.size||vat.lineCodes.some(k=>!seen.has(k)))))
   return {error:'Mã thuế suất ở chi tiết và bảng tổng XML không khớp.'};
  if(parts.reduce((s,g)=>s+g.base,0n)!==totals[0]||parts.reduce((s,g)=>s+g.tax,0n)!==totals[1])
   return {error:'Cộng các nhóm không khớp tiền hàng hoặc tiền thuế trên XML.'};
  return {parts};
 }
 function scope(mstValue,period){
  const value=clean(mstValue), time=clean(period).toUpperCase();if(!mst.test(value))throw Error('Nhập MST đơn vị gồm 10 hoặc 13 chữ số.');
  I.period(time);
  return {taxpayer:norm(value),period:time};
 }
 function identity(r){
  if(!mst.test(r.mst_ban)||!/^[1-9]$/.test(r.mau_so)||!/^[A-Z0-9]{1,12}$/.test(r.ky_hieu)||!positive(r.so))return '';
  return JSON.stringify([norm(r.mst_ban),r.mau_so,r.ky_hieu,r.so.replace(/^0+/,'')]);
 }
 async function readFiles(files,sha256=null){
  const list=Array.from(files);
  if(list.length>1000||list.reduce((n,f)=>n+f.size,0)>batchLimit)throw Error('Chọn tối đa 1.000 XML và tổng 40 MiB mỗi lượt.');
  const digest=sha256??(async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join(''));
  const out=[];
  for(const f of list){
   if(!/\.xml$/i.test(f.name)||f.size>fileLimit||f.size===0)throw Error('Mỗi tệp phải là XML, lớn hơn 0 và không quá 2 MiB.');
   const raw=await f.arrayBuffer(), hash=await digest(raw);
   try{
    const row=I.xml(f.name,new TextDecoder('utf-8',{fatal:true}).decode(raw))[0];
    out.push({...row,sha:hash,rateEvidence:JSON.stringify(row.vatEvidence),error:''});
   }catch(e){out.push({source:f.name,sha:hash,error:'Không đọc được XML trong phạm vi hỗ trợ.'});}
  }
  return out;
 }
 function safe(r){
  const o=Object.fromEntries(keys.map(k=>[k,clean(r?.[k])]));
  if(!o.source||o.source.length>255||/[\u0000-\u001f]/.test(o.source)||!stamp.test(o.sha)||o.rateEvidence.length>24000||
    keys.some(k=>!['source','rateEvidence'].includes(k)&&o[k].length>100))throw Error('Dữ liệu lũy kế có dòng sai cấu trúc.');
  return o;
 }
 function review(sc, records, manifest=null){
  if(!Array.isArray(records)||records.length>limit)throw Error('Sổ lũy kế tối đa 5.000 hồ sơ.');
  const curr=scope(sc.taxpayer,sc.period), inPeriod=I.period(curr.period);
  const names=new Map(), byDigest=new Map(), grouped=new Map(), problems=[];
  const digestFields=keys.filter(k=>k!=='source'&&k!=='sha');
  for(const source of records){
   const r=safe(source);
   const seenKey=JSON.stringify([r.source,r.sha]), sig=JSON.stringify(r);
   if(names.has(seenKey)){
    if(names.get(seenKey).sig!==sig)throw Error('Dòng lũy kế bị sửa hoặc mâu thuẫn với dấu XML.');
    continue;
   }
   // One XML byte sequence must not resolve to different records after resuming from Excel.
   // The stored digest is not a signature; this only detects contradictions in this run.
   const digestRecord=byDigest.get(r.sha);
   if(digestRecord&&digestFields.some(k=>digestRecord[k]!==r[k]))
    throw Error('Hai dòng cùng dấu XML nhưng khác dữ liệu: '+digestRecord.source+' và '+r.source+'. Kiểm tra lại bảng lũy kế và XML gốc.');
   if(!digestRecord)byDigest.set(r.sha,r);
   names.set(seenKey,{r,sig});
   const k=r.error?'':identity(r);
   if(!k){problems.push({r,reason:r.error||'Thiếu mã định danh/model hóa đơn.'});continue;}
   if(!grouped.has(k))grouped.set(k,[]);
   grouped.get(k).push(r);
  }
  const manifestMap=new Map();
  if(manifest!==null){
   if(!Array.isArray(manifest)||manifest.length>limit)throw Error('Bảng danh sách đối chứng không hợp lệ.');
   for(const r of manifest){
    const k=identity(r);
    if(!k||manifestMap.has(k)||!inPeriod(r.ngay)||!['MUA','BAN'].includes(r.chieu)||!['GOC_DA_XAC_NHAN','CAN_RA'].includes(r.trang_thai))throw Error('Danh sách đối chứng có dòng thiếu, trùng hoặc sai kỳ.');
    manifestMap.set(k,r);
   }
  }
  const totals={MUA:{base:0n,tax:0n,gross:0n,count:0},BAN:{base:0n,tax:0n,gross:0n,count:0}};
  const buckets=new Map(), rateProblems=[], state=[], admitted=new Set();
  let repeats=0;
  for(const [k,group] of grouped){
   const r=group[0], info=manifestMap.get(k);
   const different=group.some(x=>x.sha!==r.sha||keys.some(k=>k!=='source'&&x[k]!==r[k]));
   if(different){for(const row of group)problems.push({r:row,reason:'Cùng mã hóa đơn nhưng khác XML hoặc trường nguồn.'});continue;}
   repeats+=group.length-1;
   const ourSell=norm(r.mst_ban)===curr.taxpayer, ourBuy=mst.test(r.mst_mua)&&norm(r.mst_mua)===curr.taxpayer;
   const dir=ourSell!==ourBuy?(ourSell?'BAN':'MUA'):'';
   const values=[r.tien_hang,r.tien_thue,r.tong].map(I.money);
   let vat;
   try{vat=JSON.parse(r.rateEvidence);}catch{}
   const evidence=vat&&typeof vat==='object'&&Array.isArray(vat.codes)&&vat.codes.length>0&&vat.codes.length<=codes.size&&
     vat.codes.every(x=>codes.has(x))&&vat.incomplete===false;
   const hold=!dir?'Không khớp một vai trò MST của đơn vị.':!inPeriod(r.ngay)?'Ngày hóa đơn ngoài kỳ đã chọn.':
    r.tien_te!=='VND'?'Không cộng ngoại tệ hoặc thiếu đơn vị tiền.':
    values.includes(null)||values[0]+values[1]!==values[2]?'Chưa đối chiếu được số tiền không âm.':
    manifest!==null&&(!info||info.ngay!==r.ngay||info.chieu!==dir||info.trang_thai!=='GOC_DA_XAC_NHAN')?
      'Không khớp danh sách, hoặc trạng thái hóa đơn chưa rõ.':
    !evidence?'Thiếu hoặc chưa nhận diện mã thuế suất gốc.':'';
   if(hold){problems.push({r,reason:hold});continue;}
   admitted.add(k);state.push({r,dir,key:k,copies:group.length-1,codes:vat.codes});
   const t=totals[dir];t.count++;[t.base,t.tax,t.gross]=[t.base+values[0],t.tax+values[1],t.gross+values[2]];
   const split=splitRate(vat,values);
   if(split.error){rateProblems.push({r,reason:split.error});continue;}
   for(const {code,base,tax} of split.parts){
    const id=JSON.stringify([dir,code]), b=buckets.get(id)??{dir,code,base:0n,tax:0n,count:0};
    b.base+=base;b.tax+=tax;b.count++;buckets.set(id,b);
   }
  }
  const missing=[...manifestMap].filter(([k])=>!grouped.has(k)).map(([key,o])=>({key,dir:o.chieu}));
  const unmatched=[...manifestMap].filter(([k])=>grouped.has(k)&&!admitted.has(k)).length;
  const coverage=manifest&&missing.length===0&&unmatched===0&&problems.length===0?'KHOP_DANH_SACH_DOI_CHUNG':'TAM_TINH';
  return {scope:curr,coverage,taxReady:false,repeats,totals,buckets:[...buckets.values()],rateProblems,missing,unmatched,problems,admitted:state,records:[...names.values()].map(x=>x.r)};
 }
 function readManifest(sheet){
  if(!Array.isArray(sheet)||JSON.stringify(sheet[0])!==JSON.stringify(indexCols))throw Error('Excel danh sách chưa đúng khung đối chứng.');
  return sheet.slice(1).filter(r=>r?.some(x=>clean(x))).map(r=>{
   if(r.length!==indexCols.length)throw Error('Danh sách có dòng khác số cột chuẩn.');
   return Object.fromEntries(indexCols.map((k,i)=>[k,clean(r[i])]));
  });
 }
 function reopen(sheets,sc){
  const m=sheets.find(t=>t.name==='PhamVi'), s=sheets.find(t=>t.name==='NhatKyXML');
  if(sheets.filter(t=>t.name==='NhatKyXML').length!==1||sheets.filter(t=>t.name==='PhamVi').length!==1||
     m?.rows?.length!==3||m.rows[0].join('|')!=='Loai|'+DRAFT||
     m.rows[1].join('|')!=='MST|'+sc.taxpayer||m.rows[2].join('|')!=='Ky|'+sc.period||
     JSON.stringify(s.rows[0])!==JSON.stringify(keys))throw Error('Sổ Excel không đúng công ty, kỳ hoặc cấu trúc lũy kế.');
  return s.rows.slice(1).map(row=>{
   if(row.length>keys.length)throw Error('Sổ lũy kế có dữ liệu ngoài schema.');
   return safe(Object.fromEntries(keys.map((k,i)=>[k,row[i]])));
  });
 }
 const addhead=(head,items)=>[head,...items];
 function workbook(x){
  // Only evidence rows are reopened; edited totals are not evidence.
  return {
   PhamVi:[['Loai',DRAFT],['MST',x.scope.taxpayer],['Ky',x.scope.period]],
   NhatKyXML:addhead(keys,x.records.map(r=>keys.map(k=>r[k]))),
   TongHop:[['Tình trạng',x.coverage],['Phạm vi','TỔNG SOÁT XÉT, KHÔNG DÙNG ĐỂ NỘP TỜ KHAI'],
    ['Chiều','Số hóa đơn','Tiền trước thuế VND','Thuế trên XML VND','Tổng tiền VND'],
    ...Object.entries(x.totals).map(([k,r])=>[k,r.count,bigfmt(r.base),bigfmt(r.tax),bigfmt(r.gross)])],
   NhomMaGoc:addhead(['Chiều','Mã thuế XML','Số hóa đơn có nhóm này','Tiền trước thuế VND','Thuế VND'],
    x.buckets.map(b=>[b.dir,b.code,b.count,excelAmount(b.base),excelAmount(b.tax)])),
   NhomCanRa:addhead(['Tệp','Số','MST bên bán','Lý do không cộng theo nhóm'],x.rateProblems.map(p=>[p.r.source,p.r.so,p.r.mst_ban,p.reason])),
   CanRa:addhead(['Tệp','Số','MST bên bán','Lý do'],x.problems.map(p=>[p.r.source,p.r.so,p.r.mst_ban,p.reason])),
   ThieuXML:addhead(['Định danh trong danh sách','Chiều'],x.missing.map(r=>[r.key,r.dir]))
  };
 }
 return {scope,readFiles,readManifest,indexCols,review,workbook,reopen,bigfmt};
})();
if(typeof module!=='undefined')module.exports=InvoiceCumulative;

'use strict';
/* HTKK 5.8.6 worksheet 01-2, B03-DNN direct, TT133; read only. */
const B03DirectHtkkXlsx=(()=>{
 const rows={"40":["01","1. Tiền thu từ bán hàng, cung cấp dịch vụ và doanh thu khác"],"41":["02","2. Tiền chi trả cho người cung cấp hàng hóa, dịch vụ"],"42":["03","3. Tiền chi trả cho người lao động"],"43":["04","4. Tiền lãi vay đã trả"],"44":["05","5. Thuế thu nhập doanh nghiệp đã nộp"],"45":["06","6. Tiền thu khác từ hoạt động kinh doanh"],"46":["07","7. Tiền chi khác cho hoạt động kinh doanh"],"47":["20","Lưu chuyển tiền thuần từ hoạt động kinh doanh"],"49":["21","1. Tiền chi để mua sắm, xây dựng TSCĐ, BĐSĐT và các tài sản dài hạn khác"],"50":["22","2. Tiền thu từ thanh lý, nhượng bán TSCĐ, BĐSĐT và các tài sản dài hạn khác"],"51":["23","3. Tiền chi cho vay, đầu tư góp vốn vào đơn vị khác"],"52":["24","4. Tiền thu hồi cho vay, đầu tư góp vốn vào đơn vị khác"],"53":["25","5. Tiền thu lãi cho vay, cổ tức và lợi nhuận được chia"],"54":["30","Lưu chuyển tiền thuần từ hoạt động đầu tư"],"56":["31","1. Tiền thu từ phát hành cổ phiếu, nhận vốn góp của chủ sở hữu"],"57":["32","2. Tiền trả lại vốn góp cho các chủ sở hữu, mua lại cổ phiếu của doanh nghiệp đã phát hành"],"58":["33","3. Tiền thu từ đi vay"],"59":["34","4. Tiền trả nợ gốc vay và nợ thuê tài chính"],"60":["35","5. Cổ tức, lợi nhuận đã trả cho chủ sở hữu"],"61":["40","Lưu chuyển tiền thuần từ hoạt động tài chính"],"62":["50","Lưu chuyển tiền thuần trong kỳ (50 = 20+30+40)"],"63":["60","Tiền và tương đương tiền đầu kỳ"],"64":["61","Ảnh hưởng của thay đổi tỷ giá hối đoái quy đổi ngoại tệ"],"65":["70","Tiền và tương đương tiền cuối kỳ (70 = 50 + 60 + 61)"]};
 const markers={"B1":"BÁO CÁO LƯU CHUYỂN TIỀN TỆ","B2":"(Theo phương pháp trực tiếp)","B3":"(Ban hành theo Thông tư số 133/2016/TT-BTC ngày 26/8/2016 của Bộ Tài chính)","B5":"Người nộp thuế:","B6":"Mã số thuế:","N37":"Mã số","R37":"Năm nay","T36":"Đơn vị tiền: Đồng Việt Nam","W37":"Năm trước"};
 const parts={47:[40,41,42,43,44,45,46],54:[49,50,51,52,53],61:[56,57,58,59,60],
  62:[47,54,61],65:[62,63,64]};
 // TT133 [22] is net cash on disposal, not a gross cash inflow.
 const incoming=new Set([40,45,52,53,56,58,63,65]);
 const outgoing=new Set([41,42,43,44,46,49,51,57,59,60]);
 const normalize=x=>String(x??'').normalize('NFC').trim().replace(/\s+/gu,' ');
 const expectedId=[...'CDEFGHIJKLMNOP'].map(c=>{
   const ref='Header!'+c+'2';return 'IF(ISBLANK('+ref+')," ",'+(c==='M'?ref:'TRIM('+ref+')')+')';
 }).join('&');
 function compare(records,b01,path='01-2',header=null){
  const read=(ref,kind)=>{const c=records.get(ref);if(c?.kind!==kind||c.f!==undefined||c.arrayFormula)
   throw Error('B03 trực tiếp '+ref+': cần một ô '+(kind==='text'?'văn bản':'số')+' gốc đã lưu.');return normalize(c.v);};
  for(const [ref,mark] of Object.entries(markers))if(read(ref,'text')!==mark)throw Error('B03 trực tiếp '+ref+': dấu nhận diện sai khung hoặc sai đơn vị.');
  const h=(ref,kinds=['text'])=>{
   const c=header?.get(ref);
   return kinds.includes(c?.kind)&&c.f===undefined&&!c.arrayFormula?normalize(c.v):null;
  };
  const headerId=()=>{
   if(!header)return null;
   const bits=[...'CDEFGHIJKL'].map(c=>h(c+'2'));
   const ext=[...'NOP'].map(c=>h(c+'2')??(header.has(c+'2')?null:''));
   const empty=ext.every(c=>c==='');
   if(bits.some(x=>!/^\d$/.test(x??''))||(!empty&&ext.some(x=>!/^\d$/.test(x??''))))return null;
   const sep=header.get('M2'), expected=empty?'':'-';
   if(sep&&(sep.kind!=='text'||sep.arrayFormula||normalize(sep.v)!==expected||
     (sep.f!==undefined&&sep.f!=='IF(TRIM(N2&O2&P2)=""," "," - ")'))||!sep&&expected)return null;
   return bits.join('')+(empty?'':'-'+ext.join(''));
  };
  const head=(ref,formula,valid)=>{
   const c=records.get(ref),v=normalize(c?.v);
   if(c?.kind!=='text'||c.arrayFormula||!v||(c.f!==undefined&&(c.f!==formula||!valid(v))))
    throw Error('B03 trực tiếp '+ref+': thiếu giá trị đã lưu hoặc không khớp nguồn Header.');
   return v;
  };
  const mst=x=>x.replace(/\s/g,'');
  const yr=x=>x.match(/^Năm (20\d{2})$/u)?.[1];
  const entity=head('G5','TRIM(Header!C3)',v=>v===h('C3'));
  const taxId=mst(head('G6',expectedId,v=>mst(v)===headerId()));
  const year=yr(head('I4','"                      Năm "&Header!V48',v=>yr(v)===h('V48',['text','number'])));
  if(entity.toLocaleLowerCase('vi')!==b01.taxpayer.toLocaleLowerCase('vi')||taxId!==b01.taxId||year!==b01.closingDate.slice(0,4))
   throw Error('B03 trực tiếp: người nộp thuế, MST hoặc năm không khớp B01a (G5, G6, I4).');
  for(const [r,[code,label]] of Object.entries(rows)){
   const cell=records.get('N'+r);
   if(!['text','number'].includes(cell?.kind)||cell.f!==undefined||normalize(cell.v).padStart(2,'0')!==code||
     read('C'+r,'text')!==label)throw Error('B03 trực tiếp: mã hoặc nhãn sai tại dòng '+r+' ['+code+'].');
  }
  const codes=new Set(Object.values(rows).map(a=>a[0]));
  for(const [addr,c] of records){
   if(!/^N\d+$/.test(addr))continue;
   if(Number(addr.slice(1))<40)continue; // N38 holds the printed column ordinal, not an indicator.
   const code=normalize(c.v).padStart(2,'0');
   if(codes.has(code)&&rows[Number(addr.slice(1))]?.[0]!==code)
    throw Error('B03 trực tiếp: trùng mã ['+code+'] tại '+addr+'.');
  }
  const labels={}, reportedFx={}, checks=[], code=r=>rows[r][0], loc=refs=>refs.map(ref=>path+'!'+ref).join(' | ');
  function add(name,period,observed,expected,source){
   checks.push({name,period,observed,expected,delta:observed-expected,ok:observed===expected,source});
  }
  for(const [col,period] of [['R','Năm nay'],['W','Năm trước']]){
   const amount={};
   for(const r of Object.keys(rows).map(Number)){
    const ref=col+r,c=records.get(ref), expr=parts[r]?.map(i=>col+i).join('+');
    const sum=parts[r]&&parts[r].every((x,i)=>i===0||parts[r][i-1]+1===x)
      ?'SUM('+col+parts[r][0]+':'+col+parts[r].at(-1)+')':null;
    if(c?.kind==='wrongMonetaryUnit')throw Error('B03 trực tiếp '+ref+': ô ['+code(r)+'] có định dạng phần trăm hoặc ngoại tệ, không phải số VND đã xác nhận.');
    if(c?.kind!=='number'||!(/^-?\d{1,15}$/).test(c.v)||c.arrayFormula||
      (c.f!==undefined&&(!expr||c.f!==expr&&c.f!==sum)))
     throw Error('B03 trực tiếp '+ref+': thiếu VND nguyên đã lưu hoặc công thức không được hỗ trợ.');
    amount[r]=BigInt(c.v);
    if(incoming.has(r)&&amount[r]<0n||outgoing.has(r)&&amount[r]>0n)
     throw Error('B03 trực tiếp '+ref+': sai dấu ['+code(r)+']; tiền chi phải là số âm hoặc 0.');
   }
   reportedFx[col==='R'?'current':'prior']={amount:amount[64],cell:loc([col+'64'])};
   for(const [r,children] of Object.entries(parts))
    add('Kiểm tổng ['+code(r)+']',period,amount[r],children.reduce((v,j)=>v+amount[j],0n),loc([col+r,...children.map(j=>col+j)]));
   if(col==='R'){
    for(const r of [40,41,42])labels[code(r)]={amount:amount[r],cell:loc([col+r])};
    add('[60] B03 = [110] đầu năm B01a',period,amount[63],b01.amounts['110'].opening,loc(['R63'])+' | '+b01.path+'!W40');
    add('[70] B03 = [110] cuối năm B01a',period,amount[65],b01.amounts['110'].closing,loc(['R65'])+' | '+b01.path+'!R40');
   }else{
    // A continuity discrepancy calls for a reviewed bridge; no amount is rewritten.
    add('[70] B03 năm trước đối chiếu [110] đầu năm B01a (rà điều chỉnh nếu lệch)',
     period,amount[65],b01.amounts['110'].opening,loc(['W65'])+' | '+b01.path+'!W40');
   }
  }
  return {checks,labels,reportedFx,differences:checks.filter(c=>!c.ok).length,path,classificationVerified:false};
 }
 return {compare,rows,markers};
})();
if(typeof module!=='undefined')module.exports=B03DirectHtkkXlsx;

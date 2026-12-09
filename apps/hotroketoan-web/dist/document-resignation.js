'use strict';
const DocumentResignation=(()=>{
 const source=Object.freeze({
  url:'https://congbao.cdnchinhphu.vn/180507251028987904/2026/3/5/468971-1772684381_v1_1772690833_signed.pdf#page=15',
  label:'Bộ luật Lao động hợp nhất 18/VBHN-VPQH · Điều 34–35',
  type:'reference'
 });
 const clean=s=>String(s??'').trim(), fold=s=>clean(s).normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toLowerCase();
 function identify(title) {
  return /^(?:(?:hay )?(?:soan|tao|lap|viet)(?: (?:giup|cho)(?: toi| minh)?)? )?(?:don (?:xin )?nghi viec|don xin thoi viec)[.!?]?$/.test(fold(title));
 }
 async function verify({fetcher=globalThis.fetch,signal=AbortSignal.timeout(12000)}={}){
  const pdf=source.url.split('#')[0], expectedSize=2296937;
  const res=await fetcher(pdf,{method:'GET',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal});
  if(!res.ok||!res.headers.get('content-type')?.toLowerCase().startsWith('application/pdf')||!res.body)throw Error('Nguồn Công báo không trả đúng PDF.');
  const reader=res.body.getReader(), data=new Uint8Array(expectedSize);
  let n=0,done=false;
  try{
   for(;;){
    const packet=await reader.read();
    if(packet.done){done=true;break;}
    if(n+packet.value.byteLength>expectedSize)throw Error('Nguồn đã thay đổi.');
    data.set(packet.value,n);n+=packet.value.byteLength;
   }
  }finally{if(!done)void reader.cancel().catch(()=>{});reader.releaseLock();}
  if(n!==expectedSize)throw Error('Nguồn đã thay đổi.');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!=='9f0ead44c45112ca46882b01036179c23772d1494f7af32024c07f2366a62d27')throw Error('Nguồn đã thay đổi.');
  return true;
 }
 function date(value,label){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value??''))throw Error('Điền '+label+'.');
  const d=new Date(value+'T00:00:00Z');
  if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)throw Error('Kiểm tra lại '+label+'.');
  return value;
 }
 function text(value,label,max,optional=false){
  const s=clean(value);
  if((!s&&!optional)||s.length>max||/[\r\n]/.test(s))throw Error((!s?'Điền ':'Kiểm tra lại ')+label+'.');
  return s;
 }
 function prepare(x){
  if(!identify(x.dossier))throw Error('Chưa nhận diện được đơn xin nghỉ việc.');
  if(clean(x.notice))throw Error('Có mã mẫu riêng: dùng mẫu đơn của đơn vị thay cho mẫu tham khảo.');
  if(!['docx','pdf'].includes(x.format))throw Error('Đơn xin nghỉ việc xuất Word hoặc in/lưu PDF.');
  const employee=text(x.resignEmployee,'họ tên người làm đơn',180);
  const company=text(x.company,'tên đơn vị đang làm việc',180);
  const to=text(x.recipient,'nơi nhận đơn',250,true)||company;
  const position=text(x.resignPosition,'chức vụ hoặc bộ phận',180,true);
  const place=text(x.place,'địa danh lập đơn',80);
  const signed=date(x.date,'ngày làm đơn'),last=date(x.resignLast,'ngày làm việc cuối cùng dự kiến');
  if(last<signed)throw Error('Ngày làm việc cuối cùng dự kiến không được trước ngày làm đơn.');
  const reason=clean(x.body);
  if(reason.length>8000)throw Error('Lý do quá dài.');
  const format=s=>s.slice(8)+'/'+s.slice(5,7)+'/'+s.slice(0,4);
  const lines=['Tôi tên là: '+employee+'.', 'Đơn vị đang làm việc: '+company+'.',
    ...(position?['Chức vụ/Bộ phận: '+position+'.']:[]),
    'Tôi làm đơn này kính đề nghị Quý đơn vị xem xét nguyện vọng xin nghỉ việc. Ngày làm việc cuối cùng tôi đề xuất là '+format(last)+'.',
    ...(reason?['Lý do: '+reason]:[]),
    'Kính mong Quý đơn vị xem xét và trao đổi với tôi về thời điểm nghỉ việc để hai bên thống nhất.',
    'Xin trân trọng cảm ơn.'];
  return Object.freeze({kind:'resignation-request',title:'ĐƠN XIN NGHỈ VIỆC',employee,to,
   when:place+', ngày '+signed.slice(8)+' tháng '+Number(signed.slice(5,7))+' năm '+signed.slice(0,4),lines,source});
 }
 return Object.freeze({identify,prepare,source,verify});
})();
if(typeof module!=='undefined')module.exports=DocumentResignation;

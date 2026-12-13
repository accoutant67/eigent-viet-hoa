'use strict';
// A deliberately synthetic 842/2.8.3 native-shaped test. No taxpayer fields accepted.
const VatTT80Demo=(()=>{
 const V=typeof module!=='undefined'?require('./vat-engine.js'):VatDraft;
 const ns='http://kekhaithue.gdt.gov.vn/TKhaiThue';
 const scope=Object.freeze({
  '2025-Q1':{type:'Q',display:'1/2025',start:'01/01/2025',end:'31/03/2025',day:'2025-03-01',written:'01/04/2025',signed:'2025-04-01'},
  '2025-03':{type:'M',display:'03/2025',start:'01/03/2025',end:'31/03/2025',day:'2025-03-01',written:'01/04/2025',signed:'2025-04-01'},
  '2026-Q3':{type:'Q',display:'3/2026',start:'01/07/2026',end:'30/09/2026',day:'2026-09-01'},
  '2026-09':{type:'M',display:'09/2026',start:'01/09/2026',end:'30/09/2026',day:'2026-09-01'}
 });
 const tag=(k,v='')=>'<'+k+'>'+v+'</'+k+'>';
 const group=(k,pairs)=>tag(k,pairs.map(([n,v])=>tag(n,v)).join(''));
 const ids=['0000000011','0000000022','0000000021'];
 function draft(period){
  const s=scope[period];
  if(!Object.hasOwn(scope,period)||!s)throw Error('Chỉ hỗ trợ kỳ mô phỏng được pin; chưa xác nhận biểu áp dụng cho doanh nghiệp thực.');
  const invoice=(seller,buyer,net,tax,c,ct,i)=>({ref:'GIA-LAP-'+i,ngay:s.day,so:String(i),ky_hieu:'GIALAP',mst_ban:seller,mst_mua:buyer,trang_thai:'NORMAL',tien_hang:String(net),tien_thue:String(tax),tong:String(net+tax),ct_hang:c,ct_thue:ct});
  const r=V.review([invoice(ids[1],ids[0],60000000,6000000,'23','24',1),invoice(ids[0],ids[2],100000000,10000000,'32','33',2)],{
   version:'TT80',period,taxpayer:ids[0],opening:'1000000',deductible:'6000000',scope:true});
  if(!r.complete)throw Error('Bảng kê thử có ngoại lệ.');
  const tax=r.summary['36']-r.summary['22'];
  if(!Number.isSafeInteger(tax)||tax<=0)throw Error('Bộ thử chỉ nghiệm thu ca dương, không có phụ lục/điều chỉnh.');
  const ct={...r.summary,'21':'false','37':0,'38':0,'39a':0,'40a':tax,'40b':0,'40':tax,'41':0,'42':0,'43':0};
  return {period:s,ledger:r,ct};
 }
 const keys=['22','23','24','25','26','29','30','31','32','33','32a'];
 function input(period,raw){
  const p=scope[period];
  if(!Object.hasOwn(scope,period)||!p)throw Error('Chỉ hỗ trợ kỳ mô phỏng đã kiểm.');
  if(!raw||keys.some(k=>typeof raw[k]!=='string'||!/^(0|[1-9]\d{0,11})$/.test(raw[k])))throw Error('Điền đủ các ô VND nguyên, kể cả 0 đã xác nhận; không có ô mặc định.');
  const ct=Object.fromEntries(keys.map(k=>[k,Number(raw[k])]));
  if(ct['25']>ct['24']||(!ct['23']&&ct['24'])||(!ct['30']&&ct['31'])||(!ct['32']&&ct['33']))throw Error('Thuế hàng mua hoặc bán không khớp phạm vi số đã xác nhận.');
  if(ct['30']*5!==ct['31']*100||ct['32']*10!==ct['33']*100)throw Error('Ca này chỉ thử số thuế đúng bằng 5% và 10%; không suy cách làm tròn hoặc thuế 8%.');
  ct['21']='false';ct['23a']=ct['24a']=0;
  ct['27']=ct['29']+ct['30']+ct['32']+ct['32a'];ct['28']=ct['31']+ct['33'];
  ct['34']=ct['26']+ct['27'];ct['35']=ct['28'];ct['36']=ct['35']-ct['25'];
  if(!['23','26','29','30','32','32a'].some(k=>ct[k]>0))
   throw Error('Ca thử cần có mua hoặc bán phát sinh; chưa xét ô không phát sinh [21].');
  const cash=ct['36']-ct['22'];
  if(cash<=0&&!['2025-Q1','2025-03'].includes(period))throw Error('Chỉ kỳ giả lập trước tháng 7/2026 đã đối chiếu bằng 0 và chuyển khấu trừ; kỳ này chưa mở.');
  for(const k of ['37','38','39a','40b','42'])ct[k]=0;
  ct['40a']=ct['40']=Math.max(0,cash);
  ct['41']=ct['43']=Math.max(0,-cash);
  return {period:p,ct};
 }
 function xml(period,raw){
  const s=raw===undefined?draft(period):input(period,raw),ct=s.ct,p=s.period;
  const row=id=>tag('ct'+id,ct[id]), bank=(label,ids)=>tag(label,ids.map(row).join(''));
  const service=group('TTinDVu',[['maDVu','SKILL-DEMO'],['tenDVu','Skill Ke Toan - Kiem thu - Khong nop'],['pbanDVu','DEMO'],['ttinNhaCCapDVu','Khong phai ban xuat tu HTKK']]);
  const term=group('KyKKhaiThue',[['kieuKy',p.type],['kyKKhai',p.display],['kyKKhaiTuNgay',p.start],['kyKKhaiDenNgay',p.end],['kyKKhaiTuThang',''],['kyKKhaiDenThang','']]);
  const declaration=tag('TKhaiThue',
   [['maTKhai','842'],['tenTKhai','01/GTGT TT80'],['moTaBMau','Du lieu gia lap - KHONG NOP'],['pbanTKhaiXML','2.8.3'],['loaiTKhai','C'],['soLan',0]].map(([k,v])=>tag(k,v)).join('')+
   term+[['maCQTNoiNop',''],['tenCQTNoiNop',''],['ngayLapTKhai',p.written??'01/10/2026']].map(([k,v])=>tag(k,v)).join('')+
   group('GiaHan',[['maLyDoGiaHan',''],['lyDoGiaHan','']])+tag('nguoiKy')+tag('ngayKy',p.signed??'2026-10-01')+tag('nganhNgheKD','Hoat dong thuong'));
  const taxpayer=group('NNT',[['mst',ids[0]],['tenNNT','Doanh nghiep GIA LAP'],['dchiNNT','Du lieu gia lap'],...['phuongXa','maHuyenNNT','tenHuyenNNT','maTinhNNT','tenTinhNNT','dthoaiNNT','faxNNT','emailNNT'].map(k=>[k,''])]);
  const header=tag('Header',tag('ct09')+tag('ct10')+group('DiaChiHDSXKDKhacTinhNDTSC',['ct11a_phuongXa_ma','ct11a_phuongXa_ten','ct11b_quanHuyen_ma','ct11b_quanHuyen_ten','ct11c_tinhTP_ma','ct11c_tinhTP_ten'].map(k=>[k,''])));
  const main=tag('CTieuTKhaiChinh',tag('ma_NganhNghe')+tag('ten_NganhNghe')+tag('tieuMucHachToan','0000')+header+row('21')+row('22')+bank('GiaTriVaThueGTGTHHDVMuaVao',['23','24'])+bank('HangHoaDichVuNhapKhau',['23a','24a'])+row('25')+row('26')+
   bank('HHDVBRaChiuThueGTGT',['27','28'])+row('29')+bank('HHDVBRaChiuTSuat5',['30','31'])+bank('HHDVBRaChiuTSuat10',['32','33'])+row('32a')+
   bank('TongDThuVaThueGTGTHHDVBRa',['34','35'])+['36','37','38','39a','40a','40b','40','41','42','43'].map(row).join(''));
  return '<?xml version="1.0" encoding="UTF-8"?>\n<HSoThueDTu xmlns="'+ns+'"><HSoKhaiThue id="ID_1">'+tag('TTinChung',service+tag('TTinTKhaiThue',declaration+taxpayer))+main+'</HSoKhaiThue></HSoThueDTu>';
 }
 return {draft,input,keys,xml};
})();
if(typeof module!=='undefined')module.exports=VatTT80Demo;

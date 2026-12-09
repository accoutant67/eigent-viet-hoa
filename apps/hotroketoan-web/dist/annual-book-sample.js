'use strict';
// Independent synthetic scenario supplied as a source, never auto-selected for real data.
const AnnualBookSample=(()=>{
const scale=100000n, amt=n=>(BigInt(n)*scale).toString();
function input(){
 const profile={approved:true,entityRef:'DEMO-COMPANY',policyRef:'TT133-SYNTHETIC',journalRef:'DEMO-JOURNAL',currency:'VND',start:'2025-01-01',end:'2025-12-31'};
 const accounts=[
 ['111','cash',1000,0],['112','cash',9000,0],['131','receivable',0,0],['1331','otherAsset',0,0],['1332','otherAsset',0,0],
 ['156','inventory',2000,0],['2111','ppe',8000,0],['2141','accumDep',0,2000],['242','prepaid',0,0],['331','payable',0,3000],
 ['33311','vatDue',0,0],['3334','taxDue',0,0],['334','wagesDue',0,0],['3383','insuranceDue',0,0],
 ['4111','capital',0,15000],['4212','retained',0,0],['511','sales',0,0],['632','cost',0,0],['6422','admin',0,0],['821','incomeTax',0,0],['911','result',0,0]
 ].map(([id,kind,d,c])=>({id,kind,debit:amt(d),credit:amt(c)}));
 const chart={CT01:'31',CT03:'02',CT05:'01',CT10:'03',CT11:'07',CT12:'21',CT14:'02',CT17:'07',CT19:'05'};
 const regular=(id,date,desc,flow,ds,cs)=>({id,cashCode:chart[id]??null,date:'2025-'+date,desc,phase:id.startsWith('KC')?'closing':'regular',flow,
  legs:[...ds.map(([account,n])=>({account,side:'D',amount:amt(n)})),...cs.map(([account,n])=>({account,side:'C',amount:amt(n)}))]});
 const journal=[
 regular('CT01','01-15','Góp thêm vốn','financing',[['112',5000]],[['4111',5000]]),
 regular('CT02','02-01','Mua hàng chưa trả, có VAT',null,[['156',4000],['1331',400]],[['331',4400]]),
 regular('CT03','02-05','Trả nhà cung cấp','operating',[['331',3300]],[['112',3300]]),
 regular('CT04','03-04','Bán chịu, có VAT',null,[['131',13200]],[['511',12000],['33311',1200]]),
 regular('CT05','04-14','Thu khách hàng','operating',[['112',9900]],[['131',9900]]),
 regular('CT06','03-04','Ghi giá vốn',null,[['632',3500]],[['156',3500]]),
 regular('CT07','06-25','Lương phải trả',null,[['6422',2000]],[['334',2000]]),
 regular('CT08','06-25','BHXH phần doanh nghiệp',null,[['6422',400]],[['3383',400]]),
 regular('CT09','06-25','Trích BHXH từ lương',null,[['334',200]],[['3383',200]]),
 regular('CT10','06-28','Trả lương','operating',[['334',1800]],[['112',1800]]),
 regular('CT11','06-29','Nộp BHXH','operating',[['3383',600]],[['112',600]]),
 regular('CT12','07-01','Mua tài sản có VAT','investing',[['2111',3000],['1332',300]],[['112',3300]]),
 regular('CT13','12-30','Khấu hao đã tính riêng',null,[['6422',1000]],[['2141',1000]]),
 regular('CT14','07-01','Chi trả trước dịch vụ','operating',[['242',1200]],[['112',1200]]),
 regular('CT15','12-30','Phân bổ sáu tháng',null,[['6422',600]],[['242',600]]),
 regular('CT16','09-30','Bù trừ VAT đã duyệt',null,[['33311',700]],[['1331',400],['1332',300]]),
 regular('CT17','10-20','Nộp VAT','operating',[['33311',300]],[['112',300]]),
 regular('CT18','12-30','Chi phí thuế TNDN giả định',null,[['821',900]],[['3334',900]]),
 regular('CT19','12-31','TNDN đã tạm nộp','operating',[['3334',500]],[['112',500]]),
 regular('KC01','12-31','Kết chuyển doanh thu',null,[['511',12000]],[['911',12000]]),
 regular('KC02','12-31','Kết chuyển chi phí',null,[['911',8400]],[['632',3500],['6422',4000],['821',900]]),
 regular('KC03','12-31','Kết chuyển lợi nhuận',null,[['911',3600]],[['4212',3600]])
 ];
 const rows=[
 ['CT01/1','01-15','D',5000,'31'],['CT03/2','02-05','C',3300,'02'],['CT05/1','04-14','D',9900,'01'],['CT10/2','06-28','C',1800,'03'],
 ['CT11/2','06-29','C',600,'07'],['CT12/3','07-01','C',3300,'21'],['CT14/2','07-01','C',1200,'02'],['CT17/2','10-20','C',300,'07'],['CT19/2','12-31','C',500,'05']
 ].map(([id,date,side,value,cashCode])=>({id,cashCode,date:'2025-'+date,side,account:'112',amount:amt(value)}));
 return {profile,accounts,journal,cashRegister:{approved:true,ref:'DEMO-BANK-REGISTER',entityRef:profile.entityRef,start:profile.start,end:profile.end,currency:'VND',rows}};
}
function workbook(data,r){
 if(!r?.ok)throw Error('Chưa khớp sổ và báo cáo.');
 const t=r.totals,by=Object.fromEntries(r.accounts.map(a=>[a.id,a])),p=data.profile;
 const row=(name,k)=>[name,by[k].opening,by[k].d,by[k].c,by[k].ending];
 return {
  'Pham vi':[['Dữ liệu giả lập, soát xét nội bộ','Không nộp'],['Kỳ',p.start,p.end],['Mô hình',p.policyRef],['Nhật ký',p.journalRef],['Sổ tiền đối chứng',data.cashRegister.ref],['Thuế, lương, BHXH','Dữ liệu đã định khoản giả lập; không phải công cụ tính thuế, lương hay BHXH'],['Giới hạn','B01/B02/B03 tóm lược nghiệp vụ; chưa phải các biểu pháp định. B09 mới có lịch số liệu.']],
  'Nhat ky':[['Mã chứng từ','Ngày','Diễn giải','Giai đoạn','Dòng tiền','Mã chỉ tiêu dòng tiền','Tài khoản','Vế','Số VND'],...data.journal.flatMap(v=>v.legs.map(l=>[v.id,v.date,v.desc,v.phase,v.flow,v.cashCode,l.account,l.side,BigInt(l.amount)]))],
  'So tien doi chung':[['Mã dòng','Ngày','Tài khoản','Vế','Số VND','Mã chỉ tiêu'],...data.cashRegister.rows.map(l=>[l.id,l.date,l.account,l.side,BigInt(l.amount),l.cashCode])],
  'Can doi tai khoan':[['Tài khoản','Nhóm','Dư Nợ đầu','Dư Có đầu','Phát sinh Nợ','Phát sinh Có','Dư Nợ cuối','Dư Có cuối'],...r.accounts.map(l=>[l.id,l.kind,l.opening>0n?l.opening:0n,l.opening<0n?-l.opening:0n,l.d,l.c,l.ending>0n?l.ending:0n,l.ending<0n?-l.ending:0n])],
  'B01 soat xet':[['Chỉ tiêu nhóm','Đầu kỳ','Cuối kỳ'],...Object.entries({assets:'Tài sản',liabilities:'Nợ phải trả',equity:'Vốn chủ sở hữu',cash:'Tiền'}).map(([k,n])=>[n,t.opening[k],t.ending[k]]),['Chi tiết tài khoản','Đầu kỳ','Phát sinh Nợ','Phát sinh Có','Cuối kỳ'],...r.accounts.filter(a=>['cash','receivable','inventory','ppe','accumDep','prepaid','payable','vatDue','taxDue','capital','retained'].includes(a.kind)).map(a=>row(a.id,a.id))],
  'B02 soat xet':[['Chỉ tiêu nhóm','Số VND'],...Object.entries({sales:'Doanh thu',netSales:'Doanh thu thuần',cost:'Giá vốn',gross:'Lợi nhuận gộp',admin:'Chi phí quản lý',operating:'Lợi nhuận hoạt động',pretax:'Trước thuế',tax:'Chi phí thuế',pat:'Sau thuế'}).map(([k,n])=>[n,r.income[k]])],
  'B03 soat xet':[['Mã / chỉ tiêu nhóm','Số VND'],...Object.entries(r.cash.indicators).sort().map(([k,n])=>[k,n]),...Object.entries({operating:'Hoạt động kinh doanh',investing:'Hoạt động đầu tư',financing:'Hoạt động tài chính',opening:'Đầu kỳ',move:'Lưu chuyển thuần',ending:'Cuối kỳ'}).map(([k,n])=>[n,r.cash[k]])],
  'Lich so lieu cho B09':[['Theo dõi','Đầu kỳ (Nợ trừ Có)','Phát sinh Nợ','Phát sinh Có','Cuối kỳ (Nợ trừ Có)'],row('TSCĐ nguyên giá','2111'),row('Hao mòn lũy kế','2141'),row('Trả trước','242'),row('Lương','334'),row('BHXH','3383'),row('VAT','33311'),row('TNDN','3334')]
 };
}
return {input,workbook};
})();
if(typeof module!=='undefined')module.exports=AnnualBookSample;

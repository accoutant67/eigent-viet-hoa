'use strict';
const t=require('node:test'),a=require('node:assert/strict'),K=require('../dist/kk-2025');
const ids=['16','17','18','19','20','21','22','23','24','25','25.1','26','27','28','29','30','31','32'];
const amounts=[3,2,2,1,1,50000000,42000000,8000000,0,0,0,38000000,30000000,8000000,3100000,1500000,1600000,0];
const sourceFor=p=>[K.HEAD,[p,'DEMO-KK','SO-KHAU-TRU-GIA','NO',3,2,1,1,42000000,8000000,0,0,0,30000000,8000000,1500000,1600000,0]];
const c=(v,f)=>({t:typeof v==='number'?'n':'s',v,...(f?{f}:{})});
function fake(kind='Q'){
 const form={B1:c('TỜ KHAI THUẾ THU NHẬP CÁ NHÂN - MẪU 05/KK-TNCN'),V34:c('chk')};
 ids.forEach((k,i)=>{form['R'+(38+i)]=c('['+k+']');form['U'+(38+i)]=c(amounts[i]);});
 form.U40.f='U41+U42';form.U43.f='U44+U45';form.U49.f='U50+U51';form.U52.f='U53+U54';
 const head={U48:c('nam'),U29:c('soLan'),U30:c('kieuKy'),V48:c(2025),V29:c(0),V30:c(kind),V24:c(864),V27:c('2.9.3')};
 head[kind==='Q'?'V47':'V46']=c(kind==='Q'?1:3);
 const annex=Object.fromEntries(Object.entries({B42:'[06]',L42:'[10]',M42:'[11]',N42:'[12]',O42:'[13]',P42:'[14]',B46:'Tổng cộng',B72:'[20]',L72:'[23]',M72:'[24]',B76:'Tổng cộng'}).map(([addr,value])=>[addr,c(value)]));
 annex.P46=c(0,'SUM(P43:P45)');
 return {Sheets:{'01':form,'01-1':annex,Header:head}};
}
t('March and Q1 are separate, 18 indicators and four computed totals',()=>{
 for(const [p,k] of [['2025-Q1','Q'],['2025-M03','M']]){
  const q=K.compare(fake(k),sourceFor(p),p,true);a.equal(q.matched,true);
  a.deepEqual(q.rows.map(r=>r.expected),amounts.map(BigInt));
 }
});
t('reports exact difference and never rewrites source/cache',()=>{
 const f=fake();f.Sheets['01'].U52.v--;
 const r=K.compare(f,sourceFor('2025-Q1'),'2025-Q1',true);
 a.equal(r.matched,false);a.deepEqual(r.rows.filter(x=>x.difference!==0n),[{id:'29',cell:'U52',expected:3100000n,actual:3099999n,difference:-1n}]);
 a.equal(f.Sheets['01'].U52.v,3099999);a.equal(f.Sheets['01'].U52.f,'U53+U54');
});
t('wrong period, TT89 and supplementary are blocked',()=>{
 a.throws(()=>K.parseForm(fake(),'2025-M03'),/Kỳ/);
 const f=fake();f.Sheets.Header.V46=c(1);a.throws(()=>K.parseForm(f,'2025-Q1'),/Kỳ/);
 f.Sheets.Header.V46=c(0);f.Sheets.Header.V29=c(1);a.throws(()=>K.parseForm(f,'2025-Q1'),/bổ sung/);
 f.Sheets.Header.V29=c(0);f.Sheets.Header.V27=c('3.0.9');a.throws(()=>K.parseForm(f,'2025-Q1'),/phiên bản/);
 delete f.Sheets['01'].R48;a.throws(()=>K.parseForm(f,'2025-Q1'),/khung/);
});
t('missing, spoofed formula and special balances do not pass',()=>{
 const f=fake();delete f.Sheets['01'].U47;a.throws(()=>K.parseForm(f,'2025-Q1'),/trống/);
 f.Sheets['01'].U47=c(0);f.Sheets['01'].U52.f='U54';a.throws(()=>K.parseForm(f,'2025-Q1'),/Công thức/);
 f.Sheets['01'].U52.f='U53+U54';f.Sheets['01'].U48=c(1);a.throws(()=>K.parseForm(f,'2025-Q1'),/đặc thù/);
 const src=sourceFor('2025-Q1');src[1][3]='YES';a.throws(()=>K.expected(src,'2025-Q1'),/phân bổ/);
 src[1][3]='NO';src[1][4]='';a.throws(()=>K.expected(src,'2025-Q1'),/thiếu/);
 a.throws(()=>K.compare(fake(),sourceFor('2025-Q1'),'2025-Q1',false),/xác nhận/);
});

t('template contains no injected source, identity or indicator values',()=>{
 const sheet=K.blank('2025-Q2');a.deepEqual(sheet[0],K.HEAD);a.deepEqual(sheet[1],['2025-Q2','','','NO',...Array(14).fill('')]);
 a.throws(()=>K.expected(sheet,'2025-Q2'),/nguồn/);
});

t('independent annex evidence overrides a no-allocation checkbox',()=>{
 const f=fake(),s=f.Sheets['01-1'];
 s.L44=c(200000);
 a.throws(()=>K.parseForm(f,'2025-Q1'),/01-1!L44/);
 delete s.L44;s.M74=c(12345);
 a.throws(()=>K.parseForm(f,'2025-Q1'),/01-1!M74/);
 delete s.M74;s.P46=c(0,'0');
 a.throws(()=>K.parseForm(f,'2025-Q1'),/01-1!P46/);
 s.P46=c(0,'SUM(P43:P45)');s.M72=c('[23]');
 a.throws(()=>K.parseForm(f,'2025-Q1'),/01-1!M72/);
});

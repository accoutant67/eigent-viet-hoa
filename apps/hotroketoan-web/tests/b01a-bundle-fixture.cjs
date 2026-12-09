'use strict';
// Read published installer blank as layout, never retain a taxpayer's details.
const fs=require('node:fs'), assert=require('node:assert/strict');
const X=require(require('node:path').resolve(process.argv[2]));
const empty=process.argv[3], dir=process.argv[4];
const base=X.read(fs.readFileSync(empty),{type:'buffer',cellNF:true});
const s=base.Sheets['01'];
assert.equal(s.N66.v,200);assert.equal(s.B1.v,'BÁO CÁO TÌNH HÌNH TÀI CHÍNH (Mẫu số B01a - DNN)');
function copy(mode){
 const w=X.read(fs.readFileSync(empty),{type:'buffer',cellNF:true}),s=w.Sheets['01'];
 const set=(addr,v)=>{s[addr]=(s[addr]??{t:'n'});Object.assign(s[addr],{v,t:typeof v==='number'?'n':'s'});};
 if(mode!=='blank'){
  set('J3','Tại ngày 31 tháng 12 năm 2025');set('G7','ĐƠN VỊ TEST GIẢ LẬP');set('G8','0123456701');
  const h=w.Sheets.Header;
  h.C3={t:'s',v:'ĐƠN VỊ TEST GIẢ LẬP'};
  h.V33={t:'s',v:'31/12/2025'};
  for(const [j,c] of Array.from('CDEFGHIJKL').entries())h[c+'2']={t:'s',v:'0123456701'[j]};
  for(const c of 'NOP')h[c+'2']={t:'s',v:''};

  const init=[['R',195000000,250000000,220000000,200000000,100000000,365000000],
   ['W',120000000,180000000,200000000,150000000,100000000,250000000]];
  for(const [col,cash,stock,ppe,liab,equity1,equity2] of init){
   for(const [r,v] of [[40,cash],[53,stock],[54,stock],[56,ppe],[57,ppe],[66,cash+stock+ppe],
      [68,liab],[69,liab],[79,equity1+equity2],[80,equity1],[86,equity2],[87,liab+equity1+equity2]])set(col+r,v);
  }
 }
 if(mode.startsWith('property160-')){
  assert.equal(s.N59.v,160);assert.equal(s.C59.v,'VI. Bất động sản đầu tư');
  for(const [c,cost,wear,stock] of [['W',60e6,20e6,180e6],['R',70e6,30e6,250e6]]){
   const bad=mode==='property160-close'&&c==='R'||mode==='property160-open'&&c==='W';
   const actualWear=bad?cost+1:mode==='property160-fully-depreciated'?cost:wear;
   const net=cost-actualWear;
   set(c+'60',cost);set(c+'61',-actualWear);set(c+'59',net);
   set(c+'54',stock-net);set(c+'53',stock-net);
  }
 }
 if(mode.startsWith('stock142-')){
  assert.equal(s.N55.v,142);assert.equal(s.C55.v,'2. Dự phòng giảm giả hàng tồn kho (*)');
  for(const [col,stock,loss] of [['W',180e6,10e6],['R',250e6,20e6]]){
   const bad=mode==='stock142-wrong'&&col==='R'||mode==='stock142-prior-wrong'&&col==='W';
   set(col+'54',stock+(bad?-loss:loss));
   set(col+'55',bad?loss:-loss);
  }
  if(mode==='stock142-correct-label')set('C55','2. Dự phòng giảm giá hàng tồn kho (*)');
  if(mode==='stock142-altered-label')set('C55','2. Khoản khác (*)');
 }
 if(mode.startsWith('fund353-')){
   assert.equal(s.N77.v,319);assert.equal(s.C77.v,'9. Quỹ khen thưởng, phúc lợi');
   const actual=mode==='fund353-zero'?[0,0]:[6e6,10e6];
   for(const [i,col] of ['W','R'].entries()){
    const n=mode==='fund353-swapped'&&col==='R'?4e6:actual[i];
    set(col+'77',n);
    set(col+'73',actual[i]-n);
    set(col+'69',s[col+'68'].v-actual[i]);
   }
 }
 if(mode.startsWith('supplier-')){
   // Oracle: B01a cash 120/195; gross 132 = 20/30, 311 = 50/70.
   // Netting both sides still balances 200/500; bank sheet is unchanged.
   const net=mode==='supplier-net', flip=mode==='supplier-flip';
   for(const [c,cash,advance,pay,equity] of [['W',120,20,50,90],['R',195,30,flip?5:70,flip?220:155]]){
    const d=net?0:advance,k=net?pay-advance:pay;
    for(let r=40;r<=87;r++)if(s['N'+r]?.t==='n')set(c+r,0);
    for(const [r,v] of [[40,cash],[46,d],[48,d],[66,cash+d],[68,k],[69,k],[79,equity],[80,equity],[87,k+equity]])set(c+r,v*1e6);
   }
   if(mode==='supplier-wrong-label')set('C48','Trả trước khác');
 }
 if(mode.startsWith('b03-')){
   const a=w.Sheets['01-2'],h=w.Sheets.Header;
   const b=(r,v)=>{a[r]={...a[r],v,t:typeof v==='number'?'n':'s'};};
   b('G5','ĐƠN VỊ TEST GIẢ LẬP');b('G6','0123456701');b('I4','Năm 2025');
   h.V48={t:'n',v:mode==='b03-stale-year'?2024:2025};h.M2.v=' ';
   // Separate entity cash scope: 120m → 195m, BANK ONLY 100m → 155m.
   // 70-15-8-2-3 = 42, -25+4 = -21, 64-10 = 54, sum 75.
   const estimates={40:70,41:-15,42:-8,43:-2,44:-3,45:0,46:0,47:42,49:-25,50:0,51:0,52:0,53:4,54:-21,
    56:0,57:0,58:64,59:-10,60:0,61:54,62:75,63:120,64:0,65:195};
   for(const [r,v] of Object.entries(estimates)){b('R'+r,v*1e6);b('W'+r,0);}
   for(const [r,v] of [[40,20],[41,-15],[47,5],[62,5],[63,115],[65,120]])b('W'+r,v*1e6);
   if(mode.startsWith('b03-class-')){
    b('R41',-11e6);b('R42',-4e6);b('R46',-8e6);
    if(mode==='b03-class-swap'){b('R41',-12e6);b('R42',-3e6);}
    if(mode==='b03-class-excluded-swap'){b('R41',0);b('R46',-19e6);}
   }
   if(mode==='b03-class-principal'){
    b('R40',0); b('R52',70e6); b('R47',-28e6); b('R54',49e6);
   }
   if(mode==='b03-uncached')delete a.R47.v;
   if(mode==='b03-fx-offset'){b('R49',-26e6);b('R54',-22e6);b('R62',74e6);b('R64',1e6);}
   if(mode==='b03-cross-groups'){b('R41',-25e6);b('R49',-15e6);}
   if(mode==='b03-same-group'){b('R41',-16e6);b('R42',-7e6);}
   if(mode==='b03-b01') {b('R63',121e6);b('R65',196e6);}
   if(mode==='b03-prior')b('W65',120e6+1);
   if(mode==='b03-sign')b('R41',15e6);
   if(mode==='b03-id'){b('G6','0123456700');delete a.G6.f;}
   if(mode==='b03-date')a.R41.z='dd/mm/yyyy';
   if(mode==='b03-percent')a.R40.z='0%';
   if(mode==='b03-usd')a.R40.z='[$USD-409]#,##0';
   if(mode==='b03-vnd')a.R40.z='[$VND-42A]#,##0';
   if(mode==='b03-badformula')a.R65.f='R62+R63';
   if(mode==='b03-indirect')w.Sheets['01-2']=w.Sheets['01-3'];
 }
 if(mode.startsWith('b02-')){
   const b=w.Sheets['01-1'],h=w.Sheets.Header;
   const setB=(addr,v)=>{b[addr]={...b[addr],v,t:typeof v==='number'?'n':'s'};};
   setB('E4','ĐƠN VỊ TEST GIẢ LẬP');setB('E5','0123456701');setB('F3','Năm 2025');
   h.V48={t:'n',v:mode==='b02-stale-year'?2024:2025};h.M2.v=' ';
   // Independent amounts from the approved two-year paper oracle. Amounts in VND.
   const amounts={J:[100,4,96,65,31,3,2,1,11,21,0,6,-6,15,-2,17],K:[80,5,75,70,5,0,2,1,4,-1,1,4,-3,-4,0,-4]};
   for(const [col,items] of Object.entries(amounts))items.forEach((v,n)=>setB(col+(22+n),v*1e6));
   if(['b02-interest-reviewed','b02-interest-capitalized'].includes(mode)){
    // Independent: 31m gross + 3m financial income - 10m finance expense
    // - 11m management = 13m; other -6m; income tax -2m => 9m PAT.
    setB('J28',10e6);setB('J29',mode==='b02-interest-reviewed'?3e6:8e6);
    setB('J31',13e6);setB('J35',7e6);setB('J37',9e6);setB('K29',0);
   }
   if(['b02-642-reviewed','b02-642-shifted','b02-635-shifted'].includes(mode)){
    // Independently: 31+3-10-11=13; 13-6=7; 7-2=5. The wrong report
    // moves 4m from finance expense into TK642; total profit is untouched.
    const shifted=mode==='b02-642-shifted';
    setB('J28',(shifted?6:10)*1e6);setB('J29',3e6);
    setB('J30',(shifted?15:11)*1e6);setB('K29',0);setB('K30',4e6);
    if(mode==='b02-635-shifted'){setB('J27',7e6);setB('J28',14e6);}
    setB('J31',13e6);setB('J35',7e6);setB('J36',2e6);setB('J37',5e6);
   }
   if(['b02-other-reviewed','b02-other-shifted'].includes(mode)){
    // Same operating profit; liquidation net +5m vs incorrect gross +15m/-10m.
    for(const [addr,val] of Object.entries({J28:10,J29:3,J30:11,J31:13,J32:5,J33:11,J34:-6,J35:7,J36:2,J37:5,K29:0}))setB(addr,val*1e6);
    if(mode==='b02-other-shifted'){setB('J32',15e6);setB('J33',21e6);}
   }
   if(['b02-loss-reviewed','b02-loss-shifted'].includes(mode)){
    // TK811 excluding disposal 6m; 8m carrying + 2m cost - 7m proceeds = 3m loss.
    for(const [addr,val] of Object.entries({J28:10,J29:3,J30:11,J31:13,J32:3,J33:9,J34:-6,J35:7,J36:2,J37:5,K29:0}))setB(addr,val*1e6);
    if(mode==='b02-loss-shifted'){setB('J32',10e6);setB('J33',16e6);}
   }
   if(['b02-tax-reviewed','b02-tax-sign-lost'].includes(mode)){
    const wrong=mode==='b02-tax-sign-lost';
    for(const [addr,val] of Object.entries({J28:10,J29:3,J30:11,J31:13,J32:3,J33:9,J34:-6,J35:7,J36:wrong?2:-2,J37:wrong?5:9,
       K25:61,K26:14,K29:0,K31:8,K35:5,K36:1,K37:4}))setB(addr,val*1e6);
   }
   if(mode==='b02-locked-profit'){setB('J22',100e6+1);setB('J24',96e6+1);setB('J25',65e6+1);}
   if(mode==='b02-prior-one')setB('K37',-4e6+1);
   if(mode==='b02-interest-twice'){
    setB('J31',20e6);setB('J35',14e6);setB('J37',16e6);
   }
   if(mode==='b02-wrong-formula')b.J31.f='J26+J27-J28-J29-J30';
   if(mode==='b02-input-formula')b.J22.f='100000000';
   if(mode==='b02-uncached')delete b.J24.v;
   if(mode==='b02-date')b.K28.z='dd/mm/yyyy';
   if(mode==='b02-bad-mst'){setB('E5','0123456700');delete b.E5.f;}
   if(mode==='b02-duplicate')setB('H38',60);
   if(mode==='b02-wrong-label')setB('C29','Chi phí khác');
   if(mode==='b02-wrong-currency')setB('J19','Đơn vị tiền: Nghìn đồng');
   if(mode==='b02-absent')w.SheetNames=w.SheetNames.filter(n=>n!=='01-1');
   if(mode==='b02-hidden')w.Workbook.Sheets[w.SheetNames.indexOf('01-1')].Hidden=1;
 }
 if(mode==='offset'){
   set('R66',665000001);set('R87',665000001);
 }
 if(mode==='formula'){
  s.R66.f='R87';
 }
 if(mode==='different-form'){
  set('B1','BÁO CÁO TÌNH HÌNH TÀI CHÍNH (Mẫu số B01b - DNN)');
  set('C66','B. TÀI SẢN DÀI HẠN');
 }
 if(mode==='stale-mst')w.Sheets.Header.C2.v='9';
 if(mode==='unit')set('T36','Đơn vị tiền: Nghìn đồng');
 if(mode==='wrong-date')set('J3','Tại ngày 31 tháng 12 năm 2024');
 if(mode==='raw-date')s.R40.z='yyyy-mm-dd';
 if(mode==='raw-percent')s.W40.z='0%';
 if(mode==='raw-usd')s.R66.z='[$USD-409]#,##0';
 if(mode==='raw-vnd')s.R40.z='[$VND-42A]#,##0';
 if(mode==='b02-percent')w.Sheets['01-1'].K22.z='0%';
 if(mode==='b02-usd')w.Sheets['01-1'].J35.z='[$USD-409]#,##0';
 if(mode==='b02-vnd')w.Sheets['01-1'].J22.z='[$VND-42A]#,##0';
 if(mode==='no-cache')delete s.R66.v;
 if(mode==='duplicate-code')set('N67',200);
 if(mode==='shift-child'){
  set('N54',142);set('N55',141);
 }
 return X.write(w,{type:'buffer',bookType:'xlsx'});
}
for(const mode of ['property160-normal','property160-close','property160-open','property160-fully-depreciated','stock142-correct','stock142-wrong','stock142-prior-wrong','stock142-correct-label','stock142-altered-label','fund353-correct','fund353-swapped','fund353-zero','supplier-gross','supplier-net','supplier-flip','supplier-wrong-label','good','offset','formula','different-form','unit','wrong-date','blank','stale-mst','raw-date','raw-percent','raw-usd','raw-vnd','no-cache','duplicate-code','shift-child', ...['good','tax-reviewed','tax-sign-lost','loss-reviewed','loss-shifted','other-reviewed','other-shifted','635-shifted','642-reviewed','642-shifted','interest-reviewed','interest-capitalized','locked-profit','prior-one','interest-twice','wrong-formula','input-formula','uncached','date','percent','usd','vnd','bad-mst','duplicate','wrong-label','wrong-currency','stale-year','absent','hidden'].map(x=>'b02-'+x), ...['good','fx-offset','uncached','cross-groups','same-group','b01','prior','sign','id','stale-year','date','percent','usd','vnd','badformula','indirect','class-ok','class-principal','class-swap','class-excluded-swap'].map(x=>'b03-'+x)])
 fs.writeFileSync(dir+'/'+mode+'.xlsx',copy(mode));

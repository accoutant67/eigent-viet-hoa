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
   if(mode==='b03-uncached')delete a.R47.v;
   if(mode==='b03-cross-groups'){b('R41',-25e6);b('R49',-15e6);}
   if(mode==='b03-same-group'){b('R41',-16e6);b('R42',-7e6);}
   if(mode==='b03-b01') {b('R63',121e6);b('R65',196e6);}
   if(mode==='b03-prior')b('W65',120e6+1);
   if(mode==='b03-sign')b('R41',15e6);
   if(mode==='b03-id'){b('G6','0123456700');delete a.G6.f;}
   if(mode==='b03-date')a.R41.z='dd/mm/yyyy';
   if(mode==='b03-badformula')a.R65.f='R62+R63';
   if(mode==='b03-indirect')w.Sheets['01-2']=w.Sheets['01-3'];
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
 if(mode==='no-cache')delete s.R66.v;
 if(mode==='duplicate-code')set('N67',200);
 if(mode==='shift-child'){
  set('N54',142);set('N55',141);
 }
 return X.write(w,{type:'buffer',bookType:'xlsx'});
}
for(const mode of ['good','offset','formula','different-form','unit','wrong-date','blank','stale-mst','raw-date','no-cache','duplicate-code','shift-child', ...['good','uncached','cross-groups','same-group','b01','prior','sign','id','stale-year','date','badformula','indirect','class-ok','class-swap','class-excluded-swap'].map(x=>'b03-'+x)])
 fs.writeFileSync(dir+'/'+mode+'.xlsx',copy(mode));

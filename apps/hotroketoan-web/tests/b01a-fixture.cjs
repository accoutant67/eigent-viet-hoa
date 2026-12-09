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

  const init=[['R',130000000,250000000,220000000,200000000,100000000,300000000],
   ['W',120000000,180000000,200000000,150000000,100000000,250000000]];
  for(const [col,cash,stock,ppe,liab,equity1,equity2] of init){
   for(const [r,v] of [[40,cash],[53,stock],[54,stock],[56,ppe],[57,ppe],[66,cash+stock+ppe],
      [68,liab],[69,liab],[79,equity1+equity2],[80,equity1],[86,equity2],[87,liab+equity1+equity2]])set(col+r,v);
  }
 }
 if(mode==='offset'){
   set('R66',600000001);set('R87',600000001);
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
for(const mode of ['good','offset','formula','different-form','unit','wrong-date','blank','stale-mst','raw-date','no-cache','duplicate-code','shift-child'])
 fs.writeFileSync(dir+'/'+mode+'.xlsx',copy(mode));

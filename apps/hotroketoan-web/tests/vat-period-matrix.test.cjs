'use strict';
const test=require('node:test'),a=require('node:assert/strict'),V=require('../dist/vat-engine.js'),L=require('../dist/vat-ledger.js');
const defaults={taxpayer:'0000000001',opening:'0',deductible:'0',scope:true};
const sales=(days)=>days.map(([day,tax],i)=>[day,String(i+1),'TEST','0000000001','0000000002','NORMAL',String(tax*10),String(tax),String(tax*11),'32','33']);
const sources=rows=>[['Mua',[]],['Bán',rows]].map(([side,list])=>({side,sheets:[{name:side,rows:[V.header,...list]}]}));
for(const [version,quarter,start,mid,last,after] of [
 ['TT80','2026-Q2','2026-04-01','2026-05-20','2026-06-30','2026-07-01'],
 ['TT89','2026-Q4','2026-10-01','2026-11-20','2026-12-31','2027-01-01']
]){
 const month=start.slice(0,7);
 test(version+' monthly includes only the selected calendar month',()=>{
  const opts={...defaults,version,period:month};
  const {x}=L.review(sources(sales([[start,10]])),opts);a.equal(x.complete,true);a.equal(x.summary[35],10);
  const out=V.pair(x);a.match(out.name,new RegExp(version+'_'+month));
  a.match(out.files[Object.keys(out.files).find(k=>k.endsWith('.xml'))],new RegExp('<PhienBan>'+version+'</PhienBan><Ky>'+month+'</Ky>'));
  const bad=L.review(sources(sales([[start,10],[mid,20]])),opts).x;
  a.equal(bad.complete,false);a.match(bad.errors[0].reason,/ngoài kỳ/);a.equal(bad.summary[35],10);
 });
 test(version+' quarter sums each of its three months, not the first day of the next quarter',()=>{
  const opts={...defaults,version,period:quarter};
  const {x}=L.review(sources(sales([[start,10],[mid,20],[last,30]])),opts);
  a.equal(x.complete,true);a.equal(x.summary[35],60);
  a.match(V.xml(x),new RegExp('<PhienBan>'+version+'</PhienBan><Ky>'+quarter+'</Ky>'));
  const bad=L.review(sources(sales([[start,10],[mid,20],[last,30],[after,500]])),opts).x;
  a.equal(bad.complete,false);a.match(bad.errors[0].reason,/ngoài kỳ/);a.equal(bad.summary[35],60);
 });
}

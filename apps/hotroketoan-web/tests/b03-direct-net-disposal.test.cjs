'use strict';
const test=require('node:test'), a=require('node:assert/strict');
const {rows,markers,compare}=require('../dist/b03-direct-htkk-xlsx.js');
// Official TT133, Part III, B03-DNN direct [22], printed p52.
function fixture({net=-3_000_000,stale=false,acquisition=0,priorDelta=0}={}){
 const sheet=new Map(),put=(k,v,kind='text')=>sheet.set(k,{kind,v:String(v)}), end=100_000_000+net;
 for(const [k,v] of Object.entries(markers))put(k,v);
 put('G5','DOANH NGHIEP GIA LAP');put('G6','0123456701');put('I4','Năm 2025');
 for(const [r,[code,label]] of Object.entries(rows)){
  put('N'+r,code);put('C'+r,label);for(const c of 'RW')put(c+r,0,'number');
 }
 for(const c of 'RW'){
  const start=c==='R'?100_000_000:100_000_000-net+priorDelta;
  for(const [r,n] of [[49,acquisition],[50,net],[54,stale&&c==='R'?0:net],[62,net],[63,start],[64,0],[65,start+net]])put(c+r,n,'number');
 }
 return [sheet,{taxpayer:'DOANH NGHIEP GIA LAP',taxId:'0123456701',closingDate:'2025-12-31',path:'01',amounts:{'110':{opening:100_000_000n,closing:BigInt(end)}}}];
}
test('TT133 B03 net disposal [22] may be negative: proceeds 2m minus cash costs 5m',()=>{
 const x=compare(...fixture());a.equal(x.differences,0);a.deepEqual(x.checks.filter(c=>c.name==='Kiểm tổng [30]').map(c=>c.expected),[-3_000_000n,-3_000_000n]);
});
test('positive net [22] still passes',()=>a.equal(compare(...fixture({net:3_000_000})).differences,0));
test('negative net [22] does not hide stale [30]',()=>a.deepEqual(compare(...fixture({stale:true})).checks.filter(c=>!c.ok).map(c=>[c.name,c.delta]),[['Kiểm tổng [30]',3_000_000n],['Kiểm tổng [50]',-3_000_000n]]));
test('signed acquisition payment [21] cannot be positive',()=>a.throws(()=>compare(...fixture({acquisition:1})),/R49: sai dấu \[21\]/));

test('prior year B03 cross-year cash bridge reports +1m despite each period footing',()=>{
 const x=compare(...fixture({priorDelta:1_000_000}));
 a.equal(x.differences,1);
 const b=x.checks.find(c=>!c.ok);
 a.deepEqual([b.period,b.observed,b.expected,b.delta,b.source],
  ['Năm trước',101_000_000n,100_000_000n,1_000_000n,'01-2!W65 | 01!W40']);
 a.equal(x.classificationVerified,false);
});

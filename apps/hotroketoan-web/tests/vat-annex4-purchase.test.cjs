const {test}=require('node:test');
const assert=require('node:assert/strict');
const {review}=require('../dist/lap-to-khai-tt80.js');
const r={period:'2025-Q1',scope:true,reduced:true,'22':'0','23':'30000000','24':'2800000','23a':'0','24a':'0','25':'2800000','26':'0','29':'0','30':'0','31':'0',base8:'50000000',tax8:'4000000',base10:'0',tax10:'0','32a':'0',annexBase:'50000000',annexCut:'1000000'};
const good={annexPurchase:true,purchaseBase:'10000000',purchaseTax:'800000',annexPurchaseBase:'10000000',annexPurchaseTax:'800000'};
test('optional purchase verifies [05]/[06] for both periods; 8% still preview',()=>{
 for(const period of ['2025-03','2025-Q1']){
  const x=review({...r,...good,period});
  assert.deepEqual(x.purchaseAnnex,{status:'matched','05':10000000,'06':800000});
  assert.deepEqual(['23','24','25','35','36','40','43'].map(k=>x.summary[k]),[3e7,28e5,28e5,4e6,12e5,12e5,0]);
  assert.equal(x.previewOnly,true);
 }
});
test('a one-dong jump within unchanged tờ khai total fails independent comparison',()=>{
 const x=review({...r,...good,purchaseTax:'800001'});
 assert.match(x.message,/\[06\]/);
 assert.equal(x.summary,undefined);
 assert.notEqual(x.purchaseAnnex?.status,'matched');
});
test('unavailable purchase evidence leaves the sales review, not a zero or matched annex',()=>{
 const x=review(r);
 assert.equal(x.purchaseAnnex.status,'not_checked');
 assert.equal(x.purchaseAnnex['06'],undefined);
 assert.equal(x.summary['40'],12e5);
 assert.match(x.message,/Chưa đối chiếu Mục I/);
});
test('opt-in requires all amounts and explicitly allows zero evidence',()=>{
 assert.match(review({...r,...good,purchaseTax:''}).message,/Ô trống không phải số 0/);
 const zeros=Object.fromEntries(Object.keys(good).filter(k=>k!=='annexPurchase').map(k=>[k,'0']));
 assert.deepEqual(review({...r,...good,...zeros}).purchaseAnnex,{status:'matched','05':0,'06':0});
});
test('out-of-scope or impossible evidence cannot quietly pass',()=>{
 assert.match(review({...r,...good,annexPurchaseBase:'9999999'}).message,/\[05\]/);
 assert.match(review({...r,...good,purchaseBase:'40000000',annexPurchaseBase:'40000000'}).message,/\[23\]/);
 assert.match(review({...r,...good,purchaseTax:'2800001',annexPurchaseTax:'2800001'}).message,/\[24\]/);
 assert.match(review({...r,...good,annexPurchaseBase:'800000',annexPurchaseTax:'800000'}).message,/\[06\].*\[05\]/);
 assert.match(review({...r,...good,purchaseTax:'8e5'}).message,/số nguyên/);
 assert.match(review({...r,...good,base8:'0',tax8:'0'}).message,/chỉ hỗ trợ.*8%/);
 assert.match(review({...r,...good,noActivity:true}).message,/\[21\]/);
});

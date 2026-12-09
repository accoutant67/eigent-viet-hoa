'use strict';
const {test}=require('node:test'), a=require('node:assert/strict'), C=require('../dist/bctc-closing-check');
const basis={entity:'Giả A',scope:'Báo cáo riêng',regime:'Giả lập',start:'2026-04-01',end:'2027-03-31',reviewed:true};
const row=(id,debit,credit,amount)=>({id,date:'2027-03-31',debit,credit,amount,postedClosing:true});
const data=()=>({
 profile:{...basis,resultAccount:'911',retainedAccount:'4212'},
 b02:{...basis,ref:'Báo cáo B02',profitAfterTax:'1020'},
 transfers:{...basis,ref:'Nhật ký kết chuyển',complete:true,rows:[row('KC-1','911','4212','1000'),row('KC-2','911','4212','20')]},
 balance:{...basis,ref:'Sổ tài khoản sau khóa',account:'911',afterClosing:true,debit:'0',credit:'0'}
});
const blocks=(x,code)=>{const o=C.verify(x);a.equal(o.ok,false);a.ok(o.issues.some(i=>i.code===code),JSON.stringify(o.issues));return o;};
test('exact profit split across posted lines in a reviewed non-calendar fiscal year',()=>{
 const o=C.verify(data());a.equal(o.status,'matched-internal');a.equal(o.ok,true);a.equal(o.posted,1020n);
 a.equal(o.profitAfterTax,1020n);a.equal(o.difference,0n);a.equal(o.trace.length,2);a.equal(o.endingDebit,0n);a.equal(o.endingCredit,0n);
});
test('loss posts the opposite way; profit or round-trip cannot substitute',()=>{
 let x=data();x.b02.profitAfterTax='-20';x.transfers.rows=[row('KC','4212','911','20')];
 a.equal(C.verify(x).posted,-20n);a.equal(C.verify(x).ok,true);
 x.transfers.rows.push(row('reverse','911','4212','1'));a.equal(blocks(x,'TRANSFER_DIRECTION').posted,null);
});
test('one đồng and any remaining debit/credit are detected independently',()=>{
 let x=data();x.transfers.rows[1].amount='19';x.balance.debit='1';x.balance.credit='1';
 const o=blocks(x,'TRANSFER_MISMATCH');a.equal(o.difference,-1n);a.ok(o.issues.some(i=>i.code==='BALANCE_RESIDUAL'));
 x=data();x.balance.debit='';blocks(x,'BALANCE_AMOUNT');
});
test('missing, unapproved, duplicate, wrong account and out of period rows never become partial passes',()=>{
 let x=data();x.transfers.rows=[];blocks(x,'TRANSFER_MISSING');
 x.transfers.complete=false;blocks(x,'TRANSFER_SCOPE');
 x=data();x.transfers.rows[1].id=' kc-1 ';a.equal(blocks(x,'TRANSFER_DUPLICATE').posted,null);
 x=data();x.transfers.rows[1].postedClosing=false;blocks(x,'TRANSFER_PERIOD');
 x=data();x.transfers.rows[1].date='2027-04-01';blocks(x,'TRANSFER_PERIOD');
 x=data();x.transfers.rows[1].credit='421';blocks(x,'TRANSFER_PAIR');
 x=data();x.balance.afterClosing=false;blocks(x,'BALANCE_ACCOUNT');
});
test('zero requires complete empty reviewed register and explicit both-side zero',()=>{
 const x=data();x.b02.profitAfterTax='0';x.transfers.rows=[];
 a.equal(C.verify(x).ok,true);
 x.transfers.rows.push(row('KC','911','4212','1'));blocks(x,'TRANSFER_DIRECTION');
 x.b02.profitAfterTax='';blocks(x,'B02_AMOUNT');
});
test('mixed year, scope, duplicate references and assumed accounts are rejected',()=>{
 let x=data();x.transfers.end='2027-03-30';blocks(x,'TRANSFERS_EVIDENCE');
 x=data();x.balance.scope='Tổng hợp';blocks(x,'BALANCE_EVIDENCE');
 x=data();x.balance.ref='  BÁO CÁO  B02  ';blocks(x,'SOURCE_NOT_INDEPENDENT');
 x=data();delete x.profile.retainedAccount;blocks(x,'PROFILE');
 x=data();x.b02.profitAfterTax=1020;blocks(x,'B02_AMOUNT');
});

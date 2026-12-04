'use strict';
// Ordinary user-initiated navigation to the provider's public search form.
// No fetching, scraping, third-party scripts, persistence or access to form drafts.
function legalSearchUrl(input){
 const query=String(input??'').normalize('NFKC').replace(/\s+/gu,' ').trim();
 if(!query||query.length>120)throw Error('Nhập tên hoặc số hiệu văn bản (tối đa 120 ký tự).');
 if(/@|(?:\d[ .-]*){9}/u.test(query))throw Error('Có thể từ khóa chứa thông tin riêng. Chỉ nhập chủ đề hoặc số hiệu văn bản.');
 const url=new URL('https://congluatviet.vn/');
 url.searchParams.set('q',query);
 return url.href;
}
if(typeof module!=='undefined')module.exports={legalSearchUrl};
if(typeof document!=='undefined'){
 const form=document.getElementById('law-form'),input=document.getElementById('law-q'),status=document.getElementById('law-status');
 input.addEventListener('input',()=>{status.textContent='';});
 for(const button of document.querySelectorAll('button[data-topic]'))button.addEventListener('click',()=>{
  input.value=button.dataset.topic;status.textContent='';input.focus();
 });
 form.addEventListener('submit',e=>{
  e.preventDefault();
  let url;
  try{url=legalSearchUrl(input.value);}catch(error){status.textContent=error.message;return;}
  const link=document.createElement('a');
  link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  link.click();
 });
}

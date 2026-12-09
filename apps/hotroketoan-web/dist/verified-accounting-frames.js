'use strict';
// Separate document dispatch from the form catalog: an entry in the catalog
// never authorizes a download. Only a tested exact key may supply bytes.
const VerifiedAccountingFrames=(()=>{
 const workflows=Object.freeze({
  "mst": "official",
  "doi-mst": "review",
  "to-khai": "official",
  "quyet-toan": "official",
  "phap-luat": "reference",
  "nha-thau": "official",
  "lich-thue": "reference",
  "hoa-don": "review",
  "kho": "records",
  "tao-ma": "records",
  "ocr": "review",
  "doc-xml": "review",
  "rui-ro-hd": "review",
  "luong": "records",
  "bhxh": "official",
  "nhan-su": "records",
  "hop-dong": "documents",
  "phan-ca": "records",
  "hach-toan": "records",
  "ngan-hang": "review",
  "tai-san": "records",
  "bctc": "official",
  "kiem-tra": "review",
  "ke-toan-truong": "review",
  "che-do": "reference",
  "khop-sao-ke": "review",
  "nhac-no": "review",
  "gop-excel": "records",
  "doi-mau": "review",
  "dong-tien": "review",
  "van-ban": "documents",
  "nghiem-thu": "documents",
  "phieu-chi": "records",
  "bieu-mau": "official",
  "doanh-nghiep": "official",
  "quan-ly": "operations",
  "ho-kinh-doanh": "records",
  "mausbot": "operations"
});
 const keyFields=Object.freeze(['workflow','authority','form','regime','nativeVersion','periodKind','period','filing','format']);
 const allowed=Object.freeze([Object.freeze({
  workflow:'to-khai',authority:'HTKK',form:'01/GTGT',regime:'TT80',nativeVersion:'2.8.3',
  periodKind:'quarter',period:'2025-Q1',filing:'initial',format:'xlsx',
  asset:'/htkk-templates/01-gtgt-tt80-842-283-q1-2025.xlsx',
  nativeCode:'842', evidence:'browser-and-reopened-excel', canSubmit:false
 })]);
 function find(query){
  if(!query||!keyFields.every(k=>Object.hasOwn(query,k)&&typeof query[k]==='string'))return null;
  return allowed.find(row=>keyFields.every(k=>row[k]===query[k]))??null;
 }
 async function load(query,transport=globalThis.fetch){
  const selected=find(query);
  if(!selected)throw Error('Chưa xác minh mẫu tự điền cho kỳ hoặc loại hồ sơ này.');
  const response=await transport(selected.asset,{credentials:'omit',redirect:'error'});
  if(!response.ok)throw Error('Không tải được khung '+selected.form+' Quý I/2025. Chưa xuất tờ khai; thử lại sau.');
  const buf=await response.arrayBuffer();
  return {name:selected.asset.slice(selected.asset.lastIndexOf('/')+1),size:buf.byteLength,arrayBuffer:async()=>buf};
 }
 return Object.freeze({workflows,keyFields,find,load});
})();
if(typeof module!=='undefined')module.exports=VerifiedAccountingFrames;

'use strict';
const AccountingMasterData=(()=>{
 const clean=s=>typeof s==='string'?s.normalize('NFC').trim().replace(/\s+/gu,' '):'';
 const fold=s=>clean(s).toLocaleLowerCase('vi-VN');
 const asCode=s=>typeof s==='string'&&/^[A-Z0-9][A-Z0-9._-]{0,39}$/i.test(s.trim())?s.trim():'';
 const by=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v);};
 function normalize(row={}){
  const {kind}=row??{};
  const name=clean(row?.name),unit=clean(row?.unit),rawCode=row?.code;
  const taxId=typeof row?.taxId==='string'?row.taxId.trim():'';
  const code=asCode(rawCode),base={kind,name,unit,taxId,code};
  if(kind!=='product'&&kind!=='legal-party')return {...base,error:'UNSUPPORTED_KIND'};
  if(!name||name.length>250)return {...base,error:'INVALID_NAME'};
  if(rawCode!=null&&rawCode!==''&&!code)return {...base,error:'INVALID_CODE'};
  if(kind==='product'){
   if(!unit||unit.length>80)return {...base,error:'MISSING_OR_INVALID_UNIT'};
   return {...base,key:JSON.stringify([kind,fold(name),fold(unit)]),taxId:''};
  }
  if(!/^\d{10}(?:-?\d{3})?$/.test(taxId))return {...base,error:'INVALID_TAX_ID_TEXT'};
  return {...base,key:JSON.stringify([kind,taxId.replace('-','')]),unit:''};
 }
 function suggested(kind,key){
  let hash=0xcbf29ce484222325n;
  for(const ch of key)hash=BigInt.asUintN(64,(hash^BigInt(ch.codePointAt(0)))*0x100000001b3n);
  return (kind==='product'?'HH-':'DT-')+hash.toString(16).padStart(16,'0').toUpperCase();
 }
 function resolve(rows,approved=[]){
  if(!Array.isArray(rows)||!Array.isArray(approved))throw TypeError('rows và approved phải là danh sách.');
  const catalogIssues=[],keys=new Map(),codes=new Map(),blockedKeys=new Set(),blockedCodes=new Set(),reserved=new Set();
  approved.forEach((row,index)=>{
   const a=normalize(row);
   if(a.code)reserved.add(a.code.toUpperCase());
   if(a.error||!a.code){
    catalogIssues.push({index,reason:a.error||'MISSING_APPROVED_CODE'});
    if(a.key)blockedKeys.add(a.key);
    if(a.code)blockedCodes.add(a.code.toUpperCase());
    const identity=normalize({...row,code:''}).key;
    if(identity)blockedKeys.add(identity);
    return;
   }
   const indexed={...a,index};
   by(keys,a.key,indexed);by(codes,a.code.toUpperCase(),indexed);
  });
  // A catalog conflict must be visible even if none of this batch imports it.
  // Keep one finding per physical catalog row; the resolver still holds each use.
  for(const [key,entries] of keys)for(const entry of entries){
   const upper=entry.code.toUpperCase();
   const reason=entries.length>1||blockedKeys.has(key)?'CATALOG_IDENTITY_CONFLICT':
    codes.get(upper).length>1||blockedCodes.has(upper)?'CATALOG_CODE_CONFLICT':'';
   if(reason)catalogIssues.push({index:entry.index,reason});
  }
  catalogIssues.sort((a,b)=>a.index-b.index);
  const input=rows.map(normalize),groups=new Map();
  input.forEach((r,i)=>{if(!r.error)by(groups,r.key,i);});
  const spec=new Map([...groups].map(([key,ids])=>[key,{first:ids[0],count:ids.length,names:new Set(ids.map(i=>fold(input[i].name))),explicit:new Set(ids.map(i=>input[i].code.toUpperCase()).filter(Boolean))}]));
  const provisional=input.map((r,index)=>{
   const base={index,kind:r.kind,name:r.name,unit:r.unit,taxId:r.taxId,inputCode:r.code};
   const result=(status,reason,code='',count=1)=>({...base,status,reason,code,count});
   if(r.error)return result('unsupported',r.error);
   const s=spec.get(r.key), count=s.count, entries=keys.get(r.key)||[];
   const hold=reason=>result('conflict',reason,'',count);
   if(blockedKeys.has(r.key)||entries.length>1)return hold('CATALOG_IDENTITY_CONFLICT');
   if(r.kind==='legal-party'&&s.names.size>1)return hold('TAX_ID_NAME_CONFLICT');
   if(s.explicit.size>1)return hold('INPUT_CODE_CONFLICT');
   const expected=entries[0], requested=[...s.explicit][0];
   if(expected){
    const existing=expected.code.toUpperCase();
    if(blockedCodes.has(existing)||codes.get(existing).length!==1)return hold('CATALOG_CODE_CONFLICT');
    if(requested&&requested!==existing)return hold('INPUT_CODE_CONFLICT');
    if(r.kind==='legal-party'&&fold(r.name)!==fold(expected.name))return hold('TAX_ID_NAME_CONFLICT');
    return result('approved',count>1?'EXACT_APPROVED_DUPLICATE':'EXACT_APPROVED',expected.code,count);
   }
   if(requested)return hold(reserved.has(requested)?'CODE_USED_BY_OTHER_IDENTITY':'UNAPPROVED_INPUT_CODE');
   return result(index===s.first?'proposed':'duplicate',count>1?'EXACT_INPUT_DUPLICATE':'NEW_IDENTITY',suggested(r.kind,r.key),count);
  });
  const proposedByCode=new Map();
  provisional.forEach(r=>{if(r.status==='proposed')by(proposedByCode,r.code,r.index);});
  const results=provisional.map(r=>r.code&&['proposed','duplicate'].includes(r.status)&&
   (reserved.has(r.code)||proposedByCode.get(r.code).length!==1)?{...r,status:'conflict',reason:'PROPOSED_CODE_COLLISION',code:''}:r);
  return {results,catalogIssues};
 }
 return {resolve};
})();
if(typeof module!=='undefined')module.exports=AccountingMasterData;

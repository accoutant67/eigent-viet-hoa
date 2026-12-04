'use strict';
const ORIGIN='https://skillketoan.pages.dev';
// Explicit production allowlist. Candidate routes must be deliberately promoted before they can pass.
const markers=Object.freeze({
 '/':Object.freeze({id:'home-title'}),
 '/vat':Object.freeze({script:'/vat.js'}),
 '/tncn':Object.freeze({script:'/tncn-ui.js'}),
 '/invoice':Object.freeze({script:'/invoice-ui.js'}),
 '/bhxh':Object.freeze({script:'/bhxh-ui.js'}),
 '/journal':Object.freeze({script:'/journal-ui.js'}),
 '/bank':Object.freeze({script:'/bank-ui.js'}),
 '/progress':Object.freeze({script:'/progress.js'}),
 '/merge':Object.freeze({script:'/merge-ui.js'}),
 '/document':Object.freeze({script:'/document-ui.js'}),
 '/htkk':Object.freeze({script:'/htkk.js'}),
 '/tndn':Object.freeze({script:'/tndn-ui.js'}),
 '/tra-luat':Object.freeze({script:'/tra-luat.js'}),
 '/excel-xml':Object.freeze({script:'/excel-xml-ui.js'})
});
function attributes(text){
 const map=new Map();
 for(const m of text.matchAll(/([^\s"'<=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g)){
  const k=m[1].toLowerCase();
  if(!map.has(k))map.set(k,(m[2]??m[3]??m[4]??'').trim()); // HTML ignores duplicate attributes after the first.
 }
 return map;
}
function htmlMarkers(html,actual){
 const ids=new Set(),scripts=new Set();
 const tokens=/<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|noscript|template)\b((?:[^>"']|"[^"]*"|'[^']*')*)>[\s\S]*?(?:<\/\1\s*>|$)|<([a-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
 for(const token of html.matchAll(tokens)){
  const blockTag=(token[1]??'').toLowerCase();
  if(blockTag&&blockTag!=='script')continue; // do not count markup embedded as text or inert template/noscript
  const tag=blockTag||(token[3]??'').toLowerCase();
  if(!tag)continue;
  const at=attributes(token[2]??token[4]??'');
  if(tag==='script'){
   const type=at.get('type')?.toLowerCase();
   if(type&&!['module','application/javascript','text/javascript','application/ecmascript','text/ecmascript'].includes(type))continue;
   const src=at.get('src');
   if(!src)continue;
   let u;try{u=new URL(src,actual);}catch{continue;}
   if(u.origin===ORIGIN&&!u.username&&!u.password)scripts.add(u.pathname);
  }else if(at.has('id'))ids.add(at.get('id'));
 }
 return {ids,scripts};
}
function verifyLiveMarker({route,actualUrl,status,html}={}){
 const bad=(code,detail)=>({route,ok:false,advisory:true,code,detail});
 if(!Object.hasOwn(markers,route))return bad('route-not-released','Route is not in the production allowlist.');
 let actual;try{actual=new URL(actualUrl);}catch{return bad('bad-actual-url','No valid resolved response URL.');}
 if(actual.origin!==ORIGIN||actual.username||actual.password||actual.pathname!==route)return bad('unexpected-actual-path','Resolved origin or pathname does not match the intended production route.');
 if(status!==200)return bad('http-status','Expected a 200 HTML page.');
 if(typeof html!=='string')return bad('no-html','No HTML to verify.');
 const marker=markers[route],observed=htmlMarkers(html,actual);
 if(marker.id&&!observed.ids.has(marker.id))return bad('missing-id','Missing route-specific id: '+marker.id);
 if(marker.script&&!observed.scripts.has(marker.script))return bad('missing-script','Missing route-specific script: '+marker.script);
 return {route,ok:true,advisory:false,code:'route-identity',detail:'Route-specific marker observed. Not functional acceptance.'};
}
async function checkLiveRoute(route,{fetcher=globalThis.fetch,timeout=12000}={}){
 if(!Object.hasOwn(markers,route))return verifyLiveMarker({route});
 try{
  const res=await fetcher(new URL(route,ORIGIN),{signal:AbortSignal.timeout(timeout)});
  return verifyLiveMarker({route,actualUrl:res.url,status:res.status,html:await res.text()});
 }catch{
  return {route,ok:false,advisory:true,code:'fetch-failed',detail:'Live verification unavailable.'};
 }
}
module.exports={ORIGIN,markers,verifyLiveMarker,checkLiveRoute};

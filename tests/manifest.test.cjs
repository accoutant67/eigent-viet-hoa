'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=require('../dist/workflow-registry.js'),d=path.resolve(__dirname,'../dist');
const read=n=>fs.readFileSync(path.join(d,n),'utf8');
t('38 stable card IDs are identical to the capability registry',()=>{
 const line=read('app.js').match(/^const catalog=(\[.*\]);$/m);
 const rows=JSON.parse(line[1]);a.equal(rows.length,38);a.equal(R.records.length,38);
 a.deepEqual(R.records.map(x=>x.id).sort(),rows.map(x=>x[0]).sort());
 a.equal(new Set(R.records.map(x=>x.id)).size,38);
 for(const x of R.records){a.ok(R.labels.includes(x.status));a.ok(x.processing&&x.output&&x.test&&x.blocker&&x.next);a.notEqual(x.status,'Hoàn thiện thực tế');}
});
function publishedPathExists(file, tag, attr, raw) {
 if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) return true;
 const url = new URL(raw, 'https://local.invalid/' + file);
 const route = decodeURIComponent(url.pathname).replace(/^\//,'');
 if (!route) return fs.statSync(path.join(d,'index.html')).isFile();
 const regular = f => fs.existsSync(f) && fs.statSync(f).isFile();
 if (regular(path.join(d,route))) return true;
 // Cloudflare Pages resolves extensionless HTML navigation, not script, image or CSS assets.
 return tag==='a' && attr==='href' && !path.posix.extname(route)
   && regular(path.join(d,route.endsWith('/') ? route+'index.html' : route+'.html'));
}
t('Published app navigation and static assets resolve locally',()=>{
 const missing=[];
 for(const n of fs.readdirSync(d).filter(x=>x.endsWith('.html'))){
  for(const m of read(n).matchAll(/<(a|link|script|img|source)\b[^>]*?\s(href|src)=["']([^"']+)["']/gi)){
   if(!publishedPathExists(n,m[1].toLowerCase(),m[2].toLowerCase(),m[3]))missing.push(n+':'+m[3]);
  }
 }
 for(const x of R.records){if(!x.route||x.route.startsWith('/#'))continue;
  if(!publishedPathExists('index.html','a','href',x.route))missing.push('capability:'+x.route);
 }
 a.deepEqual(missing,[]);
});
t('Clean page routes work only as links, not as asset or invented routes',()=>{
 a.equal(publishedPathExists('invoice-cumulative.html','a','href','/invoice'),true);
 a.equal(publishedPathExists('vat-user-frames.html','a','href','/vat?v=1#check'),true);
 a.equal(publishedPathExists('invoice-cumulative.html','script','src','/invoice'),false);
 a.equal(publishedPathExists('index.html','img','src','/progress'),false);
 a.equal(publishedPathExists('index.html','a','href','/route-not-here'),false);
 a.equal(publishedPathExists('vat-q1-2025-reduction.html','script','src','vat-q1-2025-reduction.js'),true);
 a.equal(publishedPathExists('index.html','script','src','/mst-admin-map.js'),true);
});
const policyGroups=Object.freeze({
 localOnly:['aging','asset-year','bctc-frame-trial','bctc','depreciation','excel-xml','invoice-cumulative','kiem-b01a-htkk','kiem-bctc','kiem-bo-raw','kk-2025','master-data','mau-htkk','nop-thue','opening-review','payroll','qtt-2025-nguon-luong','qtt-tt80-frame','shifts','tndn-tam-nop-2025','vat-842-trial','vat-q1-2025-reduction','vat-user-frames'],
 sameOrigin:['lap-to-khai','progress'],
 helpEndpoint:['bank','bhxh','cash-forecast','htkk','index','inventory','invoice','journal','kiem-thu-500','kiem-thu-ho-so','merge','tncn','tndn','tra-luat','vat']
});
const documentConnect=[
 "'self'",
 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf',
 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/91-btc.signed.pdf',
 'https://congbao.cdnchinhphu.vn/180507251028987904/2026/3/5/468971-1772684381_v1_1772690833_signed.pdf',
 'https://g7.cdnchinhphu.vn/api/download/stream'
];
t('Each HTML page has one exact connection policy; no fallback to default-src',()=>{
 const allowed=new Map([['document.html',documentConnect]]);
 for(const [names,value] of [[policyGroups.localOnly,"'none'"],[policyGroups.sameOrigin,"'self'"],[policyGroups.helpEndpoint,'https://skillketoan.pages.dev/api/skill-help']]){
  for(const n of names){a.ok(!allowed.has(n+'.html'),n);allowed.set(n+'.html',[value]);}
 }
 const pages=fs.readdirSync(d).filter(x=>x.endsWith('.html'));
 a.deepEqual(pages.sort(),[...allowed.keys()].sort(),'Every page must declare its explicit reviewed policy');
 for(const n of pages){
  const s=read(n),p=[...s.matchAll(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/gi)];
  a.equal(p.length,1,n);
  const pairs=p[0][1].split(';').map(x=>x.trim()).filter(Boolean).map(x=>x.split(/\s+/));
  const directives=new Map(pairs.map(([key,...values])=>[key,values]));
  a.equal(directives.size,pairs.length,n+': duplicate CSP directives');
  a.deepEqual(directives.get('default-src'),["'self'"],n);
  a.deepEqual([...(directives.get('connect-src')??[])].sort(),[...allowed.get(n)].sort(),n);
  for(const k of ['form-action','object-src','base-uri'])a.deepEqual(directives.get(k),["'none'"],n+': '+k);
  a.doesNotMatch(s,/<script[^>]*src=["'](?:https?:)?\/\//i);
 }
});
t('Public folders contain only reviewed runtime dependencies and blank workbooks',()=>{
 const workbookFolders={
  'htkk-templates':['01-gtgt-tt80-842-283-q1-2025.xlsx'],
  'kho-mau':['mau-kho-nhap-xuat.xlsx','mau-kho-ton-dau.xlsx'],
  'kiem-bctc-mau':['mau-trang-bank-kiem-bctc.xlsx','mau-trang-journal-kiem-bctc.xlsx','mau-trang-report-kiem-bctc.xlsx']
 };
 a.deepEqual(fs.readdirSync(d).filter(n=>!['template-reading-vendor','mst-vendor','_routes.json',...Object.keys(workbookFolders)].includes(n)&&!/[.](html|js|css)$/.test(n)),[]);
 for(const [folder,files] of Object.entries(workbookFolders))a.deepEqual(fs.readdirSync(path.join(d,folder)).sort(),files);
 a.deepEqual(JSON.parse(read('_routes.json')),{version:1,include:['/api/skill-help'],exclude:[]});
 const m=path.join(d,'mst-vendor');a.deepEqual(fs.readdirSync(m).sort(),['LICENSE','xlsx.full.min.js']);
 const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(m,'xlsx.full.min.js'))).digest('hex');
 a.equal(hash,'cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41');
 const v=path.join(d,'template-reading-vendor');if(fs.existsSync(v))for(const entry of fs.readdirSync(v,{recursive:true,withFileTypes:true})){
  if(entry.isDirectory())continue;
  a.match(entry.name,/^(?:[A-Z][A-Z_.-]*|[a-z0-9_.-]+\.(?:js|mjs|wasm|gz|md|bcmap|pfb|ttf|otf|LICENSE|txt))$/i);
 }
});

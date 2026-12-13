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
t('Published app navigation and static assets resolve locally',()=>{
 for(const n of fs.readdirSync(d).filter(x=>x.endsWith('.html'))){
  for(const m of read(n).matchAll(/(?:src|href)="(\/[^"]+)"/g)){
   const route=m[1].slice(1).split(/[?#]/)[0];if(route)a.equal(fs.existsSync(path.join(d,route)),true,n+':'+route);
  }
 }
 for(const x of R.records){if(!x.route||x.route.startsWith('/#'))continue;
  a.ok(fs.existsSync(path.join(d,x.route.slice(1)+'.html')),x.route);
 }
});
t('Data-handling pages only allow pinned requests, deny forms and external scripts',()=>{
 for(const n of fs.readdirSync(d).filter(x=>x.endsWith('.html'))){
  const s=read(n);a.ok(s.includes(n==='document.html'?"connect-src 'self' https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf" : ['aging.html','excel-xml.html','shifts.html','mau-htkk.html','bctc.html','payroll.html','master-data.html'].includes(n) ? "connect-src 'none'" : n==='progress.html' ? "connect-src 'self'" : 'connect-src https://skillketoan.pages.dev/api/skill-help;'),n);a.ok(s.includes("form-action 'none'"),n);a.doesNotMatch(s,/<script[^>]*src=["']https?:/);
 }
 a.deepEqual(fs.readdirSync(d).filter(n=>!['template-reading-vendor','mst-vendor','_routes.json'].includes(n)&&!/[.](html|js|css)$/.test(n)),[]);
 a.deepEqual(JSON.parse(read('_routes.json')),{version:1,include:['/api/skill-help'],exclude:[]});
 const m=path.join(d,'mst-vendor');a.deepEqual(fs.readdirSync(m).sort(),['LICENSE','xlsx.full.min.js']);
 const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(m,'xlsx.full.min.js'))).digest('hex');
 a.equal(hash,'cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41');
 const v=path.join(d,'template-reading-vendor');if(fs.existsSync(v))for(const entry of fs.readdirSync(v,{recursive:true,withFileTypes:true})){
  if(entry.isDirectory())continue;
  a.match(entry.name,/^(?:[A-Z][A-Z_.-]*|[a-z0-9_.-]+\.(?:js|mjs|wasm|gz|md|bcmap|pfb|ttf|otf|LICENSE|txt))$/i);
 }
});

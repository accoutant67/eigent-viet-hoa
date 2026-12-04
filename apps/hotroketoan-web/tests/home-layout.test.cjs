'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const h=fs.readFileSync(require.resolve('../dist/index.html'),'utf8'), css=fs.readFileSync(require.resolve('../dist/home.css'),'utf8');
t('Quick entry links have stable destinations and preserve the MST workspace anchor',()=>{
 const tiles=h.split('class="home-tiles"')[1].split('</div>')[0];
 a.deepEqual([...tiles.matchAll(/<a class="home-tile" href="([^"]+)"/g)].map(m=>m[1]),['#mst','/bhxh.html','/document.html','/vat.html']);
 for(const id of ['mst','cong-cu','search','catalog-group','catalog-summary','catalog','work'])
  a.equal([...h.matchAll(new RegExp('id="'+id+'"','g'))].length,1);
 a.match(h,/help-chat-dialogue\.js/);a.match(h,/work-drafts\.js/);
});
t('Mobile layout preserves two-column quick tasks and one-column workspace',()=>{
 a.match(css,/@media\(max-width:760px\)\{[\s\S]*\.home-tiles\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 a.match(css,/\.home-layout\.layout\{grid-template-columns:1fr\}/);
});
t('Light ocean blue surfaces retain readable contrast',()=>{
 const l=h=>{const [r,g,b]=h.match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
 for(const [a1,b] of [['4b6278','f7fbff'],['215a85','ffffff'],['163750','d5edfc'],['1c456b','d8effc']]){
  const ls=[l(a1),l(b)].sort((x,y)=>y-x);a.ok((ls[0]+.05)/(ls[1]+.05)>=4.5,a1+'/'+b);
 }
 a.match(css,/--home-paper:#f7fbff/);a.match(css,/--home-deep:#163750/);
});

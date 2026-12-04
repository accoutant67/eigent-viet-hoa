'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const h=fs.readFileSync(require.resolve('../dist/index.html'),'utf8'), css=fs.readFileSync(require.resolve('../dist/home.css'),'utf8');
t('Quick entry links have stable destinations and preserve the MST workspace anchor',()=>{
 const tiles=h.split('class="home-tiles"')[1].split('</div>')[0];
 a.deepEqual([...tiles.matchAll(/<a class="home-tile" href="([^"]+)"/g)].map(m=>m[1]),['#mst','/bhxh.html','/document.html','/vat.html']);
 for(const id of ['mst','cong-cu','search','catalog-group','catalog-summary','catalog','work'])
  a.equal([...h.matchAll(new RegExp('id="'+id+'"','g'))].length,1);
 a.match(h,/help-chat\.js\?v=/);a.match(h,/work-drafts\.js/);
});
t('Mobile layout preserves two-column quick tasks and one-column workspace',()=>{
 a.match(css,/@media\(max-width:760px\)\{[\s\S]*\.home-tiles\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 a.match(css,/\.home-layout\.layout\{grid-template-columns:1fr\}/);
});

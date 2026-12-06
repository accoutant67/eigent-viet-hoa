'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {legalSearchUrl}=require('../dist/tra-luat.js');
test('Keeps the public search route fixed and encodes only the literal search term',()=>{
 let u=new URL(legalSearchUrl('  45/2019/QH14  '));
 a.equal(u.origin,'https://congluatviet.vn');a.equal(u.pathname,'/');a.equal(u.searchParams.get('q'),'45/2019/QH14');
 u=new URL(legalSearchUrl('thuế & <GTGT>'));
 a.deepEqual([...u.searchParams],[['q','thuế & <GTGT>']]);
});
test('Reject blank, overly long and obvious identifier or email inputs',()=>{
 for(const q of ['', 'a'.repeat(121), 'MST 0123456789', 'CCCD 012 345 678 901','a@b.vn','０１２３４５６７８９'])a.throws(()=>legalSearchUrl(q),Error);
 a.doesNotThrow(()=>legalSearchUrl('Nghị định 123/2020/NĐ-CP'));
});
test('Choice of topic is local; only an explicit accepted submit opens an external page',()=>{
 let opens=[],events={},aEvents={},buttonEvents={};
 const form={addEventListener:(k,v)=>{events[k]=v;}},input={value:'',focus(){},addEventListener:(k,v)=>{aEvents[k]=v;}},status={textContent:''};
 const topic={dataset:{topic:'bảo hiểm xã hội bắt buộc'},addEventListener:(k,v)=>{buttonEvents[k]=v;}};
 const doc={getElementById:id=>({'law-form':form,'law-q':input,'law-status':status}[id]),querySelectorAll:()=>[topic],createElement:t=>({click(){opens.push([t,this.href,this.target,this.rel]);}})};
 vm.runInNewContext(fs.readFileSync(require.resolve('../dist/tra-luat.js'),'utf8'),{document:doc,URL,window:{location:{hash:'#bhxh'}}});
 a.equal(input.value,'bảo hiểm xã hội bắt buộc');a.equal(opens.length,0);buttonEvents.click();a.equal(opens.length,0);let intercepted=false;events.submit({preventDefault:()=>{intercepted=true;}});
 a.ok(intercepted);a.equal(opens.length,1);a.equal(opens[0][0],'a');a.equal(new URL(opens[0][1]).searchParams.get('q'),input.value);a.deepEqual(opens[0].slice(2),['_blank','noopener noreferrer']);
 input.value='012345678912';events.submit({preventDefault(){}});a.match(status.textContent,/thông tin riêng/);a.equal(opens.length,1);
});

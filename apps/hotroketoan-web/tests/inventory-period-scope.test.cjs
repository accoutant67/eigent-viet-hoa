const {resolve}=require('node:path');
const fs=require('node:fs'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const code=fs.readFileSync(process.env.INVENTORY_UI?resolve(process.env.INVENTORY_UI):resolve(__dirname,'../dist/inventory-ui.js'),'utf8');
function simulate(){
 const map={};
 const get=x=>map[x]??=( {
  value:'',textContent:'',files:[],disabled:false, listeners:{},
  replaceChildren(){},closest(){return {};},addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);},
  fire(k){this['on'+k]?.({target:this});for(const fn of this.listeners[k]??[])fn({target:this});}
 });
 vm.runInNewContext(code,{document:{getElementById:get}});
 const change=(v,k='input')=>{get('inv-period').value=v;get('inv-period').fire(k);};
 const input=(kind,name)=>{
  const e=get('inv-'+kind);e.files=[{name}];e.value=name;e.fire('change');
 };
 return {get,change,input};
}
test('changing the selected month invalidates both undated opening and movements and revokes export',async()=>{
 const {get,change,input}=simulate();
 change('2026-11');input('opening','November-opening.xlsx');input('moves','November-moves.xlsx');
 get('inv-save').disabled=false;
 change('2026-12');
 assert.equal(get('inv-opening').value,'');assert.equal(get('inv-moves').value,'');
 assert.equal(get('inv-save').disabled,true);assert.match(get('inv-status').textContent,/Chọn lại/);
 input('moves','December-movements.xlsx');await get('inv-run').onclick();
 assert.match(get('inv-status').textContent,/Chọn đủ tệp tồn đầu/);
});
test('first month may be selected after upload; duplicate change event does not clear current sources',()=>{
 const {get,change,input}=simulate();
 input('opening','Opening.xlsx');input('moves','Moves.xlsx');
 change('2026-11');change('2026-11','change');
 assert.equal(get('inv-opening').value,'Opening.xlsx');assert.equal(get('inv-moves').value,'Moves.xlsx');
 change('');assert.equal(get('inv-opening').value,'');assert.equal(get('inv-moves').value,'');
});

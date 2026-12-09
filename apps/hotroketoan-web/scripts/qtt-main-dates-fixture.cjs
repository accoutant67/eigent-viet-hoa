'use strict';
const fs=require('node:fs'),p=require('node:path');
const [library,blank,out]=process.argv.slice(2), X=require(p.resolve(library));
const h1=['Họ và tên','MST','CCCD','Thu nhập chịu thuế','Giảm trừ gia cảnh','Bảo hiểm được trừ','Thuế TNCN đã khấu trừ'];
const h2=['Họ và tên','Cư trú','Loại giấy tờ','Số giấy tờ','Thu nhập chịu thuế','Thuế TNCN đã khấu trừ'];
const raw=fs.readFileSync(blank);
const form=X.read(raw,{type:'buffer'});
const s=form.Sheets['05'];
form.Sheets.Header.V48={t:'n',v:2025};
if(![undefined,0,''].includes(form.Sheets.Header.V29?.v))throw Error('Not a blank first-file frame');
for(const [c,expect,value] of [[60,'23',145000],[61,'24',105000],[62,'25',40000],[73,'31',5000],[74,'32',3000],[75,'33',2000]]){
 if(s['R'+c]?.v!=='['+expect+']')throw Error('Wrong installer position');
 s['U'+c]={...s['U'+c],t:'n',v:value};
}
const save=(b,name,type='xlsx')=>fs.writeFileSync(p.join(out,name),X.write(b,{type:'buffer',bookType:type}));
save(form,'form.xls','biff8');
function source(name,rows,addr){
 const w=X.utils.book_new(),s=X.utils.aoa_to_sheet(rows);
 if(addr)s[addr].z='dd/mm/yyyy';
 X.utils.book_append_sheet(w,s,'Nguon');
 save(w,name);
}
const one=[h1,['Người Thử Một','0000000001','',45000,0,0,0]];
const two=[h2,['Người Thử Hai','Cư trú','CCCD','000000000022',60000,3000],['Người Thử Ba','Không cư trú','Hộ chiếu','P0000023',40000,2000]];
source('one.xlsx',one);
source('one-date.xlsx',one,'D2');
source('two.xlsx',two);
source('two-date.xlsx',two,'E2');

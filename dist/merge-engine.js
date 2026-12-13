'use strict';
const MergeTables=(()=>{
 const clean=x=>String(x??'').trim();
 const key=x=>clean(x).normalize('NFC').replace(/\s+/g,' ').toLocaleLowerCase('vi');
 const integer=x=>/^-?\d{1,14}$/.test(x);
 const special=['tệp nguồn','sheet nguồn','dòng nguồn'];
 function report(sources,opts={}){
  if(!Array.isArray(sources)||!sources.length||sources.length>10)throw Error('Chọn 1 đến 10 tệp.');
  const amount=key(opts.amount),group=key(opts.group),unique=(opts.unique??[]).map(key).filter(Boolean);
  if(group&&!amount)throw Error('Chọn cột số tiền trước khi nhóm.');
  if(new Set(unique).size!==unique.length)throw Error('Cột khóa bị lặp.');
  const errors=[],accepted=[],possible=[],schemaWarnings=[],byKey=new Map();let headers=null,cols=null,rows=0,validData=0,failedSources=0;
  const counts=[];
  for(const item of sources){
   const id=clean(item.name);const filesum={name:id,rows:0,held:0,accepted:0,sheets:0};counts.push(filesum);
   if(item.error){errors.push([id,'','',item.error]);failedSources++;continue;}
   for(const s of item.sheets??[]){
    const src=clean(s.name), arr=s.rows??[], head=arr.findIndex(r=>r.some(v=>clean(v)));
    if(head<0)continue;
    filesum.sheets++;
    const crop=arr[head].map(clean);while(crop.length&&crop.at(-1)==='')crop.pop();
    const col=crop.map(key),broken=!col.length||col.length>75||col.includes('')||new Set(col).size!==col.length||col.some(k=>special.includes(k));
    const body=arr.slice(head+1).map((raw,i)=>({raw,line:head+i+2})).filter(o=>o.raw.some(v=>clean(v)));
    rows+=body.length;filesum.rows+=body.length;if(rows>10000)throw Error('Tổng các bảng vượt 10.000 dòng.');
    if(broken){for(const o of body)errors.push([id,src,o.line,'Tiêu đề trống, trùng hoặc sai giới hạn']);filesum.held+=body.length;schemaWarnings.push(id+' / '+src+': tiêu đề không dùng được');continue;}
    if(!cols){headers=crop;cols=col;if([amount,group,...unique].filter(Boolean).some(k=>!cols.includes(k)))throw Error('Tên cột khai báo không có trong bảng đầu tiên có tiêu đề hợp lệ.');}
    const exact=col.length===cols.length&&cols.every(h=>col.includes(h));
    if(!exact){for(const o of body)errors.push([id,src,o.line,'Cấu trúc cột không khớp']);filesum.held+=body.length;schemaWarnings.push(id+' / '+src+': cột không khớp');continue;}
    for(const o of body){
     const r=o.raw;const values=cols.map(h=>String(r[col.indexOf(h)]??''));
     const e=[];
     if(values.some(v=>v.length>32767))e.push('Có ô vượt giới hạn nội dung Excel');
     if(r.slice(col.length).some(v=>clean(v)))e.push('Dữ liệu nằm ngoài các cột có tiêu đề');
     const nv=amount?clean(values[cols.indexOf(amount)]):'';
     if(amount&&!integer(nv))e.push('Cột cộng phải là VND nguyên, không chấm/phẩy hoặc công thức');
     if(group&&!clean(values[cols.indexOf(group)]))e.push('Thiếu giá trị nhóm');
     const idv=unique.map(h=>clean(values[cols.indexOf(h)]).normalize('NFC'));
     if(idv.some(v=>!v))e.push('Thiếu một phần khóa duy nhất');
     const k=unique.length&&idv.every(Boolean)?JSON.stringify(idv):null;
     const obj={id,src,line:o.line,values,filesum,problem:e,idv,k,nv};
     possible.push(obj);
     if(k)byKey.set(k,(byKey.get(k)||0)+1);
    }
   }
   if(!filesum.sheets){failedSources++;errors.push([id,'','','Không có bảng dữ liệu']);}
  }
  if(!headers)throw Error('Không có tiêu đề dùng được.');
  let total=0n;
  const groups=new Map();
  for(const o of possible){
   if(o.k&&byKey.get(o.k)>1)o.problem.push('Trùng khóa duy nhất: giữ lại cả nhóm để rà');
   if(o.problem.length){o.filesum.held++;errors.push([o.id,o.src,o.line,o.problem.join('; ')]);continue;}
   accepted.push([o.id,o.src,String(o.line),...o.values]);o.filesum.accepted++;validData++;
   if(amount){const b=BigInt(o.nv);total+=b;const name=group?o.values[cols.indexOf(group)]:'Tất cả';
    const old=groups.get(name)||{n:0,sum:0n};old.n++;old.sum+=b;groups.set(name,old);}
  }
  const held=counts.reduce((n,x)=>n+x.held,0);
  if(validData+held!==rows)throw Error('Đối chiếu số dòng không khớp, không thể xuất.');
  if(amount&&[...groups.values()].reduce((n,x)=>n+x.sum,0n)!==total)throw Error('Đối chiếu tổng không khớp, không thể xuất.');
  return {rows,validData,held,failedSources,rowsNeedReview:held>0||schemaWarnings.length>0,summary:counts,errors,headers,accepted,amount,group,unique,total:amount?total:null,groups:[...groups.entries()],schemaWarnings};
 }
 // Framed workbook of audited records; all data stays inline text as before.
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rns='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pn='http://schemas.openxmlformats.org/package/2006/relationships';
 const E=x=>String(x??'').replace(/_x[\da-f]{4}_/gi,v=>'_x005F_'+v.slice(1)).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
 function col(n){let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;}
 const border=['left','right','top','bottom'].map(k=>`<${k} style="thin"><color rgb="FFBDD2E0"/></${k}>`).join('');
 const xf=(font,fill,border)=>`<xf numFmtId="0" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>`;
 const fill=c=>`<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`;
 const font=c=>`<font><b/><sz val="11"/><color rgb="${c}"/><name val="Calibri"/></font>`;
 const styles=xml+`<styleSheet xmlns="${ns}"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font>${font('FFFFFFFF')}${font('FF17466D')}</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('FF17466D')}${fill('FFE4EFF6')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${border}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4">${xf(0,0,0)}${xf(1,2,1)}${xf(0,0,1)}${xf(2,3,1)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 function sheet(name,a,sources){
  const empty=(name==='DuLieu'||name==='NgoaiLe')&&a.length===1;
  const note=name==='DuLieu'?'Không có dòng đủ điều kiện gộp.':'Không có dòng ngoại lệ trong các tệp đã đọc.';
  if(empty)a=[...a,[note]];
  const last=col(a[0].length-1), end=last+a.length;
  const widths=name==='DuLieu'?[30,25,16,...a[0].slice(3).map(h=>Math.max(19,Math.min(42,h.length+4)))]:name==='NgoaiLe'?[28,24,14,66]:[34,72,22,18];
  const view='<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>';
  const cols='<cols>'+widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>';
  const data='<sheetData>'+a.map((r,i)=>{
   const section=i===0||name==='DoiChieu'&&i===sources+2;
   const total=name==='DoiChieu'&&i>sources+2&&r[0]==='Tổng'&&a[i+1]?.length===0;
   const tall=section?28:name==='NgoaiLe'||name==='DoiChieu'?32:22;
   return `<row r="${i+1}" ht="${tall}" customHeight="1">`+r.map((v,j)=>`<c r="${col(j)}${i+1}" s="${section?1:total||empty?3:2}" t="inlineStr"><is><t xml:space="preserve">${E(v)}</t></is></c>`).join('')+'</row>';
  }).join('')+'</sheetData>';
  return xml+`<worksheet xmlns="${ns}"><dimension ref="A1:${end}"/>`+view+cols+data+(empty?`<mergeCells count="1"><mergeCell ref="A2:${last}2"/></mergeCells>`:name!=='DoiChieu'&&a.length>1?`<autoFilter ref="A1:${end}"/>`:'')+'</worksheet>';
 }
 function workbook(x,zip){
  const parts=[['DuLieu',[['Tệp nguồn','Sheet nguồn','Dòng nguồn',...x.headers],...x.accepted]],['NgoaiLe',[['Tệp','Sheet','Dòng','Lý do'],...x.errors]],['DoiChieu',[['Tệp','Dòng nguồn','Đã gộp','Cần rà'],...x.summary.map(z=>[z.name,z.rows,z.accepted,z.held]),[],['Nhóm','Số dòng','Tổng VND'],...x.groups.map(([g,a])=>[g,a.n,a.sum.toString()]),['Tổng',x.validData,x.total===null?'Không cộng':x.total.toString()],[],['Quy tắc','Giá trị được lưu dạng văn bản để không mất định danh hoặc độ chính xác; nhập số có chủ đích khi dùng Excel.'],['Kiểm trùng',x.unique.length?x.unique.join(', '):'Chưa chọn khóa, không loại trùng'],['Tệp chưa đọc',x.failedSources],['Sheet cần rà cấu trúc',x.schemaWarnings.length],['Phạm vi','Chỉ tổng các dòng đã qua rà; không phải báo cáo pháp định.'],['Trạng thái đối chiếu',x.failedSources?'Tạm tính: còn tệp chưa đọc hoặc không có dữ liệu.':x.rowsNeedReview?'Tạm tính: còn dòng hoặc sheet cần rà.':'Không phát hiện dòng hoặc sheet cần rà trong tệp đã đọc.']]]];
  const files={'[Content_Types].xml':xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+parts.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
   '_rels/.rels':xml+'<Relationships xmlns="'+pn+'"><Relationship Id="rId1" Type="'+rns+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
   'xl/workbook.xml':xml+'<workbook xmlns="'+ns+'" xmlns:r="'+rns+'"><bookViews><workbookView/></bookViews><sheets>'+parts.map(([n],i)=>'<sheet name="'+n+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
   'xl/_rels/workbook.xml.rels':xml+'<Relationships xmlns="'+pn+'">'+parts.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rns+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'};
  files['xl/_rels/workbook.xml.rels']=files['xl/_rels/workbook.xml.rels'].replace('</Relationships>','<Relationship Id="rId4" Type="'+rns+'/styles" Target="styles.xml"/></Relationships>');
  files['xl/styles.xml']=styles;
  parts.forEach(([name,r],i)=>files['xl/worksheets/sheet'+(i+1)+'.xml']=sheet(name,r,x.summary.length));return zip(files);
 }
 return {report,workbook};
})();
if(typeof module!=='undefined')module.exports=MergeTables;

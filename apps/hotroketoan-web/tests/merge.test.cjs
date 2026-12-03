'use strict';
const t=require('node:test'),a=require('node:assert/strict'),M=require('../dist/merge-engine.js'),V=require('../dist/vat-engine.js');
const s=(name,rows)=>({name,sheets:[{name:'GIẢ',rows}]});
const header=['ma','don_vi','so_tien'];
const opt={amount:'so_tien',group:'don_vi',unique:['ma']};
t('Merge reordered headers, quarantine both duplicates, preserve IDs and source',()=>{
 const d=M.report([s('A.csv',[header,['001','A','150000'],['002','B','200000'],['011','A','200000']]),s('B.xlsx',[['so_tien','ma','don_vi'],['300000','003','A'],['500000','011','A'],['50,000','004','B']])],opt);
 a.deepEqual([d.rows,d.validData,d.held,d.failedSources],[6,3,3,0]);a.equal(d.total,650000n);a.deepEqual(d.groups,[['A',{n:2,sum:450000n}],['B',{n:1,sum:200000n}]]);a.equal(d.accepted[0][3],'001');a.equal(d.accepted[2][2],'2');a.equal(d.errors.filter(z=>z[3].includes('Trùng')).length,2);
});
t('Outlying column schema, unreadable file, missing key and hidden formula-like number held',()=>{
 const d=M.report([s('A',[header,['0001','A','10'],['','B','20'],['2','A','=1+100'],['3','A','12','overflow']]),s('B',[['id','name','total'],['1','B','10']]),{name:'bad.xls',error:'Không đọc'}],opt);a.equal(d.total,10n);a.equal(d.errors.length,5);a.equal(d.rows,5);a.equal(d.held,4);a.equal(d.failedSources,1);a.equal(d.schemaWarnings.length,1);
});
t('No key does not delete repeat values; VND sum exact signed; blank amount cannot be zero',()=>{
 const d=M.report([s('A',[header,['1','A','99999999999999'],['1','A','99999999999999'],['2','A','-10'],['3','A','']])],{amount:'so_tien'});a.equal(d.validData,3);a.equal(d.total,199999999999988n);a.equal(d.held,1);
});
t('Workbook export starts ZIP and unsafe labels remain strings of XML, not formulas',()=>{
 const data=M.report([s('Demo',[header,['001','=danger & <x>','100']])],opt);
 let parts;M.workbook(data,files=>{parts=files;});a.match(parts['xl/worksheets/sheet1.xml'],/>001<\/t>/);a.match(parts['xl/worksheets/sheet1.xml'],/=danger &amp; &lt;x&gt;/);a.doesNotMatch(parts['xl/worksheets/sheet1.xml'],/<f[ >]/);
 a.equal(Buffer.from(M.workbook(data,V.zip)).readUInt32LE(0),0x04034b50);
});

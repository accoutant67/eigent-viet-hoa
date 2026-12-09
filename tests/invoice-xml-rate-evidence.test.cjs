'use strict';
const {test}=require('node:test'), a=require('node:assert/strict'), I=require('../dist/invoice-core.js');
const n=(localName,textContent='',children=[])=>({localName,textContent,children});
const fields=o=>Object.entries(o).map(([k,v])=>n(k,v));
function fixture(lineCodes, groups){
 const tc=n('TTChung','',fields({NLap:'2026-10-01',SHDon:'00001',KHHDon:'C26TAA',KHMSHDon:'1',DVTTe:'VND'}));
 const children=[n('NBan','',fields({MST:'0000000001'})),n('NMua','',fields({MST:'0000000002'}))];
 if(lineCodes.length)children.push(n('DSHHDVu','',lineCodes.map(v=>n('HHDVu','',v==null?[]:typeof v==='string'?fields({TSuat:v}):v))));
 const amounts=fields({TgTCThue:'400000',TgTThue:'0',TgTTTBSo:'400000'});
 if(groups.length)amounts.push(n('THTTLTSuat','',groups.map(v=>n('LTSuat','',typeof v==='string'?fields({TSuat:v,ThTien:'400000',TThue:'0'}):v))));
 children.push(n('TToan','',amounts));
 const documentElement=n('HDon','',[n('DLHDon','',[tc,n('NDHDon','',children)])]);
 return I.xml('synthetic.xml','<HDon/>',class{parseFromString(){return {documentElement,getElementsByTagNameNS:()=>[]};}})[0];
}
test('preserve 5 distinct zero-tax codes; returning zero alone never infers meaning',()=>{
 for(const c of ['0%','KCT','KKKNT','KTPVDC','KTGTT']){
  const row=fixture([c],[c]);a.deepEqual(row.vatEvidence.codes,[c]);a.equal(row.tien_thue,'0');
  a.equal(row.vatEvidence.incomplete,false);const out=I.exportRowsWithEvidence(I.analyze([row],'2026-10','0000000002'));
  a.equal(out[1][13],'1');a.equal(out[1][14],'VND');a.equal(out[1][15],c);
 }
 a.deepEqual(fixture([],[]).vatEvidence.codes,[]);a.equal(fixture([],[]).vatEvidence.incomplete,true);
});
test('unknown and missing line metadata stays for review, mixed rates not flattened',()=>{
 const row=fixture(['0%','5%','UNKNOWN',null],['5%','0%']);
 a.deepEqual(row.vatEvidence.codes,['0%','5%']);a.equal(row.vatEvidence.incomplete,true);
 const r=I.exportRowsWithEvidence(I.analyze([row],'2026-10','0000000002'))[1];
 a.equal(r[17],'CAN_XAC_MINH');a.equal(r[18],'["","0%","5%","UNKNOWN"]');
});

test('nested and duplicated XML rate leaves never flatten to a recognized rate',()=>{
 a.throws(()=>fixture([[n('TSuat','0%',[n('nested','0%')])]],['0%']),/XML HHDVu\/TSuat cần giá trị trực tiếp/);
 a.throws(()=>fixture([[n('TSuat','0%'),n('TSuat','5%')]],['0%']),/Trùng phần tử XML TSuat/);
 a.throws(()=>fixture(['0%'],[[n('TSuat','0%'),n('ThTien','400000',[n('nested','400000')]),n('TThue','0')]]),/XML LTSuat\/ThTien cần giá trị trực tiếp/);
});
test('ordinary report layout and buyer/model fields unchanged with attached XML evidence',()=>{
 const row=fixture(['KCT'],['KCT']);
 const report=I.analyze([row],'2026-10','0000000002');
 const [header,values]=I.exportRows(report);
 a.equal(header.length,14);
 a.equal(values[header.indexOf('mst_mua')],'0000000002');
 a.equal(values[header.indexOf('mau_so')],'1');
 a.equal(header.includes('thue_suat_xml'),false);
 a.equal(I.analyze([row],'2026-10','0000000002001')[0].flags[0].code,'MST_MUA_LECH');
});

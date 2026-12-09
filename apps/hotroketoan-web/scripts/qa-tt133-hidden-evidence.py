# Synthetic workbook visibility regression from clean HTKK installer template.
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from xml.etree import ElementTree as X
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import base64, os, subprocess, sys
local=Path(__file__).resolve().parent
dist=local.parent/'dist'
baseline=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else None
tmp=TemporaryDirectory()
base=own=Path(tmp.name)
subprocess.run(['node',str(local.parent/'tests/b01a-bundle-fixture.cjs'),str(dist/'mst-vendor/xlsx.full.min.js'),sys.argv[1],tmp.name],check=True)
ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
uri=ns['m'];X.register_namespace('',uri)
for case,source,part,sheet,row,col in (
 ('b01-row','good',2,'01',40,None),('b01-col','good',2,'01',None,18),
 ('b02-row','b02-good',3,'01-1',22,None),('b02-col','b02-good',3,'01-1',None,11),
 ('b03-row','b03-good',4,'01-2',41,None),('b03-col','b03-good',4,'01-2',None,23),
 ('b01-note','good',2,'01',36,None),('b01-unrelated-col','good',2,'01',None,1)):
 book=load_workbook(base/(source+'.xlsx'));part=book.sheetnames.index(sheet)+1
 addr=f'xl/worksheets/sheet{part}.xml'
 with ZipFile(base/(source+'.xlsx')) as src,ZipFile(own/(case+'.xlsx'),'w',ZIP_DEFLATED) as dst:
  for n in src.namelist():
   blob=src.read(n)
   if n==addr:
    doc=X.fromstring(blob)
    if row is not None:
     target=doc.find(f'm:sheetData/m:row[@r="{row}"]',ns);assert target is not None;target.set('hidden','1')
    else:
     cols=doc.find('m:cols',ns)
     if cols is None:
      cols=X.Element(f'{{{uri}}}cols');doc.insert(list(doc).index(doc.find('m:sheetData',ns)),cols)
     for c in list(cols):
      a,b=int(c.get('min')),int(c.get('max'))
      if a<=col<=b:
       cols.remove(c)
       for left,right in ((a,col-1),(col+1,b)):
        if left<=right:X.SubElement(cols,c.tag,{**c.attrib,'min':str(left),'max':str(right)})
     X.SubElement(cols,f'{{{uri}}}col',{'min':str(col),'max':str(col),'hidden':'1','width':'0','customWidth':'1'})
     ordered=sorted(cols,key=lambda c:int(c.get('min')));cols[:]=ordered
    blob=X.tostring(doc,encoding='utf-8')
   dst.writestr(n,blob)
C={
 'good':('01','R40',195000000,None),
 'b01-row':('01','R40',195000000,'dòng'),
 'b01-col':('01','R40',195000000,'cột'),
 'b02-good':('01-1','J22',100000000,None),
 'b02-row':('01-1','J22',100000000,'dòng'),
 'b02-col':('01-1','K22',80000000,'cột'),
 'b03-good':('01-2','R40',70000000,None),
 'b03-row':('01-2','R41',-15000000,'dòng'),
 'b03-col':('01-2','W40',20000000,'cột'),
 'b01-note':('01','R40',195000000,None),
 'b01-unrelated-col':('01','R40',195000000,None),
}
with sync_playwright() as p:
 for lane in ('baseline','patched') if baseline else ('patched',):
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
  pg=b.new_page(viewport={'width':390,'height':844})
  for name in ('mst-vendor/xlsx.full.min.js','vat-input.js','b02-dnn-htkk-xlsx.js','b03-direct-htkk-xlsx.js','b01a-htkk-xlsx.js'):
   pg.add_script_tag(path=str((dist if lane=='patched' else baseline)/name))
  for case,(sheet,cell,amount,issue) in C.items():
   fn=(base if case.endswith('good') else own)/f'{case}.xlsx'
   orig=load_workbook(fn,data_only=True)
   entry=orig[sheet][cell]
   if amount is not None:assert entry.value==amount,(case,entry.value)
   if issue=='dòng':assert orig[sheet].row_dimensions[entry.row].hidden
   if issue=='cột':assert orig[sheet].column_dimensions[entry.column_letter].hidden
   print(lane,case,entry.value,issue)
   orig.close()
   r=pg.evaluate("""async ([body,sheet])=>{try{
    const f=new File([Uint8Array.from(atob(body),c=>c.charCodeAt(0))],'frame.xlsx');
    const r=await B01aHtkkXlsx.decode(f,{readB02:sheet==='01-1',readB03Direct:sheet==='01-2',expectedTaxId:'0123456701',expectedClosingDate:'2025-12-31'},
     {...VatInput,numberFormats:XLSX.SSF.get_table(),isDateFormat:XLSX.SSF.is_date});
    return {cash:String(r.amounts['110'].closing),assets:String(r.amounts['200'].closing), b01diff:r.differences,
            b02:r.b02&&['50','60'].map(c=>[String(r.b02.amounts[c].current),String(r.b02.amounts[c].prior)]),b02diff:r.b02?.differences,b03diff:r.b03?.differences};
   }catch(e){return {error:e.message}}}""",[base64.b64encode(fn.read_bytes()).decode(),sheet])
   print(r)
   if issue and lane=='patched':assert cell in r['error'] and issue+' đang ẩn' in r['error'],r
   else:
    assert r['cash']=='195000000' and r['assets']=='665000000' and r['b01diff']==0,r
    if sheet=='01-1':assert r['b02']==[['15000000','-4000000'],['17000000','-4000000']] and r['b02diff']==0,r
    if sheet=='01-2':assert r['b03diff']==0,r
  b.close()

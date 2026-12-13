# Synthetic empty-formula regression using an installer-derived clean HTKK template.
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
own=Path(tmp.name)
subprocess.run(['node',str(local.parent/'tests/b01a-bundle-fixture.cjs'),str(dist/'mst-vendor/xlsx.full.min.js'),sys.argv[1],tmp.name],check=True)
base=own/'good.xlsx'
ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
uri=ns['m'];X.register_namespace('',uri)
sheet=load_workbook(base).sheetnames.index('01')+1
part=f'xl/worksheets/sheet{sheet}.xml'
for cell in ('R40','R66','G8','N40','C40'):
 with ZipFile(base) as src,ZipFile(own/(cell+'.xlsx'),'w',ZIP_DEFLATED) as dst:
  for name in src.namelist():
   blob=src.read(name)
   if name==part:
    tree=X.fromstring(blob); c=tree.find(f'.//m:c[@r="{cell}"]',ns); assert c is not None
    f=c.find('m:f',ns)
    if f is None:
     f=X.Element(f'{{{uri}}}f');c.insert(0,f)
    f.text=None; f.attrib.clear()
    blob=X.tostring(tree,encoding='utf-8')
   dst.writestr(name,blob)
C={
 'good':('01','R40',195000000,None),
 'R40':('01','R40',195000000,'R40'),
 'R66':('01','R66',665000000,'R66'),
 'G8':('01','G8','0123456701','G8'),
 'N40':('01','N40',110,'dòng 40'),
 'C40':('01','C40','I. Tiền và các khoản tương đương tiền','dòng 40'),
 'b02-good':('01-1','J22',100000000,None),
 'b03-good':('01-2','R40',70000000,None),
}
with sync_playwright() as p:
 for lane in ('baseline','patched') if baseline else ('patched',):
  b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
  pg=b.new_page(viewport={'width':390,'height':844})
  for name in ('mst-vendor/xlsx.full.min.js','vat-input.js','b02-dnn-htkk-xlsx.js','b03-direct-htkk-xlsx.js','b01a-htkk-xlsx.js'):
   pg.add_script_tag(path=str((dist if lane=='patched' else baseline)/name))
  for case,(sheet,cell,amount,issue) in C.items():
   fn=(own)/f'{case}.xlsx'
   orig=load_workbook(fn,data_only=True)
   entry=orig[sheet][cell]
   if amount is not None:assert entry.value==amount,(case,entry.value)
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
   if issue and lane=='patched':assert issue in r['error'],r
   else:
    assert r['cash']=='195000000' and r['assets']=='665000000' and r['b01diff']==0,r
    if sheet=='01-1':assert r['b02']==[['15000000','-4000000'],['17000000','-4000000']] and r['b02diff']==0,r
    if sheet=='01-2':assert r['b03diff']==0,r
  b.close()

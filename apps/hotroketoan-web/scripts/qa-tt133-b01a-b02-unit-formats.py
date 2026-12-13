from pathlib import Path
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright
import base64
import os
import subprocess
import sys
from tempfile import TemporaryDirectory
local=Path(__file__).resolve().parent
base=local.parent/'dist'
browser=os.environ.get('CHROMIUM_PATH')
fixtures=TemporaryDirectory()
subprocess.run(['node',str(local.parent/'tests/b01a-bundle-fixture.cjs'),str(base/'mst-vendor/xlsx.full.min.js'),sys.argv[1],fixtures.name],check=True)
C={
 'good': ('01','R40',195000000,None),
 'raw-percent': ('01','W40',120000000,'[110]'),
 'raw-usd': ('01','R66',665000000,'[200]'),
 'raw-vnd': ('01','R40',195000000,None),
 'raw-date': ('01','R40',None,'date'),
 'b02-good': ('01-1','J22',100000000,None),
 'b02-percent': ('01-1','K22',80000000,'[01]'),
 'b02-usd': ('01-1','J35',15000000,'[50]'),
 'b02-vnd': ('01-1','J22',100000000,None),
 'b02-date': ('01-1','K28',None,'date'),
 'b03-good': ('01-2','R40',70000000,None),
 'b03-percent': ('01-2','R40',70000000,'[01]'),
}
with sync_playwright() as p:
 for lane in ('patched',):
  b=p.chromium.launch(executable_path=browser,args=['--no-sandbox','--single-process','--disable-gpu'])
  pg=b.new_page(viewport={'width':390,'height':844})
  for name in ('mst-vendor/xlsx.full.min.js','vat-input.js','b02-dnn-htkk-xlsx.js','b03-direct-htkk-xlsx.js','b01a-htkk-xlsx.js'):
   pg.add_script_tag(path=str(base/name))
  for case,(sheet,cell,amount,issue) in C.items():
   fn=Path(fixtures.name)/f'{case}.xlsx'
   orig=load_workbook(fn,data_only=True)
   entry=orig[sheet][cell]
   if amount is not None:assert entry.value==amount,(case,entry.value)
   print(lane,case,entry.value,entry.number_format)
   orig.close()
   r=pg.evaluate("""async ([body,sheet])=>{try{
    const f=new File([Uint8Array.from(atob(body),c=>c.charCodeAt(0))],'frame.xlsx');
    const r=await B01aHtkkXlsx.decode(f,{readB02:sheet==='01-1',readB03Direct:sheet==='01-2',expectedTaxId:'0123456701',expectedClosingDate:'2025-12-31'},
     {...VatInput,numberFormats:XLSX.SSF.get_table(),isDateFormat:XLSX.SSF.is_date});
    return {cash:String(r.amounts['110'].closing),assets:String(r.amounts['200'].closing), b01diff:r.differences,
            b02:r.b02&&['50','60'].map(c=>[String(r.b02.amounts[c].current),String(r.b02.amounts[c].prior)]),b02diff:r.b02?.differences,b03diff:r.b03?.differences};
   }catch(e){return {error:e.message}}}""",[base64.b64encode(fn.read_bytes()).decode(),sheet])
   print(r)
   if issue=='date': assert cell in r['error']
   elif issue and (lane=='patched' or sheet=='01-2'):assert cell in r['error'] and issue in r['error'] and 'phần trăm hoặc ngoại tệ' in r['error']
   else:
    assert r['cash']=='195000000' and r['assets']=='665000000' and r['b01diff']==0,r
    if sheet=='01-1':assert r['b02']==[['15000000','-4000000'],['17000000','-4000000']] and r['b02diff']==0,r
    if sheet=='01-2':assert r['b03diff']==0,r
  b.close()

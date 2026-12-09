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
with sync_playwright() as p:
 for lane in ('patched',):
  b=p.chromium.launch(executable_path=browser,args=['--no-sandbox','--single-process','--disable-gpu'])
  pg=b.new_page(viewport={'width':390,'height':844})
  for name in ('mst-vendor/xlsx.full.min.js','vat-input.js','b03-direct-htkk-xlsx.js','b01a-htkk-xlsx.js'):
   pg.add_script_tag(path=str(base/name))
  for case in ('good','percent','usd','vnd','date'):
   fn=Path(fixtures.name)/f'b03-{case}.xlsx'
   orig=load_workbook(fn,data_only=True)
   print(lane,case,'cells',orig['01-2']['R40'].value,orig['01-2']['R40'].number_format,orig['01-2']['R41'].value,orig['01-2']['R41'].number_format)
   orig.close()
   r=pg.evaluate("""async body=>{try{
    const f=new File([Uint8Array.from(atob(body),c=>c.charCodeAt(0))],'fx.xlsx');
    const r=await B01aHtkkXlsx.decode(f,{readB03Direct:true,expectedTaxId:'0123456701',expectedClosingDate:'2025-12-31'},
     {...VatInput,numberFormats:XLSX.SSF.get_table(),isDateFormat:XLSX.SSF.is_date});
    return {label:String(r.b03.labels['01'].amount),diff:r.b03.differences, totals:r.b03.checks.filter(c=>c.period==='Năm nay').map(c=>String(c.observed))};
   }catch(e){return {error:e.message}}}""",base64.b64encode(fn.read_bytes()).decode())
   print(r)
   if case=='date': assert 'R41' in r['error']
   elif lane=='patched' and case in ('percent','usd'): assert 'R40' in r['error'] and 'phần trăm hoặc ngoại tệ' in r['error']
   else:
    assert r['label']=='70000000' and r['diff']==0 and r['totals'][:5]==['42000000','-21000000','54000000','75000000','195000000'],r
  b.close()

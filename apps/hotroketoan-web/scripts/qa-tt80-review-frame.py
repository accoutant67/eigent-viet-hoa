import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass

def main(base,tile,executable):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(executable.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  def dl(id,expected):
   with p.expect_download() as d:p.locator('#guided-'+id).click()
   assert expected in d.value.suggested_filename,d.value.suggested_filename
   return d.value.path().read_bytes()
  def enter(period, **override):
   p.locator('#guided-period').select_option(period)
   data={'22':'1000000','23':'60000000','24':'6000000','23a':'0','24a':'0','25':'6000000','26':'0','29':'0',
         '30':'0','31':'0','base8':'0','tax8':'0','base10':'100000000','tax10':'10000000','32a':'0'}
   data.update(override)
   for k,v in data.items():p.locator(f'input[name="{k}"]').fill(v)
   p.locator('input[name="scope"]').check()
  route=f'http://127.0.0.1:{server.server_port}/lap-to-khai.html'
  p.goto(route);enter('2025-Q1')
  before=load_workbook(BytesIO(dl('export-review','CHI-TIEU-NOI-BO')))
  assert before.sheetnames==['Chi tieu','Pham vi'] and before['Chi tieu']['A1'].border.bottom.style is None
  native1=dl('export','BAN-DOI-CHIEU')
  archive=lambda payload:{f:z.read(f) for z in [ZipFile(BytesIO(payload))] for f in z.namelist()}
  print('BASE original internal workbook unframed; separate native document downloaded for exact control.')
  for name in ('lap-to-khai.html','lap-to-khai-tt80.js','lap-to-khai-review-frame.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=tile/n))
  p.goto(route);enter('2025-Q1')
  after=load_workbook(BytesIO(dl('export-review','CHI-TIEU-NOI-BO')))
  for name in before.sheetnames:
   assert list(before[name].values)==list(after[name].values)
   assert after[name]['A1'].border.bottom.style=='thin' and after[name].freeze_panes=='A2'
  ch=after['Chi tieu']
  by={r[0]:r[-1] for r in list(ch.values)[1:]}
  assert [by[k] for k in ('[25]','[35]','[36]','[40]','[43]')]==[6000000,10000000,4000000,3000000,0]
  assert ch['C2'].data_type=='n' and ch['A2'].data_type=='s' and ch['A2'].number_format=='@'
  assert ch.auto_filter.ref and not after['Pham vi'].auto_filter.ref
  assert after['Pham vi']['A2'].alignment.wrap_text and 'Không dùng để nộp' in after['Pham vi']['A2'].value
  native2=dl('export','BAN-DOI-CHIEU')
  assert archive(native1)==archive(native2)
  # Confirm formulas are real and survived the existing route identically.
  workbook=load_workbook(BytesIO(native2))
  formulas=sum(c.data_type=='f' for sheet in workbook for row in sheet.iter_rows() for c in row)
  assert formulas>0
  p.locator('input[name="25"]').fill('6000001')
  expect(p.locator('#guided-status')).to_contain_text('vượt tổng thuế mua vào')
  expect(p.locator('#guided-export-review')).to_be_disabled();expect(p.locator('#guided-export')).to_be_disabled()
  p.locator('#guided-period').select_option('2025-03')
  expect(p.locator('#guided-export-review')).to_be_disabled()
  enter('2025-03')
  enter('2025-03',**{'23':'0','24':'0','25':'0','22':'0','base10':'0','tax10':'0'})
  expect(p.locator('#guided-status')).to_contain_text('Không phát sinh')
  expect(p.locator('#guided-export-review')).to_be_disabled();expect(p.locator('#guided-export')).to_be_disabled()
  enter('2025-03',**{'base8':'10000000','tax8':'800000'})
  p.locator('input[name="annexBase"]').fill('10000000')
  p.locator('input[name="annexCut"]').fill('200000')
  p.locator('input[name="reduced"]').check()
  expect(p.locator('#guided-status')).to_contain_text('Chỉ xem')
  expect(p.locator('#guided-export-review')).to_be_disabled();expect(p.locator('#guided-export')).to_be_disabled()
  print(f'Candidate framed internal XLSX exact values, numeric [40]=3000000, native quarterly content identical all ZIP members and {formulas} formulas; wrong/period reset/no activity/8% review-only prevent stale downloads.')
  browser.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True)
 p.add_argument('--candidate',type=Path,default=ROOT/'production-patches/2026-12-08-tt80-review-frame')
 p.add_argument('--chromium',type=Path,required=True);a=p.parse_args();main(a.base,a.candidate,a.chromium)

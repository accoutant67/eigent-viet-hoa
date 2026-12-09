import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass

def main(base,candidate,chrome):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/progress.html'
  p.goto(url)
  btn=p.locator('#progress-download')
  fil=p.locator('#progress-filter')
  search=p.locator('#progress-search')
  target=p.locator('#progress-rows tr')
  def dl():
   with p.expect_download() as d:btn.click()
   assert d.value.suggested_filename=='TIEN_DO_KE_TOAN.xlsx'
   b=load_workbook(BytesIO(d.value.path().read_bytes()));assert b.sheetnames==['TienDo']
   return b.active
  baseline=dl()
  original=list(baseline.values)
  assert baseline.max_row==39 and baseline.max_column==9
  assert baseline['A1'].border.bottom.style is None and baseline.freeze_panes is None
  label=original[1][1]
  fil.select_option(label=label)
  held=list(dl().values)
  assert len(held)==1+target.count() and 1<len(held)<len(original)
  search.fill('unmatched-test-content-xx99')
  expect(p.locator('#progress-summary')).to_have_text('0 / 38 mục.')
  assert dl().max_row==1
  print('BASE: full unframed 38 rows; zero search still downloads header-only workbook.')
  for n in ('progress.html','progress.js'):
   p.route('**/'+n+'*',lambda route,_req,name=n:route.fulfill(path=candidate/name))
  p.goto(url)
  latest=dl()
  assert list(latest.values)==original
  assert latest.freeze_panes=='A2' and latest.auto_filter.ref=='A1:I39'
  for c in ('A1','I1','A2','G39','I39'):
   assert latest[c].border.bottom.style=='thin'
  assert latest['I2'].data_type=='s' and latest['G2'].alignment.wrap_text and latest['A1'].font.bold
  fil.select_option(label=label)
  filtered=dl()
  assert list(filtered.values)==held and filtered.auto_filter.ref==f'A1:I{len(held)}'
  search.fill('unmatched-test-content-xx99')
  expect(btn).to_be_disabled();expect(p.locator('#progress-summary')).to_have_text('0 / 38 mục.')
  catches=[];p.on('download',lambda d:catches.append(d))
  btn.dispatch_event('click')
  p.wait_for_timeout(250)
  assert not catches
  search.fill('');expect(btn).to_be_enabled()
  assert list(dl().values)==held
  print('Candidate preserves full 38 rows/all 9 columns and exact filtered values, framed/frozen and filtered; zero has no XLSX, clearing search restores accurate download.')
  browser.close()
 server.shutdown()
if __name__=='__main__':
 a=argparse.ArgumentParser()
 a.add_argument('--base',type=Path,default=ROOT/'qa2000-root/public')
 a.add_argument('--candidate',type=Path,default=HERE/'release')
 a.add_argument("--chrome",type=Path,required=True)
 p=a.parse_args();main(p.base,p.candidate,p.chrome)

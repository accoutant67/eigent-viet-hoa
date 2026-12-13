"""Verify TT80 monthly/quarter Annex IV [07]/[08] and non-export gate."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from sys import argv
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from openpyxl import load_workbook
from io import BytesIO

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
http=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(argv[1]).resolve())))
Thread(target=http.serve_forever,daemon=True).start()
url=next((x for x in argv[2:] if x.startswith('https://')),f'http://127.0.0.1:{http.server_port}')
base='--baseline' in argv
try:
 with sync_playwright() as tool:
    b=tool.chromium.launch(executable_path=str(Path('bankqa-0300/chrome/chromium').resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    p=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    external=[]
    p.on('request',lambda r:external.append(r.url) if r.method!='GET' or not r.url.startswith(url+'/') else None)
    for period in ['2025-03','2025-Q1']:
      p.goto(url+('/lap-to-khai' if url.startswith('https:') else '/lap-to-khai.html'))
      g=lambda k:p.locator('#guided-'+k)
      f=lambda k:p.locator(f'#guided-form input[name="{k}"]')
      g('period').select_option(period)
      values={'22':'1000000','23':'60000000','24':'6000000','23a':'0','24a':'0','25':'6000000','26':'7000000','29':'20000000','30':'10000000','31':'500000','base8':'50000000','tax8':'4000000','base10':'30000000','tax10':'3000000','32a':'3000000','annexBase':'50000000','annexCut':'1000000'}
      for k,v in values.items():f(k).fill(v)
      f('scope').check();f('reduced').check()
      if base:
        expect(p.get_by_text('Mục II cột (4): tiền thuế được giảm',exact=True)).to_be_visible()
        continue
      expect(p.get_by_text('Mục II [07] (tổng cột 3): doanh thu bán ra được giảm thuế',exact=True)).to_be_visible()
      expect(p.get_by_text('Mục II [08] (tổng cột 6): tiền thuế GTGT được giảm',exact=True)).to_be_visible()
      for k,v in {'32':'80.000.000','33':'7.000.000','36':'1.500.000','40':'500.000'}.items():
        expect(g('value-'+k)).to_have_text(v)
      expect(g('export')).to_be_disabled()
      f('annexCut').fill('10')
      expect(g('status')).to_contain_text('Cột (4) là thuế suất trước giảm')
      expect(g('export')).to_be_disabled()
    if not base:
      f('reduced').uncheck();f('base8').fill('0');f('tax8').fill('0')
      # These figures imply a carry-forward, and quarter export stays in the exact original frame.
      with p.expect_download() as got:g('export').click()
      with open(got.value.path(),'rb') as raw:
        x=load_workbook(BytesIO(raw.read()),data_only=True)
        assert (x['Tờ khai']['L48'].value,x['Tờ khai']['L62'].value)==(3000000,3500000)
        assert x['Header']['V47'].value=='1'
        x.close()
    assert not external,external
    print('2 old false field labels confirmed.' if base else 'Both period labels match official Appendix [07]/[08], totals verified, 8% export remains closed; exact quarter workbook reopened for non-8% case.')
    b.close()
finally:
    http.shutdown()

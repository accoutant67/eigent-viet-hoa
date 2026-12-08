import os,sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
base=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parent.parent/'dist'
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Serve,directory=str(base)))
Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':840})
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{server.server_port}/vat-q1-2025-reduction.html')
  nums={'22':1000000,'23':60000000,'24':2800000,'25':2800000,'26':7000000,'29':20000000,'30':10000000,'31':500000,'base8':50000000,'vat8':4000000,'base10':30000000,'vat10':3000000,'32a':3000000,'annexBase':50000000,'annexCut':1000000}
  def enter(obj):
   for name,num in obj.items(): p.locator(f'[name="{name}"]').fill(str(num))
  def check(s,n):
   p.get_by_role('button',name='Đối chiếu',exact=True).click()
   expect(p.locator('#vat-q1-status')).to_contain_text(s)
   expect(p.locator('#vat-q1-result dd')).to_have_count(n)
   print(p.locator('#vat-q1-status').inner_text())
  enter(nums);p.locator('[name=scope]').check()
  total=18
  check('Mục I chưa đối chiếu',total)
  enter({'purchaseBase':10000000,'purchaseVat':800000,'annexPurchaseBase':10000000,'annexPurchaseVat':800001})
  check('Mục I [06] không khớp',0)
  enter({'annexPurchaseVat':800000});check('Phụ lục IV [09] chưa đối chiếu',total)
  enter({'annexNet':200001});check('Phụ lục IV [09] không khớp',0)
  enter({'annexNet':200000});check('Phụ lục IV [09] khớp theo [08] − [06]',total)
  assert not errors,errors
  b.close()
finally:server.shutdown()

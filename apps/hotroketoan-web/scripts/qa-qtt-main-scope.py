from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from threading import Thread
from sys import argv
from playwright.sync_api import sync_playwright,expect
stage,blank,chrome=map(Path,argv[1:4]); own=Path(__file__).resolve().parent
patched='--patched' in argv
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def translate_path(self,p):
  return super().translate_path(p)
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Serve,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
 with TemporaryDirectory() as temp,sync_playwright() as pw:
  d=Path(temp)
  run(['node',str(own/'qtt-main-money-fixture.cjs'),str(stage/'mst-vendor/xlsx.full.min.js'),str(blank),str(d)],check=True)
  b=pw.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
  errors=[]; outside=[]; downloads=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('request',lambda req:outside.append(req.url) if not req.url.startswith(url+'/') else None)
  p.on('download',lambda dl:downloads.append(dl.suggested_filename))
  p.goto(url+'/tncn.html')
  p.locator('#qtt-main-panel > summary').click()
  f=lambda name:p.locator('#qtt-main-'+name)
  for ext in ('xls','xlsx'):
   for case,want in [('valid',None),('amendment-b','bổ sung'),('transfer-data','05-1!P24'),('first-string0',None),('disguised','xlsx thật')]:
    form='valid' if case=='disguised' else case
    f('form').set_input_files(d/(form+'.'+ext))
    f('one').set_input_files(d/('disguised.xlsx' if case=='disguised' else 'one.xlsx'))
    f('two').set_input_files(d/'two.xlsx')
    f('scope').check();f('run').click()
    result=f('status')
    if patched and want:
     expect(result).to_contain_text(want)
     expect(f('rows').locator('dd')).to_have_count(0)
    elif not patched and case=='first-string0':
     expect(result).to_contain_text('bổ sung')
    else:
     expect(result).to_contain_text('Khớp 6/6')
     expect(result).to_contain_text('không xác nhận hồ sơ nộp')
     dds=f('rows').locator('dd');expect(dds).to_have_count(6)
     expected=['140.000.000','100.000.000','40.000.000','5.200.000','3.300.000','1.900.000']
     for i,v in enumerate(expected):expect(dds.nth(i)).to_contain_text('Đối chứng '+v+' · Lệch 0')
    print(ext,case,result.inner_text())
  assert not errors and not outside and not downloads,(errors,outside,downloads)
  assert not p.locator('#qtt-main-panel').get_by_role('button',name='Tải').count()
  b.close()
finally:srv.shutdown()

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from threading import Thread
from sys import argv
from openpyxl import load_workbook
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
  run(['node',str(own/'qtt-main-dates-fixture.cjs'),str(stage/'mst-vendor/xlsx.full.min.js'),str(blank),str(d)],check=True)
  w=load_workbook(d/'one-date.xlsx',read_only=True)
  assert w.active['D2'].number_format=='dd/mm/yyyy' and w.active['D2'].value.isoformat().startswith('2023-03-15')
  w.close()
  b=pw.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':840})
  errors=[]; outside=[]; p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda req:outside.append(req.url) if not req.url.startswith(url+'/') else None)
  p.goto(url+'/tncn.html')
  p.locator('#qtt-main-panel > summary').click()
  f=lambda name:p.locator('#qtt-main-'+name)
  for one,two,warn in [('one-date.xlsx','two.xlsx','Nguon!D2'),('one.xlsx','two-date.xlsx','Nguon!E2'),('one.xlsx','two.xlsx',None)]:
   f('form').set_input_files(d/'form.xls');f('one').set_input_files(d/one);f('two').set_input_files(d/two)
   f('scope').check();f('run').click()
   expect(f('status')).to_contain_text(warn if patched and warn else 'Khớp 6/6')
   print(one,two,f('status').inner_text())
   expect(f('rows').locator('dd')).to_have_count(0 if patched and warn else 6)
   if not(patched and warn):
    for i,val in enumerate(['145.000','105.000','40.000','5.000','3.000','2.000']):
     expect(f('rows').locator('dd').nth(i)).to_contain_text('Đối chứng '+val+' · Lệch 0')
  assert not errors and not outside,(errors,outside)
  b.close()
finally:srv.shutdown()

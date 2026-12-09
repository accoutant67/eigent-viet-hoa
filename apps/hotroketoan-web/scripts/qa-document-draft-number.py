"""Chromium regression: short draft numbers, editable prefix, preserved manual/official forms."""
import os,sys
from functools import partial
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from docx import Document
from playwright.sync_api import expect,sync_playwright
base=Path(sys.argv[1]);chrome=sys.argv[2];old='--old' in sys.argv
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def translate_path(self,path):
  if os.getenv('DOC_NUMBER_OVERLAY'):
   n=path.split('?')[0].lstrip('/')
   if n in {'document.html','document-core.js','document-ui.js'}:return str(Path(os.environ['DOC_NUMBER_OVERLAY'],n))
  return super().translate_path(path)
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=base.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
  p.goto(f'http://127.0.0.1:{srv.server_port}/document.html')
  f=lambda i:p.locator('#dc-'+i)
  f('dossier').fill('Dời lịch làm việc')
  expect(f('number')).to_have_value('')
  f('body').fill('Người phụ trách đi công tác, xin dời lịch sang 18/12.')
  if old:
   import re
   expect(f('number')).to_have_value(re.compile('[A-F0-9]{10}/CV-NHAP'))
   print('BASE random 10-hex/CV-NHAP reproduced')
   sys.exit(0)
  expect(f('number')).to_have_value('01/DLLV')
  f('number').fill('07');f('number').press('Tab')
  expect(f('number')).to_have_value('07/DLLV')
  f('dossier').fill('Đổi lịch họp')
  expect(f('number')).to_have_value('07/DLH')
  for k,v in {'company':'Công ty Thử Giả Lập','taxId':'0123456701','address':'Địa chỉ thử','recipient':'Đơn vị nhận thử','representative':'Người ký thử','place':'Đồng Nai','date':'2026-12-09'}.items():f(k).fill(v)
  f('run').click()
  expect(f('status')).to_contain_text('Số gợi ý dành cho bản nháp')
  with p.expect_download() as d:f('export').click()
  doc=Document(d.value.path())
  head='\n'.join(c.text for t in doc.tables for row in t.rows for c in row.cells)
  assert 'Số: 07/DLH' in head and 'ngày 09 tháng 12 năm 2026' in head and 'CV-NHAP' not in head
  f('number').fill('123/CV-CTY');f('dossier').fill('Dời lịch làm việc')
  expect(f('number')).to_have_value('123/CV-CTY')
  f('run').click()
  expect(f('result')).to_contain_text('Số: 123/CV-CTY')
  expect(f('status')).not_to_contain_text('Số gợi ý dành cho bản nháp')
  f('number').fill('09');f('body').click()
  expect(f('number')).to_have_value('09/DLLV')
  f('notice').fill('Thông báo số 03/TB-CQT')
  expect(f('number')).to_be_hidden()
  expect(f('number')).to_have_value('')
  f('run').click();expect(f('export')).to_be_hidden()
  print('PASS 01/DLLV → 07/DLLV → 07/DLH; DOCX reopens, exact 123/CV-CTY preserved, official blocked')
  b.close()
finally:srv.shutdown()

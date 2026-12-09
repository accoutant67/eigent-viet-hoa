"""Reopen actual TNCN reconciliation XLSX; never silently include hidden source data."""
import os,sys
from pathlib import Path
from io import BytesIO
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
head=['thang','cccd','ho_ten','thu_nhap_chiu_thue_da_xac_minh','ma_bang_luong','thue_da_khau_tru','thuc_lanh','ghi_chu']
def source(name,month,mut='',base=10_000_000):
 w=Workbook();s=w.active;s.title='Luong';s.append(head)
 s.append([month,'000000000001','Nhân vật giả lập',base,'0012',200_000,base-200_000,'x'])
 if mut=='row':s.row_dimensions[2].hidden=True
 if mut=='col':s.column_dimensions['D'].hidden=True
 if mut=='range':s.column_dimensions.group('E','G',hidden=True)
 if mut=='blank':s.row_dimensions[3].hidden=True
 if mut=='notes':s.column_dimensions['H'].hidden=True
 buf=BytesIO();w.save(buf)
 return dict(name=name+'.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=buf.getvalue())
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path(sys.argv[1]).resolve())))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/'
before=sys.argv[2]=='before'
try:
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--single-process','--disable-gpu'])
  pg=b.new_page(viewport={'width':390,'height':844},accept_downloads=True);outside=[]
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) and r.request.method=='GET' else (outside.append(r.request.url),r.abort()))
  pg.goto(url+'tncn.html')
  el=lambda n:pg.locator('#tncn-'+n)
  el('year').fill('2025')
  def get(n):
   with pg.expect_download() as d:el(n).click()
   return load_workbook(BytesIO(d.value.path().read_bytes()),data_only=True).active
  if not before:
   el('file').set_input_files(source('single-hidden','2025-02','row',30_000_000))
   el('run').click();expect(el('trace')).to_be_enabled()
   expect(el('download')).to_be_disabled()
   assert get('trace')['K2'].value=='TEP'
   pg.reload();el('year').fill('2025')
   print('GREEN single hidden file: no totals download, exact trace remains available')
  for mut,place in [('row','dòng Excel 2'),('col','cột Excel D'),('range','cột Excel E'),('blank',''),('notes','')]:
   el('file').set_input_files([source('visible','2025-01'),source(mut,'2025-02',mut,30_000_000)])
   el('run').click();expect(el('trace')).to_be_enabled()
   output=get('download');trace=get('trace')
   assert output['B2'].value=='000000000001' and output['B2'].data_type=='s'
   assert output['D2'].border.bottom.style=='thin'
   if place and not before:
    assert (output['D2'].value,output['E2'].value,output['G2'].value)==(10_000_000,200_000,1)
    assert trace['K3'].value=='TEP' and place in trace['L3'].value and 'ẩn' in trace['L3'].value,(place,trace['L3'].value)
    assert trace['A3'].value==mut+'.xlsx'
   else:
    assert (output['D2'].value,output['E2'].value,output['G2'].value)==(40_000_000,400_000,2)
    assert trace['F3'].value=='0012'
   print('RED' if before else 'GREEN',mut,'taxable',output['D2'].value,'rows',output['G2'].value,'trace',trace['L3'].value)
  assert not outside,outside
  b.close()
finally:srv.shutdown()

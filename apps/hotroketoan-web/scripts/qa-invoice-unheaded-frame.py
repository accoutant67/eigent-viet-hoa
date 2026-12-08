from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from sys import argv
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

BASE,FINAL,CHROME=map(Path,argv[1:4])
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def xlsx(*,label=None, unit='USD'):
 b=Workbook();s=b.active;s.title='HoaDon'
 s.append(['ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong',label,'mst_mua'])
 s.append(['2026-07-10','0007','A26X','0000000001',600000,60000,660000,None,'0000000002'])
 s.append(['2026-07-11','0008','A26X','0000000001',400000,40000,440000,unit,'0000000002'])
 f=BytesIO();b.save(f);return f.getvalue()

OTHER=b'''<?xml version="1.0" encoding="utf-8"?>
<HDon><DLHDon><TTChung><NLap>2026-07-15</NLap><SHDon>0009</SHDon><KHHDon>A26X</KHHDon><DVTTe>VND</DVTTe></TTChung>
<NDHDon><NBan><MST>0000000001</MST></NBan><NMua><MST>0000000002</MST></NMua>
<TToan><TgTCThue>200000</TgTCThue><TgTThue>20000</TgTThue><TgTTTBSo>220000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>'''

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=BASE.resolve()))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(CHROME.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/invoice.html'
  def submit(data,message):
   p.fill('#inv-period','2026-07');p.fill('#inv-buyer','0000000002')
   p.locator('#inv-file').set_input_files([
    {'name':'source.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data},
    {'name':'sibling.xml','mimeType':'application/xml','buffer':OTHER}])
   expect(p.locator('#inv-report')).to_be_disabled()
   p.locator('#inv-run').click()
   expect(p.locator('#inv-summary')).to_contain_text(message)
   with p.expect_download() as d:p.locator('#inv-report').click()
   if '2 mục · 1 mục cần rà'==message:assert d.value.suggested_filename=='SOAT_XET_HOA_DON_CHUA_DU_TEP.xlsx'
   out=load_workbook(BytesIO(d.value.path().read_bytes()))
   assert out.sheetnames==['SoatXet']
   return out['SoatXet']
  p.goto(url)
  old=submit(xlsx(),'3 mục · 0 mục cần rà')
  assert old['D3'].value=='0008' and old['I3'].value=='440000' and not old['K3'].value
  print('BASE false clear: H3 USD had no H header, native output invoice 0008 shows 440000 with no issue.')
  server2=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=FINAL.resolve()))
  Thread(target=server2.serve_forever,daemon=True).start()
  p.goto(f'http://127.0.0.1:{server2.server_port}/invoice.html')
  with p.expect_download() as initial:p.locator('#inv-template').click()
  template=load_workbook(BytesIO(initial.value.path().read_bytes()))
  frame=template['HoaDon']
  assert frame.max_row==25 and frame.max_column==9 and frame.freeze_panes=='A2'
  assert frame['A1'].font.bold and frame['B25'].border.right.style=='thin'
  assert frame['B25'].number_format=='@' and frame['B25'].value is None
  with BytesIO() as out:
   vals=['2026-07-11','0008','A26X','0000000001',400000,40000,440000,'0000000002','VND']
   for i,v in enumerate(vals,1):frame.cell(2,i,v)
   template.save(out)
   t=submit(out.getvalue(),'2 mục · 0 mục cần rà')
   assert t['D2'].value=='0008' and t['I2'].value=='440000'
  template.close()
  r=submit(xlsx(),'2 mục · 1 mục cần rà')
  expect(p.locator('#inv-summary')).to_contain_text('Báo cáo chưa đủ tệp nguồn: 1 tệp')
  assert r['A2'].value=='source.xlsx' and r['K2'].value=='TEP' and 'H3' in r['L2'].value
  assert [r[f'{c}3'].value for c in ('A','D','I','K')]==['sibling.xml','0009','220000',None]
  assert r['D3'].data_type=='s'
  assert r['L2'].border.bottom.style=='thin' and r['A1'].font.bold
  assert r.freeze_panes=='A2' and r.auto_filter.ref=='A1:M3'
  assert r['L2'].alignment.wrap_text and r.column_dimensions['L'].width>=59
  clean=submit(xlsx(unit=None),'3 mục · 0 mục cần rà')
  assert list(clean.values)==list(old.values)
  named=submit(xlsx(label='tien_te'),'3 mục · 1 mục cần rà')
  assert named['K3'].value=='TIEN_TE' and named['D2'].value=='0007'
  print('Native Excel sample 24 blank bordered rows, real reimport and framed results passed; candidate holds whole ambiguous workbook only (H3/TEP), independent XML 220000 preserved; blank spacer accepted, correctly named USD flagged TIEN_TE.')
  browser.close()
  server2.shutdown()
 server.shutdown()
if __name__=='__main__':main()

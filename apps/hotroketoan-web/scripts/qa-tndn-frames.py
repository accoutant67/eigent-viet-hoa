from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
import xml.etree.ElementTree as ET
import os,sys
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent; ROOT=HERE.parent
NS={'x':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
HEADS=['ngay','ma_ban_ghi','nhom','so_tien','tham_chieu_chung_tu']
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def put(buf, rows, fmt=None):
 b=load_workbook(BytesIO(buf));s=b.active
 for i,row in enumerate(rows,2):
  for j,v in enumerate(row,1):s.cell(i,j).value=v
 if fmt:s[fmt[0]].number_format=fmt[1]
 x=BytesIO();b.save(x);return x.getvalue()

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=sys.argv[1]))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  chrome=w.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--single-process','--disable-gpu'])
  p=chrome.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/tndn.html'
  def dl(sel):
   with p.expect_download() as d:p.locator(sel).click()
   return d.value.path().read_bytes()
  s=lambda file:load_workbook(BytesIO(file)).active
  data=[('2026-01-04','0007','doanh_thu',5000000,'0001'),
        ('2026-01-06','7','chi_phi',2000000,'0002'),
        ('2026-06-04','0008','dieu_chinh_tang_da_xac_minh',100000,'0003'),
        ('2026-06-05','0009','lo_duoc_chuyen_da_xac_minh',250000,'0004'),
        ('2026-06-06','0010','tam_nop_da_xac_minh',100000,'0005'),
        ('2025-12-31','OLD','doanh_thu',2000000,'0006')]
  def ingest(buf,summary='5 đã cộng · 1 cần rà'):
   p.fill('#tndn-year','2026')
   p.locator('#tndn-file').set_input_files({'name':'synthetic.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf})
   expect(p.locator('#tndn-summary')).to_be_disabled()
   p.locator('#tndn-verify').check()
   p.locator('#tndn-run').click()
   expect(p.locator('#tndn-status')).to_contain_text(summary)
   return tuple(s(dl('#tndn-'+sel)) for sel in ('summary','trace'))

  p.goto(url); old=dl('#tndn-sample-download')
  assert s(old).max_row==1 and s(old)['A1'].border.bottom.style is None
  before=ingest(put(old,data))
  assert all(x.freeze_panes is None and x['A1'].fill.patternType is None for x in before)
  print('BASE header-only input and two unframed output downloads.')
  for name in ('tndn.html','tndn-ui.js','tndn-frame.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=Path(sys.argv[2])/n))
  p.goto(url)
  native=dl('#tndn-sample-download'); t=s(native)
  assert t.title=='KetQua' and t.max_column==5 and t.max_row==25 and t.freeze_panes=='A2'
  assert [x.value for x in t[1]]==HEADS and t['B2'].number_format=='@' and t['E25'].number_format=='@'
  assert all(c.value is None and c.border.bottom.style=='thin' for row in t.iter_rows(min_row=2) for c in row)
  with ZipFile(BytesIO(native)) as z:
   rows=ET.fromstring(z.read('xl/worksheets/sheet1.xml')).findall('./x:sheetData/x:row',NS)[1:]
   assert len(rows)==24 and all(len(r)==5 and all(len(c)==0 for c in r) for r in rows)
  sm,tr=ingest(put(native,data))
  for after,prior in zip((sm,tr),before):
   assert list(after.values)==list(prior.values)
   assert after.title=='KetQua' and after.freeze_panes=='A2'
   assert after['A1'].font.bold and after['B2'].border.bottom.style=='thin'
  assert not sm.auto_filter.ref and tr.auto_filter.ref=='A1:J7'
  assert [sm[f'B{i}'].value for i in (2,3,8,9,10)]==[5000000,2000000,3000000,3100000,2850000]
  assert sm['B8'].number_format=='#,##0' and sm['B8'].data_type=='n'
  assert [tr[f'D{i}'].value for i in (2,3)]==['0007','7'] and tr['D2'].data_type=='s'
  assert tr['G2'].value=='0001' and tr['I7'].value=='KY'
  print('Candidate exact original workbook values; summary 5m/2m/3m/3.1m/2.85m; explicit zero IDs, 24 truly empty bordered rows, only trace filter.')
  altered=data[:];altered[0]=('2026-01-04',7,'doanh_thu',5000000,'0001')
  sm,tr=ingest(put(native,altered,('B2','0000')),'4 đã cộng · 2 cần rà')
  assert tr['H2'].value=='CAN_RA' and tr['I2'].value=='TEP' and '0007' in tr['J2'].value
  assert sm['B2'].value in ('',None) and sm['B8'].value in ('',None)
  expect(p.locator('#tndn-status')).to_contain_text('tạm tính')
  print('Padded numeric B2 retained as TEP; no revenue/subtotals fabricated; tentative warning preserved.')
  chrome.close()
 server.shutdown()
if __name__=='__main__':main()

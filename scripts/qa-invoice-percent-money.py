import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
PARENT='1234567890';BRANCH=PARENT+'-001'
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def xlsx(styles=None,large=False):
 b=Workbook();s=b.active;s.title='HoaDon'
 s.append(['ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong','mst_mua','tien_te'])
 amounts=(500000,50000,550000) if large else (0.5,0.05,0.55)
 s.append(['2026-07-14','0007','A26X','0000000001',*amounts,PARENT,'VND'])
 for cell,fmt in (styles or {}).items():s[cell].number_format=fmt
 f=BytesIO();b.save(f);return f.getvalue()
def xml(number="0008",seller=PARENT):
 return f'''<HDon><DLHDon><TTChung><NLap>2026-07-19</NLap><SHDon>{number}</SHDon><KHHDon>A26X</KHHDon><DVTTe>VND</DVTTe></TTChung>
<NDHDon><NBan><MST>{seller}</MST></NBan><NMua><MST>{PARENT}</MST></NMua>
<TToan><TgTCThue>600000</TgTCThue><TgTThue>60000</TgTThue><TgTTTBSo>660000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>'''.encode()
def main(base,tile,chrome):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/invoice.html'
  errors=[]; outside=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url.rsplit('/',1)[0]+'/') else (outside.append(r.request.url),r.abort()))
  def run(excel,msg,sibling="0008",seller=PARENT):
   p.fill('#inv-period','2026-07');p.fill('#inv-buyer',PARENT)
   p.locator('#inv-file').set_input_files([
    {'name':'batch1.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':excel},
    {'name':'batch2.xml','mimeType':'application/xml','buffer':xml(sibling,seller)}])
   expect(p.locator('#inv-report')).to_be_disabled();p.locator('#inv-run').click()
   expect(p.locator('#inv-summary')).to_contain_text(msg)
   with p.expect_download() as d:p.locator('#inv-report').click()
   result=load_workbook(BytesIO(d.value.path().read_bytes()))
   s=result['SoatXet']
   assert s.freeze_panes=='A2' and s['D2'].border.bottom.style=='thin'
   assert s['D2'].value=='0007' and s['D2'].data_type=='s'
   return s
  def clear_sum(s):
   from decimal import Decimal
   return sum(Decimal(r[8]) for r in list(s.values)[1:] if r[9]=='KHONG_PHAT_HIEN_SAI_LECH_CO_BAN')
  p.goto(url)
  assert p.evaluate("XLSX.SSF.format('0%',0.5)")=='50%'
  if not tile:
   old=run(xlsx({cell:'0%' for cell in ['E2','F2','G2']}),'2 mục · 0 mục cần rà')
   assert str(clear_sum(old))=='660000.55' and old['I2'].value=='0.55'
   print('BEFORE: workbook displays 50% + 5% = 55% but export marks 0.55 VND clear; clean output incorrectly 660000.55.')
  else:
   for rawcell,reportcell,field in [('E2','G2','tien_hang'),('F2','H2','tien_thue'),('G2','I2','tong')]:
    report=run(xlsx({rawcell:'0.0%'}),'2 mục · 1 mục cần rà')
    assert clear_sum(report)==660000 and 'KIEU_O_TIEN' in report['K2'].value
    assert f'HoaDon!{rawcell} ({field})' in report['L2'].value and 'phần trăm' in report['L2'].value
    assert not report[reportcell].value and report['I3'].value=='660000'
   r=run(xlsx({'E2':'0.00"%"','F2':'0.00\\%','G2':'0.00'}),'2 mục · 0 mục cần rà')
   assert str(clear_sum(r))=='660000.55'
   r=run(xlsx({'E2':'#,##0.00'},large=True),'2 mục · 0 mục cần rà')
   assert clear_sum(r)==1210000
   for invalid,reason in [('"USD "0.00','tiền tệ'),('yyyy-mm-dd','ngày/giờ')]:
    r=run(xlsx({'E2':invalid}),'2 mục · 1 mục cần rà')
    assert clear_sum(r)==660000 and reason in r['L2'].value
   print('AFTER: 7 framed Excel reports reopened: percent in each money cell held; literal percent and grouping remain accepted; date, FX and clean 660000 sibling unchanged.')
  assert not errors and not outside,(errors,outside)
  browser.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True)
 p.add_argument('--candidate',action='store_true')
 p.add_argument('--chromium',type=Path,required=True);args=p.parse_args();main(args.base,args.candidate,args.chromium)

import argparse
import os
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
def xlsx(value,fmt=None):
 b=Workbook();s=b.active;s.title='HoaDon'
 s.append(['ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong','mst_mua','tien_te'])
 s.append(['2026-07-14','0007','A26X','0000000001',500000,50000,550000,value,'VND'])
 if fmt:s['H2'].number_format=fmt
 f=BytesIO();b.save(f);return f.getvalue()
def xml(buyer=PARENT):
 return f'''<HDon><DLHDon><TTChung><NLap>2026-07-19</NLap><SHDon>0008</SHDon><KHHDon>A26X</KHHDon><DVTTe>VND</DVTTe></TTChung>
<NDHDon><NBan><MST>0000000001</MST></NBan><NMua><MST>{buyer}</MST></NMua>
<TToan><TgTCThue>600000</TgTCThue><TgTThue>60000</TgTThue><TgTTTBSo>660000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>'''.encode()
def main(base,tile):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/invoice.html'
  def run(excel,wanted,msg,sibling=None):
   p.fill('#inv-period','2026-07');p.fill('#inv-buyer',wanted)
   p.locator('#inv-file').set_input_files([
    {'name':'batch1.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':excel},
    {'name':'batch2.xml','mimeType':'application/xml','buffer':sibling if sibling is not None else xml()}])
   expect(p.locator('#inv-report')).to_be_disabled();p.locator('#inv-run').click()
   expect(p.locator('#inv-summary')).to_contain_text(msg)
   with p.expect_download() as d:p.locator('#inv-report').click()
   result=load_workbook(BytesIO(d.value.path().read_bytes()))
   s=result['SoatXet']
   assert s.freeze_panes=='A2' and s['D2'].border.bottom.style=='thin'
   assert s['D2'].value=='0007' and s['D2'].data_type=='s'
   return s
  def clear_sum(s):return sum(int(r[8]) for r in list(s.values)[1:] if r[9]=='KHONG_PHAT_HIEN_SAI_LECH_CO_BAN')
  p.goto(url)
  good=xlsx(PARENT)
  misplaced=xml().replace(b'<TgTCThue>600000</TgTCThue>',b'<TgTCThue><Khac>600000</Khac></TgTCThue>')
  datemix=xml().replace(b'<NLap>2026-07-19</NLap>',b'<NLap>2026-<Khac>07-19</Khac></NLap>')
  for bad in (misplaced,datemix):
   old=run(good,PARENT,'2 mục · 0 mục cần rà',bad)
   assert clear_sum(old)==1210000
  print('BASE flattens nested XML amount or date to a valid-looking leaf; 1,210,000 clear instead of preserving only 550,000 clear.')
  import sys
  if '--base-only' in sys.argv:return
  for name in ('invoice.html','invoice-core.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=tile/n))
  p.goto(url)
  for bad,field in ((misplaced,'TgTCThue'),(datemix,'NLap')):
   report=run(good,PARENT,'2 mục · 1 mục cần rà',bad)
   assert clear_sum(report)==550000 and report['K3'].value=='TEP'
   assert field in report['L3'].value and report['B3'].value==0
   assert report['D2'].value=='0007' and report['I2'].value=='550000'
   expect(p.locator('#inv-summary')).to_contain_text('Báo cáo chưa đủ tệp nguồn')
  comment=xml().replace(b'<TgTCThue>600000</TgTCThue>',b'<TgTCThue>600<!--note-->000</TgTCThue>')
  cdata=xml().replace(b'<TgTCThue>600000</TgTCThue>',b'<TgTCThue><![CDATA[600000]]></TgTCThue>')
  for valid in (xml(),comment,cdata):
   report=run(good,PARENT,'2 mục · 0 mục cần rà',valid)
   assert clear_sum(report)==1210000 and report['D3'].value=='0008'
  print('Candidate holds malformed consumed XML leaf in exact field; normal text, XML comment/CDATA and Excel sibling preserved, all reopened framed.')
  browser.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True)
 p.add_argument('--candidate',type=Path,required=True)
 p.add_argument('--base-only',action='store_true');args=p.parse_args();main(args.base,args.candidate)

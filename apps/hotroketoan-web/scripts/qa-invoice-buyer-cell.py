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
def main(base,tile,chrome):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/invoice.html'
  def run(excel,wanted,msg,sibling=PARENT):
   p.fill('#inv-period','2026-07');p.fill('#inv-buyer',wanted)
   p.locator('#inv-file').set_input_files([
    {'name':'batch1.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':excel},
    {'name':'batch2.xml','mimeType':'application/xml','buffer':xml(sibling)}])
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
  weird=xlsx(int(PARENT),'0"-001"')
  assert load_workbook(BytesIO(weird)).active['H2'].number_format=='0"-001"'
  old=run(weird,PARENT,'2 mục · 0 mục cần rà')
  assert clear_sum(old)==1210000 and old['M2'].value==PARENT
  print('Canonical old falsely clear 550000 invoice whose displayed numeric buyer differs by branch suffix; clear set 1210000.')
  for name in ('invoice.html','invoice-ui.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=tile/n))
  p.goto(url)
  report=run(weird,PARENT,'2 mục · 1 mục cần rà')
  assert clear_sum(report)==660000 and report['K2'].value=='KIEU_O_MST_MUA'
  assert 'HoaDon!H2' in report['L2'].value and report['M2'].value==PARENT and report['I2'].value=='550000'
  assert report['D3'].value=='0008' and report['M3'].value==PARENT
  for aligned in (xlsx(PARENT),xlsx(int(PARENT),'0')):
   r=run(aligned,PARENT,'2 mục · 0 mục cần rà')
   assert clear_sum(r)==1210000
  r=run(xlsx(BRANCH),PARENT,'2 mục · 1 mục cần rà')
  assert r['K2'].value=='MST_MUA_LECH'
  r=run(xlsx(BRANCH),BRANCH,'2 mục · 0 mục cần rà',sibling=BRANCH)
  assert clear_sum(r)==1210000
  r=run(xlsx('12345-67890'),PARENT,'2 mục · 1 mục cần rà')
  assert r['K2'].value=='MST_MUA_THIEU'
  r=run(xlsx(int(BRANCH.replace('-',''))),BRANCH,'2 mục · 0 mục cần rà',sibling=BRANCH)
  assert clear_sum(r)==1210000
  r=run(xlsx(int(BRANCH.replace('-','')),'0000000000"-"000'),BRANCH,'2 mục · 0 mục cần rà',sibling=BRANCH)
  assert clear_sum(r)==1210000
  r=run(xlsx(int(PARENT),'0QQ'),PARENT,'2 mục · 1 mục cần rà')
  assert r['K2'].value=='KIEU_O_MST_MUA' and clear_sum(r)==660000
  print('Plain and same-MST hyphen-formatted 13-digit branches remain eligible; unsupported explicit format holds only H2.')
  print('Candidate exact H2 flagged, framed source values and sibling 660000 preserved. Valid numeric/literal parent 1210000, explicit matching branch 1210000, malformed/different MST existing flags unchanged.')
  browser.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True)
 p.add_argument('--candidate',type=Path,required=True)
 p.add_argument('--chromium',type=Path,required=True);args=p.parse_args();main(args.base,args.candidate,args.chromium)

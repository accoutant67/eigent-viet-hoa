import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
HEAD=['ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong','mst_mua','tien_te']
EARLY=['2026-07-09','0007','A26X','0000000001',1000000,50000,1050000,'0000000002','VND']
LATE=['2026-07-11','0008','A26X','0000000001',400000,40000,440000,'0000000002','VND']
XML=b'''<HDon><DLHDon><TTChung><NLap>2026-07-15</NLap><SHDon>0009</SHDon><KHHDon>A26X</KHHDon><DVTTe>VND</DVTTe></TTChung>
<NDHDon><NBan><MST>0000000001</MST></NBan><NMua><MST>0000000002</MST></NMua>
<TToan><TgTCThue>200000</TgTCThue><TgTThue>20000</TgTThue><TgTTTBSo>220000</TgTTTBSo></TToan></NDHDon></DLHDon></HDon>'''

def xlsx(rows):
 b=Workbook();s=b.active;s.title='HoaDon'
 for i,row in enumerate(rows,1):
  for j,val in enumerate(row,1):
   if val is not None:s.cell(i,j).value=val
 f=BytesIO();b.save(f);return f.getvalue()

def main(base,candidate,chrome_path):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  chrome=w.chromium.launch(executable_path=str(chrome_path.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=chrome.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/invoice.html'
  def dl(sel):
   with p.expect_download() as d:p.locator(sel).click()
   return d.value.suggested_filename,d.value.path().read_bytes()
  def run(rows,msg,partial_result=False):
   p.fill('#inv-period','2026-07');p.fill('#inv-buyer','0000000002')
   p.locator('#inv-file').set_input_files([
    {'name':'source.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':xlsx(rows)},
    {'name':'other.xml','mimeType':'application/xml','buffer':XML}])
   expect(p.locator('#inv-report')).to_be_disabled()
   p.locator('#inv-run').click();expect(p.locator('#inv-summary')).to_contain_text(msg)
   if partial_result:expect(p.locator('#inv-summary')).to_contain_text('Báo cáo chưa đủ tệp nguồn: 1 tệp')
   name,data=dl('#inv-report')
   assert ('CHUA_DU_TEP' in name)==partial_result
   wb=load_workbook(BytesIO(data));assert wb.sheetnames==['SoatXet']
   s=wb.active
   assert s.freeze_panes=='A2' and s['A1'].border.bottom.style=='thin' and s['D3'].data_type=='s'
   return s
  def gross(s):return sum(int(row[8]) for row in list(s.values)[1:] if row[8])
  p.goto(url)
  title=['Danh sách hóa đơn nội bộ']
  bad=[title,[],EARLY,HEAD,LATE]
  baseline=run(bad,'2 mục · 0 mục cần rà')
  assert gross(baseline)==660000 and baseline['D2'].value=='0008' and baseline['B2'].value==5
  print('BASE suppresses physical Excel row 3 @1050000, exports 660000 across two clear records')
  for name in ('invoice.html','invoice-core.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=candidate/n))
  p.goto(url)
  rejected=run(bad,'2 mục · 1 mục cần rà',partial_result=True)
  assert rejected['A2'].value=='source.xlsx' and rejected['K2'].value=='TEP'
  assert 'Dòng Excel 3' in rejected['L2'].value
  assert gross(rejected)==220000 and rejected['D3'].value=='0009'
  for one_title in (title,[None,None,title[0]],[title[0],'Đến ngày: 2026-07-31'],['Từ ngày','2026-07-01','Đến ngày','2026-07-31']):
   fixed=run([one_title,[],HEAD,EARLY,LATE],'3 mục · 0 mục cần rà')
   assert gross(fixed)==1710000
   assert [fixed[f'D{i}'].value for i in (2,3,4)]==['0007','0008','0009']
   assert [fixed[f'B{i}'].value for i in (2,3,4)]==[4,5,1]
  date_serial=[46212,*EARLY[1:]]
  for suspicious in (date_serial,EARLY[:4]+[1000000,None,None,None,None]):
   r=run([title,[],suspicious,HEAD,LATE],'2 mục · 1 mục cần rà',partial_result=True)
   assert 'Dòng Excel 3' in r['L2'].value
  print('Candidate holds whole Excel by row 3 and labels partial; sibling 220000 retained; corrected A/C titles and two-/four-cell date metadata with gap reopen all 1710000 and original IDs/rows.')
  chrome.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('--base',type=Path,required=True)
 p.add_argument('--candidate',type=Path,required=True)
 p.add_argument('--chrome',type=Path,required=True)
 args=p.parse_args();main(args.base,args.candidate,args.chrome)

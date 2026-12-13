import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def put(data,rows):
 wb=load_workbook(BytesIO(data));s=wb.active
 for i,row in enumerate(rows,2):
  for j,v in enumerate(row,1):s.cell(i,j).value=v
 f=BytesIO();wb.save(f);return f.getvalue()

def main(base,draft,chrome):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/bank.html'
  def dl(id):
   with p.expect_download() as ev:p.locator(id).click()
   return ev.value.suggested_filename,ev.value.path().read_bytes()
  p.goto(url)
  assert p.locator('#bank-balance-export').count()==0
  _,blank=dl('#bank-balance-download')
  frame=load_workbook(BytesIO(blank)).active
  assert frame['A2'].value is None and frame['A2'].border.bottom.style=='thin'
  good=[('0007','VAO',300000),('0008','RA',45000),('0009','PHI',5000)]
  def run(rows,close='350000',start='100000'):
   p.fill('#bank-balance-start',start);p.fill('#bank-balance-end',close)
   p.locator('#bank-balance-file').set_input_files({'name':'synthetic.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':put(blank,rows)})
   p.locator('#bank-balance-confirm').check();p.locator('#bank-balance-run').click()
  run(good);expect(p.locator('#bank-balance-status')).to_contain_text('Khớp số học')
  assert p.locator('#bank-balance-export').count()==0
  print('Canonical stage shows arithmetic match but offers only a blank input sample, no output XLSX.')
  for name in ('bank.html','bank-frame.js','bank-ui.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=draft/n))
  p.goto(url)
  btn=p.locator('#bank-balance-export')
  expect(btn).to_be_disabled()
  run(good);expect(p.locator('#bank-balance-status')).to_contain_text('Khớp số học')
  name,data=dl('#bank-balance-export')
  s=load_workbook(BytesIO(data)).active
  assert name=='soat_xet_so_du_sao_ke.xlsx' and s.title=='So du sao ke'
  assert [s[f'B{i}'].value for i in range(2,11)]==[100000,300000,45000,5000,350000,350000,0,3,'Khớp số học']
  assert all(s[f'B{i}'].data_type=='n' and s[f'B{i}'].border.bottom.style=='thin' for i in range(2,10))
  assert s.freeze_panes=='A2' and s['B11'].alignment.wrap_text and not s.auto_filter.ref
  p.fill('#bank-balance-end','349999');expect(btn).to_be_disabled()
  run(good,'349999');expect(p.locator('#bank-balance-status')).to_contain_text('Lệch số dư')
  n,data=dl('#bank-balance-export');m=load_workbook(BytesIO(data)).active
  assert 'CON_LECH' in n and m['B8'].value==-1 and m['B10'].value=='Còn lệch số dư'
  run(good,'999999999999999','999999999999999')
  _,data=dl('#bank-balance-export');large=load_workbook(BytesIO(data)).active
  assert large['B6'].value=='1000000000249999' and large['B6'].data_type=='s'
  run([*good,('0007','VAO',1)])
  expect(p.locator('#bank-balance-status')).to_contain_text('Không tính số dư')
  expect(btn).to_be_disabled()
  print('Draft framed re-open: 100000 + 300000 - 45000 - 5000 = 350000; -1 marked mismatch; 16-digit exact text, duplicate and edits disable export.')
  browser.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser()
 p.add_argument('--base',type=Path,default=ROOT/'qa1930-root/public')
 p.add_argument('--draft',type=Path,default=HERE/'draft')
 p.add_argument("--chrome",type=Path,required=True)
 a=p.parse_args(); main(a.base,a.draft,a.chrome)

import os, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent
if len(sys.argv) not in {3,4}: raise SystemExit('Usage: qa-aging-installment-currency.py BASE_DIST CANDIDATE_DIST [CHROMIUM]')
BASE=Path(sys.argv[1]).resolve(); CAND=Path(sys.argv[2]).resolve()
CHROME=sys.argv[3] if len(sys.argv)==4 else os.environ.get('CHROMIUM_PATH')
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def xlsx(rows,style=None):
 b=Workbook();s=b.active
 for r in rows:s.append(r)
 if style:s[style[0]].number_format=style[1]
 f=BytesIO();b.save(f);return f.getvalue()

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=BASE))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=CHROME,args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/aging.html'
  debt=xlsx([['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu'],
             ['00123','0001','2026-03-01','2026-03-25',100000]])
  early=('0007','00123','2026-03-10',60000)
  late=('0008','00123','2026-03-20',40000)
  future=('0009','00123','2026-04-03',25000)
  def run(rows,style=None,expected=None,invoice_style=None):
   p.fill('#aging-date','2026-03-31')
   paid=xlsx([['id_khoan_thu','id_cong_no','ngay_thu','so_da_thu'],*rows],style)
   source=debt if invoice_style is None else xlsx([['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu'],
             ['00123','0001','2026-03-01','2026-03-25',100000]],invoice_style)
   for id,data in [('invoices',source),('payments',paid)]:
    p.locator('#aging-'+id).set_input_files({'name':id+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
   expect(p.locator('#aging-export')).to_be_disabled()
   p.locator('#aging-confirm').check()
   p.locator('#aging-run').click()
   if expected:
    expect(p.locator('#aging-status')).to_contain_text(expected)
    expect(p.locator('#aging-export')).to_be_disabled()
    return
   expect(p.locator('#aging-status')).to_contain_text('1 khoản')
   with p.expect_download() as d:p.locator('#aging-export').click()
   return load_workbook(BytesIO(d.value.path().read_bytes()))
  p.goto(url)
  old=run([early,late],('D3','"USD "0'))
  assert [old['Pham vi'][f'B{i}'].value for i in (4,5,6)]==[100000,100000,0]
  assert old['Tuoi no']['K2'].value=='da_thu_du'
  print('BASE wrongly matches split payment 60k VND + USD-styled 40k as 100k VND, fully settled 0 VND in native Excel.')
  for name in ('aging.html','aging-ui.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=CAND/n))
  p.goto(url)
  for style in ('"USD "0','[$EUR-407]0','[>=40000]"USD "0;0'):
   run([early,late],('D3',style),'so_da_thu tại ô D3 hiển thị ngoại tệ')
  run([early],expected='so_phai_thu tại ô E2 hiển thị ngoại tệ',invoice_style=('E2','[$€-407]0'))
  for style in ('General','[$VND-42A]0','[$-42A]0','0;"USD "0;"USD "0','[>=50000]"USD "0;0','0_$'):
   clean=run([early,late],('D3',style))
   assert all(list(old[k].values)==list(clean[k].values) for k in old.sheetnames)
  run([early,late],('D3','dd/mm/yyyy'),'so_da_thu tại ô D3 có định dạng ngày/giờ')
  part=run([future,early],('D3','"VND "0'))
  assert [part['Pham vi'][f'B{i}'].value for i in (4,5,6)]==[100000,60000,40000]
  trace=part['Vet khoan thu']
  assert [trace[f'B{i}'].value for i in (2,3)]==['0009','0007']
  assert [trace[f'H{i}'].value for i in (2,3)]==[0,60000]
  assert all(sheet['A1'].border.bottom.style=='thin' and sheet.freeze_panes==('A2' if sheet.title!='Pham vi' else None) for sheet in part)
  assert part['Tuoi no']['I2'].data_type=='n'
  print('Candidate holds exact D3/E2 instead of closing debt; real VND match and leading-zero IDs survive, correct cutoff 60k/40k, four framed tabs.')
  browser.close()
 server.shutdown()
if __name__=='__main__':main()

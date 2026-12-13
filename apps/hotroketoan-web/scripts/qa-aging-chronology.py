"""Local-only native XLSX regression; pass baseline directory, candidate directory and Chromium executable."""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def xlsx(rows):
 b=Workbook();s=b.active
 for r in rows:s.append(r)
 f=BytesIO();b.save(f);return f.getvalue()

def main():
 baseline,candidate,chromium=sys.argv[1:]
 servers=[ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=Path(path).resolve())) for path in (baseline,candidate)]
 for server in servers:Thread(target=server.serve_forever,daemon=True).start()
 urls=[f'http://127.0.0.1:{server.server_port}' for server in servers]
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=chromium,args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  p.route('**/*',lambda route:route.continue_() if route.request.method=='GET' and any(route.request.url.startswith(url+'/') for url in urls) else route.abort())
  debt=xlsx([['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu'],
             ['00123','0001','2026-03-01','2026-03-25',100000]])
  early=('EARLY','00123','2026-03-10',70000)
  late=('LATE','00123','2026-03-20',60000)
  def run(rows,held=True):
   p.fill('#aging-date','2026-03-31')
   paid=xlsx([['id_khoan_thu','id_cong_no','ngay_thu','so_da_thu'],*rows])
   for id,data in [('invoices',debt),('payments',paid)]:
    p.locator('#aging-'+id).set_input_files({'name':id+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
   expect(p.locator('#aging-export')).to_be_disabled()
   p.locator('#aging-confirm').check()
   p.locator('#aging-run').click()
   if held:
    expect(p.locator('#aging-status')).to_contain_text('Có lỗi nguồn')
    expect(p.locator('#aging-export')).to_be_disabled()
    return p.locator('#aging-result').inner_text()
   expect(p.locator('#aging-status')).to_contain_text('1 khoản')
   with p.expect_download() as d:p.locator('#aging-export').click()
   return load_workbook(BytesIO(d.value.path().read_bytes()))
  p.goto(urls[0]+'/aging.html')
  old=run([late,early])
  assert 'dòng 3' in old and '2026-03-20' not in old
  print('BASE blames Excel row 3 (March 10) when receipts physically ordered March 20 then March 10')
  p.goto(urls[1]+'/aging.html')
  for order,line in [([late,early],2),([early,late],3)]:
   text=run(order)
   assert f'dòng {line}' in text and '2026-03-20' in text
   assert 'trước ngày: 70000; thu trong ngày: 60000; phải thu: 100000 VND' in text
  same=run([early,('OTHER','00123','2026-03-10',60000)])
  assert '2026-03-10' in same and 'Rà các dòng 2, 3' in same and 'không xác định thứ tự trong ngày' in same
  prior=run([('ADV','00123','2026-02-28',80000)])
  assert 'Ngày thu trước ngày ghi nhận' in prior
  book=run([('FUT','00123','2026-04-20',60000),late[:-1]+(20000,),early],held=False)
  assert [book['Pham vi'][f'B{i}'].value for i in (4,5,6)]==[100000,90000,10000]
  trace=book['Vet khoan thu']
  assert [trace[f'B{i}'].value for i in (2,3,4)]==['FUT','LATE','EARLY']
  assert [trace[f'H{i}'].value for i in (2,3,4)]==[0,20000,70000]
  print('Candidate same crossing date independent of source order, same-day group cites both without assigning order; advance still held; cutoff XLSX reread 100000/90000/10000 and original physical trace preserved.')
  browser.close()
 for server in servers:server.shutdown()
if __name__=='__main__':main()

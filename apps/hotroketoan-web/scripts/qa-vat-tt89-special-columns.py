"""Synthetic Excel intake and reopened results on the actual VAT page (loopback)."""
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

stage,chrome=map(Path,argv[1:3]);baseline=len(argv)>3 and argv[3]=='baseline'
header=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue']
payer='0000000020'
def package(rows):
    w=Workbook();w.active.title='BangKe'
    for r in rows:w.active.append(r)
    b=BytesIO();w.save(b);return b.getvalue()
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=b.new_page(accept_downloads=True,viewport={'width':390,'height':844})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(origin+'/') else None)
    page.goto(origin+'/vat.html')
    f=lambda x:page.locator('#vat-'+x)
    f('period').fill('2026-Q4');f('ver').select_option('TT89');f('mst').fill(payer)
    def fill(id,name,rows):
       f(id).set_input_files(dict(name=name+'.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=package(rows)))
    for i,(label,value,code,amount,split) in enumerate([
        (None,None,None,100_000_000,False),
        ('ct32b',20_000_000,'32b',120_000_000,False),
        ('Chỉ tiêu [34a]',7_000_000,'34a',100_000_000,True),
        ('[32b] Giá đất được trừ',0,None,100_000_000,True),
        ('Ghi chú','[34a] chỉ là ghi chú',None,100_000_000,False),
    ]):
       sale=['2026-10-09','0001','SYN',payer,'0000000030','NORMAL',amount,10_000_000,amount+10_000_000,'32','33']
       source=[header,sale] if not label else [[*header,label],[*sale,value]]
       if split:fill('file-buy',f'buy{i}',[header]);fill('file-sell',f'sell{i}',source)
       else:fill('file',f'combined{i}',source)
       f('opening').fill('0');f('deduct').fill('0');f('scope').check();f('run').click()
       if code and not baseline:
          expect(f('status')).to_contain_text('BangKe dòng 2 · ['+code+']')
          for k in ['approve','export-xlsx','export','export-template']:expect(f(k)).to_be_disabled()
          assert f('results').locator('table').count()==0
          continue
       expect(f('status')).to_contain_text('Đã điền bảng kê')
       f('approve').check()
       with page.expect_download() as dl:f('export-xlsx').click()
       with closing(load_workbook(BytesIO(dl.value.path().read_bytes()),read_only=True,data_only=True)) as w:
          d={str(row[0]):row[2] for row in list(w['ChiTieu'].values)[1:]}
          assert (d['27'],d['34'],d['35'])==(amount,amount,10_000_000)
          if baseline and code: print(code,'silently missing; downloaded [27]/[34]/[35]',d['27'],d['34'],d['35'])
    assert not faults and not outside,(faults,outside)
    b.close()
    print('5 ca Chromium; 2 nhánh đưa file; kiểm mở lại Excel và vô hiệu kết quả cũ khi lỗi.')
finally:
  srv.shutdown()

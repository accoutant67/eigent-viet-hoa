"""Synthetic VAT intake: move one preheader invoice to its proper row, not production data."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect
stage,chrome=map(Path,argv[1:3])
old='--before' in argv
header=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue']
seller='0000000020'; buyer='0000000040'
def sale(date,invoice,net):
    return [date,invoice,'SYN',seller,buyer,'NORMAL',net,net//10,net*11//10,'32','33']
r1=sale('05/03/2025','0001',4_200_000)
r2=sale('2025-03-12','0002',10_000_000)
metadata=['Bảng kê tháng 03/2025','23','Nội bộ','','','',10]
def file(rows):
    w=Workbook(); w.active.title='Bảng kê'
    for row in rows:w.active.append(row)
    b=BytesIO();w.save(b);return b.getvalue()
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=b.new_page(accept_downloads=True,viewport={'width':390,'height':844})
        outbound=[];fail=[]
        page.on('request',lambda r:outbound.append(r.url) if r.method=='POST' or not r.url.startswith(origin+'/') else None)
        page.on('pageerror',lambda e:fail.append(str(e)))
        page.goto(origin+'/vat.html')
        f=lambda k:page.locator('#vat-'+k)
        f('ver').select_option('TT80');f('period').fill('2025-03');f('mst').fill(seller)
        def upload(k,rows):
            f(k).set_input_files(dict(name=k+'.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=file(rows)))
        def cycle(before,split=False,only_meta=False):
            # Control retains the same preamble while moving only the invoice below the header.
            rows=[metadata,r1,header,r2] if before else [metadata,header,*([r1] if not only_meta else []),r2]
            if split:
                upload('file-buy',[header]);upload('file-sell',rows)
            else:upload('file',rows)
            f('opening').fill('0');f('deduct').fill('0');f('scope').check();f('run').click()
            if before and not old:
                expect(f('status')).to_contain_text('Bảng kê dòng 2')
                expect(f('status')).to_contain_text('nằm trước tiêu đề')
                for key in ('approve','export-xlsx','export','export-template'):expect(f(key)).to_be_disabled()
                assert f('results').locator('table').count()==0
                return
            expect(f('status')).to_contain_text('Đã điền bảng kê')
            f('approve').check()
            with page.expect_download() as d:f('export-xlsx').click()
            w=load_workbook(BytesIO(d.value.path().read_bytes()),read_only=True,data_only=True)
            try:
                v={str(r[0]):r[2] for r in list(w['ChiTieu'].values)[1:]}
                want=10_000_000+(0 if before or only_meta else 4_200_000)
                assert [v[k] for k in ('32','33','34','35','36')]==[want,want//10,want,want//10,want//10],v
                sold=list(w['Bán ra'].values)[1:]
                assert [str(r[1]) for r in sold]==(['0002'] if before or only_meta else ['0001','0002'])
                print('reopened', ('old defect' if before else 'control'),[v[k] for k in ('32','33','35','36')])
            finally:w.close()
        cycle(False,only_meta=True);cycle(True);cycle(True,split=True);cycle(False,split=True)
        assert not outbound and not fail,(outbound,fail)
        b.close()
        print('PASS: one/split input; metadata accepted; exact row and silent omission checked; actual framed XLSX reopened.')
finally:srv.shutdown()

"""Synthetic native XLSX rendered in Chromium and exact downloaded readback."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

dist,chrome=(Path(x).resolve() for x in argv[1:3])
baseline='--baseline' in argv[3:]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

def file(other):
    b=Workbook();s=b.active;s.title='DuKien'
    s.append(['id','ngay','loai','so_tien','ngay_kich_ban'])
    s.append(['0007','2026-12-07','THU',12000,None])
    s.append([other,'2026-12-07','THU',12000,None])
    s.append(['KH-Đ','2026-12-08','CHI',2000,None])
    f=BytesIO();b.save(f);return f.getvalue()

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        p.goto(f'http://127.0.0.1:{server.server_port}/cash-forecast.html')
        el=lambda name:p.locator('#cash-'+name)
        def run(other):
            el('files').set_input_files({'name':'khoan_thu.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':file(other)})
            el('start').fill('2026-12-07');el('opening').fill('1000')
            el('confirm').check();el('run').click()
        def download():
            expect(el('save')).to_be_enabled()
            with p.expect_download() as d:el('save').click()
            return load_workbook(BytesIO(d.value.path().read_bytes()))
        run('0007\u200b')
        if baseline:
            b=download()
            assert b['Nguon']['B2'].value=='0007' and b['Nguon']['B3'].value=='0007\u200b'
            assert b['DuBao13Tuan']['G2'].value==23000
            print('Baseline counted both visually identical IDs: 1,000 + 12,000 + 12,000 − 2,000 = 23,000.')
        else:
            for ambiguous in ('0007\u200b','00\u200d07','0007\u00ad','0007\ufe0f','\ufeff0007'):
                run(ambiguous)
                expect(el('out')).to_contain_text('Dòng 3:')
                expect(el('out')).to_contain_text('ký tự ẩn')
                expect(el('save')).to_be_disabled()
            run('0007')
            expect(el('out')).to_contain_text('trùng mã giao dịch')
            expect(el('save')).to_be_disabled()
            run('7')
            b=download();s=b['DuBao13Tuan'];origin=b['Nguon']
            assert [s[k].value for k in ('D2','E2','F2','G2','K2')]==[1000,24000,2000,23000,23000]
            assert s.freeze_panes=='A2' and s['G2'].border.bottom.style=='thin'
            assert [origin[k].value for k in ('B2','B3','B4')]==['0007','7','KH-Đ']
            assert all(origin[k].data_type=='s' for k in ('B2','B3','B4'))
            print('Candidate refuses five invisible variants and exact duplicate; reopened framed result 23,000 only when the two IDs are visibly different.')
        browser.close()
finally:
    server.shutdown()

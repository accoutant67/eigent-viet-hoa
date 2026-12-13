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
    s.append(['0008','2026-12-14','THU',12000,'2026-12-08'])
    if other is not None:s.row_dimensions[other].hidden=True
    s.append(['KH-Đ','2026-12-08','CHI',2000,None])
    f=BytesIO();b.save(f);raw=f.getvalue()
    sheet=load_workbook(BytesIO(raw)).active
    if other is not None: assert sheet.row_dimensions[other].hidden
    assert sheet['E3'].value=='2026-12-08'
    return raw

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
        run(3)
        if baseline:
            b=download()
            assert [b['DuBao13Tuan'][k].value for k in ('G2','K2','G3','K3')]==[11000,23000,23000,23000]
            assert b['Nguon']['B3'].value=='0008'
            print('RED: hidden forecast transaction manufactures 12,000 VND extra in week 1 of scenario and appears in downloaded source audit.')
        else:
            expect(el('status')).to_contain_text('Dòng Excel 3')
            expect(el('status')).to_contain_text('đang ẩn')
            expect(el('save')).to_be_disabled()
            expect(el('out')).to_be_empty()
            run(1)
            expect(el('status')).to_contain_text('Dòng Excel 1')
            expect(el('save')).to_be_disabled()
            for clean in (None,8):
                run(clean)
                b=download();s=b['DuBao13Tuan'];origin=b['Nguon']
                assert [s[k].value for k in ('G2','K2','G3','K3')]==[11000,23000,23000,23000]
                assert s.freeze_panes=='A2' and s['G2'].border.bottom.style=='thin'
                assert [origin[k].value for k in ('B2','B3','D3','G3','H3')]==['0007','0008','2026-12-08',2,1]
                assert origin['B3'].data_type=='s' and s['K2'].data_type=='n'
            run(3)
            expect(el('status')).to_contain_text('Dòng Excel 3')
            expect(el('save')).to_be_disabled()
            print('GREEN: hidden transaction/header blocks, blank hidden allowed, visible recovery produces correct framed base/scenario and exact source trace.')
        browser.close()
finally:
    server.shutdown()

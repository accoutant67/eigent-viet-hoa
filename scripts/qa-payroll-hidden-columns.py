"""Check native Excel visibility of payroll inputs using a synthetic Chromium fixture."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import expect,sync_playwright

root,chrome=(Path(v).resolve() for v in argv[1:3])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root));Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=b.new_page(accept_downloads=True,viewport={'width':390,'height':820})
        p.goto(f'http://127.0.0.1:{srv.server_port}/payroll.html')
        f=lambda key:p.locator('#payroll-'+key)
        def dl(key):
            with p.expect_download() as d:f(key).click()
            return load_workbook(BytesIO(d.value.path().read_bytes()),data_only=True)
        doc=dl('sample');s=doc.active
        for col,v in enumerate(('0007','2026-12',1200,100,150,10,0,1140),1):s.cell(2,col).value=v
        s.column_dimensions['F'].hidden=True
        f('period').fill('2026-12')
        def run():
            buf=BytesIO();doc.save(buf)
            q=load_workbook(BytesIO(buf.getvalue()));assert q.active['F2'].value==s['F2'].value
            f('file').set_input_files({'name':'bang-luong-gia.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf.getvalue()})
            f('confirm').check();f('run').click()
        def total(want):
            expect(f('status')).to_contain_text('1 khớp'); q=dl('save')['DoiChieu']
            assert q['B2'].value=='0007' and q['B2'].data_type=='s'
            assert q['M2'].value==want and q['M2'].data_type=='n'
            assert q.freeze_panes=='A2' and q['B2'].border.bottom.style=='thin'
        run()
        if '--baseline' in argv:
            total(1140)
            print('RED: hidden 10 VND withholding was used and 1,140 was reported matched without any warning.')
        else:
            expect(f('status')).to_contain_text('BangLuong!F1')
            expect(f('status')).to_contain_text('thue_khau_tru')
            expect(f('save')).to_be_disabled()
            print('GREEN: hidden tax evidence blocked at the exact header.')
            s.column_dimensions['F'].hidden=False
            s.column_dimensions['I'].hidden=True;run();total(1140)
            # Shift source header down and swap the source tax and basic salary columns.
            s.insert_rows(1)
            for r in (2,3):s[f'C{r}'].value,s[f'F{r}'].value=s[f'F{r}'].value,s[f'C{r}'].value
            s.column_dimensions.group('C','D',hidden=True)
            s['C3']=10;s['F3']=1200;run()
            expect(f('status')).to_contain_text('BangLuong!D2') # headings are checked in semantic order
            expect(f('status')).to_contain_text('phu_cap')
            expect(f('save')).to_be_disabled()
            print('GREEN: grouped hidden columns and shifted real header detected; unrelated blank I did not matter.')
            s.column_dimensions['C'].hidden=False;run();total(1140)
        b.close()
finally:
    srv.shutdown()

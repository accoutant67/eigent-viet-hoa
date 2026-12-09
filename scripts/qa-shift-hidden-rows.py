"""Exercise real shift XLSX input and reopened download with synthetic shifts."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import expect,sync_playwright

root, chrome=(Path(x).resolve() for x in argv[1:3])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=b.new_page(accept_downloads=True,viewport={'width':390,'height':844})
        page.goto(f'http://127.0.0.1:{srv.server_port}/shifts.html')
        f=lambda key:page.locator('#shift-'+key)
        def dl(key):
            with page.expect_download() as got:f(key).click()
            return load_workbook(BytesIO(got.value.path().read_bytes()))
        w=dl('sample-file');s=w.active
        for r, row in {2:('0007','2026-12-30','22:00','02:00'),4:('0007','2026-12-31','08:00','10:00')}.items():
            for col,v in enumerate(row,1):s.cell(r,col,v)
        f('holidays').fill('2026-12-31')
        def start():
            buffer=BytesIO();w.save(buffer)
            f('files').set_input_files({'name':'ca-khong-co-du-lieu-that.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buffer.getvalue()})
            f('run').click()
        def result(total,holiday):
            expect(f('save')).to_be_enabled(); report=dl('save'); q=report['DoiChieu']
            assert q.freeze_panes=='A5' and q['A5'].border.left.style=='thin'
            assert (q['A5'].value,q['A5'].data_type)==('0007','s')
            assert (q['B5'].value,q['C5'].value)==(total,holiday)
            return report['ChiTiet']
        s.row_dimensions[4].hidden=True; start()
        if '--baseline' in argv:
            q=result(360,240)
            assert q['A7'].value==4
            print('RED hidden shift at Excel row 4 counted: total 360, holiday 240; visible total 240, holiday 120.')
        else:
            expect(f('status')).to_contain_text('CaLam · dòng Excel 4')
            expect(f('status')).to_contain_text('dòng đang ẩn')
            expect(f('save')).to_be_disabled()
            print('GREEN holds exact hidden row 4 before export.')
        s.row_dimensions[4].hidden=False;s.row_dimensions[3].hidden=True;start()
        q=result(360,240)
        assert q['A7'].value==4
        print('A hidden spacer is inert; making row 4 visible gives 360/240 and the correct source row.')
        for cell in s[4]:cell.value=None
        s.row_dimensions[4].hidden=True;start();result(240,120)
        print('Visible cross-midnight shift reopens as 240 minutes including 120 holiday minutes.')
        b.close()
finally:
    srv.shutdown()

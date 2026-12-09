"""Exercise actual payroll XLSX/Chromium, with zero real employee data."""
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
        b0=dl('sample');s=b0.active
        for r,row in {2:('0007','2026-12',1200,100,150,10,0,1140),4:('0008','2026-12',2400,200,240,50,10,2300)}.items():
            for col,v in enumerate(row,1): s.cell(r,col,v)
        f('period').fill('2026-12')
        def run():
            a=BytesIO();b0.save(a)
            f('file').set_input_files({'name':'bang-luong-gia.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':a.getvalue()})
            f('confirm').check();f('run').click()
        def total(want,ids):
            expect(f('save')).to_be_enabled()
            q=dl('save')['DoiChieu']
            assert q.freeze_panes=='A2' and q['B2'].border.bottom.style=='thin'
            a=list(q.values);assert a[-1][12]==want,a
            assert [r[1] for r in a[1:-1]]==ids and q['B2'].data_type=='s'
            return q
        s.row_dimensions[4].hidden=True;run()
        if '--baseline' in argv:
            q=total(3440,['0007','0008']);assert q['A3'].value==4
            print('RED: concealed row 4 accepted as visible sum 3440; visible source supports 1140 only.')
        else:
            expect(f('status')).to_contain_text('BangLuong · dòng Excel 4')
            expect(f('status')).to_contain_text('dòng đang ẩn')
            expect(f('save')).to_be_disabled()
            print('GREEN: concealed row 4 retained for reconciliation, no download.')
        s.row_dimensions[4].hidden=False;s.row_dimensions[3].hidden=True;run()
        q=total(3440,['0007','0008']);assert q['A3'].value==4
        for c in s[4]: c.value=None
        s.row_dimensions[4].hidden=True;run();total(1140,['0007'])
        print('Hidden blank spacer inert; framed Excel totals 3440 with both visible or 1140 with only row 2.')
        if '--baseline' not in argv:
            s.row_dimensions[1].hidden=True;run()
            expect(f('status')).to_contain_text('BangLuong · dòng Excel 1')
            expect(f('save')).to_be_disabled()
            print('Hidden header also held before export.')
        b.close()
finally:
    srv.shutdown()

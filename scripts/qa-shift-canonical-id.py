"""Synthetic Chromium→Excel roundtrip: hold canonically equivalent spellings before shift totals."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import expect,sync_playwright

root,chrome=(Path(x).resolve() for x in argv[1:3])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=b.new_page(accept_downloads=True,viewport={'width':390,'height':820})
        p.goto(f'http://127.0.0.1:{srv.server_port}/shifts.html')
        f=lambda x:p.locator('#shift-'+x)
        def download(button):
            with p.expect_download() as d:f(button).click()
            return load_workbook(BytesIO(d.value.path().read_bytes()),data_only=True)
        book=download('sample-file');s=book.active
        composed='NV-THƯ'; decomposed='NV-THU\u031b'
        assert composed != decomposed
        for r,row in {2:(composed,'2026-12-28','08:00','09:00'),3:(decomposed,'2026-12-28','08:30','10:00')}.items():
            for col,value in enumerate(row,1):s.cell(r,col,value)
        def run():
            buf=BytesIO();book.save(buf)
            f('files').set_input_files({'name':'ca-gia-lap.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf.getvalue()})
            f('run').click()
        run()
        if '--baseline' in argv:
            expect(f('status')).to_contain_text('2 người · 0 giữ để rà · 0 cặp trùng')
            q=download('save')['DoiChieu']
            assert [(q[f'A{i}'].value,q[f'B{i}'].value) for i in (5,6)]==[(composed,60),(decomposed,90)]
            print('RED: equivalent Unicode spellings were treated as separate IDs; workbook reported 60 and 90 minutes and missed 30 minutes of overlap.')
        else:
            expect(f('status')).to_contain_text('CaLam!A2, A3')
            expect(f('status')).to_contain_text('hai cách mã hóa')
            expect(f('save')).to_be_disabled()
            print('GREEN: only the colliding code pair is identified, and workbook totals are blocked.')
        s['A3']=composed;run()
        expect(f('status')).to_contain_text('1 người · 1 giữ để rà · 1 cặp trùng')
        out=download('save')
        assert out['DoiChieu']['B5'].value is None
        assert out['CanRa']['C5'].value=='Trùng 30 phút'
        s['A2']='0007';s['A3']='7';run()
        expect(f('status')).to_contain_text('2 người · 0 giữ để rà · 0 cặp trùng')
        out=download('save');q=out['DoiChieu'];c=out['ChiTiet']
        assert [(q[f'A{i}'].value,q[f'A{i}'].data_type,q[f'B{i}'].value) for i in (5,6)]==[('0007','s',60),('7','s',90)]
        assert q.freeze_panes=='A5' and q['A5'].border.left.style=='thin'
        assert [c[f'A{i}'].value for i in (5,6)]==[2,3]
        print('Corrected duplicate flags 30 minutes, no total; distinct visible IDs retain 60 and 90, text type, framed workbook, and source rows.')
        s['A2']=decomposed;s['A3']='7';run()
        q=download('save')['DoiChieu']
        assert (q['A5'].value,q['B5'].value)==(decomposed,60)
        print('An unambiguous decomposed code retains its source spelling.')
        b.close()
finally:
    srv.shutdown()

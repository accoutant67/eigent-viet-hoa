"""Synthetic Excel browser proof: hidden nonblank rows hold only their source."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

base, chrome = (str(Path(arg).resolve()) for arg in argv[1:3])
baseline = '--baseline' in argv[3:]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

def source(rows, hidden=None):
    w=Workbook();s=w.active;s.title='Doanh thu'
    s.append(['ma','don_vi','so_tien'])
    for r in rows:s.append(r)
    if hidden is not None:s.row_dimensions[hidden].hidden=True
    b=BytesIO();w.save(b)
    if hidden is not None:assert load_workbook(BytesIO(b.getvalue())).active.row_dimensions[hidden].hidden
    return b.getvalue()

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        page.goto(f'http://127.0.0.1:{srv.server_port}/merge.html')
        el=lambda name:page.locator('#mg-'+name)
        def run(src, *, amount='so_tien', sibling=True):
            files=[('thu.xlsx',src)]
            if sibling:files.append(('da-ra.xlsx',source([('0008','Nam',40000)])))
            el('files').set_input_files([{'name':n,'mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b} for n,b in files])
            el('amount').fill(amount);el('group').fill('');el('unique').fill('ma')
            el('run').click()
            if not sibling:
                expect(el('status')).to_contain_text('Doanh thu!3');expect(el('save')).to_be_disabled()
                return
            expect(el('status')).to_contain_text('Đã đối chiếu')
            with page.expect_download() as d:el('save').click()
            return load_workbook(BytesIO(d.value.path().read_bytes())),d.value.suggested_filename
        def total(book):return next(r[2] for r in book['DoiChieu'].values if r[0]=='Tổng')
        rows=[('0007','Bắc',20000),('0009','Bắc',700000)]
        bad=source(rows,3)
        book,name=run(bad)
        if baseline:
            assert total(book)=='760000' and 'CHUA_DU' not in name and book['DuLieu']['D3'].value=='0009'
            print('Baseline silently includes hidden row 3: 20,000 + 700,000 + 40,000 = 760,000.')
        else:
            assert total(book)=='40000' and 'CHUA_DU' in name
            assert book['DuLieu']['D2'].value=='0008' and book['DuLieu']['D2'].border.bottom.style=='thin'
            assert 'Doanh thu!3' in book['NgoaiLe']['D2'].value
            expect(el('results')).to_contain_text('Tổng tạm tính')
            assert total(run(source(rows))[0])=='760000'
            assert total(run(source(rows,4))[0])=='760000'
            assert 'Doanh thu!1' in run(source(rows,1))[0]['NgoaiLe']['D2'].value
            assert 'Doanh thu!3' in run(bad,amount='')[0]['NgoaiLe']['D2'].value
            run(bad,sibling=False)
            print('Candidate holds file at hidden row, alone refuses export; partial sibling is 40,000, visible and blank-hidden controls remain 760,000; reopened framed XLSX.')
        browser.close()
finally:
    srv.shutdown()

"""Download, fill, reimport and inspect actual shift workbooks in Chromium (synthetic only)."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

stage, chrome = map(Path, argv[1:])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=stage.resolve()))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=str(chrome.resolve()), args=['--no-sandbox','--single-process','--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width':390,'height':844})
    errors, outside = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.goto(url+'/shifts.html')
    f = lambda id: page.locator('#shift-'+id)
    def download(id):
        with page.expect_download(timeout=5000) as dl:
            f(id).click()
        return load_workbook(dl.value.path().open('rb'))
    assert not f('demo').count()
    w = download('sample-file')
    assert w.sheetnames == ['CaLam']
    s = w.active
    assert s.freeze_panes == 'A2' and s['A1'].fill.fgColor.rgb == 'FF1F5274'
    assert s['D25'].border.bottom.style == 'thin' and s['D25'].value is None
    assert all(c.number_format=='@' for row in s.iter_rows(min_row=2) for c in row)
    assert not any(c.value is not None for row in s.iter_rows(min_row=2) for c in row)
    for i, record in {
        2:['007','2026-12-30','22:00','02:00'],
        4:['009','2026-12-31','08:00','11:00'],
        5:['009','2026-12-31','10:00','12:00'],
    }.items():
        for j,v in enumerate(record,1):
            s.cell(i,j,v)
    def transfer():
        data = BytesIO()
        w.save(data)
        f('files').set_input_files(dict(name='Ca.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=data.getvalue()))
        f('run').click()
    f('holidays').fill('2026-12-31')
    transfer()
    expect(f('status')).to_contain_text('1 cặp trùng · 0 dòng nhập sai')
    out = download('save')
    assert out.sheetnames == ['DoiChieu','ChiTiet','CanRa']
    for sh in out:
        assert sh.freeze_panes == 'A5' and sh.auto_filter.ref.startswith('A4:')
        assert sh['A4'].fill.fgColor.rgb == 'FF1F5274'
        assert sh['A5'].border.left.style == 'thin'
        assert sh['A1'].font.bold and len(sh.merged_cells.ranges)==2
    total,detail,issues = out.worksheets
    assert total['A5'].value=='007' and total['A5'].data_type=='s'
    assert (total['B5'].value,total['C5'].value)==(240,120)
    assert total['B6'].value in ('', None)
    assert (detail['A5'].value,detail['D5'].value,detail['D6'].value)==(2,120,120)
    assert (issues['A5'].value,issues['C5'].value)==('4 và 5','Trùng 60 phút')
    for cell in s[5]:
        cell.value=None
    s['D2']='03:00'
    transfer()
    expect(f('status')).to_contain_text('0 cặp trùng · 0 dòng nhập sai')
    next_out = download('save')
    assert (next_out['DoiChieu']['B5'].value,next_out['DoiChieu']['C5'].value)==(300,180)
    assert next_out['CanRa']['C5'].value.startswith('Không phát hiện ngoại lệ')
    f('files').set_input_files(dict(name='Sai.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=b'khong-phai-Excel'))
    f('run').click()
    expect(f('status')).to_contain_text('không phải Excel')
    expect(f('save')).to_be_disabled()
    assert not errors and not outside, (errors,outside)
    browser.close()
server.shutdown()
print('Framed blank + 2 reopened reports, expected 240/120 and 300/180 minutes, duplicate hold and source rows preserved.')

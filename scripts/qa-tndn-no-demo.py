"""TNDN customer surface uses only user-selected XLSX; fixtures run locally."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

class Silent(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

stage, chromium = (Path(p).resolve() for p in argv[1:3])
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Silent, directory=stage))
Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'

try:
    with sync_playwright() as w:
        browser = w.chromium.launch(executable_path=str(chromium),
                                    args=['--no-sandbox', '--disable-gpu', '--single-process'])
        page = browser.new_page(accept_downloads=True, viewport={'width':390, 'height':820})
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(origin+'/tndn.html')
        loc = lambda suffix: page.locator('#tndn-'+suffix)
        if '--before' in argv:
            expect(loc('sample')).to_be_visible()
            loc('sample').click()
            expect(loc('summary')).to_be_enabled()
            print('RED: draft shows a fabricated-data button and enables export with no file.')
        else:
            expect(loc('sample')).to_have_count(0)
            assert page.evaluate("typeof TndnCore.sample") == 'undefined'
            loc('year').fill('2026')
            loc('run').click()
            expect(loc('status')).to_have_text('Chọn Excel .xlsx.')
            expect(loc('summary')).to_be_disabled()
            expect(loc('trace')).to_be_disabled()

            def download(name):
                with page.expect_download() as result:
                    loc(name).click()
                x = result.value
                return x.suggested_filename, load_workbook(BytesIO(x.path().read_bytes()))
            _, wb = download('sample-download')
            ws = wb.active
            assert ws.freeze_panes == 'A2'
            assert ws.max_row == 25 and ws.max_column == 5
            assert all(c.value is None and c.border.bottom.style == 'thin'
                       for row in ws.iter_rows(min_row=2) for c in row)
            for i,row in enumerate([('2026-01-03','0007','doanh_thu',4000000,'0001'),
                                    ('2026-01-08','7','chi_phi',1250000,'0002')],2):
                for j,v in enumerate(row,1):
                    ws.cell(i,j).value = v
            inp = BytesIO()
            wb.save(inp)
            loc('file').set_input_files(dict(name='nguon-kiem-rieng.xlsx',
                mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                buffer=inp.getvalue()))
            loc('run').click()
            expect(loc('status')).to_contain_text('2 đã cộng · 0 cần rà')
            name, summary = download('summary')
            assert name == 'TNDN_SOAT_XET_2026.xlsx'
            assert [summary.active[f'B{i}'].value for i in (2,3,8)] == [4000000,1250000,2750000]
            assert summary.active['B9'].value in ('',None)
            assert summary.active['B2'].border.bottom.style == 'thin'
            name, trace = download('trace')
            assert name == 'TNDN_NHAT_KY_2026.xlsx'
            assert [trace.active[f'D{i}'].value for i in (2,3)] == ['0007','7']
            assert [trace.active[f'G{i}'].value for i in (2,3)] == ['0001','0002']
            assert trace.active['D2'].data_type == 's'
            assert not errors, errors
            print('GREEN: no demo or fixture, blank framed template, two framed downloads reopened, 4m – 1.25m = 2.75m, bridge remains blank.')
        browser.close()
finally:
    server.shutdown()

"""Synthetic no-activity TT80 preview and native Excel report; no private template."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

arg=ArgumentParser()
arg.add_argument('dist',type=Path)
arg.add_argument('chromium',type=Path)
opts=arg.parse_args()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=opts.dist.resolve()))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=str(opts.chromium.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':850})
        errors=[]; out=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:out.append(r.url) if not r.url.startswith(base+'/') else None)
        page.goto(base+'/lap-to-khai.html')
        part=lambda k: page.locator(f'#guided-form input[name="{k}"]')
        value=lambda k: page.locator('#guided-value-'+k)
        status=page.locator('#guided-status')
        export=page.locator('#guided-export-review')
        period=page.locator('#guided-period')
        for selected,carry,shown in [('2025-03','2500000','2.500.000'),('2025-Q1','0','0')]:
            period.select_option(selected)
            expect(part('noActivity')).not_to_be_checked()
            expect(export).to_be_disabled()
            part('noActivity').check()
            expect(status).to_contain_text('Điền [22]')
            part('22').fill(carry)
            expect(value('43')).to_have_text('—')
            part('scope').check()
            expect(value('43')).to_have_text(shown)
            expect(value('40')).to_have_text('0')
            expect(page.locator('#guided-export')).to_be_disabled()
            with page.expect_download() as d: export.click()
            book=load_workbook(BytesIO(d.value.path().read_bytes()),read_only=True)
            rows={r[0]:r[1:] for r in book['Chi tieu'].iter_rows(min_row=2,values_only=True)}
            assert rows['[21]'][0]=='Không phát sinh hoạt động mua, bán trong kỳ (đánh dấu)'
            assert rows['[22]'][1]==int(carry) and rows['[43]'][1]==int(carry)
            assert rows['[40]'][1]==0 and rows['[21]'][1] in ('',None)
            book.close()
            part('29').fill('1')
            expect(status).to_contain_text('Không thể đánh dấu [21]')
            expect(value('43')).to_have_text('—')
            expect(export).to_be_disabled()
            print(selected,'[21] explicit, [40] 0, [43]',carry,', stale export disabled')
        assert not errors and not out,(errors,out)
        assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
        browser.close()
finally:
    server.shutdown();server.server_close()

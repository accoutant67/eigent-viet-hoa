"""Verify every acceptance status against the rendered dashboard and saved XLSX."""
import argparse
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from io import BytesIO
from pathlib import Path
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('chromium',type=Path,help='Path to a runnable Chromium executable')
args=parser.parse_args()
root=Path(__file__).resolve().parent.parent
doc={}
for line in (root/'docs'/'QA-38.md').read_text().splitlines():
    parts=[x.strip() for x in line.split('|')]
    if len(parts)>=6 and parts[1].isdigit():
        doc[parts[2]]=parts[3]
assert len(doc)==38
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root/'dist')) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=str(args.chromium.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page(viewport={'width':390,'height':820},accept_downloads=True)
        page.goto(f'http://127.0.0.1:{server.server_port}/progress.html')
        expect(page.locator('#progress-summary')).to_have_text('38 / 38 mục.')
        rows=page.locator('#progress-rows tr')
        observed={row.locator('th').inner_text():row.locator('td').first.inner_text() for row in rows.all()}
        assert observed==doc
        with page.expect_download() as dl:page.locator('#progress-download').click()
        book=load_workbook(BytesIO(dl.value.path().read_bytes()))
        sheet=book['TienDo']
        assert sheet.max_row==39 and sheet.max_column==9
        assert {x[0]:x[1] for x in list(sheet.values)[1:]}==doc
        assert sheet.freeze_panes=='A2' and sheet['A39'].border.bottom.style=='thin'
        browser.close()
    server.shutdown()
print('38 status matches: draft Markdown ↔ rendered table ↔ reopened framed Excel.')

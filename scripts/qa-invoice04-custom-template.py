"""Verify that user-uploaded Word wins before the built-in title lookup or field rules."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from docx import Document
from playwright.sync_api import expect, sync_playwright

ap=argparse.ArgumentParser()
ap.add_argument('dist',type=Path);ap.add_argument('chrome')
ap.add_argument('source',type=Path)
ap.add_argument('--overlay',type=Path)
ap.add_argument('--baseline',action='store_true')
args=ap.parse_args()
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=args.dist.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=args.chrome,args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
    if args.overlay: page.route('**/document-ui.js*',lambda r:r.fulfill(path=args.overlay/'document-ui.js'))
    calls=[]
    def supply(r):
        calls.append((r.request.method,r.request.post_data))
        r.fulfill(path=args.source,headers={'content-type':'application/pdf','access-control-allow-origin':'*'})
    page.route('https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/91-btc.signed.pdf',supply)
    page.goto(f'http://127.0.0.1:{srv.server_port}/document.html')
    f=lambda name:page.locator('#dc-'+name)
    file=BytesIO()
    template=Document();template.add_heading('Mẫu thử độc lập',0)
    template.add_paragraph('Đơn vị: {{TEN_CONG_TY}}');template.add_paragraph('Địa chỉ: {{DIA_CHI}}')
    template.add_paragraph('Người đại diện: {{NGUOI_DAI_DIEN}}');template.save(file)
    f('template').set_input_files({'name':'don-rieng.docx','mimeType':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','buffer':file.getvalue()})
    f('dossier').fill('Mẫu 04/SS-HĐĐT')
    if args.baseline:
        expect(f('address')).to_be_hidden();expect(f('invoice-source')).to_contain_text('Đã đối chiếu nguồn chính thức')
        assert calls==[('GET',None)]
        print('RED: selected DOCX still locks the marked address field and triggers unrelated reference lookup.')
    else:
        expect(f('invoice-box')).to_be_hidden();expect(f('invoice-source')).to_be_hidden();expect(f('explanation-fields')).to_be_hidden()
        for key,value in {'company':'Đơn vị Giả Lập','address':'Địa chỉ nội bộ thử','representative':'Người Đại Diện Thử'}.items():f(key).fill(value)
        f('format').select_option('docx')
        f('run').click()
        expect(f('status')).to_contain_text('Chưa xác minh tính pháp định của mẫu')
        expect(f('status')).not_to_contain_text('Đã đối chiếu nguồn chính thức')
        with page.expect_download() as dl:f('export').click()
        result=Document(dl.value.path());text='\n'.join(p.text for p in result.paragraphs)
        assert 'Địa chỉ: Địa chỉ nội bộ thử' in text and 'Người đại diện: Người Đại Diện Thử' in text and '{{' not in text,text
        assert not calls,calls
        f('template').set_input_files([])
        expect(f('address')).to_be_hidden();expect(f('invoice-box')).to_be_visible()
        expect(f('invoice-source')).to_contain_text('Đã đối chiếu nguồn chính thức')
        assert calls==[('GET',None)],calls
        print('GREEN: template-first title, no source request on custom path, Word reopened, on removal genuine pinned source + native fields return.')
    browser.close()
srv.shutdown()

"""Browser check for ordinary letters; no submission and no personal data."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from docx import Document
from playwright.sync_api import expect, sync_playwright

dist, chromium, reference = (Path(x).resolve() for x in argv[1:4])
pdf = 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist))
Thread(target=server.serve_forever,daemon=True).start()
home=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(chromium),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        hits=[]; errors=[]; reject=[False]
        def fixture(route):
            r=route.request
            hits.append((r.url,r.method,r.post_data,r.headers.get('referer')))
            route.fulfill(status=503 if reject[0] else 200,body=b'fail' if reject[0] else reference.read_bytes(),
                          headers={'content-type':'application/pdf','access-control-allow-origin':'*'})
        page.route(pdf,fixture);page.on('pageerror',lambda ex:errors.append(str(ex)))
        page.goto(home+'/document.html')
        el=lambda name:page.locator('#dc-'+name)
        el('dossier').fill('Dời lịch làm việc')
        expect(el('ordinary-source')).to_contain_text('Đã đối chiếu khung công văn tham khảo')
        assert el('company').input_value()=='' and el('body').input_value()==''
        assert hits==[(pdf,'GET',None,None)]
        el('dossier').fill('Công văn đề nghị bổ sung chứng từ')
        expect(el('ordinary-source')).to_contain_text('không phải mẫu nộp bắt buộc')
        assert len(hits)==1
        el('dossier').fill('Tờ khai 01/GTGT')
        expect(el('ordinary-source')).to_be_hidden()
        assert len(hits)==1
        el('dossier').fill('Biên bản họp')
        expect(el('ordinary-source')).to_be_hidden()
        assert len(hits)==1
        reject[0]=True
        el('dossier').fill('Dời lịch làm việc')
        expect(el('ordinary-source')).to_contain_text('Chưa đối chiếu trực tuyến được nguồn')
        for name,val in {'company':'Công ty Ví Dụ','recipient':'Phòng Kiểm Thử','place':'Đồng Nai',
                         'date':'2026-12-09','body':'Bận.','representative':'Người Ký Mẫu'}.items():
            el(name).fill(val)
        el('number').fill('05')
        el('run').click()
        expect(el('export')).to_be_visible()
        with page.expect_download() as d: el('export').click()
        file=Document(BytesIO(d.value.path().read_bytes()))
        text='\n'.join(p.text for p in file.paragraphs)+ '\n' +'\n'.join(c.text for t in file.tables for row in t.rows for c in row.cells)
        assert all(s in text for s in ['05/DLLV','Công ty Ví Dụ','Phòng Kiểm Thử','Người Ký Mẫu','dời lịch làm việc']),text
        assert 'Đã đối chiếu' not in text
        assert hits==[(pdf,'GET',None,None)]*2 and not errors,(hits,errors)
        browser.close()
finally:
    server.shutdown()
print('Ordinary source: before detail, correct reference, title switch, blocked statutory guess, 503 fallback, reopened Word.')

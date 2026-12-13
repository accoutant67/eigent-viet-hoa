from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from io import BytesIO
from docx import Document
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import argparse, os

args=argparse.ArgumentParser()
args.add_argument('dist',type=Path)
args.add_argument('override',type=Path,nargs='?')
args.add_argument('--baseline',action='store_true',help='Assert the original regression reproduces.')
opts=args.parse_args()
base,override=opts.dist,opts.override
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=base))
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':850})
    posts=[]
    p.route('**/api/skill-help',lambda rt: (posts.append(rt.request.method),rt.fulfill(json={'available':False})))
    if override:
        for name in ('document-ui.js',):
            p.route('**/'+name+'*',lambda rt, _req, n=name:rt.fulfill(path=override/n))
    p.goto(f'http://127.0.0.1:{srv.server_port}/document.html')
    f=lambda name:p.locator('#dc-'+name)
    f('dossier').fill('Quyết định tăng lương')
    f('hrPosition').fill('Kỹ thuật viên thử')
    f('hrOldSalary').fill('9750000')
    f('hrNewSalary').fill('10500000')
    def load(marker):
        output=BytesIO()
        doc=Document()
        doc.add_paragraph('Giá trị: '+marker)
        doc.save(output)
        f('template').set_input_files({'name':'mau-thu.docx','mimeType':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','buffer':output.getvalue()})
    load('{{LUONG_CU}}')
    f('run').click()
    expect(f('status')).to_contain_text('Chưa xác minh tính pháp định của mẫu')
    with p.expect_download() as dl:f('export').click()
    assert [para.text for para in Document(dl.value.path()).paragraphs]==['Giá trị: 9750000']
    f('dossier').fill('Quyết định bổ nhiệm')
    f('hrNewPosition').fill('Trưởng nhóm Thử')
    expect(f('hrOldSalary')).to_be_hidden()
    f('run').click()
    if opts.baseline:
        expect(f('export')).to_be_visible()
        with p.expect_download() as dl:f('export').click()
        assert [para.text for para in Document(dl.value.path()).paragraphs]==['Giá trị: 9750000']
        print('RED: stale hidden old salary exports into a different operation.')
    else:
        expect(f('status')).to_contain_text('LUONG_CU')
        expect(f('export')).to_be_hidden()
        load('{{CHUC_VU}}')
        f('run').click()
        with p.expect_download() as dl:f('export').click()
        assert [para.text for para in Document(dl.value.path()).paragraphs]==['Giá trị: Trưởng nhóm Thử']
        f('dossier').fill('Quyết định tăng lương')
        f('run').click()
        with p.expect_download() as dl:f('export').click()
        assert [para.text for para in Document(dl.value.path()).paragraphs]==['Giá trị: Kỹ thuật viên thử']
        f('dossier').fill('Biên bản thử mẫu riêng')
        f('run').click()
        expect(f('status')).to_contain_text('CHUC_VU')
        expect(f('export')).to_be_hidden()
        assert 'POST' not in posts
        print('GREEN: hidden salary blocked; role switches correctly; unrelated template cannot pick stale HR.')
    b.close()
srv.shutdown()

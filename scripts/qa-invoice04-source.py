"""Exercise source-first 04/SS-HĐĐT with the official PDF response bytes and independent Word readback."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from docx import Document
from playwright.sync_api import expect, sync_playwright

dist, chrome, pdf = map(Path, argv[1:4])
source = 'https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/91-btc.signed.pdf'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=dist.resolve()))
Thread(target=server.serve_forever, daemon=True).start()
home = f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=str(chrome.resolve()), args=['--no-sandbox', '--single-process', '--disable-gpu'])
        page = b.new_page(viewport={'width':390, 'height':840}, accept_downloads=True)
        calls=[]; errors=[]; invalid=[False]
        page.on('request', lambda r: calls.append((r.url, r.method, r.post_data, r.headers)))
        page.on('pageerror', lambda err: errors.append(str(err)))
        def fulfill(route):
            data=pdf.read_bytes()
            # Same byte length, corrupt one byte: must fail the digest check.
            route.fulfill(body=data[:-1]+bytes([data[-1]^1]) if invalid[0] else data,
                          headers={'Content-Type':'application/pdf', 'Access-Control-Allow-Origin':'*'})
        page.route(source, fulfill)
        page.goto(home+'/document.html')
        field=lambda key:page.locator('#dc-'+key)
        field('dossier').fill('Soạn giúp mình Thông báo hóa đơn điện tử đã lập sai')
        expect(field('invoice-source')).to_contain_text('Đã đối chiếu nguồn', timeout=8000)
        expect(field('invoice-box')).to_be_visible()
        expect(field('inv-details')).to_be_hidden()
        expect(field('address')).to_be_hidden()
        expect(field('number')).to_be_hidden()
        assert field('notice').input_value()==''
        field('invFlow').select_option('notice')
        for key,value in {'company':'Công ty Kiểm Thử','taxId':'0123456789','recipient':'Cơ quan Nhận Thử',
                          'representative':'Người Đại Diện Thử','place':'Đồng Nai','date':'2026-12-09',
                          'invModel':'1','invSeries':'K26TAA','invNumber':'000045','invDate':'2026-12-01',
                          'invWrong':'Địa chỉ cũ','invRight':'Địa chỉ đúng'}.items(): field(key).fill(value)
        field('invKind').select_option('uncoded')
        field('invMistake').select_option('address')
        field('invConfirmed').check()
        field('run').click(); expect(field('status')).to_contain_text('không thay tệp nộp điện tử')
        with page.expect_download() as d: field('export').click()
        word=Document(BytesIO(d.value.path().read_bytes()))
        assert '04' in d.value.suggested_filename
        body='\n'.join(x.text for x in word.paragraphs)
        rows=[[cell.text for cell in row.cells] for row in word.tables[0].rows]
        assert all(x in body for x in ['Cơ quan Nhận Thử','Công ty Kiểm Thử','0123456789','04/SS-HĐĐT']),body
        assert any('Người Đại Diện Thử' in c.text for t in word.tables for row in t.rows for c in row.cells)
        assert rows[2][:7]==['1','','1','K26TAA','000045','01/12/2026','Không có mã của CQT'],rows
        assert any('Địa chỉ cũ' in c and 'Địa chỉ đúng' in c for c in rows[2]),rows
        assert [(u,m,d,h.get('referer')) for u,m,d,h in calls if u==source]==[(source,'GET',None,None)]
        field('invDate').fill('2026-06-30');field('run').click()
        expect(field('status')).to_contain_text('trước 01/07/2026'); expect(field('export')).to_be_hidden()
        field('invDate').fill('2026-12-01')
        field('dossier').fill('Thông báo điều chỉnh hóa đơn điện tử đã lập sai')
        expect(field('invoice-source')).to_be_hidden()
        field('run').click();expect(field('export')).to_be_hidden()
        field('dossier').fill('Dời lịch làm việc')
        expect(field('invoice-source')).to_be_hidden();expect(field('address')).to_be_visible()
        invalid[0]=True
        field('dossier').fill('Mẫu số 04/SS-HĐĐT')
        expect(field('invoice-source')).to_contain_text('Chưa xác minh được', timeout=8000)
        field('run').click()
        expect(field('status')).to_contain_text('chưa tạo mẫu 04/SS-HĐĐT',timeout=8000)
        expect(field('export')).to_be_hidden()
        invalid[0]=False
        field('run').click(); expect(field('export')).to_be_visible(timeout=8000)
        assert not errors, errors
        assert len([u for u,_,_,_ in calls if u==source])==4
        b.close()
finally:
    server.shutdown()
print('04 source-first: title, exact official bytes, DOCX table, period guard, ordinary letter, corrupted PDF and retry PASS')

"""Title-first salary reference; browser checks and independent DOCX readback."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from docx import Document
from playwright.sync_api import expect, sync_playwright

dist, chromium, reference = (Path(x).resolve() for x in argv[1:4])
url='https://congbao.cdnchinhphu.vn/180507251028987904/2026/3/5/468971-1772684381_v1_1772690833_signed.pdf'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chromium),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        requests=[]; errors=[]; corrupt=[False]
        def fixture(route):
            r=route.request
            requests.append((r.url,r.method,r.post_data,r.headers.get('referer'),r.headers.get('cookie')))
            data=reference.read_bytes()
            route.fulfill(body=(data[:-1]+bytes([data[-1]^1])) if corrupt[0] else data,
                          headers={'content-type':'application/pdf','access-control-allow-origin':'*'})
        page.route(url,fixture)
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(base+'/document.html')
        el=lambda key:page.locator('#dc-'+key)
        el('dossier').fill('Soạn giúp mình quyết định tăng lương')
        expect(el('salary-source')).to_contain_text('Đã đối chiếu căn cứ Công báo')
        assert requests==[(url,'GET',None,None,None)]
        assert [a.get_attribute('href').split('#')[1] for a in el('salary-source').get_by_role('link').all()]==['page=10','page=14','page=37']
        assert el('company').input_value()=='' and el('hrEmployee').input_value()==''
        expect(el('hrSalary')).to_be_visible();expect(el('hrAppointment')).to_be_hidden()
        el('run').click();expect(el('status')).to_contain_text('Xác nhận đã đối chiếu thẩm quyền')
        el('supplement-box').locator('summary').click()
        for key,value in {'company':'Công ty Mẫu','representative':'Người Ký Thử','place':'Đồng Nai','date':'2026-12-09',
                          'hrEmployee':'Người Lao Động Thử','hrPosition':'Thủ kho','hrEffective':'2027-01-01',
                          'hrOldSalary':'9000000','hrNewSalary':'10750000','hrBasis':'Biên bản nội bộ thử số 01',
                          'hrNumber':'05/QĐ-TL','signRole':'Giám đốc'}.items():el(key).fill(value)
        el('hrPayBasis').select_option('base')
        el('hrAuthority').check()
        el('run').click();expect(el('status')).to_contain_text('bản dự thảo nội bộ')
        with page.expect_download() as download: el('export').click()
        assert download.value.suggested_filename=='QUYET_DINH.docx'
        doc=Document(BytesIO(download.value.path().read_bytes()))
        all_text='\n'.join(x.text for x in doc.paragraphs)+'\n'+'\n'.join(c.text for t in doc.tables for row in t.rows for c in row.cells)
        assert all(x in all_text for x in ['QUYẾT ĐỊNH TĂNG LƯƠNG','Người Lao Động Thử','9.000.000','10.750.000','05/QĐ-TL','Người Ký Thử','ngày 01 tháng 01 năm 2027']),all_text
        assert len(requests)==1
        el('dossier').fill('Quyết định bổ nhiệm')
        expect(el('salary-source')).to_be_hidden();expect(el('hrAppointment')).to_be_visible()
        assert len(requests)==1
        el('dossier').fill('Quyết định tăng lương và bổ nhiệm')
        expect(el('salary-source')).to_be_hidden()
        assert len(requests)==1
        corrupt[0]=True
        el('dossier').fill('Quyết định tăng lương')
        expect(el('salary-source')).to_contain_text('Chưa xác minh lại được nguồn')
        el('notice').fill('Mẫu riêng 100')
        expect(el('salary-source')).to_be_hidden()
        el('run').click();expect(el('status')).to_contain_text('mã mẫu hoặc thông báo riêng');expect(el('export')).to_be_hidden()
        assert len(requests)==2 and not errors, (requests,errors)
        b.close()
finally:
    server.shutdown()
print('HR salary title: one pinned GET without form data, true verification, correct fields, Word readback, bad digest and private notice gate.')

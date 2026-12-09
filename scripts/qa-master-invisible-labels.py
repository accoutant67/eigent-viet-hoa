"""Invisible characters in master-data names and units, real browser input and downloaded workbook."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def fixture(kind, value, fmt=None, is_catalog=False,conceal=None):
    w=Workbook(); sh=w.active
    sh.append(['loai','ten','don_vi','mst','ma'])
    row=['HANG','Vít thử','cái',None,None] if kind=='product' else ['PHAP_NHAN','Đơn vị thử',None,value,'CN-01' if is_catalog else None]
    if kind=='product': row[4]=value
    sh.append(row)
    if fmt: sh['E2' if kind=='product' else 'D2'].number_format=fmt
    if conceal:
        cell, suffix=conceal
        sh[cell].value+=suffix
    x=BytesIO();w.save(x)
    return {'name':'danh-muc.xlsx' if is_catalog else 'dau-vao.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':x.getvalue()}

def lane(browser,stage,mode):
    srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage))
    Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    p=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    errors=[];foreign=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:foreign.append(r.url) if not r.url.startswith(url) else None)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    try:
        p.goto(url+'master-data.html')
        f=lambda n:p.locator('#master-'+n)
        assert f('sample').count()==0 and not p.get_by_role('button',name='Dùng dữ liệu giả').count()
        def check(src, approved, note, enabled=False):
            f('input').set_input_files(src)
            f('approved').set_input_files(approved or [])
            f('run').click()
            expect(f('status')).to_contain_text(note)
            if not enabled:
                expect(f('export')).to_be_disabled();return None
            with p.expect_download() as got: f('export').click()
            assert got.value.suggested_filename.endswith('.xlsx')
            w=load_workbook(BytesIO(Path(got.value.path()).read_bytes()),read_only=False)
            sh=w['SoatXet']; assert sh['G2'].border.bottom.style; outcome=(sh['F2'].value,sh['G2'].value,sh['G2'].data_type,sh['H2'].value);w.close()
            return outcome
        item=fixture('product',None)
        catalog=fixture('product','0001',is_catalog=True)
        obscured=fixture('product','0001',is_catalog=True,conceal=('B2','\u200b'))
        if mode=='before':
            assert check(item,obscured,'1 đề xuất · 0 cần rà',True)[1].startswith('HH-')
            print('BEFORE: hidden U+200B in the same visible catalog name caused a new HH code rather than warning, although approved code is 0001.')
            return
        check(item,obscured,'Danh mục đã duyệt: ô B2 (ten) có ký tự ẩn')
        check(item,fixture('product','0001',is_catalog=True,conceal=('C2','\u2060')),'Danh mục đã duyệt: ô C2 (don_vi) có ký tự ẩn')
        check(fixture('product',None,conceal=('B2','\u202e')),catalog,'Đầu vào: ô B2 (ten) có ký tự ẩn')
        check(fixture('product',None,conceal=('C2','\ufe0f')),catalog,'Đầu vào: ô C2 (don_vi) có ký tự ẩn')
        check(fixture('party','0000000001',conceal=('B2','\u034f')),None,'Đầu vào: ô B2 (ten) có ký tự ẩn')
        assert check(item,catalog,'1 đã duyệt',True)[1:]==('0001','s','Mã đã duyệt')
        assert check(fixture('party','0000000001'),fixture('party','0000000001',None,True),'1 đã duyệt',True)==('0000000001','CN-01','s','Mã đã duyệt')
        assert not errors and not foreign,(errors,foreign)
        assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
        print('AFTER: 5 invisible/synthetic sources halted, 2 clean framed workbooks reopened with literal typed 0001/0000000001, no off-host requests or script errors.')
    finally:
        p.close();srv.shutdown();srv.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        lane(b,str(Path(argv[2]).resolve()),argv[3]);b.close()

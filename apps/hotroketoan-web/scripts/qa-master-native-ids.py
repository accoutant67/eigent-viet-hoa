"""Native Excel identity types, real browser input and downloaded workbook."""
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

def fixture(kind, value, fmt=None, is_catalog=False):
    w=Workbook(); sh=w.active
    sh.append(['loai','ten','don_vi','mst','ma'])
    row=['HANG','Vít thử','cái',None,None] if kind=='product' else ['PHAP_NHAN','Đơn vị thử',None,value,'CN-01' if is_catalog else None]
    if kind=='product': row[4]=value
    sh.append(row)
    if fmt: sh['E2' if kind=='product' else 'D2'].number_format=fmt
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
            w=load_workbook(BytesIO(Path(got.value.path()).read_bytes()),read_only=True)
            sh=w['SoatXet']; outcome=(sh['F2'].value,sh['G2'].value,sh['G2'].data_type,sh['H2'].value);w.close()
            return outcome
        item=fixture('product',None)
        masked=fixture('product',1,'0000',True)
        if mode=='before':
            assert check(item,masked,'1 đã duyệt',True)[1:]==('1','s','Mã đã duyệt')
            print('OLD: Excel visually 0001 approved, Excel download wrongly says 1.');return
        check(item,masked,'Danh mục đã duyệt: ô E2 (ma) phải lưu dạng Văn bản')
        check(fixture('product',1),None,'Đầu vào: ô E2 (ma) phải lưu dạng Văn bản')
        check(fixture('party',1000000001),None,'Đầu vào: ô D2 (mst) phải lưu dạng Văn bản')
        check(fixture('party','0000000001'),fixture('party',1,'0000000000',True),'Danh mục đã duyệt: ô D2 (mst) phải lưu dạng Văn bản')
        assert check(item,fixture('product','0001',None,True),'1 đã duyệt',True)[1:]==('0001','s','Mã đã duyệt')
        assert check(fixture('party','0000000001'),fixture('party','0000000001',None,True),'1 đã duyệt',True)==('0000000001','CN-01','s','Mã đã duyệt')
        assert check(item,None,'1 đề xuất',True)[1].startswith('HH-')
        assert not errors and not foreign,(errors,foreign)
        assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
        print('NEW: 7 mobile browser cases, 3 native XLSX exports reopened; no outside requests or JS errors.')
    finally:
        p.close();srv.shutdown();srv.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        lane(b,str(Path(argv[2]).resolve()),argv[3]);b.close()

"""Hidden verified master data, real browser input and downloaded workbook."""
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
    if conceal=='row': sh.row_dimensions[2].hidden=True
    if conceal=='header': sh.row_dimensions[1].hidden=True
    if conceal=='col': sh.column_dimensions.group('C','E',hidden=True)
    if conceal=='blank': sh.row_dimensions[9].hidden=True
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
        row=fixture('product','0001',conceal='row')
        hidden_catalog=fixture('product','0001',is_catalog=True,conceal='row')
        if mode=='before':
            assert check(item,hidden_catalog,'1 đã duyệt',True)[1:]==('0001','s','Mã đã duyệt')
            assert check(row,None,'1 cần rà',True)[-1]=='Cần rà'
            print('OLD: hidden catalog code 0001 falsely approved and hidden input row appears in Excel.');return
        check(item,hidden_catalog,'Danh mục đã duyệt: dòng 2 đang ẩn')
        check(row,None,'Đầu vào: dòng 2 đang ẩn')
        check(fixture('product',None,conceal='header'),None,'Đầu vào: dòng 1 đang ẩn')
        check(item,fixture('product','0001',conceal='col'),'Danh mục đã duyệt: cột C đang ẩn')
        assert check(item,fixture('product','0001',conceal='blank'),'1 đã duyệt',True)[1:]==('0001','s','Mã đã duyệt')
        assert check(fixture('party','0000000001'),fixture('party','0000000001',None,True),'1 đã duyệt',True)==('0000000001','CN-01','s','Mã đã duyệt')
        assert not errors and not foreign,(errors,foreign)
        assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
        print('NEW: 6 mobile browser cases, 2 native XLSX exports reopened; no outside requests or JS errors.')
    finally:
        p.close();srv.shutdown();srv.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        lane(b,str(Path(argv[2]).resolve()),argv[3]);b.close()

"""Native XLSX percent style checks; reopens physical quantity results."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def fixture(ledger, target=None, fmt=None):
    w=Workbook();s=w.active
    rows=([['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong'],['2026-11-02','0007',1,'0001','kg','NHAP',1]]
      if ledger else [['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],['0001','kg',2,3]])
    for row in rows:s.append(row)
    if target:s[target].number_format=fmt
    b=BytesIO();w.save(b)
    return {'name':'kho.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b.getvalue()}

def lane(browser,stage,old):
    s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage))
    Thread(target=s.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{s.server_port}/'
    p=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    errors=[];outside=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url) else None)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    try:
        p.goto(url+'inventory.html')
        el=lambda k:p.locator('#inv-'+k)
        el('period').fill('2026-11')
        def check(address=None,fmt=None,blocked=None):
            is_move=address=='G2'
            el('opening').set_input_files(fixture(False,None if is_move else address,fmt))
            el('moves').set_input_files(fixture(True,address if is_move else None,fmt))
            expect(el('save')).to_be_disabled()
            el('run').click()
            if blocked:
                expect(el('status')).to_contain_text('ô Excel '+address)
                expect(el('status')).to_contain_text(blocked)
                expect(el('output')).to_be_empty()
                expect(el('save')).to_be_disabled()
                return
            expect(el('status')).to_contain_text('0 lỗi dữ liệu · 0 mã chênh kiểm kê')
            with p.expect_download() as d:el('save').click()
            w=load_workbook(BytesIO(Path(d.value.path()).read_bytes()),read_only=True)
            cells=w['NhapXuatTon'][2]
            assert [c.value for c in cells]==['0001','kg',2,1,0,3,3,0,'Khớp']
            assert cells[0].data_type=='s' and all(c.data_type=='n' for c in cells[2:8])
            w.close()
        check()
        for address in ['C2','D2','G2']:
            check(address,'0.00%',None if old else 'phần trăm')
        if not old:
            check('G2','[h]:mm:ss','ngày/giờ')
            check('G2','0.00"%"')
            check('G2',r'0.00\%')
            check('G2','#,##0.000" kg"')
        assert not errors and not outside,(errors,outside)
        assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
        print('OLD: 3 falsely matched quantity percent cells.' if old else 'NEW: 8 cases, safe native quantities and 4 invalid styles blocked.')
    finally:
        p.close();s.shutdown();s.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        lane(b,str(Path(argv[2]).resolve()),argv[3]=='before');b.close()

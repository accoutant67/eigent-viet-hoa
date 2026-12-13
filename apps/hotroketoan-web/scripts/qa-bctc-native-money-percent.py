"""Reproduce percentage-scaled XLSX amount falsely matching bank/Journals/BCTC."""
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

tables={
 'report': {'TamDoiChieu':[['ma','dau_ky','cuoi_ky'],['TAI_SAN',100,101],['NO_PHAI_TRA',0,0],
    ['VON_CHU',100,101],['TIEN_VA_TUONG_DUONG',100,101],['TIEN_GUI_TK_KIEM',100,101]]},
 'journal': {'NhatKy':[['ngay','chung_tu','dong','tk_no','tk_co','so_tien','ma_sao_ke'],['2025-03-01','0001',1,'1121','131',1,'0007']]},
 'bank': {'SoDu':[['dau_ky','cuoi_ky'],[100,101]],'SaoKe':[['ngay','ma_sao_ke','chieu','so_tien'],['2025-03-01','0007','VAO',1]]}
}
scope=[['don_vi','tu_ngay','den_ngay','tien_te','ma_tai_khoan_ngan_hang','tk_nhat_ky'],
    ['DN-QA','2025-01-01','2025-12-31','VND','BANK-A','1121']]

def fixture(role, target=None,style=None):
    w=Workbook();w.active.title='PhamVi'
    for row in scope:w.active.append(row)
    for name,rows in tables[role].items():
        s=w.create_sheet(name)
        for row in rows:s.append(row)
    if target:
        sheet,addr=target.split('!')
        w[sheet][addr].number_format=style
    b=BytesIO();w.save(b)
    return {'name':role+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b.getvalue()}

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
        p.goto(url+'kiem-bctc.html')
        el=lambda k:p.locator('#'+k)
        def run(role=None,target=None,style=None,blocked=None):
            for k in tables:el(k+'-file').set_input_files(fixture(k,target if k==role else None,style))
            expect(el('check-save')).to_be_disabled()
            expect(el('scope-confirm')).not_to_be_checked()
            el('scope-confirm').check();el('check-run').click()
            if blocked:
                expect(el('check-status')).to_contain_text(target)
                expect(el('check-status')).to_contain_text(blocked)
                expect(el('check-result')).to_be_empty()
                expect(el('check-save')).to_be_disabled()
                return
            expect(el('check-status')).to_contain_text('Không thấy sai lệch')
            with p.expect_download() as d:el('check-save').click()
            w=load_workbook(BytesIO(Path(d.value.path()).read_bytes()),read_only=True)
            c=w['GiaoDich'][2]
            assert [c[i].value for i in (0,1,4,5,8,9)]==['0007','Khớp 1–1','VAO',1,'VAO',1]
            assert [c[i].data_type for i in (0,5,9)]==['s','n','n']
            w.close()
        run()
        for role,target in [('bank','SaoKe!D2'),('journal','NhatKy!F2'),('report','TamDoiChieu!C6'),('bank','SoDu!B2')]:
            run(role,target,'0.00%',None if old else 'phần trăm')
        if not old:
            run('bank','SaoKe!D2','[h]:mm:ss','ngày/giờ')
            run('bank','SaoKe!D2','0.0"%"')
            run('bank','SaoKe!D2',r'0.0\%')
            run('bank','SaoKe!D2','#,##0 "VND"')
        assert not errors and not outside,(errors,outside)
        assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
        print('OLD: 4 false BCTC matches; real exports.' if old else 'NEW: 9 browser cases; 5 bad cells blocked; 4 XLSX reopened.')
    finally:
        p.close();s.shutdown();s.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        lane(b,str(Path(argv[2]).resolve()),argv[3]=='before');b.close()

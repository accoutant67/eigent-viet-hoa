"""Real-browser A/B for hidden Excel inventory source data; synthetic only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from zipfile import ZipFile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def put(data,row,hide=None):
    w=load_workbook(BytesIO(data));s=w.active
    for c,v in enumerate(row,1):s.cell(6,c).value=v
    if hide=='data':s.row_dimensions[6].hidden=True
    if hide=='heading':s.row_dimensions[5].hidden=True
    if hide=='blank':s.row_dimensions[7].hidden=True
    if isinstance(hide,tuple):s.column_dimensions.group(*hide,hidden=True)
    out=BytesIO();w.save(out);return out.getvalue()

def check(browser,directory,after):
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=directory))
    Thread(target=server.serve_forever,daemon=True).start()
    prefix=f'http://127.0.0.1:{server.server_port}/'
    p=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    nonlocal_requests=[];errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(prefix) else (nonlocal_requests.append(r.request.url),r.abort()))
    try:
        p.goto(prefix+'inventory.html')
        q=lambda name:p.locator('#inv-'+name)
        def download(name):
            with p.expect_download() as result:q(name).click()
            return Path(result.value.path()).read_bytes()
        a,b=download('opening-sample'),download('moves-sample')
        opening=['0001','kg',10,3510]
        movement=['2026-07-09','0007',1,'0001','kg','NHAP',3500]
        def run(o,m,blocked=None):
            q('period').fill('2026-07')
            for k,data in [('opening',o),('moves',m)]:
                q(k).set_input_files({'name':k+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
            expect(q('save')).to_be_disabled()
            q('run').click()
            if blocked:
                expect(q('status')).to_contain_text(blocked);expect(q('save')).to_be_disabled()
                return
            expect(q('status')).to_contain_text('1/1 dòng đã tính')
            w=load_workbook(BytesIO(download('save')))
            summary=w['NhapXuatTon'];audit=w['DongDaTinh']
            assert all(sh['A1'].border.bottom.style=='thin' and sh.freeze_panes=='A2' for sh in w)
            assert (summary['A2'].value,summary['A2'].data_type)==('0001','s')
            assert (summary['C2'].value,summary['D2'].value,summary['F2'].value,summary['G2'].value,summary['H2'].value,summary['I2'].value)==(10,3500,3510,3510,0,'Khớp')
            assert (audit['A2'].value,audit['C2'].value,audit['H2'].value,audit['I2'].value)==(6,'0007',3500,3510)
            w.close()
        if not after:
            run(put(a,opening),put(b,movement,'data'))
            print('BEFORE: hidden movement still counted 3500; reopened export misleadingly claims 3510 kg Khớp from a concealed transaction.')
            return
        # Excel normally requires one visible sheet on save; verify fail-closed
        # for a structurally readable one-sheet workbook marked veryHidden.
        incoming=BytesIO(put(a,opening)); hidden=BytesIO()
        with ZipFile(incoming) as src, ZipFile(hidden,'w') as dst:
            for name in src.namelist():
                data=src.read(name)
                if name=='xl/workbook.xml':
                    assert b'state="visible"' in data
                    data=data.replace(b'state="visible"',b'state="veryHidden"')
                dst.writestr(name,data)
        run(hidden.getvalue(),put(b,movement),'Tồn đầu · trang tính đang ẩn')
        run(put(a,opening),put(b,movement,'data'),'Nhập xuất · dòng Excel 6 đang ẩn')
        run(put(a,opening,'data'),put(b,movement),'Tồn đầu · dòng Excel 6 đang ẩn')
        run(put(a,opening,'heading'),put(b,movement),'Tồn đầu · dòng Excel 5 đang ẩn')
        run(put(a,opening),put(b,movement,('F','G')),'Nhập xuất · cột Excel F đang ẩn')
        run(put(a,opening,('C','D')),put(b,movement),'Tồn đầu · cột Excel C đang ẩn')
        run(put(a,opening,'blank'),put(b,movement,'blank'))
        run(put(a,opening),put(b,movement))
        assert not errors and not nonlocal_requests,(errors,nonlocal_requests)
        print('AFTER: six hidden sheet/data/header/column cases blocked, two real framed XLSX reopened with 3510 Khớp and source row 6; no network or JS errors.')
    finally:
        p.close();server.shutdown();server.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        check(b,Path(argv[2]).resolve(),argv[3]=='after');b.close()

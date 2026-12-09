"""Real-browser A/B for displayed thousands in Excel stock quantities; synthetic only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def put(data,row,style=None):
    w=load_workbook(BytesIO(data));s=w.active
    for c,v in enumerate(row,1):s.cell(6,c).value=v
    if style:s[style[0]].number_format=style[1]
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
            assert p.evaluate("""XLSX.SSF.format('0.0," kg"',3500)""")=="3.5 kg"
            run(put(a,opening),put(b,movement,('G6','0.0," kg"')))
            print('BEFORE: User sees 3.5 kg at G6 while reconciliation silently uses raw 3500; reopened export claims 3510 kg Khớp.')
            return
        for fmt in ['0.0," kg"','#,##0,','0.0,,','[>=3000]0.0,;0.0']:
            run(put(a,opening),put(b,movement,('G6',fmt)),'G6: định dạng số có dấu phẩy đổi tỷ lệ hiển thị')
        for cell in ['C6','D6']:
            run(put(a,opening,(cell,'0.0,')),put(b,movement),cell+': định dạng số có dấu phẩy đổi tỷ lệ hiển thị')
        run(put(a,opening),put(b,movement,('C6','0,')),'C6: định dạng số dòng có dấu phẩy đổi tỷ lệ hiển thị')
        for fmt in ['General','#,##0.0','0.0","','0.0\\,','0.0" kg"']:
            run(put(a,opening),put(b,movement,('G6',fmt)))
        assert not errors and not nonlocal_requests,(errors,nonlocal_requests)
        print('AFTER: 7 scaled cases blocked; 5 native framed workbooks reopened, correct raw amounts, text codes and physical row. No requests outside loopback or JS errors.')
    finally:
        p.close();server.shutdown();server.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        check(b,Path(argv[2]).resolve(),argv[3]=='after');b.close()

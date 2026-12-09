"""Real-browser A/B for invisible Excel inventory item key; synthetic only."""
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

def put(data,*rows):
    w=load_workbook(BytesIO(data));s=w.active
    for i,row in enumerate(rows,6):
        for c,v in enumerate(row,1):s.cell(i,c).value=v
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
        def run(o,m,blocked=None,split=None):
            q('period').fill('2026-07')
            for k,data in [('opening',o),('moves',m)]:
                q(k).set_input_files({'name':k+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
            expect(q('save')).to_be_disabled()
            q('run').click()
            if blocked:
                expect(q('status')).to_contain_text(blocked);expect(q('save')).to_be_disabled()
                return
            expect(q('status')).to_contain_text('2/2 dòng đã tính' if split else '1/1 dòng đã tính')
            w=load_workbook(BytesIO(download('save')))
            summary=w['NhapXuatTon'];audit=w['DongDaTinh']
            assert all(sh['A1'].border.bottom.style=='thin' and sh.freeze_panes=='A2' for sh in w)
            assert (summary['A2'].value,summary['A2'].data_type)==('0001','s')
            assert (summary['C2'].value,summary['D2'].value,summary['F2'].value,summary['G2'].value,summary['H2'].value,summary['I2'].value)==(10,3500,3510,3510,0,'Khớp')
            assert (audit['A2'].value,audit['C2'].value,audit['H2'].value,audit['I2'].value)==(6,'0007',3500,3510)
            if split:
                assert (summary['A3'].value,summary['A3'].data_type)==(split,'s')
                assert (summary['D3'].value,summary['F3'].value,summary['I3'].value)==(4,6,'Khớp')
                assert (audit['A3'].value,audit['D3'].value,audit['E3'].value,audit['H3'].value)==(7,'1',split,4)

            w.close()
        def opening_other(code):return [code,'kg',2,6]
        def movement_other(code):return ['2026-07-10','0008',1,code,'kg','NHAP',4]
        bad='0001\u200b'
        if not after:
            run(put(a,opening,opening_other(bad)),put(b,movement,movement_other(bad)),split=bad)
            print('BEFORE: one visible 0001 item was split into 3510 and 6 kg, both marked Khớp, because its second key contained U+200B.')
            return
        run(put(a,opening,opening_other(bad)),put(b,movement,movement_other(bad)),'Tồn đầu · ô Excel A7 (ma_hang) có ký tự ẩn')
        for ch in ('\u2060','\u034f','\ufeff','\U000e0100'):
            special=movement.copy();special[3]+=ch
            run(put(a,opening),put(b,special),'Nhập xuất · ô Excel D6 (ma_hang) có ký tự ẩn')
        run(put(a,opening,opening_other('1')),put(b,movement,movement_other('1')),split='1')
        run(put(a,opening),put(b,movement))
        assert not errors and not nonlocal_requests,(errors,nonlocal_requests)
        print('AFTER: 5 invisible item-code cases blocked; two reopened framed Excel outputs independently hold 0001 and 1 as legitimate text keys at 3510 and 6 kg. No off-host or JS errors.')
    finally:
        p.close();server.shutdown();server.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        check(b,Path(argv[2]).resolve(),argv[3]=='after');b.close()
